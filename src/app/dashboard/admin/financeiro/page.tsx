import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { formatCurrency, formatDate, startOfToday, effectiveChargeStatus } from "@/lib/utils"
import { DollarSign, Plus, TrendingUp, AlertCircle, CheckCircle } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
const statusVariant: Record<string, "default" | "success" | "destructive" | "warning" | "secondary"> = {
  PENDENTE: "warning",
  PAGO: "success",
  VENCIDO: "destructive",
  CANCELADO: "secondary",
  ESTORNADO: "secondary",
  PARCIALMENTE_PAGO: "default",
}

const statusLabel: Record<string, string> = {
  PENDENTE: "Pendente",
  PAGO: "Pago",
  VENCIDO: "Vencido",
  CANCELADO: "Cancelado",
  ESTORNADO: "Estornado",
  PARCIALMENTE_PAGO: "Parcial",
}

export default async function FinanceiroPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  const tenantId = session.user.tenantId
  const params = await searchParams
  const statusFilter = typeof params.status === "string" ? params.status : undefined
  const startToday = startOfToday()

  // "Vencida" é derivada da data: PENDENTE com vencimento anterior a hoje.
  const whereByFilter: Record<string, any> = {
    PAGO: { status: "PAGO" },
    VENCIDO: { status: { in: ["PENDENTE", "VENCIDO"] }, dueDate: { lt: startToday } },
    PENDENTE: { status: "PENDENTE", dueDate: { gte: startToday } },
  }

  const PER_PAGE = 10
  const page = Math.max(1, parseInt(typeof params.page === "string" ? params.page : "1", 10) || 1)
  const chargesWhere = {
    tenantId,
    ...(statusFilter && whereByFilter[statusFilter] ? whereByFilter[statusFilter] : {}),
  }

  const [charges, chargesCount] = await Promise.all([
    db.financialCharge.findMany({
      where: chargesWhere,
      include: {
        student: { select: { name: true, enrollmentCode: true } },
      },
      orderBy: { dueDate: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
    }),
    db.financialCharge.count({ where: chargesWhere }),
  ])
  const totalPages = Math.max(1, Math.ceil(chargesCount / PER_PAGE))
  const pageUrl = (p: number) =>
    `/dashboard/admin/financeiro?page=${p}${statusFilter ? `&status=${statusFilter}` : ""}`

  const [totalPaid, totalPending, totalOverdue] = await Promise.all([
    db.financialCharge.aggregate({
      where: { tenantId, status: "PAGO" },
      _sum: { paidAmount: true },
    }),
    db.financialCharge.aggregate({
      where: { tenantId, status: "PENDENTE", dueDate: { gte: startToday } },
      _sum: { amount: true },
    }),
    db.financialCharge.aggregate({
      where: { tenantId, status: { in: ["PENDENTE", "VENCIDO"] }, dueDate: { lt: startToday } },
      _sum: { amount: true },
    }),
  ])

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Financeiro</h1>
          <p className="text-sm text-gray-500">Gestão de cobranças e mensalidades</p>
        </div>
        <Link href="/dashboard/admin/financeiro/nova-cobranca">
          <Button>
            <Plus className="h-4 w-4" />
            Nova Cobrança
          </Button>
        </Link>
      </div>

      {/* KPIs financeiros */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-100">
              <CheckCircle className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-lg font-bold text-gray-900">
                {formatCurrency(totalPaid._sum.paidAmount ?? 0)}
              </p>
              <p className="text-sm text-gray-500">Recebido</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-yellow-100">
              <TrendingUp className="h-5 w-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-lg font-bold text-gray-900">
                {formatCurrency(totalPending._sum.amount ?? 0)}
              </p>
              <p className="text-sm text-gray-500">A receber</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-100">
              <AlertCircle className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <p className="text-lg font-bold text-gray-900">
                {formatCurrency(totalOverdue._sum.amount ?? 0)}
              </p>
              <p className="text-sm text-gray-500">Inadimplência</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros de status */}
      <div className="flex flex-wrap gap-2">
        {["todos", "PENDENTE", "PAGO", "VENCIDO"].map((s) => (
          <Link
            key={s}
            href={s === "todos" ? "/dashboard/admin/financeiro" : `/dashboard/admin/financeiro?status=${s}`}
          >
            <span
              className={`inline-flex cursor-pointer items-center rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                (s === "todos" && !statusFilter) || s === statusFilter
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {s === "todos" ? "Todos" : statusLabel[s]}
            </span>
          </Link>
        ))}
      </div>

      {/* Lista de cobranças */}
      <Card>
        <CardContent className="p-0">
          {/* Cartões — celular */}
          <div className="divide-y divide-gray-100 md:hidden">
            {charges.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-500">Nenhuma cobrança encontrada.</p>
            ) : (
              charges.map((c: (typeof charges)[0]) => (
                <Link
                  key={c.id}
                  href={`/dashboard/admin/financeiro/${c.id}`}
                  className="block p-4 hover:bg-gray-50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-gray-900">{c.student.name}</p>
                      <p className="truncate text-xs text-gray-500">{c.description}</p>
                    </div>
                    {(() => {
                      const eff = effectiveChargeStatus(c.status, c.dueDate)
                      return (
                        <Badge variant={statusVariant[eff] ?? "secondary"}>
                          {statusLabel[eff] ?? eff}
                        </Badge>
                      )
                    })()}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-sm">
                    <span className="text-gray-500">Venc. {formatDate(c.dueDate)}</span>
                    <span className="font-semibold text-gray-900">{formatCurrency(c.amount)}</span>
                  </div>
                </Link>
              ))
            )}
          </div>

          {/* Tabela — desktop */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="border-b border-gray-100 bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-gray-700">Aluno</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-700">Descrição</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-700">Vencimento</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-700">Valor</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-700">Status</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-700">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {charges.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-500">
                      Nenhuma cobrança encontrada.
                    </td>
                  </tr>
                ) : (
                  charges.map((c: (typeof charges)[0]) => (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{c.student.name}</p>
                        <p className="text-xs text-gray-500">{c.student.enrollmentCode}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{c.description}</td>
                      <td className="px-4 py-3 text-gray-600">{formatDate(c.dueDate)}</td>
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {formatCurrency(c.amount)}
                      </td>
                      <td className="px-4 py-3">
                        {(() => {
                          const eff = effectiveChargeStatus(c.status, c.dueDate)
                          return (
                            <Badge variant={statusVariant[eff] ?? "secondary"}>
                              {statusLabel[eff] ?? eff}
                            </Badge>
                          )
                        })()}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/dashboard/admin/financeiro/${c.id}`}
                          className="text-xs font-medium text-blue-600 hover:underline"
                        >
                          {c.boletoUrl || c.pixCode ? "Ver boleto/PIX" : "Detalhes"}
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Paginação */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-gray-500">
            Página {page} de {totalPages} • {chargesCount} cobrança(s)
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
