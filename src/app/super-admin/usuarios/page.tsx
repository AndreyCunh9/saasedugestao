import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { Users } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatDate, getInitials } from "@/lib/utils"

const roleLabel: Record<string, string> = {
  ADMIN_ESCOLA: "Admin da Escola",
  DIRETOR: "Diretor",
  COORDENADOR: "Coordenador",
  PROFESSOR: "Professor",
  SECRETARIA: "Secretaria",
  RESPONSAVEL: "Responsável",
  ALUNO: "Aluno",
}

export default async function UsuariosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const session = await auth()
  if (!session?.user.isSuperAdmin) redirect("/dashboard")

  const params = await searchParams
  const search = typeof params.q === "string" ? params.q.trim() : ""

  const users = await db.user.findMany({
    where: search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
          ],
        }
      : undefined,
    include: {
      tenants: { include: { tenant: { select: { name: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  })

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Usuários</h1>
        <p className="text-sm text-gray-500">Todos os usuários da plataforma</p>
      </div>

      <form method="GET" className="flex gap-3">
        <input
          type="text"
          name="q"
          defaultValue={search}
          placeholder="Buscar por nome ou e-mail..."
          className="h-10 w-full max-w-sm rounded-lg border border-gray-300 px-3 text-sm placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        <button
          type="submit"
          className="h-10 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700"
        >
          Buscar
        </button>
      </form>

      <Card>
        <CardContent className="p-0">
          {users.length === 0 ? (
            <div className="py-16 text-center">
              <Users className="mx-auto h-10 w-10 text-gray-300" />
              <p className="mt-3 text-sm text-gray-500">Nenhum usuário encontrado.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-100 bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Usuário</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Escola / Perfil</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Cadastro</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                            {getInitials(user.name)}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{user.name}</p>
                            <p className="text-xs text-gray-500">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {user.isSuperAdmin ? (
                          <Badge variant="destructive">Super Admin</Badge>
                        ) : user.tenants.length === 0 ? (
                          <span className="text-xs text-gray-400">Sem vínculo</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {user.tenants.map((ut) => (
                              <Badge key={ut.id} variant="secondary">
                                {ut.tenant.name} • {roleLabel[ut.role] ?? ut.role}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{formatDate(user.createdAt)}</td>
                      <td className="px-4 py-3">
                        <Badge variant={user.isActive ? "success" : "secondary"}>
                          {user.isActive ? "Ativo" : "Inativo"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
