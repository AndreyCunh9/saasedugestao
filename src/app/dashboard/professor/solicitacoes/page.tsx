import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { ClipboardList } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SubmitButton } from "@/components/ui/submit-button"
import { formatDate } from "@/lib/utils"

const typeLabel: Record<string, string> = {
  INDIVIDUAL: "Relatório Individual",
  COMPORTAMENTAL: "Relatório Comportamental",
}

export default async function SolicitacoesPage() {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  // Solicitações de alunos das turmas deste professor
  const requests = await db.reportRequest.findMany({
    where: {
      tenantId: session.user.tenantId,
      student: {
        classEnrollments: {
          some: {
            isActive: true,
            class: { teachers: { some: { teacherId: session.user.id } } },
          },
        },
      },
    },
    include: {
      student: {
        select: {
          name: true,
          enrollmentCode: true,
          classEnrollments: {
            where: { isActive: true },
            include: { class: { select: { name: true } } },
            take: 1,
          },
        },
      },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 50,
  })

  // Nome de quem solicitou
  const requesterIds = Array.from(new Set(requests.map((r) => r.requestedBy)))
  const requesters = await db.user.findMany({
    where: { id: { in: requesterIds } },
    select: { id: true, name: true },
  })
  const requesterName = new Map(requesters.map((u) => [u.id, u.name]))

  const pendentes = requests.filter((r) => r.status === "PENDENTE")
  const respondidas = requests.filter((r) => r.status !== "PENDENTE")

  async function respondReport(formData: FormData) {
    "use server"
    const sess = await auth()
    if (!sess?.user.tenantId) return

    const id = (formData.get("id") as string) || ""
    const response = ((formData.get("response") as string) || "").trim()
    if (!id || !response) return

    // Garante que a solicitação é de um aluno de turma deste professor, nesta escola
    const request = await db.reportRequest.findFirst({
      where: {
        id,
        tenantId: sess.user.tenantId,
        student: {
          classEnrollments: {
            some: {
              isActive: true,
              class: { teachers: { some: { teacherId: sess.user.id } } },
            },
          },
        },
      },
    })
    if (!request) return

    await db.reportRequest.update({
      where: { id },
      data: {
        response,
        status: "CONCLUIDO",
        respondedBy: sess.user.id,
        respondedAt: new Date(),
      },
    })
    revalidatePath("/dashboard/professor/solicitacoes")
    revalidatePath("/dashboard/responsavel/relatorio")
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Solicitações de Relatório</h1>
        <p className="text-sm text-gray-500">
          Relatórios individuais e comportamentais solicitados pelas famílias
        </p>
      </div>

      {requests.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <ClipboardList className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm text-gray-500">Nenhuma solicitação recebida.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Pendentes */}
          <Card>
            <CardHeader>
              <CardTitle>
                Aguardando resposta {pendentes.length > 0 && `(${pendentes.length})`}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {pendentes.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-500">
                  Nenhuma solicitação pendente. Bom trabalho!
                </p>
              ) : (
                <div className="space-y-4">
                  {pendentes.map((r) => (
                    <div key={r.id} className="rounded-lg border border-gray-100 bg-gray-50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-medium text-gray-900">
                            {r.student.name}
                            <span className="ml-2 text-xs font-normal text-gray-500">
                              {r.student.classEnrollments[0]?.class.name ?? ""}
                            </span>
                          </p>
                          <p className="text-xs text-gray-500">
                            {typeLabel[r.type] ?? r.type} • solicitado por{" "}
                            {requesterName.get(r.requestedBy) ?? "responsável"} em {formatDate(r.createdAt)}
                          </p>
                        </div>
                        <Badge variant="warning">Pendente</Badge>
                      </div>
                      {r.note && (
                        <p className="mt-2 rounded bg-white p-2 text-xs text-gray-600 ring-1 ring-gray-100">
                          Observação da família: {r.note}
                        </p>
                      )}
                      <form action={respondReport} className="mt-3 space-y-2">
                        <input type="hidden" name="id" value={r.id} />
                        <textarea
                          name="response"
                          required
                          rows={4}
                          placeholder={`Escreva o ${typeLabel[r.type]?.toLowerCase() ?? "relatório"} do aluno aqui...`}
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                        <div className="flex justify-end">
                          <SubmitButton variant="success" size="sm" pendingText="Enviando...">
                            Enviar relatório à família
                          </SubmitButton>
                        </div>
                      </form>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Respondidas */}
          {respondidas.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Respondidas</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {respondidas.map((r) => (
                    <div key={r.id} className="rounded-lg border border-gray-100 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-gray-900">
                          {r.student.name}
                          <span className="ml-2 text-xs font-normal text-gray-500">
                            {typeLabel[r.type] ?? r.type}
                          </span>
                        </p>
                        <Badge variant="success">Respondida</Badge>
                      </div>
                      {r.response && (
                        <p className="mt-2 whitespace-pre-line text-xs text-gray-600">{r.response}</p>
                      )}
                      {r.respondedAt && (
                        <p className="mt-1 text-xs text-gray-400">
                          Enviado em {formatDate(r.respondedAt)}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
