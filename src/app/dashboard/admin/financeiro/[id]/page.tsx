import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect, notFound } from "next/navigation"
import { revalidatePath } from "next/cache"
import { ArrowLeft, ExternalLink } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SubmitButton } from "@/components/ui/submit-button"
import { formatCurrency, formatDate, effectiveChargeStatus } from "@/lib/utils"
import Link from "next/link"

const statusVariant: Record<string, "warning" | "success" | "destructive" | "secondary" | "default"> = {
  PENDENTE: "warning",
  PAGO: "success",
  VENCIDO: "destructive",
  CANCELADO: "secondary",
  ESTORNADO: "secondary",
  PARCIALMENTE_PAGO: "default",
}

const statusLabel: Record<string, string> = {
  PENDENTE: "Pendente",
  PAGO: "Pago",
  VENCIDO: "Vencido",
  CANCELADO: "Cancelado",
  ESTORNADO: "Estornado",
  PARCIALMENTE_PAGO: "Parcialmente Pago",
}

export default async function ChargeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  const { id } = await params

  const charge = await db.financialCharge.findFirst({
    where: { id, tenantId: session.user.tenantId },
    include: {
      student: { select: { id: true, name: true, enrollmentCode: true } },
    },
  })

  if (!charge) notFound()

  async function markAsPaid(formData: FormData) {
    "use server"
    const sess = await auth()
    if (!sess?.user.tenantId) return

    await db.financialCharge.update({
      where: { id, tenantId: sess.user.tenantId },
      data: {
        status: "PAGO",
        paidAt: new Date(),
        paidAmount: charge!.amount,
      },
    })
    revalidatePath(`/dashboard/admin/financeiro/${id}`)
  }

  async function cancelCharge(formData: FormData) {
    "use server"
    const sess = await auth()
    if (!sess?.user.tenantId) return

    await db.financialCharge.update({
      where: { id, tenantId: sess.user.tenantId },
      data: { status: "CANCELADO" },
    })
    redirect("/dashboard/admin/financeiro")
  }

  return (
    <div className="p-6 max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard/admin/financeiro"
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Financeiro
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm font-medium text-gray-900">Detalhes da Cobrança</span>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between">
          <CardTitle>{charge.description}</CardTitle>
          {(() => {
            const eff = effectiveChargeStatus(charge.status, charge.dueDate)
            return (
              <Badge variant={statusVariant[eff] ?? "secondary"}>
                {statusLabel[eff] ?? eff}
              </Badge>
            )
          })()}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 text-sm">
            <Row label="Aluno" value={`${charge.student.name} (${charge.student.enrollmentCode})`} />
            <Row label="Valor" value={formatCurrency(charge.amount)} />
            <Row label="Vencimento" value={formatDate(charge.dueDate)} />
            <Row label="Tipo" value={charge.type} />
            {charge.paidAt && <Row label="Pago em" value={formatDate(charge.paidAt)} />}
            {charge.paidAmount && (
              <Row label="Valor pago" value={formatCurrency(charge.paidAmount)} />
            )}
          </div>

          {(charge.boletoUrl || charge.pixCode || charge.asaasPaymentLink) && (
            <div className="rounded-lg border border-gray-100 bg-gray-50 p-4 space-y-2">
              <p className="text-sm font-medium text-gray-700">Links de pagamento</p>
              {charge.asaasPaymentLink && (
                <a
                  href={charge.asaasPaymentLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-sm text-blue-600 hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Link de pagamento
                </a>
              )}
              {charge.boletoUrl && (
                <a
                  href={charge.boletoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-sm text-blue-600 hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Boleto bancário
                </a>
              )}
              {charge.pixCode && (
                <div>
                  <p className="text-xs text-gray-500">Código PIX:</p>
                  <code className="text-xs bg-white rounded border border-gray-200 px-2 py-1 block mt-1 break-all">
                    {charge.pixCode}
                  </code>
                </div>
              )}
            </div>
          )}

          {(charge.status === "PENDENTE" || charge.status === "VENCIDO") && (
            <div className="flex gap-3 pt-2">
              <form action={markAsPaid}>
                <SubmitButton variant="default" pendingText="Registrando...">
                  Registrar como pago
                </SubmitButton>
              </form>
              <form action={cancelCharge}>
                <SubmitButton variant="outline" className="text-red-600 hover:text-red-700" pendingText="Cancelando...">
                  Cancelar cobrança
                </SubmitButton>
              </form>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-center">
        <Link href={`/dashboard/admin/alunos/${charge.student.id}`}>
          <Button variant="ghost" className="text-sm text-gray-500">
            Ver perfil completo do aluno →
          </Button>
        </Link>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-900">{value}</span>
    </div>
  )
}
