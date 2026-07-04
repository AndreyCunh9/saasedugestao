import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { setTeacherActive } from "@/app/actions/inativacao"
import { UserCog, Plus, BookOpen } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default async function ProfessoresPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  const params = await searchParams
  const statusFilter = typeof params.status === "string" ? params.status : "ativos"

  const teachers = await db.userTenant.findMany({
    where: {
      tenantId: session.user.tenantId,
      role: "PROFESSOR",
      ...(statusFilter === "ativos"
        ? { isActive: true }
        : statusFilter === "inativos"
          ? { isActive: false }
          : {}),
    },
    include: {
      user: {
        include: {
          teacherClasses: {
            include: {
              class: { select: { name: true, grade: true } },
            },
          },
        },
      },
    },
    orderBy: { user: { name: "asc" } },
  })

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Professores</h1>
          <p className="text-sm text-gray-500">{teachers.length} professor(es)</p>
        </div>
        <Link href="/dashboard/admin/professores/novo">
          <Button>
            <Plus className="h-4 w-4" />
            Novo Professor
          </Button>
        </Link>
      </div>

      {/* Filtro de status */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "ativos", label: "Ativos" },
          { key: "inativos", label: "Inativos" },
          { key: "todos", label: "Todos" },
        ].map((f) => (
          <Link
            key={f.key}
            href={`/dashboard/admin/professores?status=${f.key}`}
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              statusFilter === f.key
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          {teachers.length === 0 ? (
            <div className="py-16 text-center">
              <UserCog className="mx-auto h-10 w-10 text-gray-300" />
              <p className="mt-3 text-sm text-gray-500">Nenhum professor cadastrado.</p>
            </div>
          ) : (
            <>
            {/* Cartões — celular */}
            <div className="divide-y divide-gray-100 md:hidden">
              {teachers.map((ut) => (
                <div key={ut.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-purple-100 text-sm font-semibold text-purple-700">
                        {ut.user.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-gray-900">{ut.user.name}</p>
                        <p className="truncate text-xs text-gray-500">{ut.user.email}</p>
                      </div>
                    </div>
                    <Badge variant={ut.isActive ? "success" : "secondary"}>
                      {ut.isActive ? "Ativo" : "Inativo"}
                    </Badge>
                  </div>
                  {ut.user.teacherClasses.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {ut.user.teacherClasses.map((tc) => (
                        <span
                          key={tc.id}
                          className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700"
                        >
                          <BookOpen className="h-3 w-3" />
                          {tc.class.name}
                          {tc.subject ? ` (${tc.subject})` : ""}
                        </span>
                      ))}
                    </div>
                  )}
                  <form action={setTeacherActive} className="mt-3">
                    <input type="hidden" name="userId" value={ut.userId} />
                    <input type="hidden" name="active" value={ut.isActive ? "0" : "1"} />
                    <button
                      type="submit"
                      className={`rounded px-2.5 py-1 text-xs font-medium ${
                        ut.isActive
                          ? "bg-red-50 text-red-600 hover:bg-red-100"
                          : "bg-green-600 text-white hover:bg-green-700"
                      }`}
                    >
                      {ut.isActive ? "Inativar" : "Reativar"}
                    </button>
                  </form>
                </div>
              ))}
            </div>

            {/* Tabela — desktop */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-100 bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Professor</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">E-mail</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Turmas</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Status</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {teachers.map((ut) => (
                    <tr key={ut.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-100 text-sm font-semibold text-purple-700">
                            {ut.user.name.charAt(0).toUpperCase()}
                          </div>
                          <p className="font-medium text-gray-900">{ut.user.name}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{ut.user.email}</td>
                      <td className="px-4 py-3">
                        {ut.user.teacherClasses.length === 0 ? (
                          <span className="text-gray-400 text-xs">Nenhuma turma</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {ut.user.teacherClasses.map((tc) => (
                              <span
                                key={tc.id}
                                className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700"
                              >
                                <BookOpen className="h-3 w-3" />
                                {tc.class.name}
                                {tc.subject ? ` (${tc.subject})` : ""}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={ut.isActive ? "success" : "secondary"}>
                          {ut.isActive ? "Ativo" : "Inativo"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <form action={setTeacherActive}>
                          <input type="hidden" name="userId" value={ut.userId} />
                          <input type="hidden" name="active" value={ut.isActive ? "0" : "1"} />
                          <button
                            type="submit"
                            className={`rounded px-2.5 py-1 text-xs font-medium ${
                              ut.isActive
                                ? "bg-red-50 text-red-600 hover:bg-red-100"
                                : "bg-green-600 text-white hover:bg-green-700"
                            }`}
                          >
                            {ut.isActive ? "Inativar" : "Reativar"}
                          </button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
