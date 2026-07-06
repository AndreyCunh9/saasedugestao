import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { formatDate } from "@/lib/utils"
import { GraduationCap, Plus, Search } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
export default async function AlunosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  const params = await searchParams
  const search = typeof params.search === "string" ? params.search : ""
  const statusFilter = typeof params.status === "string" ? params.status : "ativos"
  const PER_PAGE = 10
  const page = Math.max(1, parseInt(typeof params.page === "string" ? params.page : "1", 10) || 1)

  const where = {
    tenantId: session.user.tenantId,
    ...(statusFilter === "ativos"
      ? { isActive: true }
      : statusFilter === "inativos"
        ? { isActive: false }
        : {}),
    ...(search
      ? {
          name: { contains: search, mode: "insensitive" as const },
        }
      : {}),
  }

  const [students, totalCount] = await Promise.all([
    db.student.findMany({
      where,
      include: {
        classEnrollments: {
          where: { isActive: true },
          include: { class: { select: { name: true } } },
          take: 1,
        },
        responsibles: {
          where: { responsible: { isMainContact: true } },
          include: { responsible: { select: { name: true, phone: true } } },
          take: 1,
        },
      },
      orderBy: { name: "asc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
    }),
    db.student.count({ where }),
  ])
  const totalPages = Math.max(1, Math.ceil(totalCount / PER_PAGE))
  const pageUrl = (p: number) =>
    `/dashboard/admin/alunos?status=${statusFilter}&page=${p}${search ? `&search=${encodeURIComponent(search)}` : ""}`

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Alunos</h1>
          <p className="text-sm text-gray-500">{totalCount} aluno(s) cadastrado(s)</p>
        </div>
        <Link href="/dashboard/admin/alunos/novo">
          <Button>
            <Plus className="h-4 w-4" />
            Novo Aluno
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
            href={`/dashboard/admin/alunos?status=${f.key}${search ? `&search=${encodeURIComponent(search)}` : ""}`}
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

      {/* Busca */}
      <form method="GET" className="flex gap-2">
        <input type="hidden" name="status" value={statusFilter} />
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            name="search"
            defaultValue={search}
            placeholder="Buscar por nome..."
            className="h-10 w-full rounded-lg border border-gray-300 bg-white pl-9 pr-4 text-sm placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <Button type="submit" variant="outline">Buscar</Button>
      </form>

      {/* Lista */}
      <Card>
        <CardContent className="p-0">
          {students.length === 0 ? (
            <div className="py-12 text-center">
              <GraduationCap className="mx-auto h-10 w-10 text-gray-300" />
              <p className="mt-3 text-sm text-gray-500">Nenhum aluno encontrado.</p>
            </div>
          ) : (
            <>
            {/* Cartões — celular */}
            <div className="divide-y divide-gray-100 md:hidden">
              {students.map((s: (typeof students)[0]) => (
                <Link
                  key={s.id}
                  href={`/dashboard/admin/alunos/${s.id}`}
                  className="flex items-center gap-3 p-4 hover:bg-gray-50"
                >
                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
                    {s.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-medium text-gray-900">
                      <span className="truncate">{s.name}</span>
                      {!s.isActive && <Badge variant="secondary">Inativo</Badge>}
                    </p>
                    <p className="truncate text-xs text-gray-500">
                      {s.enrollmentCode}
                      {s.classEnrollments[0] ? ` • ${s.classEnrollments[0].class.name}` : ""}
                    </p>
                  </div>
                </Link>
              ))}
            </div>

            {/* Tabela — desktop */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-100 bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Aluno</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Turma</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Responsável</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Nascimento</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Bolsa Família</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {students.map((s: (typeof students)[0]) => (
                    <tr key={s.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
                            {s.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="flex items-center gap-2 font-medium text-gray-900">
                              {s.name}
                              {!s.isActive && <Badge variant="secondary">Inativo</Badge>}
                            </p>
                            <p className="text-xs text-gray-500">{s.enrollmentCode}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {s.classEnrollments[0]?.class.name ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        {s.responsibles[0] ? (
                          <div>
                            <p className="text-gray-900">{s.responsibles[0].responsible.name}</p>
                            <p className="text-xs text-gray-500">{s.responsibles[0].responsible.phone}</p>
                          </div>
                        ) : "—"}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {formatDate(s.birthDate)}
                      </td>
                      <td className="px-4 py-3">
                        {s.bolsaFamilia ? (
                          <Badge variant="success">Sim</Badge>
                        ) : (
                          <Badge variant="secondary">Não</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/dashboard/admin/alunos/${s.id}`}
                          className="text-xs font-medium text-blue-600 hover:underline"
                        >
                          Ver detalhes
                        </Link>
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

      {/* Paginação */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-gray-500">
            Página {page} de {totalPages} • {totalCount} aluno(s)
          </p>
          <div className="flex gap-2">
            {page > 1 ? (
              <Link
                href={pageUrl(page - 1)}
                className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                ← Anterior
              </Link>
            ) : (
              <span className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-300">← Anterior</span>
            )}
            {page < totalPages ? (
              <Link
                href={pageUrl(page + 1)}
                className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                Próxima →
              </Link>
            ) : (
              <span className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-300">Próxima →</span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
