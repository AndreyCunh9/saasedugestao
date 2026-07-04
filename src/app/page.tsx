import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import Link from "next/link"
import {
  GraduationCap,
  CalendarCheck,
  Wallet,
  Megaphone,
  BarChart2,
  FileText,
  UserCheck,
  Check,
} from "lucide-react"
import { Button } from "@/components/ui/button"

const features = [
  {
    icon: CalendarCheck,
    title: "Agenda Digital do Dia",
    description:
      "Professores registram as atividades de sala e de casa; os responsáveis acompanham tudo em tempo real pelo celular.",
  },
  {
    icon: Wallet,
    title: "Financeiro com PIX e Boleto",
    description:
      "Mensalidades geradas automaticamente com integração Asaas: boleto, PIX e controle de inadimplência em um só lugar.",
  },
  {
    icon: UserCheck,
    title: "Chamada e Frequência",
    description:
      "Chamada digital em segundos, com histórico completo de presença, atrasos e faltas justificadas por aluno.",
  },
  {
    icon: BarChart2,
    title: "Notas e Boletim Online",
    description:
      "Lançamento de notas por bimestre e boletim disponível para as famílias no portal do responsável.",
  },
  {
    icon: Megaphone,
    title: "Comunicados",
    description:
      "Envie avisos para toda a escola ou públicos específicos — responsáveis, professores ou secretaria.",
  },
  {
    icon: FileText,
    title: "Declarações e Documentos",
    description:
      "Responsáveis solicitam declarações pelo portal e a secretaria processa tudo digitalmente, sem fila.",
  },
]

const plans = [
  {
    name: "Básico",
    price: "R$ 199",
    description: "Para escolas que estão começando a digitalizar a gestão.",
    highlights: ["Até 100 alunos", "Até 10 professores", "Portal do Responsável", "Boletim e Agenda do Dia"],
    featured: false,
  },
  {
    name: "Profissional",
    price: "R$ 399",
    description: "O plano completo para a operação diária da escola.",
    highlights: [
      "Até 500 alunos",
      "Até 50 professores",
      "Financeiro com PIX e boleto (Asaas)",
      "Declarações e comunicados",
      "Relatórios",
    ],
    featured: true,
  },
  {
    name: "Enterprise",
    price: "R$ 799",
    description: "Para redes de ensino e escolas de grande porte.",
    highlights: ["Alunos e professores ilimitados", "Subconta Asaas por escola", "API de integração", "Suporte prioritário"],
    featured: false,
  },
]

export default async function RootPage() {
  const session = await auth()
  if (session) redirect("/dashboard")

  return (
    <div className="min-h-full bg-white">
      {/* Cabeçalho */}
      <header className="border-b border-gray-100">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600">
              <GraduationCap className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-bold text-gray-900">EduGestão</span>
          </div>
          <Link href="/login">
            <Button variant="outline">Acessar o sistema</Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 py-20 text-center">
        <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
          A gestão da sua escola, <span className="text-blue-600">simples e completa</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-gray-500">
          Agenda digital, chamada, boletim, comunicados e financeiro com PIX e boleto — tudo em uma
          única plataforma, conectando escola, professores e famílias.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link href="/login">
            <Button size="lg">Começar agora</Button>
          </Link>
          <a href="#planos">
            <Button size="lg" variant="outline">Conhecer os planos</Button>
          </a>
        </div>
      </section>

      {/* Funcionalidades */}
      <section className="border-t border-gray-100 bg-gray-50 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-center text-3xl font-bold text-gray-900">
            Tudo o que a sua escola precisa
          </h2>
          <p className="mt-3 text-center text-gray-500">
            Módulos pensados para o dia a dia de escolas brasileiras de educação infantil e fundamental.
          </p>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div key={feature.title} className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100">
                  <feature.icon className="h-5 w-5 text-blue-600" />
                </div>
                <h3 className="mt-4 font-semibold text-gray-900">{feature.title}</h3>
                <p className="mt-2 text-sm text-gray-500">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Planos */}
      <section id="planos" className="py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-center text-3xl font-bold text-gray-900">Planos para cada tamanho de escola</h2>
          <p className="mt-3 text-center text-gray-500">
            Sem taxa de implantação. Cancele quando quiser.
          </p>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`flex flex-col rounded-2xl border p-6 ${
                  plan.featured
                    ? "border-blue-600 shadow-lg ring-1 ring-blue-600"
                    : "border-gray-200 shadow-sm"
                }`}
              >
                {plan.featured && (
                  <span className="mb-3 self-start rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                    Mais escolhido
                  </span>
                )}
                <h3 className="text-lg font-semibold text-gray-900">{plan.name}</h3>
                <p className="mt-1 text-sm text-gray-500">{plan.description}</p>
                <p className="mt-4 text-3xl font-bold text-gray-900">
                  {plan.price}
                  <span className="text-sm font-normal text-gray-500">/mês</span>
                </p>
                <ul className="mt-5 flex-1 space-y-2">
                  {plan.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-gray-600">
                      <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-green-500" />
                      {item}
                    </li>
                  ))}
                </ul>
                <Link href="/login" className="mt-6">
                  <Button className="w-full" variant={plan.featured ? "default" : "outline"}>
                    Falar com a nossa equipe
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Chamada final */}
      <section className="border-t border-gray-100 bg-blue-600 py-16">
        <div className="mx-auto max-w-6xl px-6 text-center">
          <h2 className="text-3xl font-bold text-white">Pronto para modernizar a sua escola?</h2>
          <p className="mt-3 text-blue-100">
            Agende uma demonstração e veja a plataforma funcionando com os dados da sua realidade.
          </p>
          <Link href="/login" className="mt-8 inline-block">
            <Button size="lg" variant="warning">Agendar demonstração</Button>
          </Link>
        </div>
      </section>

      {/* Rodapé */}
      <footer className="border-t border-gray-100 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 sm:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600">
              <GraduationCap className="h-4 w-4 text-white" />
            </div>
            <span className="text-sm font-semibold text-gray-900">EduGestão</span>
          </div>
          <p className="text-xs text-gray-400">
            © {new Date().getFullYear()} EduGestão — Sistema de Gestão Escolar
          </p>
        </div>
      </footer>
    </div>
  )
}
