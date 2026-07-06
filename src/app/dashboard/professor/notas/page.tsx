import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { Star } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SubmitButton } from "@/components/ui/submit-button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { formatDate } from "@/lib/utils"

const GRADE_TYPES = [
  { value: "PROVA", label: "Prova" },
  { value: "TRABALHO", label: "Trabalho" },
  { value: "PARTICIPACAO", label: "Participação" },
  { value: "RECUPERACAO", label: "Recuperação" },
  { value: "FINAL", label: "Final" },
] as const

export default async function NotasPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  const params = await searchParams

  const teacherClasses = await db.teacherClass.findMany({
    where: { teacherId: session.user.id, class: { isActive: true } },
    include: { class: true },
  })

  const periods = await db.period.findMany({
    where: { tenantId: session.user.tenantId, isActive: true },
    orderBy: { startDate: "asc" },
  })

  const classIdParam = typeof params.classId === "string" ? params.classId : teacherClasses[0]?.classId
  const selectedClass = teacherClasses.find((tc) => tc.classId === classIdParam)?.class

  const now = new Date()
  const currentPeriod =
    periods.find((p) => p.startDate <= now && p.endDate >= now) ?? periods[0]
  const periodIdParam = typeof params.periodId === "string" ? params.periodId : currentPeriod?.id
  const selectedPeriod = periods.find((p) => p.id === periodIdParam) ?? currentPeriod

  const students = selectedClass
    ? await db.classStudent.findMany({
        where: { classId: selectedClass.id, isActive: true, student: { isActive: true } },
        include: { student: { select: { id: true, name: true, enrollmentCode: true } } },
        orderBy: { student: { name: "asc" } },
      })
    : []

  const recentGrades =
    selectedClass && selectedPeriod
      ? await db.grade.findMany({
          where: { classId: selectedClass.id, periodId: selectedPeriod.id },
          include: { student: { select: { name: true } } },
          orderBy: { date: "desc" },
          take: 15,
        })
      : []

  async function saveGrades(formData: FormData) {
    "use server"
    const sess = await auth()
    if (!sess?.user.tenantId) redirect("/login")

    const classId = formData.get("classId") as string
    const periodId = formData.get("periodId") as string
    const subject = ((formData.get("subject") as string) || "").trim()
    const type = formData.get("type") as string
    const description = ((formData.get("description") as string) || "").trim() || null
    if (!classId || !periodId || !subject) return

    // Garante que a turma pertence ao professor e o período ao tenant
    const link = await db.teacherClass.findFirst({
      where: { classId, teacherId: sess.user.id },
    })
    const period = await db.period.findFirst({
      where: { id: periodId, tenantId: sess.user.tenantId },
    })
    if (!link || !period) return

    const validTypes = ["PROVA", "TRABALHO", "PARTICIPACAO", "RECUPERACAO", "FINAL"]
    const gradeType = validTypes.includes(type) ? type : "PROVA"

    const enrolled = await db.classStudent.findMany({
      where: { classId, isActive: true },
      select: { studentId: true },
    })
    const enrolledIds = new Set(enrolled.map((e) => e.studentId))

    for (const [key, value] of formData.entries()) {
      if (!key.startsWith("grade-")) continue
      const studentId = key.replace("grade-", "")
      const raw = String(value).replace(",", ".").trim()
      if (!raw || !enrolledIds.has(studentId)) continue

      const parsed = Number(raw)
      if (Number.isNaN(parsed) || parsed < 0 || parsed > 10) continue

      await db.grade.create({
        data: {
          studentId,
          classId,
          periodId,
          subject,
          value: parsed,
          type: gradeType as any,
          description,
          teacherId: sess.user.id,
        },
      })
    }
    revalidatePath("/dashboard/professor/notas")
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Lançar Notas</h1>
        <p className="text-sm text-gray-500">Registre as avaliações dos alunos por período</p>
      </div>

      {/* Seletor de turma e período */}
      <form method="GET" className="flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Turma</label>
          <select
            name="classId"
            defaultValue={selectedClass?.id}
            className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {teacherClasses.map((tc) => (
              <option key={tc.classId} value={tc.classId}>
                {tc.class.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Período</label>
          <select
            name="periodId"
            defaultValue={selectedPeriod?.id}
            className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {periods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="outline">Carregar</Button>
      </form>

      {teacherClasses.length === 0 || periods.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Star className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm text-gray-500">
              {teacherClasses.length === 0
                ? "Nenhuma turma atribuída a você."
                : "Nenhum período letivo cadastrado. Solicite à secretaria o cadastro dos períodos."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>
                {selectedClass?.name} — {selectedPeriod?.name}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {students.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-500">Nenhum aluno matriculado nesta turma.</p>
              ) : (
                <form action={saveGrades} className="space-y-4">
                  <input type="hidden" name="classId" value={selectedClass?.id} />
                  <input type="hidden" name="periodId" value={selectedPeriod?.id} />

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Disciplina <span className="text-red-500">*</span>
                      </label>
                      <Input name="subject" required placeholder="Ex.: Português" />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">Tipo de avaliação</label>
                      <select
                        name="type"
                        className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      >
                        {GRADE_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">Descrição</label>
                      <Input name="description" placeholder="Ex.: Avaliação bimestral (opcional)" />
                    </div>
                  </div>

                  <div className="divide-y divide-gray-100">
                    {students.map((cs) => (
                      <div key={cs.studentId} className="flex items-center justify-between gap-3 py-3">
                        <div>
                          <p className="font-medium text-gray-900">{cs.student.name}</p>
                          <p className="text-xs text-gray-500">{cs.student.enrollmentCode}</p>
                        </div>
                        <input
                          type="text"
                          inputMode="decimal"
                          name={`grade-${cs.studentId}`}
                          placeholder="0 a 10"
                          className="h-10 w-24 rounded-lg border border-gray-300 px-3 text-center text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                    ))}
                  </div>

                  <p className="text-xs text-gray-400">
                    Deixe em branco os alunos sem nota nesta avaliação.
                  </p>

                  <div className="flex justify-end pt-2">
                    <SubmitButton variant="success" pendingText="Lançando...">Lançar notas</SubmitButton>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>

          {/* Últimos lançamentos */}
          <Card>
            <CardHeader>
              <CardTitle>Últimos lançamentos — {selectedPeriod?.name}</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {recentGrades.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-500">Nenhuma nota lançada neste período.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b border-gray-100 bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left font-medium text-gray-700">Aluno</th>
                        <th className="px-4 py-3 text-left font-medium text-gray-700">Disciplina</th>
                        <th className="px-4 py-3 text-left font-medium text-gray-700">Tipo</th>
                        <th className="px-4 py-3 text-left font-medium text-gray-700">Nota</th>
                        <th className="px-4 py-3 text-left font-medium text-gray-700">Data</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {recentGrades.map((g) => (
                        <tr key={g.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-medium text-gray-900">{g.student.name}</td>
                          <td className="px-4 py-3 text-gray-600">{g.subject}</td>
                          <td className="px-4 py-3">
                            <Badge variant="secondary">
                              {GRADE_TYPES.find((t) => t.value === g.type)?.label ?? g.type}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 font-semibold text-gray-900">
                            {Number(g.value).toFixed(1).replace(".", ",")}
                          </td>
                          <td className="px-4 py-3 text-gray-600">{formatDate(g.date)}</td>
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
