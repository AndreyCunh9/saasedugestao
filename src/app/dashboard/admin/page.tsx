import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { formatCurrency } from "@/lib/utils"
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

export default async function AdminDashboardPage() {
  const session = await auth()
  if (!session || !session.user.tenantId) redirect("/login")

  const tenantId = session.user.tenantId

  let totalStudents = 0
  let totalClasses = 0
  let totalTeachers = 0
  let overdueCharges: any[] = []
  let recentDeclarations: any[] = []

  try {
    ;[totalStudents, totalClasses, totalTeachers, overdueCharges, recentDeclarations] =
      await Promise.all([
        db.student.count({ where: { tenantId, isActive: true } }),
        db.class.count({ where: { tenantId, isActive: true } }),
        db.userTenant.count({ where: { tenantId, isActive: true } }),
        db.financialCharge.findMany({
          where: {
            tenantId,
            status: { in: ["PENDENTE", "VENCIDO"] as any },
            dueDate: { lte: new Date() },
          },
          include: { student: { select: { name: true } } },
          orderBy: { dueDate: "asc" },
          take: 5,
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

  const totalOverdue = overdueCharges.reduce(
    (sum: number, c: any) => sum + Number(c.amount),
    0
  )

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
