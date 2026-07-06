import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import Link from "next/link"
import { formatDate, brTodayUtcRange } from "@/lib/utils"
import {
  FileText,
  BarChart2,
  Calendar,
  ClipboardList,
  Clock,
  Star,
  CheckCircle,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SubmitButton } from "@/components/ui/submit-button"

export default async function ResponsavelHomePage() {
  const session = await auth()
  if (!session) redirect("/login")

  const { start: hojeInicio, end: hojeFim } = brTodayUtcRange()

  const responsible = await db.responsible.findFirst({
    where: { userId: session.user.id },
    include: {
      students: {
        include: {
          student: {
            include: {
              classEnrollments: {
                where: { isActive: true },
                include: {
                  class: {
                    include: {
                      dailyAgendas: {
                        where: {
                          date: { gte: hojeInicio, lt: hojeFim },
                        },
                        take: 1,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  })

  const student = responsible?.students[0]?.student
  const activeClass = student?.classEnrollments[0]?.class
  const todayAgenda = activeClass?.dailyAgendas[0]

  const tenant = session.user.tenantId
    ? await db.tenant.findUnique({
        where: { id: session.user.tenantId },
        select: { name: true },
      })
    : null

  const nextEvents = session.user.tenantId
    ? await db.schoolCalendar.findMany({
        where: {
          tenantId: session.user.tenantId,
          date: { gte: new Date() },
        },
        orderBy: { date: "asc" },
        take: 3,
      })
    : []

  const userName = session.user.name?.split(" ")[0] ?? "Responsável"

  // Pesquisas em período de coleta + respostas já dadas por este responsável.
  // Término inclusivo: no último dia a pesquisa ainda aparece.
  const inicioDeHoje = new Date()
  inicioDeHoje.setHours(0, 0, 0, 0)
  const surveys = session.user.tenantId
    ? await db.survey.findMany({
        where: {
          tenantId: session.user.tenantId,
          isActive: true,
          startsAt: { lte: new Date() },
          OR: [{ endsAt: null }, { endsAt: { gte: inicioDeHoje } }],
        },
        orderBy: { createdAt: "desc" },
        take: 3,
      })
    : []
  const myResponses = surveys.length
    ? await db.surveyResponse.findMany({
        where: { userId: session.user.id, surveyId: { in: surveys.map((s) => s.id) } },
      })
    : []
  const respondedIds = new Set(myResponses.map((r) => r.surveyId))

  async function respondSurvey(formData: FormData) {
    "use server"
    const sess = await auth()
    if (!sess?.user.tenantId) return

    const surveyId = (formData.get("surveyId") as string) || ""
    const rating = parseInt(formData.get("rating") as string, 10)
    const comment = ((formData.get("comment") as string) || "").trim() || null
    if (!surveyId || Number.isNaN(rating) || rating < 1 || rating > 5) return

    // Garante que a pesquisa é da escola do responsável e está no período de coleta
    const corte = new Date()
    corte.setHours(0, 0, 0, 0)
    const survey = await db.survey.findFirst({
      where: {
        id: surveyId,
        tenantId: sess.user.tenantId,
        isActive: true,
        startsAt: { lte: new Date() },
        OR: [{ endsAt: null }, { endsAt: { gte: corte } }],
      },
    })
    if (!survey) return

    await db.surveyResponse.upsert({
      where: { surveyId_userId: { surveyId, userId: sess.user.id } },
      update: { rating, comment },
      create: { surveyId, userId: sess.user.id, rating, comment },
    })
    revalidatePath("/dashboard/responsavel")
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Olá, {userName}!
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Bem-vindo ao sistema {tenant?.name ?? "escolar"}.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
          <Clock className="h-5 w-5 text-yellow-500" />
          <div>
            <p className="text-xs font-semibold text-gray-700">Horário de Funcionamento</p>
            <p className="text-xs text-gray-500">Segunda a Sexta</p>
            <span className="mt-0.5 inline-block rounded-full bg-yellow-400 px-2.5 py-0.5 text-xs font-bold text-white">
              07h às 18h
            </span>
          </div>
        </div>
      </div>

      {/* Agenda do Dia */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100">
              <Calendar className="h-5 w-5 text-blue-600" />
            </div>
            <CardTitle>Agenda do Dia</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {todayAgenda ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl bg-blue-50 p-4">
                <h3 className="mb-3 text-sm font-semibold text-blue-800">
                  Atividade realizada em sala
                </h3>
                <ul className="space-y-1.5">
                  {todayAgenda.activitiesDone.map((a: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-blue-700">
                      <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-blue-500" />
                      {a}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-yellow-50 p-4">
                <h3 className="mb-3 text-sm font-semibold text-yellow-800">
                  Atividade para casa
                </h3>
                <ul className="space-y-1.5">
                  {todayAgenda.activitiesHome.map((a: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-yellow-700">
                      <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-yellow-500" />
                      {a}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-gray-50 py-8 text-center">
              <p className="text-sm text-gray-500">Nenhuma agenda registrada para hoje.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Ações rápidas */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <QuickActionCard
          title="Solicitar Declarações"
          description="Solicite declarações escolares e do Bolsa Família de forma rápida e prática."
          icon={<FileText className="h-6 w-6 text-blue-600" />}
          href="/dashboard/responsavel/declaracoes"
          actionLabel="Solicitar"
          color="blue"
        />
        <QuickActionCard
          title="Boletim Escolar"
          description="Acompanhe o desempenho escolar do aluno através do boletim."
          icon={<BarChart2 className="h-6 w-6 text-yellow-600" />}
          href="/dashboard/responsavel/boletim"
          actionLabel="Acessar"
          color="yellow"
        />
        <QuickActionCard
          title="Agenda Escolar"
          description="Fique por dentro das datas comemorativas e eventos da escola."
          icon={<Calendar className="h-6 w-6 text-blue-600" />}
          href="/dashboard/responsavel/agenda-escolar"
          actionLabel="Visualizar"
          color="blue"
        />
        <QuickActionCard
          title="Relatório Individual do Aluno"
          description="Solicite o relatório individual com o desenvolvimento do aluno."
          icon={<ClipboardList className="h-6 w-6 text-yellow-600" />}
          href="/dashboard/responsavel/relatorio"
          actionLabel="Solicitar"
          color="yellow"
        />
      </div>

      {/* Banner informativo */}
      <div className="rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 p-5 text-white shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
            </svg>
          </div>
          <div>
            <p className="font-semibold">Fique sempre informado!</p>
            <p className="mt-0.5 text-sm text-blue-100">
              Acompanhe as atividades, comunicados e eventos da nossa escola de forma prática e rápida.
            </p>
          </div>
        </div>
      </div>

      {/* Pesquisas da escola */}
      {surveys.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">A escola quer ouvir você</h2>
          {surveys.map((survey) => {
            const answered = respondedIds.has(survey.id)
            return (
              <Card key={survey.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <CardTitle>{survey.title}</CardTitle>
                      {survey.description && (
                        <p className="mt-1 text-sm text-gray-500">{survey.description}</p>
                      )}
                      {survey.eventDate && (
                        <p className="mt-0.5 text-xs text-gray-400">
                          Evento em {formatDate(survey.eventDate)}
                        </p>
                      )}
                    </div>
                    {answered && (
                      <span className="flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700">
                        <CheckCircle className="h-3.5 w-3.5" />
                        Respondida
                      </span>
                    )}
                  </div>
                </CardHeader>
                {!answered && (
                  <CardContent>
                    <form action={respondSurvey} className="space-y-3">
                      <input type="hidden" name="surveyId" value={survey.id} />
                      <div>
                        <p className="mb-1.5 text-sm font-medium text-gray-700">Sua avaliação</p>
                        <div className="flex gap-4">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <label
                              key={n}
                              className="flex cursor-pointer flex-col items-center gap-1 text-xs text-gray-600"
                            >
                              <input
                                type="radio"
                                name="rating"
                                value={n}
                                required
                                className="h-4 w-4 border-gray-300"
                              />
                              <span className="flex items-center gap-0.5">
                                {n} <Star className="h-3 w-3 text-yellow-500" />
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                      <textarea
                        name="comment"
                        rows={2}
                        placeholder="Deixe um comentário (opcional)"
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                      <div className="flex justify-end">
                        <SubmitButton size="sm" pendingText="Enviando...">Enviar resposta</SubmitButton>
                      </div>
                    </form>
                  </CardContent>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

function QuickActionCard({
  title,
  description,
  icon,
  href,
  actionLabel,
  color,
}: {
  title: string
  description: string
  icon: React.ReactNode
  href: string
  actionLabel: string
  color: "blue" | "yellow"
}) {
  return (
    <Card className="flex flex-col">
      <CardContent className="flex flex-1 flex-col p-5">
        <div className={`mb-3 flex h-11 w-11 items-center justify-center rounded-xl ${color === "blue" ? "bg-blue-100" : "bg-yellow-100"}`}>
          {icon}
        </div>
        <h3 className="font-semibold text-gray-900">{title}</h3>
        <p className="mt-1 flex-1 text-xs text-gray-500">{description}</p>
        <Link href={href} className="mt-4">
          <Button
            variant={color === "yellow" ? "warning" : "default"}
            size="sm"
            className="w-full"
          >
            {actionLabel}
          </Button>
        </Link>
      </CardContent>
    </Card>
  )
}
