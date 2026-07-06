import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { formatCurrency, startOfToday } from "@/lib/utils"
import {
  GraduationCap,
  BookOpen,
  UserCog,
  DollarSign,
  TrendingUp,
  AlertCircle,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { FinanceChart, AttendanceChart } from "@/components/charts/dashboard-charts"
import type { FinanceMonth, AttendanceWeek } from "@/components/charts/dashboard-charts"

export default async function AdminDashboardPage() {
  const session = await auth()
  if (!session || !session.user.tenantId) redirect("/login")

  const tenantId = session.user.tenantId

  let totalStudents = 0
  let totalClasses = 0
  let totalTeachers = 0
  let overdueCharges: any[] = []
  let overdueSum: any = null
  let recentDeclarations: any[] = []

  const overdueWhere = {
    tenantId,
    status: { in: ["PENDENTE", "VENCIDO"] as any },
    dueDate: { lt: startOfToday() },
  }

  try {
    ;[totalStudents, totalClasses, totalTeachers, overdueCharges, overdueSum, recentDeclarations] =
      await Promise.all([
        db.student.count({ where: { tenantId, isActive: true } }),
        db.class.count({ where: { tenantId, isActive: true } }),
        db.userTenant.count({ where: { tenantId, isActive: true } }),
        db.financialCharge.findMany({
          where: overdueWhere,
          include: { student: { select: { name: true } } },
          orderBy: { dueDate: "asc" },
          take: 5,
        }),
        // Total real da inadimplência (todas as vencidas, não apenas as 5 exibidas)
        db.financialCharge.aggregate({
          where: overdueWhere,
          _sum: { amount: true },
          _count: true,
        }),
        db.declaration.findMany({
          where: { tenantId, status: "PENDENTE" as any },
          include: { student: { select: { name: true } } },
          orderBy: { requestedAt: "desc" },
          take: 5,
        }),
      ])
  } catch (err) {
    console.error("Erro ao carregar dashboard:", err)
  }

  const totalOverdue = Number(overdueSum?._sum?.amount ?? 0)
  const overdueCount = overdueSum?._count ?? 0

  // ── Dados dos gráficos ────────────────────────────────────
  // Financeiro: últimos 6 meses (até o mês atual), recebido × em aberto
  const hoje = new Date()
  const inicioJanela = new Date(hoje.getFullYear(), hoje.getMonth() - 5, 1)
  const fimJanela = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 1)

  const chargesJanela = await db.financialCharge.findMany({
    where: { tenantId, dueDate: { gte: inicioJanela, lt: fimJanela } },
    select: { amount: true, paidAmount: true, status: true, dueDate: true },
  })

  const financeData: FinanceMonth[] = []
  for (let i = 5; i >= 0; i--) {
    const ref = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1)
    const doMes = chargesJanela.filter(
      (c) =>
        c.dueDate.getMonth() === ref.getMonth() && c.dueDate.getFullYear() === ref.getFullYear()
    )
    financeData.push({
      mes: new Intl.DateTimeFormat("pt-BR", { month: "short" }).format(ref).replace(".", ""),
      recebido: doMes
        .filter((c) => c.status === "PAGO")
        .reduce((s, c) => s + Number(c.paidAmount ?? c.amount), 0),
      emAberto: doMes
        .filter((c) => c.status === "PENDENTE" || c.status === "VENCIDO")
        .reduce((s, c) => s + Number(c.amount), 0),
    })
  }

  // Frequência média por semana (últimas 8 semanas)
  const oitoSemanasAtras = new Date()
  oitoSemanasAtras.setDate(oitoSemanasAtras.getDate() - 56)
  const attendances = await db.attendance.findMany({
    where: { class: { tenantId }, date: { gte: oitoSemanasAtras } },
    select: { date: true, status: true },
  })

  const porSemana = new Map<number, { presentes: number; total: number }>()
  for (const a of attendances) {
    const d = new Date(a.date)
    // Segunda-feira da semana (âncora)
    const diaSemana = (d.getUTCDay() + 6) % 7
    const segunda = new Date(d)
    segunda.setUTCDate(d.getUTCDate() - diaSemana)
    segunda.setUTCHours(0, 0, 0, 0)
    const key = segunda.getTime()
    const acc = porSemana.get(key) ?? { presentes: 0, total: 0 }
    acc.total++
    if (a.status === "PRESENTE" || a.status === "ATRASADO") acc.presentes++
    porSemana.set(key, acc)
  }
  const attendanceData: AttendanceWeek[] = Array.from(porSemana.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([key, v]) => ({
      semana: new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" }).format(new Date(key)),
      frequencia: Math.round((v.presentes / v.total) * 1000) / 10,
    }))

  // Ocupação das turmas (matriculados × capacidade)
  const turmasOcupacao = await db.class.findMany({
    where: { tenantId, isActive: true },
    select: {
      id: true,
      name: true,
      maxStudents: true,
      _count: { select: { students: { where: { isActive: true, student: { isActive: true } } } } },
    },
    orderBy: { name: "asc" },
  })

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">Visão geral da escola</p>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Alunos Ativos" value={totalStudents} icon={<GraduationCap className="h-5 w-5 text-blue-600" />} color="blue" />
        <KpiCard label="Turmas Ativas" value={totalClasses} icon={<BookOpen className="h-5 w-5 text-green-600" />} color="green" />
        <KpiCard label="Professores" value={totalTeachers} icon={<UserCog className="h-5 w-5 text-purple-600" />} color="purple" />
        <KpiCard
          label="Inadimplência"
          value={formatCurrency(totalOverdue)}
          icon={<DollarSign className="h-5 w-5 text-red-600" />}
          color="red"
          isAlert={totalOverdue > 0}
        />
      </div>

      {/* Gráficos gerenciais */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Evolução financeira — últimos 6 meses</CardTitle>
            <p className="text-xs text-gray-400">Valores por mês de vencimento</p>
          </CardHeader>
          <CardContent>
            <FinanceChart data={financeData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Frequência média por semana</CardTitle>
            <p className="text-xs text-gray-400">Percentual de presenças nas chamadas registradas</p>
          </CardHeader>
          <CardContent>
            {attendanceData.length === 0 ? (
              <p className="flex h-[260px] items-center justify-center text-sm text-gray-500">
                Nenhuma chamada registrada nas últimas 8 semanas.
              </p>
            ) : (
              <AttendanceChart data={attendanceData} />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Ocupação das turmas */}
      <Card>
        <CardHeader>
          <CardTitle>Ocupação das turmas</CardTitle>
          <p className="text-xs text-gray-400">
            Alunos matriculados em relação à capacidade — vaga ociosa é receita não realizada
          </p>
        </CardHeader>
        <CardContent>
          {turmasOcupacao.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">Nenhuma turma ativa.</p>
          ) : (
            <div className="space-y-3">
              {turmasOcupacao.map((t) => {
                const ocupados = t._count.students
                const pct = t.maxStudents > 0 ? Math.min(100, (ocupados / t.maxStudents) * 100) : 0
                const cheia = pct >= 90
                return (
                  <div key={t.id} className="flex items-center gap-4">
                    <span className="w-32 flex-shrink-0 truncate text-sm font-medium text-gray-700">
                      {t.name}
                    </span>
                    <div className="h-3 flex-1 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className={`h-full rounded-full ${cheia ? "bg-green-500" : "bg-blue-500"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-24 flex-shrink-0 text-right text-sm text-gray-600">
                      {ocupados}/{t.maxStudents}
                      <span className="ml-1 text-xs text-gray-400">({Math.round(pct)}%)</span>
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Cobranças vencidas */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Cobranças Vencidas</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            {overdueCharges.length === 0 ? (
              <p className="py-4 text-center text-sm text-gray-500">Nenhuma cobrança vencida.</p>
            ) : (
              <>
                <ul className="space-y-3">
                  {overdueCharges.map((c: any) => (
                    <li key={c.id} className="flex items-center justify-between text-sm">
                      <div>
                        <p className="font-medium text-gray-900">{c.student.name}</p>
                        <p className="text-xs text-gray-500">{c.description}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-red-600">{formatCurrency(c.amount)}</p>
                        <Badge variant="destructive" className="text-xs">Vencida</Badge>
                      </div>
                    </li>
                  ))}
                </ul>
                {overdueCount > overdueCharges.length && (
                  <a
                    href="/dashboard/admin/financeiro?status=VENCIDO"
                    className="mt-3 block text-center text-xs font-medium text-blue-600 hover:underline"
                  >
                    Ver todas as {overdueCount} cobranças vencidas →
                  </a>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Declarações pendentes */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Declarações Pendentes</CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            {recentDeclarations.length === 0 ? (
              <p className="py-4 text-center text-sm text-gray-500">Nenhuma declaração pendente.</p>
            ) : (
              <ul className="space-y-3">
                {recentDeclarations.map((d: any) => (
                  <li key={d.id} className="flex items-center justify-between text-sm">
                    <div>
                      <p className="font-medium text-gray-900">{d.student.name}</p>
                      <p className="text-xs text-gray-500">{d.type.replace(/_/g, " ")}</p>
                    </div>
                    <Badge variant="warning">Pendente</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function KpiCard({
  label,
  value,
  icon,
  color,
  isAlert,
}: {
  label: string
  value: number | string
  icon: React.ReactNode
  color: "blue" | "green" | "purple" | "red"
  isAlert?: boolean
}) {
  const bgMap = { blue: "bg-blue-100", green: "bg-green-100", purple: "bg-purple-100", red: "bg-red-100" }

  return (
    <Card className={isAlert ? "border-red-200" : ""}>
      <CardContent className="flex items-center gap-4 p-5">
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${bgMap[color]}`}>
          {icon}
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          <p className="text-sm text-gray-500">{label}</p>
        </div>
      </CardContent>
    </Card>
  )
}
