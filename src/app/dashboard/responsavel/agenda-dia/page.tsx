import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { Calendar } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { getResponsibleWithStudents, pickStudent } from "@/lib/responsavel"
import { StudentSelector } from "@/components/responsavel/student-selector"

function todayISO() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, "0")
  const d = String(now.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

export default async function AgendaDiaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const session = await auth()
  if (!session) redirect("/login")

  const params = await searchParams
  const dateParam = typeof params.date === "string" ? params.date : todayISO()
  const studentIdParam = typeof params.studentId === "string" ? params.studentId : undefined

  const responsible = await getResponsibleWithStudents(session.user.id)
  const student = pickStudent(responsible, studentIdParam)
  const activeClass = student?.classEnrollments[0]?.class

  const agendas = activeClass
    ? await db.dailyAgenda.findMany({
        where: { classId: activeClass.id, date: new Date(dateParam) },
        include: { teacher: { select: { name: true } } },
        orderBy: { subject: "asc" },
      })
    : []

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Agenda do Dia</h1>
        <p className="text-sm text-gray-500">
          {student ? `Atividades de ${student.name}` : "Acompanhe as atividades diárias"}
        </p>
      </div>

      {responsible && student && (
        <StudentSelector
          responsible={responsible}
          selectedId={student.id}
          basePath="/dashboard/responsavel/agenda-dia"
        />
      )}

      <form method="GET" className="flex items-end gap-3">
        {student && <input type="hidden" name="studentId" value={student.id} />}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Data</label>
          <input
            type="date"
            name="date"
            defaultValue={dateParam}
            className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <Button type="submit" variant="outline">Ver agenda</Button>
      </form>

      {!student ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Calendar className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm text-gray-500">
              Nenhum aluno vinculado ao seu cadastro. Entre em contato com a secretaria.
            </p>
          </CardContent>
        </Card>
      ) : agendas.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Calendar className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm text-gray-500">
              Nenhuma agenda registrada para {new Date(`${dateParam}T12:00:00`).toLocaleDateString("pt-BR")}.
            </p>
          </CardContent>
        </Card>
      ) : (
        agendas.map((agenda) => (
          <Card key={agenda.id}>
            <CardHeader>
              <CardTitle>
                {agenda.subject ?? "Geral"} — {activeClass?.name}
              </CardTitle>
              <p className="text-xs text-gray-400">Prof. {agenda.teacher.name}</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl bg-blue-50 p-4">
                  <h3 className="mb-3 text-sm font-semibold text-blue-800">
                    Atividades realizadas em sala
                  </h3>
                  {agenda.activitiesDone.length === 0 ? (
                    <p className="text-sm text-blue-700">Nenhuma atividade registrada.</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {agenda.activitiesDone.map((a, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-blue-700">
                          <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-blue-500" />
                          {a}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="rounded-xl bg-yellow-50 p-4">
                  <h3 className="mb-3 text-sm font-semibold text-yellow-800">
                    Atividades para casa
                  </h3>
                  {agenda.activitiesHome.length === 0 ? (
                    <p className="text-sm text-yellow-700">Nenhuma atividade para casa.</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {agenda.activitiesHome.map((a, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-yellow-700">
                          <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-yellow-500" />
                          {a}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
              {agenda.observations && (
                <div className="rounded-xl bg-gray-50 p-4">
                  <h3 className="mb-1 text-sm font-semibold text-gray-700">Observações</h3>
                  <p className="text-sm text-gray-600">{agenda.observations}</p>
                </div>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )
}
