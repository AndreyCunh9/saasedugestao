"use server"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import {
  createSchoolSubaccount,
  createOrFindPlatformCustomer,
  createSchoolSubscription,
  updateSubscriptionValue,
} from "@/lib/asaas"
import { revalidatePath } from "next/cache"

// ============================================================
// Provisionar nova escola: cria subconta Asaas + assinatura SaaS
// ============================================================

export async function provisionSchool(tenantId: string) {
  const session = await auth()
  if (!session?.user.isSuperAdmin) throw new Error("Não autorizado")

  const tenant = await db.tenant.findUnique({
    where: { id: tenantId },
    include: {
      plan: true,
      _count: { select: { students: { where: { isActive: true } } } },
    },
  })

  if (!tenant) throw new Error("Escola não encontrada")
  if (tenant.asaasOnboarded) throw new Error("Escola já possui subconta Asaas")
  if (!tenant.cnpj) throw new Error("CNPJ da escola não cadastrado")

  // 1. Criar subconta Asaas para a escola
  const subaccount = await createSchoolSubaccount({
    name: tenant.name,
    cpfCnpj: tenant.cnpj,
    email: `financeiro@${tenant.slug}.com.br`,
    address: tenant.address ?? "Endereço não informado",
    addressNumber: "S/N",
    province: "Centro",
    postalCode: tenant.zipCode ?? "00000000",
    state: tenant.state ?? "BA",
  })

  // 2. Calcular valor da assinatura SaaS
  const plan = tenant.plan
  let subscriptionValue = plan ? Number(plan.priceMonthly) : 0

  if (plan && plan.pricePerStudent && Number(plan.pricePerStudent) > 0) {
    const billableStudents = Math.max(
      0,
      tenant._count.students - Number(plan.freeStudentsLimit)
    )
    subscriptionValue += billableStudents * Number(plan.pricePerStudent)
  }

  // 3. Criar cliente da escola na conta da plataforma
  const platformCustomer = await createOrFindPlatformCustomer({
    name: tenant.name,
    cpfCnpj: tenant.cnpj,
    email: `financeiro@${tenant.slug}.com.br`,
  })

  // 4. Criar assinatura mensal da escola na plataforma
  let platformSubscriptionId: string | undefined
  if (subscriptionValue > 0) {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const nextDueDate = tomorrow.toISOString().split("T")[0]

    const subscription = await createSchoolSubscription({
      customer: platformCustomer.id,
      billingType: "BOLETO",
      value: subscriptionValue,
      nextDueDate,
      cycle: "MONTHLY",
      description: `Assinatura ${plan?.name ?? "EduGestão"} — ${tenant.name}`,
    })
    platformSubscriptionId = subscription.id
  }

  // 5. Persistir tudo no banco
  await db.tenant.update({
    where: { id: tenantId },
    data: {
      asaasAccountId: subaccount.id,
      asaasWalletId: subaccount.walletId,
      asaasApiKey: subaccount.apiKey,
      asaasOnboarded: true,
      platformCustomerId: platformCustomer.id,
    },
  })

  if (platformSubscriptionId) {
    await db.subscription.create({
      data: {
        tenantId,
        planId: tenant.planId!,
        status: "ACTIVE",
        asaasId: platformSubscriptionId,
      },
    })
  }

  revalidatePath("/super-admin/escolas")
  return { success: true, walletId: subaccount.walletId }
}

// ============================================================
// Recalcular assinatura quando alunos mudam
// ============================================================

export async function recalculateSubscription(tenantId: string) {
  const session = await auth()
  if (!session?.user.isSuperAdmin && session?.user.tenantId !== tenantId) {
    throw new Error("Não autorizado")
  }

  const tenant = await db.tenant.findUnique({
    where: { id: tenantId },
    include: {
      plan: true,
      subscriptions: { where: { status: "ACTIVE" }, take: 1 },
      _count: { select: { students: { where: { isActive: true } } } },
    },
  })

  if (!tenant?.plan || !tenant.subscriptions[0]?.asaasId) return

  const plan = tenant.plan
  let newValue = Number(plan.priceMonthly)

  if (Number(plan.pricePerStudent) > 0) {
    const billable = Math.max(0, tenant._count.students - Number(plan.freeStudentsLimit))
    newValue += billable * Number(plan.pricePerStudent)
  }

  await updateSubscriptionValue(tenant.subscriptions[0].asaasId, newValue)

  revalidatePath("/super-admin/escolas")
}
