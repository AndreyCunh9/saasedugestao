import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { FileText } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatDate } from "@/lib/utils"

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

const typeLabel: Record<string, string> = {
  MATRICULA: "Declaração de Matrícula",
  FREQUENCIA: "Declaração de Frequência",
  TRANSFERENCIA: "Transferência Escolar",
  BOLSA_FAMILIA: "Declaração Bolsa Família",
  HISTORICO_ESCOLAR: "Histórico Escolar",
  OUTRO: "Outro",
}

export default async function DeclaracoesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  const params = await searchParams
  const statusFilter = typeof params.status === "string" ? params.status : undefined

  const declarations = await db.declaration.findMany({
    where: {
      tenantId: session.user.tenantId,
      ...(statusFilter ? { status: statusFilter as any } : {}),
    },
    include: {
      student: { select: { name: true, enrollmentCode: true } },
    },
    orderBy: { requestedAt: "desc" },
    take: 50,
  })

  async function processDeclaration(formData: FormData) {
    "use server"
    const session = await auth()
    if (!session?.user.tenantId) redirect("/login")
    const allowedRoles = ["ADMIN_ESCOLA", "DIRETOR", "COORDENADOR", "SECRETARIA"]
    if (!session.user.role || !allowedRoles.includes(session.user.role)) return

    const id = formData.get("id") as string
    const action = formData.get("action") as string
    if (!id || !action) return

    const status = action === "approve" ? "CONCLUIDO" : "REJEITADO"
    await db.declaration.updateMany({
      where: { id, tenantId: session.user.tenantId },
      data: {
        status: status as any,
        processedAt: new Date(),
        processedBy: session.user.id,
      },
    })
    revalidatePath("/dashboard/admin/declaracoes")
  }

  const filters = ["todos", "PENDENTE", "EM_PROCESSAMENTO", "CONCLUIDO", "REJEITADO"]

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Declarações</h1>
        <p className="text-sm text-gray-500">Solicitações de documentos escolares</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {filters.map((s) => (
          <a
            key={s}
            href={s === "todos" ? "/dashboard/admin/declaracoes" : `/dashboard/admin/declaracoes?status=${s}`}
            className={`inline-flex cursor-pointer items-center rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              (s === "todos" && !statusFilter) || s === statusFilter
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {s === "todos" ? "Todos" : statusLabel[s]}
          </a>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          {declarations.length === 0 ? (
            <div className="py-16 text-center">
              <FileText className="mx-auto h-10 w-10 text-gray-300" />
              <p className="mt-3 text-sm text-gray-500">Nenhuma declaração encontrada.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-100 bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Aluno</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Tipo</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Solicitado em</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Status</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {declarations.map((d) => (
                    <tr key={d.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{d.student.name}</p>
                        <p className="text-xs text-gray-500">{d.student.enrollmentCode}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {typeLabel[d.type] ?? d.type}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {formatDate(d.requestedAt)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={statusVariant[d.status] ?? "secondary"}>
                          {statusLabel[d.status] ?? d.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        {d.status === "PENDENTE" && (
                          <div className="flex gap-2">
                            <form action={processDeclaration}>
                              <input type="hidden" name="id" value={d.id} />
                              <input type="hidden" name="action" value="approve" />
                              <button
                                type="submit"
                                className="rounded bg-green-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-green-700"
                              >
                                Concluir
                              </button>
                            </form>
                            <form action={processDeclaration}>
                              <input type="hidden" name="id" value={d.id} />
                              <input type="hidden" name="action" value="reject" />
                              <button
                                type="submit"
                                className="rounded bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100"
                              >
                                Rejeitar
                              </button>
                            </form>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
