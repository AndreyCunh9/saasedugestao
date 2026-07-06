import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect, notFound } from "next/navigation"
import { ArrowLeft, Star } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatDate, getInitials, surveyPeriodStatus } from "@/lib/utils"
import Link from "next/link"

export default async function PesquisaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  const { id } = await params

  const survey = await db.survey.findFirst({
    where: { id, tenantId: session.user.tenantId },
    include: { responses: { orderBy: { createdAt: "desc" } } },
  })
  if (!survey) notFound()

  // Nomes dos respondentes
  const userIds = survey.responses.map((r) => r.userId)
  const users = await db.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, name: true },
  })
  const nameById = new Map(users.map((u) => [u.id, u.name]))

  const total = survey.responses.length
  const media = total > 0 ? survey.responses.reduce((s, r) => s + r.rating, 0) / total : null
  const porNota = [5, 4, 3, 2, 1].map((n) => ({
    nota: n,
    qtd: survey.responses.filter((r) => r.rating === n).length,
  }))

  return (
    <div className="p-6 max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard/admin/pesquisas"
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Pesquisas
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm font-medium text-gray-900">Respostas</span>
      </div>

      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-gray-900">{survey.title}</h1>
          {(() => {
            const st = surveyPeriodStatus(survey)
            return (
              <Badge variant={st === "ABERTA" ? "success" : st === "AGENDADA" ? "default" : "secondary"}>
                {st === "ABERTA" ? "Aberta" : st === "AGENDADA" ? "Agendada" : "Encerrada"}
              </Badge>
            )
          })()}
        </div>
        {survey.description && <p className="mt-1 text-sm text-gray-500">{survey.description}</p>}
        <p className="mt-0.5 text-xs text-gray-400">
          {survey.eventDate ? `Evento em ${formatDate(survey.eventDate)} • ` : ""}
          Respostas de {formatDate(survey.startsAt)}
          {survey.endsAt ? ` até ${formatDate(survey.endsAt)}` : " (sem prazo)"}
        </p>
      </div>

      {/* Resumo */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-yellow-100">
              <Star className="h-5 w-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {media !== null ? media.toFixed(1).replace(".", ",") : "—"}
              </p>
              <p className="text-sm text-gray-500">Nota média ({total} resposta{total === 1 ? "" : "s"})</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            {porNota.map((n) => (
              <div key={n.nota} className="flex items-center gap-2 text-xs">
                <span className="w-3 font-medium text-gray-600">{n.nota}</span>
                <Star className="h-3 w-3 text-yellow-500" />
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-yellow-400"
                    style={{ width: total > 0 ? `${(n.qtd / total) * 100}%` : "0%" }}
                  />
                </div>
                <span className="w-6 text-right text-gray-500">{n.qtd}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Respostas individuais */}
      <Card>
        <CardHeader>
          <CardTitle>Respostas</CardTitle>
        </CardHeader>
        <CardContent>
          {survey.responses.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">
              Nenhuma resposta ainda. As famílias veem a pesquisa na página inicial do portal.
            </p>
          ) : (
            <div className="space-y-3">
              {survey.responses.map((r) => (
                <div key={r.id} className="rounded-lg border border-gray-100 bg-gray-50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                        {getInitials(nameById.get(r.userId) ?? "?")}
                      </div>
                      <p className="text-sm font-medium text-gray-900">
                        {nameById.get(r.userId) ?? "Responsável"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`h-4 w-4 ${n <= r.rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`}
                        />
                      ))}
                    </div>
                  </div>
                  {r.comment && <p className="mt-2 text-sm text-gray-600">{r.comment}</p>}
                  <p className="mt-1 text-xs text-gray-400">{formatDate(r.createdAt)}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
