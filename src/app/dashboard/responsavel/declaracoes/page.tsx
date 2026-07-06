import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { FileText } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SubmitButton } from "@/components/ui/submit-button"
import { Badge } from "@/components/ui/badge"
import { formatDate } from "@/lib/utils"
import { getResponsibleWithStudents, pickStudent } from "@/lib/responsavel"
import { StudentSelector } from "@/components/responsavel/student-selector"

const DECLARATION_TYPES = [
  { value: "MATRICULA", label: "Declaração de Matrícula" },
  { value: "FREQUENCIA", label: "Declaração de Frequência" },
  { value: "BOLSA_FAMILIA", label: "Declaração Bolsa Família" },
  { value: "HISTORICO_ESCOLAR", label: "Histórico Escolar" },
  { value: "TRANSFERENCIA", label: "Transferência Escolar" },
  { value: "OUTRO", label: "Outro" },
] as const

const statusVariant: Record<string, "warning" | "default" | "success" | "destructive" | "secondary"> = {
  PENDENTE: "warning",
  EM_PROCESSAMENTO: "default",
  CONCLUIDO: "success",
  CANCELADO: "secondary",
  REJEITADO: "destructive",
}

const statusLabel: Record<string, string> = {
  PENDENTE: "Pendente",
  EM_PROCESSAMENTO: "Em processamento",
  CONCLUIDO: "Concluído",
  CANCELADO: "Cancelado",
  REJEITADO: "Rejeitado",
}

export default async function ResponsavelDeclaracoesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  const params = await searchParams
  const studentIdParam = typeof params.studentId === "string" ? params.studentId : undefined

  const responsible = await getResponsibleWithStudents(session.user.id)
  const student = pickStudent(responsible, studentIdParam)

  const declarations = student
    ? await db.declaration.findMany({
        where: { studentId: student.id },
        orderBy: { requestedAt: "desc" },
        take: 20,
      })
    : []

  async function requestDeclaration(formData: FormData) {
    "use server"
    const sess = await auth()
    if (!sess?.user.tenantId) redirect("/login")

    const studentId = formData.get("studentId") as string
    const type = formData.get("type") as string
    const observations = ((formData.get("observations") as string) || "").trim() || null

    const validTypes = DECLARATION_TYPES.map((t) => t.value as string)
    if (!studentId || !validTypes.includes(type)) return

    // Garante que o aluno pertence ao responsável logado e ao tenant da sessão
    const link = await db.responsibleStudent.findFirst({
      where: {
        studentId,
        responsible: { userId: sess.user.id },
        student: { tenantId: sess.user.tenantId },
      },
    })
    if (!link) return

    await db.declaration.create({
      data: {
        tenantId: sess.user.tenantId,
        studentId,
        type: type as any,
        status: "PENDENTE",
        requestedBy: sess.user.id,
        observations,
      },
    })
    revalidatePath("/dashboard/responsavel/declaracoes")
    revalidatePath("/dashboard/admin/declaracoes")
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Declarações</h1>
        <p className="text-sm text-gray-500">
          Solicite documentos escolares — a secretaria processa e disponibiliza
        </p>
      </div>

      {responsible && student && (
        <StudentSelector
          responsible={responsible}
          selectedId={student.id}
          basePath="/dashboard/responsavel/declaracoes"
        />
      )}

      {!student ? (
        <Card>
          <CardContent className="py-16 text-center">
            <FileText className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm text-gray-500">
              Nenhum aluno vinculado ao seu cadastro. Entre em contato com a secretaria.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Nova solicitação — {student.name}</CardTitle>
            </CardHeader>
            <CardContent>
              <form action={requestDeclaration} className="space-y-4">
                <input type="hidden" name="studentId" value={student.id} />

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Tipo de documento <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="type"
                    required
                    className="h-10 w-full max-w-md rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    {DECLARATION_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Observações</label>
                  <textarea
                    name="observations"
                    rows={3}
                    placeholder="Alguma informação adicional? (opcional)"
                    className="w-full max-w-md rounded-lg border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <SubmitButton pendingText="Solicitando...">Solicitar declaração</SubmitButton>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Minhas solicitações</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {declarations.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-500">
                  Nenhuma solicitação realizada até o momento.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b border-gray-100 bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left font-medium text-gray-700">Documento</th>
                        <th className="px-4 py-3 text-left font-medium text-gray-700">Solicitado em</th>
                        <th className="px-4 py-3 text-left font-medium text-gray-700">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {declarations.map((d) => (
                        <tr key={d.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-medium text-gray-900">
                            {DECLARATION_TYPES.find((t) => t.value === d.type)?.label ?? d.type}
                          </td>
                          <td className="px-4 py-3 text-gray-600">{formatDate(d.requestedAt)}</td>
                          <td className="px-4 py-3">
                            <Badge variant={statusVariant[d.status] ?? "secondary"}>
                              {statusLabel[d.status] ?? d.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
