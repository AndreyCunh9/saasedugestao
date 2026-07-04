"use server"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import {
  createOrFindCustomer,
  createStudentCharge,
  getChargeStatus,
  getPixQrCode,
} from "@/lib/asaas"
import { revalidatePath } from "next/cache"

// Taxa da plataforma cobrada via split (em %) — configurável
const PLATFORM_SPLIT_PERCENT = Number(process.env.PLATFORM_SPLIT_PERCENT ?? 2)
// Wallet ID da conta mãe (plataforma) para receber o split
const PLATFORM_WALLET_ID = process.env.ASAAS_PLATFORM_WALLET_ID ?? ""

export async function createFinancialCharge(formData: FormData) {
  const session = await auth()
  if (!session?.user.tenantId) throw new Error("Não autorizado")

  const tenantId = session.user.tenantId
  const studentId = formData.get("studentId") as string
  const description = formData.get("description") as string
  const amount = parseFloat(formData.get("amount") as string)
  const dueDate = formData.get("dueDate") as string
  const billingType = (formData.get("billingType") as "BOLETO" | "PIX") ?? "PIX"
  const type = (formData.get("type") as string) ?? "MENSALIDADE"

  // Buscar escola + aluno + responsável
  const [tenant, student] = await Promise.all([
    db.tenant.findUnique({
      where: { id: tenantId },
      select: {
        asaasApiKey: true,
        asaasWalletId: true,
        asaasOnboarded: true,
      },
    }),
    db.student.findUnique({
      where: { id: studentId, tenantId },
      include: {
        responsibles: {
          where: { responsible: { isMainContact: true } },
          include: { responsible: true },
          take: 1,
        },
      },
    }),
  ])

  if (!student) throw new Error("Aluno não encontrado")

  let asaasChargeId: string | undefined
  let boletoUrl: string | undefined
  let pixCode: string | undefined
  let pixQrCode: string | undefined
  let asaasPaymentLink: string | undefined

  const responsible = student.responsibles[0]?.responsible

  // Gerar cobrança na subconta da escola (se estiver onboarded)
  if (tenant?.asaasOnboarded && tenant.asaasApiKey && responsible?.cpf) {
    try {
      // Criar/buscar cliente na subconta da escola
      const customer = await createOrFindCustomer(tenant.asaasApiKey, {
        name: responsible.name,
        cpfCnpj: responsible.cpf,
        email: responsible.email ?? undefined,
        phone: responsible.phone,
      })

      // Split: a plataforma recebe uma taxa sobre o pagamento
      const split =
        PLATFORM_WALLET_ID && PLATFORM_SPLIT_PERCENT > 0
          ? [
              {
                walletId: PLATFORM_WALLET_ID,
                percentualValue: PLATFORM_SPLIT_PERCENT,
              },
            ]
          : undefined

      const charge = await createStudentCharge(tenant.asaasApiKey, {
        customer: customer.id,
        billingType,
        value: amount,
        dueDate,
        description,
        split,
      })

      asaasChargeId = charge.id
      boletoUrl = charge.bankSlipUrl ?? undefined
      asaasPaymentLink = charge.invoiceUrl ?? undefined

      // Buscar QR Code PIX se for PIX
      if (billingType === "PIX" && charge.id) {
        try {
          const qr = await getPixQrCode(tenant.asaasApiKey, charge.id)
          pixCode = qr.payload
          pixQrCode = qr.encodedImage
        } catch {
          // QR Code pode não estar disponível imediatamente
        }
      }
    } catch (err) {
      console.error("Erro ao criar cobrança no Asaas:", err)
    }
  }

  await db.financialCharge.create({
    data: {
      tenantId,
      studentId,
      description,
      amount,
      dueDate: new Date(dueDate),
      type: type as any,
      status: "PENDENTE",
      asaasChargeId,
      boletoUrl,
      pixCode,
      pixQrCode,
      asaasPaymentLink,
    },
  })

  revalidatePath("/dashboard/admin/financeiro")
}

export async function syncChargeStatus(chargeId: string) {
  const session = await auth()
  if (!session?.user.tenantId) throw new Error("Não autorizado")

  const [charge, tenant] = await Promise.all([
    db.financialCharge.findUnique({
      where: { id: chargeId, tenantId: session.user.tenantId },
    }),
    db.tenant.findUnique({
      where: { id: session.user.tenantId },
      select: { asaasApiKey: true },
    }),
  ])

  if (!charge?.asaasChargeId || !tenant?.asaasApiKey) return

  const asaasCharge = await getChargeStatus(tenant.asaasApiKey, charge.asaasChargeId)

  const statusMap: Record<string, string> = {
    PENDING: "PENDENTE",
    RECEIVED: "PAGO",
    CONFIRMED: "PAGO",
    OVERDUE: "VENCIDO",
    REFUNDED: "ESTORNADO",
    RECEIVED_IN_CASH: "PAGO",
  }

  await db.financialCharge.update({
    where: { id: chargeId },
    data: {
      status: (statusMap[asaasCharge.status] ?? "PENDENTE") as any,
      paidAt:
        asaasCharge.status === "RECEIVED" || asaasCharge.status === "CONFIRMED"
          ? new Date()
          : undefined,
    },
  })

  revalidatePath("/dashboard/admin/financeiro")
}

// Gerar cobranças de mensalidade em lote para uma turma/escola
export async function generateMonthlyCharges(data: {
  classIds?: string[]
  dueDay: number      // dia do vencimento (ex: 5 = todo dia 5)
  month: number       // 1-12
  year: number
  description?: string
}) {
  const session = await auth()
  if (!session?.user.tenantId) throw new Error("Não autorizado")

  const tenantId = session.user.tenantId

  const [tenant, students] = await Promise.all([
    db.tenant.findUnique({
      where: { id: tenantId },
      select: { asaasApiKey: true, asaasOnboarded: true },
    }),
    db.student.findMany({
      where: {
        tenantId,
        isActive: true,
        ...(data.classIds?.length
          ? {
              classEnrollments: {
                some: { classId: { in: data.classIds }, isActive: true },
              },
            }
          : {}),
      },
      include: {
        responsibles: {
          where: { responsible: { isMainContact: true } },
          include: { responsible: true },
          take: 1,
        },
      },
    }),
  ])

  const dueDate = `${data.year}-${String(data.month).padStart(2, "0")}-${String(data.dueDay).padStart(2, "0")}`

  let created = 0
  let skipped = 0

  for (const student of students) {
    // Verificar se já existe cobrança no mês
    const existing = await db.financialCharge.findFirst({
      where: {
        tenantId,
        studentId: student.id,
        type: "MENSALIDADE",
        dueDate: {
          gte: new Date(`${data.year}-${String(data.month).padStart(2, "0")}-01`),
          lte: new Date(`${data.year}-${String(data.month).padStart(2, "0")}-31`),
        },
      },
    })

    if (existing) { skipped++; continue }

    const formData = new FormData()
    formData.set("studentId", student.id)
    formData.set(
      "description",
      data.description ?? `Mensalidade ${String(data.month).padStart(2, "0")}/${data.year}`
    )
    formData.set("amount", "0") // valor vem do plano — implementar depois
    formData.set("dueDate", dueDate)
    formData.set("billingType", "PIX")
    formData.set("type", "MENSALIDADE")

    await createFinancialCharge(formData)
    created++
  }

  revalidatePath("/dashboard/admin/financeiro")
  return { created, skipped }
}
