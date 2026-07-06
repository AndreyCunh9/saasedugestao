import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import Link from "next/link"
import { formatDate } from "@/lib/utils"
import { BookOpen, UserCheck, Star, Users } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export default async function ProfessorHomePage() {
  const session = await auth()
  if (!session) redirect("/login")

  const teacherClasses = await db.teacherClass.findMany({
    where: { teacherId: session.user.id },
    include: {
      class: {
        include: {
          _count: { select: { students: { where: { isActive: true } } } },
        },
      },
    },
  })

  const todayAttendance = await db.attendance.count({
    where: {
      teacherId: session.user.id,
      date: {
        gte: new Date(new Date().setHours(0, 0, 0, 0)),
        lte: new Date(new Date().setHours(23, 59, 59, 999)),
      },
    },
  })

  const pendingClasses = teacherClasses.filter((tc: (typeof teacherClasses)[0]) => !tc.isMain || tc.subject)
  const firstName = session.user.name?.split(" ")[0] ?? "Professor"

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Olá, {firstName}!</h1>
        <p className="mt-1 text-sm text-gray-500">{formatDate(new Date())}</p>
      </div>

      {/* Cards de resumo */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-100">
              <Users className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{teacherClasses.length}</p>
              <p className="text-sm text-gray-500">Turmas</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100">
              <UserCheck className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{todayAttendance}</p>
              <p className="text-sm text-gray-500">Chamadas hoje</p>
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
                {teacherClasses.reduce((sum: number, tc: (typeof teacherClasses)[0]) => sum + (tc.class._count.students || 0), 0)}
              </p>
              <p className="text-sm text-gray-500">Alunos</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Minhas turmas */}
      <Card>
        <CardHeader>
          <CardTitle>Minhas Turmas</CardTitle>
        </CardHeader>
        <CardContent>
          {teacherClasses.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">
              Nenhuma turma atribuída.
            </p>
          ) : (
            <div className="space-y-3">
              {teacherClasses.map((tc: (typeof teacherClasses)[0]) => (
                <div
                  key={tc.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-100 bg-gray-50 p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100">
                      <BookOpen className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{tc.class.name}</p>
                      <p className="text-xs text-gray-500">
                        {tc.subject ?? "Professor Titular"} •{" "}
                        {tc.class._count.students} alunos
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={tc.class.isActive ? "success" : "secondary"}>
                      {tc.class.isActive ? "Ativa" : "Inativa"}
                    </Badge>
                    <Link
                      href={`/dashboard/professor/chamada?classId=${tc.classId}`}
                      className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm ring-1 ring-gray-200 hover:bg-gray-50"
                    >
                      Chamada
                    </Link>
                    <Link
                      href={`/dashboard/professor/diario?classId=${tc.classId}`}
                      className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700"
                    >
                      Diário
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
