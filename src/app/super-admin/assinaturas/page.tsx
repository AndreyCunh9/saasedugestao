import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { FileSpreadsheet } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatCurrency, formatDate } from "@/lib/utils"

const statusVariant: Record<string, "success" | "secondary" | "warning" | "destructive" | "default"> = {
  ACTIVE: "success",
  TRIAL: "default",
  INACTIVE: "secondary",
  OVERDUE: "warning",
  CANCELLED: "destructive",
}

const statusLabel: Record<string, string> = {
  ACTIVE: "Ativa",
  TRIAL: "Período de teste",
  INACTIVE: "Inativa",
  OVERDUE: "Em atraso",
  CANCELLED: "Cancelada",
}

export default async function AssinaturasPage() {
  const session = await auth()
  if (!session?.user.isSuperAdmin) redirect("/dashboard")

  const subscriptions = await db.subscription.findMany({
    include: {
      tenant: { select: { name: true, slug: true, city: true, state: true } },
      plan: { select: { name: true, priceMonthly: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  })

  const active = subscriptions.filter((s) => s.status === "ACTIVE")
  const mrr = active.reduce((sum, s) => sum + Number(s.plan.priceMonthly), 0)

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Assinaturas</h1>
        <p className="text-sm text-gray-500">Assinaturas SaaS das escolas na plataforma</p>
      </div>

      {/* Indicadores */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-2xl font-bold text-gray-900">{subscriptions.length}</p>
            <p className="text-sm text-gray-500">Total de assinaturas</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-2xl font-bold text-green-600">{active.length}</p>
            <p className="text-sm text-gray-500">Ativas</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(mrr)}</p>
            <p className="text-sm text-gray-500">Receita mensal base (MRR)</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          {subscriptions.length === 0 ? (
            <div className="py-16 text-center">
              <FileSpreadsheet className="mx-auto h-10 w-10 text-gray-300" />
              <p className="mt-3 text-sm text-gray-500">
                Nenhuma assinatura registrada. Provisione uma escola na aba Escolas.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-100 bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Escola</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Plano</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Mensalidade base</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Início</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Status</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Asaas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {subscriptions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{sub.tenant.name}</p>
                        <p className="text-xs text-gray-500">
                          {sub.tenant.city
                            ? `${sub.tenant.city}${sub.tenant.state ? `/${sub.tenant.state}` : ""}`
                            : sub.tenant.slug}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{sub.plan.name}</td>
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {formatCurrency(sub.plan.priceMonthly)}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{formatDate(sub.startDate)}</td>
                      <td className="px-4 py-3">
                        <Badge variant={statusVariant[sub.status] ?? "secondary"}>
                          {statusLabel[sub.status] ?? sub.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        {sub.asaasId ? (
                          <Badge variant="success">Integrada</Badge>
                        ) : (
                          <Badge variant="secondary">Sem integração</Badge>
                        )}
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
