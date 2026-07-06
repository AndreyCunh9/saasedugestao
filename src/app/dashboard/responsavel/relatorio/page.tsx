import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { ClipboardList, UserCheck, Star, CalendarX } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SubmitButton } from "@/components/ui/submit-button"
import { formatDate } from "@/lib/utils"
import { getResponsibleWithStudents, pickStudent } from "@/lib/responsavel"
import { StudentSelector } from "@/components/responsavel/student-selector"

export default async function RelatorioPage({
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
  const activeClass = student?.classEnrollments[0]?.class

  const [attendances, grades] = student
    ? await Promise.all([
        db.attendance.findMany({
          where: { studentId: student.id },
          orderBy: { date: "desc" },
        }),
        db.grade.findMany({
          where: { studentId: student.id },
        }),
      ])
    : [[], []]

  const total = attendances.length
  const presents = attendances.filter((a) => a.status === "PRESENTE").length
  const lates = attendances.filter((a) => a.status === "ATRASADO").length
  const absences = attendances.filter((a) => a.status === "AUSENTE").length
  const justified = attendances.filter((a) => a.status === "JUSTIFICADO").length
  const presenceRate = total > 0 ? Math.round(((presents + lates) / total) * 100) : null

  const subjects = new Map<string, number[]>()
  for (const g of grades) {
    const list = subjects.get(g.subject) ?? []
    list.push(Number(g.value))
    subjects.set(g.subject, list)
  }
  const subjectAverages = Array.from(subjects.entries())
    .map(([subject, values]) => ({
      subject,
      average: values.reduce((a, b) => a + b, 0) / values.length,
    }))
    .sort((a, b) => a.subject.localeCompare(b.subject))
  const overallAverage =
    subjectAverages.length > 0
      ? subjectAverages.reduce((sum, s) => sum + s.average, 0) / subjectAverages.length
      : null

  const recentAbsences = attendances
    .filter((a) => a.status === "AUSENTE" || a.status === "JUSTIFICADO")
    .slice(0, 5)

  const formatGrade = (n: number) => n.toFixed(1).replace(".", ",")

  // Solicitações de relatório deste aluno feitas por este responsável
  const myRequests = student
    ? await db.reportRequest.findMany({
        where: { studentId: student.id, requestedBy: session.user.id },
        orderBy: { createdAt: "desc" },
        take: 10,
      })
    : []

  async function requestReport(formData: FormData) {
    "use server"
    const sess = await auth()
    if (!sess?.user.tenantId) return

    const studentId = (formData.get("studentId") as string) || ""
    const type = formData.get("type") as string
    const note = ((formData.get("note") as string) || "").trim() || null
    if (!studentId || !["INDIVIDUAL", "COMPORTAMENTAL"].includes(type)) return

    // Garante que o aluno pertence ao responsável logado e ao tenant da sessão
    const link = await db.responsibleStudent.findFirst({
      where: {
        studentId,
        responsible: { userId: sess.user.id },
        student: { tenantId: sess.user.tenantId },
      },
    })
    if (!link) return

    // Evita duplicar solicitação pendente do mesmo tipo
    const jaPendente = await db.reportRequest.findFirst({
      where: { studentId, requestedBy: sess.user.id, type: type as any, status: "PENDENTE" },
    })
    if (jaPendente) return

    await db.reportRequest.create({
      data: {
        tenantId: sess.user.tenantId,
        studentId,
        type: type as any,
        note,
        requestedBy: sess.user.id,
        status: "PENDENTE",
      },
    })
    revalidatePath("/dashboard/responsavel/relatorio")
    revalidatePath("/dashboard/professor/solicitacoes")
  }

  const reportTypeLabel: Record<string, string> = {
    INDIVIDUAL: "Relatório Individual",
    COMPORTAMENTAL: "Relatório Comportamental",
  }
  const reportStatusVariant: Record<string, "warning" | "success" | "secondary" | "destructive"> = {
    PENDENTE: "warning",
    CONCLUIDO: "success",
    CANCELADO: "secondary",
    REJEITADO: "destructive",
  }
  const reportStatusLabel: Record<string, string> = {
    PENDENTE: "Aguardando professor",
    EM_PROCESSAMENTO: "Em elaboração",
    CONCLUIDO: "Respondido",
    CANCELADO: "Cancelado",
    REJEITADO: "Rejeitado",
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Relatório Individual do Aluno</h1>
        <p className="text-sm text-gray-500">
          {student
            ? `${student.name}${activeClass ? ` — ${activeClass.name}` : ""}`
            : "Acompanhe o desenvolvimento do aluno"}
        </p>
      </div>

      {responsible && student && (
        <StudentSelector
          responsible={responsible}
          selectedId={student.id}
          basePath="/dashboard/responsavel/relatorio"
        />
      )}

      {!student ? (
        <Card>
          <CardContent className="py-16 text-center">
            <ClipboardList className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm text-gray-500">
              Nenhum aluno vinculado ao seu cadastro. Entre em contato com a secretaria.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Indicadores */}
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="flex items-center gap-4 p-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-100">
                  <UserCheck className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">
                    {presenceRate !== null ? `${presenceRate}%` : "—"}
                  </p>
                  <p className="text-sm text-gray-500">Frequência</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-4 p-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-yellow-100">
                  <Star className="h-5 w-5 text-yellow-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">
                    {overallAverage !== null ? formatGrade(overallAverage) : "—"}
                  </p>
                  <p className="text-sm text-gray-500">Média geral</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-4 p-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-100">
                  <CalendarX className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{absences + justified}</p>
                  <p className="text-sm text-gray-500">Faltas registradas</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Desempenho por disciplina */}
          <Card>
            <CardHeader>
              <CardTitle>Desempenho por disciplina</CardTitle>
            </CardHeader>
            <CardContent>
              {subjectAverages.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-500">Nenhuma nota lançada até o momento.</p>
              ) : (
                <div className="space-y-3">
                  {subjectAverages.map((s) => (
                    <div key={s.subject} className="flex items-center gap-4">
                      <span className="w-36 flex-shrink-0 truncate text-sm font-medium text-gray-700">
                        {s.subject}
                      </span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-gray-100">
                        <div
                          className={`h-full rounded-full ${s.average >= 6 ? "bg-green-500" : "bg-red-500"}`}
                          style={{ width: `${Math.min(100, (s.average / 10) * 100)}%` }}
                        />
                      </div>
                      <span className="w-10 text-right text-sm font-semibold text-gray-900">
                        {formatGrade(s.average)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Resumo de frequência */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Resumo de frequência</CardTitle>
              </CardHeader>
              <CardContent>
                {total === 0 ? (
                  <p className="py-6 text-center text-sm text-gray-500">
                    Nenhum registro de chamada até o momento.
                  </p>
                ) : (
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Dias letivos registrados</span>
                      <span className="font-semibold text-gray-900">{total}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Presenças</span>
                      <span className="font-semibold text-green-600">{presents}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Atrasos</span>
                      <span className="font-semibold text-yellow-600">{lates}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Faltas</span>
                      <span className="font-semibold text-red-600">{absences}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Faltas justificadas</span>
                      <span className="font-semibold text-gray-900">{justified}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Últimas ausências</CardTitle>
              </CardHeader>
              <CardContent>
                {recentAbsences.length === 0 ? (
                  <p className="py-6 text-center text-sm text-gray-500">Nenhuma ausência registrada.</p>
                ) : (
                  <div className="space-y-2">
                    {recentAbsences.map((a) => (
                      <div key={a.id} className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">{formatDate(a.date)}</span>
                        <Badge variant={a.status === "JUSTIFICADO" ? "secondary" : "destructive"}>
                          {a.status === "JUSTIFICADO" ? "Justificada" : "Falta"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Solicitar relatório ao professor */}
          <Card>
            <CardHeader>
              <CardTitle>Solicitar relatório ao professor</CardTitle>
              <p className="text-xs text-gray-400">
                A solicitação é enviada ao professor da turma, que elabora e devolve o relatório aqui.
              </p>
            </CardHeader>
            <CardContent>
              <form action={requestReport} className="flex flex-wrap items-end gap-3">
                <input type="hidden" name="studentId" value={student.id} />
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Tipo</label>
                  <select
                    name="type"
                    className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="INDIVIDUAL">Relatório Individual</option>
                    <option value="COMPORTAMENTAL">Relatório Comportamental</option>
                  </select>
                </div>
                <div className="min-w-[220px] flex-1">
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Observação</label>
                  <input
                    type="text"
                    name="note"
                    placeholder="Alguma informação para o professor? (opcional)"
                    className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <SubmitButton pendingText="Solicitando...">Solicitar</SubmitButton>
              </form>

              {myRequests.length > 0 && (
                <div className="mt-5 space-y-3 border-t border-gray-100 pt-4">
                  {myRequests.map((r) => (
                    <div key={r.id} className="rounded-lg border border-gray-100 bg-gray-50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-gray-900">
                          {reportTypeLabel[r.type] ?? r.type}
                          <span className="ml-2 text-xs font-normal text-gray-400">
                            {formatDate(r.createdAt)}
                          </span>
                        </p>
                        <Badge variant={reportStatusVariant[r.status] ?? "secondary"}>
                          {reportStatusLabel[r.status] ?? r.status}
                        </Badge>
                      </div>
                      {r.response && (
                        <div className="mt-2 rounded-lg bg-white p-3 ring-1 ring-gray-100">
                          <p className="text-xs font-semibold text-gray-500">Resposta do professor</p>
                          <p className="mt-1 whitespace-pre-line text-sm text-gray-700">{r.response}</p>
                          {r.respondedAt && (
                            <p className="mt-1 text-xs text-gray-400">
                              Enviado em {formatDate(r.respondedAt)}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
