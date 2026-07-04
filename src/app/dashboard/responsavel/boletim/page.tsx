import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { BarChart2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { getResponsibleWithStudents, pickStudent } from "@/lib/responsavel"
import { StudentSelector } from "@/components/responsavel/student-selector"

const MIN_PASSING = 6.0

export default async function BoletimPage({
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

  const periods = await db.period.findMany({
    where: { tenantId: session.user.tenantId },
    orderBy: { startDate: "asc" },
  })

  const grades = student
    ? await db.grade.findMany({
        where: { studentId: student.id },
        orderBy: { date: "asc" },
      })
    : []

  // Médias por período > disciplina
  const byPeriod = periods.map((period) => {
    const periodGrades = grades.filter((g) => g.periodId === period.id)
    const subjects = new Map<string, number[]>()
    for (const g of periodGrades) {
      const list = subjects.get(g.subject) ?? []
      list.push(Number(g.value))
      subjects.set(g.subject, list)
    }
    const rows = Array.from(subjects.entries()).map(([subject, values]) => ({
      subject,
      count: values.length,
      average: values.reduce((a, b) => a + b, 0) / values.length,
    }))
    rows.sort((a, b) => a.subject.localeCompare(b.subject))
    return { period, rows }
  })

  const formatGrade = (n: number) => n.toFixed(1).replace(".", ",")

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Boletim Escolar</h1>
        <p className="text-sm text-gray-500">
          {student ? `Desempenho de ${student.name}` : "Acompanhe o desempenho do aluno"}
        </p>
      </div>

      {responsible && student && (
        <StudentSelector
          responsible={responsible}
          selectedId={student.id}
          basePath="/dashboard/responsavel/boletim"
        />
      )}

      {!student ? (
        <Card>
          <CardContent className="py-16 text-center">
            <BarChart2 className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm text-gray-500">
              Nenhum aluno vinculado ao seu cadastro. Entre em contato com a secretaria.
            </p>
          </CardContent>
        </Card>
      ) : grades.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <BarChart2 className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm text-gray-500">Nenhuma nota lançada até o momento.</p>
          </CardContent>
        </Card>
      ) : (
        byPeriod
          .filter(({ rows }) => rows.length > 0)
          .map(({ period, rows }) => (
            <Card key={period.id}>
              <CardHeader>
                <CardTitle>{period.name}</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b border-gray-100 bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left font-medium text-gray-700">Disciplina</th>
                        <th className="px-4 py-3 text-center font-medium text-gray-700">Avaliações</th>
                        <th className="px-4 py-3 text-center font-medium text-gray-700">Média</th>
                        <th className="px-4 py-3 text-center font-medium text-gray-700">Situação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {rows.map((row) => (
                        <tr key={row.subject} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-medium text-gray-900">{row.subject}</td>
                          <td className="px-4 py-3 text-center text-gray-600">{row.count}</td>
                          <td className="px-4 py-3 text-center font-semibold text-gray-900">
                            {formatGrade(row.average)}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <Badge variant={row.average >= MIN_PASSING ? "success" : "destructive"}>
                              {row.average >= MIN_PASSING ? "Aprovado" : "Em recuperação"}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          ))
      )}
    </div>
  )
}
