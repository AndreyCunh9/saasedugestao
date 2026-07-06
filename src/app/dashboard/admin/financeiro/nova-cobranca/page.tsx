import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SubmitButton } from "@/components/ui/submit-button"
import { Input } from "@/components/ui/input"
import Link from "next/link"

export default async function NovaCobrancaPage() {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  const students = await db.student.findMany({
    where: { tenantId: session.user.tenantId, isActive: true },
    select: { id: true, name: true, enrollmentCode: true },
    orderBy: { name: "asc" },
  })

  async function createCharge(formData: FormData) {
    "use server"
    const sess = await auth()
    if (!sess?.user.tenantId) return

    const studentId = formData.get("studentId") as string
    const description = formData.get("description") as string
    const amount = parseFloat(formData.get("amount") as string)
    const dueDateStr = formData.get("dueDate") as string
    const type = formData.get("type") as string
    const installments = parseInt(formData.get("installments") as string, 10) || 1

    if (!studentId || !description || isNaN(amount) || !dueDateStr) return

    // Valida que o aluno pertence à escola da sessão
    const student = await db.student.findFirst({
      where: { id: studentId, tenantId: sess.user.tenantId },
      select: { id: true },
    })
    if (!student) return

    // Limita a 1..24 parcelas por segurança
    const total = Math.min(Math.max(installments, 1), 24)

    // Data-base: usa componentes locais para evitar deslocamento de fuso
    const [year, month, day] = dueDateStr.split("-").map(Number)
    const numerar = total > 1

    const charges = Array.from({ length: total }, (_, i) => {
      // Avança i meses preservando o dia; ajusta para o último dia do mês quando necessário
      const targetMonthIndex = month - 1 + i
      const targetYear = year + Math.floor(targetMonthIndex / 12)
      const targetMonth = targetMonthIndex % 12
      const lastDayOfMonth = new Date(targetYear, targetMonth + 1, 0).getDate()
      const targetDay = Math.min(day, lastDayOfMonth)

      return {
        tenantId: sess.user.tenantId!,
        studentId,
        description: numerar ? `${description} (${i + 1}/${total})` : description,
        amount,
        dueDate: new Date(targetYear, targetMonth, targetDay),
        type: type as any,
        status: "PENDENTE" as const,
      }
    })

    await db.financialCharge.createMany({ data: charges })
    redirect("/dashboard/admin/financeiro")
  }

  return (
    <div className="p-6 max-w-xl">
      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/dashboard/admin/financeiro"
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Financeiro
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm font-medium text-gray-900">Nova Cobrança</span>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Nova Cobrança</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createCharge} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Aluno <span className="text-red-500">*</span>
              </label>
              <select
                name="studentId"
                required
                className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">Selecionar aluno...</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {s.enrollmentCode}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Tipo <span className="text-red-500">*</span>
              </label>
              <select
                name="type"
                required
                className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="MENSALIDADE">Mensalidade</option>
                <option value="MATRICULA">Matrícula</option>
                <option value="MATERIAL">Material</option>
                <option value="UNIFORME">Uniforme</option>
                <option value="EVENTO">Evento</option>
                <option value="OUTRO">Outro</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Descrição <span className="text-red-500">*</span>
              </label>
              <Input
                name="description"
                required
                placeholder="Ex: Mensalidade Julho 2025"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Valor (R$) <span className="text-red-500">*</span>
                </label>
                <Input
                  name="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="0,00"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  1º Vencimento <span className="text-red-500">*</span>
                </label>
                <Input
                  name="dueDate"
                  type="date"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Repetir mensalmente
              </label>
              <select
                name="installments"
                defaultValue="1"
                className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="1">Cobrança única (1x)</option>
                <option value="2">2x — parcelas mensais</option>
                <option value="3">3x — parcelas mensais</option>
                <option value="4">4x — parcelas mensais</option>
                <option value="6">6x — semestre</option>
                <option value="10">10x — ano letivo (10 meses)</option>
                <option value="11">11x — ano letivo (11 meses)</option>
                <option value="12">12x — ano completo</option>
              </select>
              <p className="mt-1.5 text-xs text-gray-500">
                Ao escolher mais de uma parcela, o sistema cria uma cobrança para cada mês, a partir
                do 1º vencimento, com o mesmo valor e dia. A descrição recebe a numeração (ex.: 1/12).
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Link href="/dashboard/admin/financeiro">
                <Button type="button" variant="outline">Cancelar</Button>
              </Link>
              <SubmitButton pendingText="Gerando...">Gerar cobrança(s)</SubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
