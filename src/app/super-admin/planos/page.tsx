import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { Check, Minus, CreditCard, Star } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatCurrency } from "@/lib/utils"

const POPULAR = "Profissional"

const PITCH: Record<string, string> = {
  Básico: "Para escolas que estão começando a digitalizar a gestão.",
  Profissional: "O plano completo para a operação diária da escola.",
  Enterprise: "Para redes de ensino e escolas de grande porte.",
}

export default async function PlanosPage() {
  const session = await auth()
  if (!session?.user.isSuperAdmin) redirect("/dashboard")

  const plans = await db.plan.findMany({
    include: { _count: { select: { tenants: true, subscriptions: true } } },
    orderBy: { priceMonthly: "asc" },
  })

  if (plans.length === 0) {
    return (
      <div className="p-6 space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">Planos</h1>
        <Card>
          <CardContent className="py-16 text-center">
            <CreditCard className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm text-gray-500">Nenhum plano cadastrado. Execute o seed inicial.</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Matriz comparativa: usa o plano mais completo como lista de referência de recursos
  const allFeatures = plans.reduce(
    (acc, p) => (p.features.length > acc.length ? p.features : acc),
    [] as string[]
  )

  const monthly = (n: number | string | { toNumber(): number }) =>
    typeof n === "object" ? n.toNumber() : Number(n)

  return (
    <div className="p-6 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Planos e preços</h1>
        <p className="text-sm text-gray-500">
          Estrutura de assinatura oferecida às escolas. No plano anual, a escola economiza cerca de
          dois meses (aprox. 17%).
        </p>
      </div>

      {/* Cartões de plano */}
      <div className="grid gap-4 lg:grid-cols-3">
        {plans.map((plan, i) => {
          const isPopular = plan.name === POPULAR
          const prev = i > 0 ? plans[i - 1] : null
          const novidades = prev
            ? plan.features.filter((f) => !prev.features.includes(f))
            : plan.features
          const mensal = monthly(plan.priceMonthly)
          const anual = monthly(plan.priceYearly)
          const mesesGratis = mensal > 0 ? Math.round((mensal * 12 - anual) / mensal) : 0

          return (
            <Card
              key={plan.id}
              className={`flex flex-col ${isPopular ? "ring-2 ring-blue-600" : ""}`}
            >
              <CardContent className="flex flex-1 flex-col p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-gray-900">{plan.name}</h2>
                  {isPopular ? (
                    <Badge variant="default" className="gap-1">
                      <Star className="h-3 w-3" />
                      Mais escolhido
                    </Badge>
                  ) : (
                    <Badge variant={plan.isActive ? "success" : "secondary"}>
                      {plan.isActive ? "Ativo" : "Inativo"}
                    </Badge>
                  )}
                </div>
                <p className="mt-1 min-h-[2.5rem] text-xs text-gray-500">{PITCH[plan.name] ?? ""}</p>

                <div className="mt-3">
                  <p className="text-3xl font-bold text-gray-900">
                    {formatCurrency(mensal)}
                    <span className="text-sm font-normal text-gray-500">/mês</span>
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    ou {formatCurrency(anual)}/ano
                    {mesesGratis > 0 && ` — ${mesesGratis} ${mesesGratis === 1 ? "mês grátis" : "meses grátis"}`}
                  </p>
                </div>

                {/* Limites e custo por aluno */}
                <div className="mt-4 space-y-1.5 rounded-lg bg-gray-50 p-3 text-sm text-gray-600">
                  <div className="flex justify-between">
                    <span>Alunos inclusos</span>
                    <span className="font-medium text-gray-900">
                      {plan.maxStudents >= 9999 ? "Ilimitado" : plan.maxStudents.toLocaleString("pt-BR")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Professores</span>
                    <span className="font-medium text-gray-900">
                      {plan.maxTeachers >= 9999 ? "Ilimitado" : plan.maxTeachers.toLocaleString("pt-BR")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Aluno excedente</span>
                    <span className="font-medium text-gray-900">
                      {monthly(plan.pricePerStudent) > 0
                        ? `${formatCurrency(plan.pricePerStudent)}/mês acima de ${plan.freeStudentsLimit}`
                        : "Não se aplica"}
                    </span>
                  </div>
                </div>

                {/* Novidades em relação ao plano anterior */}
                <div className="mt-4 flex-1">
                  {prev && (
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-blue-600">
                      Tudo do {prev.name}, e mais:
                    </p>
                  )}
                  <ul className="space-y-1.5">
                    {novidades.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-gray-600">
                        <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-green-500" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 flex gap-4 border-t border-gray-100 pt-4 text-sm">
                  <div>
                    <p className="font-semibold text-gray-900">{plan._count.tenants}</p>
                    <p className="text-xs text-gray-500">Escolas</p>
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{plan._count.subscriptions}</p>
                    <p className="text-xs text-gray-500">Assinaturas</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Matriz comparativa */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-gray-100 bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-gray-700">Recurso</th>
                  {plans.map((p) => (
                    <th key={p.id} className="px-4 py-3 text-center font-medium text-gray-700">
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {allFeatures.map((feature, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-700">{feature}</td>
                    {plans.map((p) => (
                      <td key={p.id} className="px-4 py-3 text-center">
                        {p.features.includes(feature) ? (
                          <Check className="mx-auto h-4 w-4 text-green-500" />
                        ) : (
                          <Minus className="mx-auto h-4 w-4 text-gray-300" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
                {/* Linhas de limites */}
                <tr className="bg-gray-50/50">
                  <td className="px-4 py-3 font-medium text-gray-700">Alunos inclusos</td>
                  {plans.map((p) => (
                    <td key={p.id} className="px-4 py-3 text-center text-gray-600">
                      {p.maxStudents >= 9999 ? "Ilimitado" : p.maxStudents.toLocaleString("pt-BR")}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-gray-700">Preço mensal</td>
                  {plans.map((p) => (
                    <td key={p.id} className="px-4 py-3 text-center font-semibold text-gray-900">
                      {formatCurrency(p.priceMonthly)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <p className="text-xs text-gray-400">
        Sem taxa de implantação. Valores de referência da plataforma; o repasse das mensalidades dos
        alunos é feito diretamente à escola via Asaas (boleto e PIX).
      </p>
    </div>
  )
}
