import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { BookOpen, Plus, Users } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"

const shiftLabel: Record<string, string> = {
  MANHA: "Manhã",
  TARDE: "Tarde",
  NOITE: "Noite",
  INTEGRAL: "Integral",
}

export default async function TurmasPage() {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  const classes = await db.class.findMany({
    where: { tenantId: session.user.tenantId, isActive: true },
    include: {
      _count: { select: { students: { where: { isActive: true } } } },
      teachers: {
        where: { isMain: true },
        include: { teacher: { select: { name: true } } },
        take: 1,
      },
    },
    orderBy: [{ grade: "asc" }, { name: "asc" }],
  })

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Turmas</h1>
          <p className="text-sm text-gray-500">{classes.length} turma(s) ativa(s)</p>
        </div>
        <Link href="/dashboard/admin/turmas/nova">
          <Button>
            <Plus className="h-4 w-4" />
            Nova Turma
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {classes.length === 0 ? (
          <div className="col-span-3 py-16 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm text-gray-500">Nenhuma turma cadastrada.</p>
            <Link href="/dashboard/admin/turmas/nova" className="mt-4 inline-block">
              <Button variant="outline">Criar primeira turma</Button>
            </Link>
          </div>
        ) : (
          classes.map((c) => (
            <Card key={c.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100">
                      <BookOpen className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{c.name}</p>
                      <p className="text-xs text-gray-500">{c.grade} — {c.year}</p>
                    </div>
                  </div>
                  <Badge variant="secondary">{shiftLabel[c.shift] ?? c.shift}</Badge>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm">
                  <div className="flex items-center gap-1 text-gray-500">
                    <Users className="h-4 w-4" />
                    <span>{c._count.students}/{c.maxStudents} alunos</span>
                  </div>
                  <span className="text-xs text-gray-500">
                    {c.teachers[0]?.teacher.name ?? "Sem professor titular"}
                  </span>
                </div>
                {c.room && (
                  <p className="mt-1 text-xs text-gray-400">Sala: {c.room}</p>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
