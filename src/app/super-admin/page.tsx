import { db } from "@/lib/db"
import { Card, CardContent } from "@/components/ui/card"
import { Building2, Users, CreditCard } from "lucide-react"

export default async function SuperAdminPage() {
  const [totalTenants, totalUsers, totalActiveSubscriptions] = await Promise.all([
    db.tenant.count({ where: { isActive: true } }),
    db.user.count({ where: { isActive: true } }),
    db.subscription.count({ where: { status: "ACTIVE" } }),
  ])

  const recentTenants = await db.tenant.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
    select: { id: true, name: true, slug: true, isActive: true, createdAt: true, plan: { select: { name: true } } },
  })

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Super Admin — Visão Geral</h1>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100">
              <Building2 className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{totalTenants}</p>
              <p className="text-sm text-gray-500">Escolas ativas</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-100">
              <Users className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{totalUsers}</p>
              <p className="text-sm text-gray-500">Usuários totais</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-100">
              <CreditCard className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{totalActiveSubscriptions}</p>
              <p className="text-sm text-gray-500">Assinaturas ativas</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="px-4 py-3 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">Escolas recentes</h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-700">Nome</th>
                <th className="px-4 py-3 text-left font-medium text-gray-700">Slug</th>
                <th className="px-4 py-3 text-left font-medium text-gray-700">Plano</th>
                <th className="px-4 py-3 text-left font-medium text-gray-700">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recentTenants.map((t: (typeof recentTenants)[0]) => (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{t.name}</td>
                  <td className="px-4 py-3 text-gray-500">{t.slug}</td>
                  <td className="px-4 py-3 text-gray-600">{t.plan?.name ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${t.isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                      {t.isActive ? "Ativa" : "Inativa"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
