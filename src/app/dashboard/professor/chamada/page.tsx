import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import Link from "next/link"
import { UserCheck } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

const STATUS_OPTIONS = [
  { value: "PRESENTE", label: "Presente" },
  { value: "AUSENTE", label: "Ausente" },
  { value: "ATRASADO", label: "Atrasado" },
  { value: "JUSTIFICADO", label: "Justificado" },
] as const

function todayISO() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, "0")
  const d = String(now.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

export default async function ChamadaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const session = await auth()
  if (!session) redirect("/login")

  const params = await searchParams
  const dateParam = typeof params.date === "string" ? params.date : todayISO()

  const teacherClasses = await db.teacherClass.findMany({
    where: { teacherId: session.user.id, class: { isActive: true } },
    include: { class: true },
  })

  const classIdParam = typeof params.classId === "string" ? params.classId : teacherClasses[0]?.classId
  const selectedClass = teacherClasses.find((tc) => tc.classId === classIdParam)?.class

  const students = selectedClass
    ? await db.classStudent.findMany({
        where: { classId: selectedClass.id, isActive: true, student: { isActive: true } },
        include: { student: { select: { id: true, name: true, enrollmentCode: true } } },
        orderBy: { student: { name: "asc" } },
      })
    : []

  const attendanceDate = new Date(dateParam)

  const existing = selectedClass
    ? await db.attendance.findMany({
        where: { classId: selectedClass.id, date: attendanceDate },
      })
    : []
  const existingByStudent = new Map(existing.map((a) => [a.studentId, a.status]))

  async function saveAttendance(formData: FormData) {
    "use server"
    const sess = await auth()
    if (!sess) redirect("/login")

    const classId = formData.get("classId") as string
    const dateStr = formData.get("date") as string
    if (!classId || !dateStr) return

    // Garante que a turma pertence ao professor logado
    const link = await db.teacherClass.findFirst({
      where: { classId, teacherId: sess.user.id },
    })
    if (!link) return

    const date = new Date(dateStr)
    const validStatus = ["PRESENTE", "AUSENTE", "ATRASADO", "JUSTIFICADO"]

    const enrolled = await db.classStudent.findMany({
      where: { classId, isActive: true },
      select: { studentId: true },
    })
    const enrolledIds = new Set(enrolled.map((e) => e.studentId))

    for (const [key, value] of formData.entries()) {
      if (!key.startsWith("status-")) continue
      const studentId = key.replace("status-", "")
      const status = value as string
      if (!enrolledIds.has(studentId) || !validStatus.includes(status)) continue

      await db.attendance.upsert({
        where: { studentId_classId_date: { studentId, classId, date } },
        update: { status: status as any, teacherId: sess.user.id },
        create: { studentId, classId, date, status: status as any, teacherId: sess.user.id },
      })
    }
    revalidatePath("/dashboard/professor/chamada")
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Chamada</h1>
        <p className="text-sm text-gray-500">Registre a frequência dos alunos</p>
      </div>

      {/* Seletor de turma e data */}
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
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Data</label>
          <input
            type="date"
            name="date"
            defaultValue={dateParam}
            className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <Button type="submit" variant="outline">Carregar</Button>
      </form>

      {teacherClasses.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <UserCheck className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm text-gray-500">Nenhuma turma atribuída a você.</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>
              {selectedClass?.name} — {new Date(`${dateParam}T12:00:00`).toLocaleDateString("pt-BR")}
            </CardTitle>
            {existing.length > 0 && <Badge variant="success">Chamada já registrada</Badge>}
          </CardHeader>
          <CardContent>
            {students.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-500">Nenhum aluno matriculado nesta turma.</p>
            ) : (
              <form action={saveAttendance} className="space-y-4">
                <input type="hidden" name="classId" value={selectedClass?.id} />
                <input type="hidden" name="date" value={dateParam} />

                <div className="divide-y divide-gray-100">
                  {students.map((cs) => (
                    <div key={cs.studentId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <p className="font-medium text-gray-900">{cs.student.name}</p>
                        <p className="text-xs text-gray-500">{cs.student.enrollmentCode}</p>
                      </div>
                      <div className="flex gap-4">
                        {STATUS_OPTIONS.map((opt) => (
                          <label key={opt.value} className="flex cursor-pointer items-center gap-1.5 text-sm text-gray-700">
                            <input
                              type="radio"
                              name={`status-${cs.studentId}`}
                              value={opt.value}
                              defaultChecked={(existingByStudent.get(cs.studentId) ?? "PRESENTE") === opt.value}
                              className="h-4 w-4 border-gray-300"
                            />
                            {opt.label}
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <Link href="/dashboard/professor">
                    <Button type="button" variant="outline">Cancelar</Button>
                  </Link>
                  <Button type="submit" variant="success">Salvar chamada</Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
