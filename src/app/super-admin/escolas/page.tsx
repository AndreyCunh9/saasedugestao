import { db } from "@/lib/db"
import { formatCurrency } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ProvisionarEscolaButton } from "@/components/super-admin/provisionar-escola-button"
import { RecalcularButton } from "@/components/super-admin/recalcular-button"
import { Building2 } from "lucide-react"

export default async function EscolasPage() {
  const schools = await db.tenant.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      plan: true,
      subscriptions: { where: { status: "ACTIVE" }, take: 1 },
      _count: {
        select: {
          students: { where: { isActive: true } },
          users: { where: { role: "PROFESSOR", isActive: true } },
        },
      },
    },
  })

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Escolas</h1>
          <p className="text-sm text-gray-500">{schools.length} escola(s) cadastrada(s)</p>
        </div>
      </div>

      <div className="space-y-4">
        {schools.map((school) => {
          const activeStudents = school._count.students
          const activeTeachers = school._count.users
          const plan = school.plan
          const hasSub = school.subscriptions.length > 0

          // Calcular valor mensal atual
          let monthlyValue = plan ? Number(plan.priceMonthly) : 0
          if (plan && Number(plan.pricePerStudent) > 0) {
            const billable = Math.max(0, activeStudents - Number(plan.freeStudentsLimit))
            monthlyValue += billable * Number(plan.pricePerStudent)
          }

          return (
            <Card key={school.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                  {/* Info da escola */}
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100">
                      <Building2 className="h-6 w-6 text-indigo-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-gray-900">{school.name}</h3>
                        <Badge variant={school.isActive ? "success" : "secondary"}>
                          {school.isActive ? "Ativa" : "Inativa"}
                        </Badge>
                        {school.asaasOnboarded && (
                          <Badge variant="default">Asaas ✓</Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-500">
                        {school.slug} {school.cnpj ? `· CNPJ: ${school.cnpj}` : ""}
                      </p>
                      <p className="text-xs text-gray-400">
                        {school.city}/{school.state}
                      </p>
                    </div>
                  </div>

                  {/* Métricas */}
                  <div className="grid grid-cols-3 gap-6 text-center">
                    <div>
                      <p className="text-lg font-bold text-gray-900">{activeStudents}</p>
                      <p className="text-xs text-gray-500">Alunos</p>
                    </div>
                    <div>
                      <p className="text-lg font-bold text-gray-900">{activeTeachers}</p>
                      <p className="text-xs text-gray-500">Professores</p>
                    </div>
                    <div>
                      <p className="text-lg font-bold text-indigo-600">
                        {formatCurrency(monthlyValue)}
                      </p>
                      <p className="text-xs text-gray-500">Mensal SaaS</p>
                    </div>
                  </div>

                  {/* Plano e ações */}
                  <div className="flex flex-col items-end gap-2">
                    <Badge variant="outline">{plan?.name ?? "Sem plano"}</Badge>

                    {plan && Number(plan.pricePerStudent) > 0 && (
                      <p className="text-xs text-gray-500">
                        Base {formatCurrency(plan.priceMonthly)} + {formatCurrency(plan.pricePerStudent)}/aluno
                        {Number(plan.freeStudentsLimit) > 0 && ` (${plan.freeStudentsLimit} inclusos)`}
                      </p>
                    )}

                    <div className="flex gap-2 mt-1">
                      {!school.asaasOnboarded ? (
                        <ProvisionarEscolaButton tenantId={school.id} tenantName={school.name} />
                      ) : (
                        <RecalcularButton tenantId={school.id} />
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
