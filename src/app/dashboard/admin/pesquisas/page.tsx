import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import Link from "next/link"
import { BarChart2, Plus, Star } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatDate, surveyPeriodStatus } from "@/lib/utils"

const periodBadge: Record<string, { label: string; variant: "success" | "default" | "secondary" }> = {
  ABERTA: { label: "Aberta", variant: "success" },
  AGENDADA: { label: "Agendada", variant: "default" },
  ENCERRADA: { label: "Encerrada", variant: "secondary" },
}

const ADMIN_ROLES = ["ADMIN_ESCOLA", "DIRETOR", "COORDENADOR", "SECRETARIA"]

export default async function PesquisasPage() {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  const surveys = await db.survey.findMany({
    where: { tenantId: session.user.tenantId },
    include: { responses: { select: { rating: true } } },
    orderBy: { createdAt: "desc" },
  })

  async function toggleSurvey(formData: FormData) {
    "use server"
    const sess = await auth()
    if (!sess?.user.tenantId) return
    const role = sess.user.role
    if (!sess.user.isSuperAdmin && (!role || !ADMIN_ROLES.includes(role))) return

    const id = formData.get("id") as string
    const active = formData.get("active") === "1"
    if (!id) return

    await db.survey.updateMany({
      where: { id, tenantId: sess.user.tenantId },
      data: { isActive: active },
    })
    revalidatePath("/dashboard/admin/pesquisas")
    revalidatePath("/dashboard/responsavel")
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pesquisas</h1>
          <p className="text-sm text-gray-500">
            Pergunte às famílias e acompanhe as respostas
          </p>
        </div>
        <Link href="/dashboard/admin/pesquisas/nova">
          <Button>
            <Plus className="h-4 w-4" />
            Nova Pesquisa
          </Button>
        </Link>
      </div>

      {surveys.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <BarChart2 className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm text-gray-500">
              Nenhuma pesquisa criada. Crie a primeira — ela aparece na página inicial dos responsáveis.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {surveys.map((s) => {
            const total = s.responses.length
            const media =
              total > 0
                ? s.responses.reduce((sum, r) => sum + r.rating, 0) / total
                : null
            const period = periodBadge[surveyPeriodStatus(s)]
            return (
              <Card key={s.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="font-semibold text-gray-900">{s.title}</h2>
                      <Badge variant={period.variant}>{period.label}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-gray-500">
                      {s.eventDate ? `Evento em ${formatDate(s.eventDate)} • ` : ""}
                      Respostas de {formatDate(s.startsAt)}
                      {s.endsAt ? ` até ${formatDate(s.endsAt)}` : " (sem prazo)"}
                    </p>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-center">
                      <p className="text-lg font-bold text-gray-900">{total}</p>
                      <p className="text-xs text-gray-500">Respostas</p>
                    </div>
                    <div className="text-center">
                      <p className="flex items-center gap-1 text-lg font-bold text-gray-900">
                        <Star className="h-4 w-4 text-yellow-500" />
                        {media !== null ? media.toFixed(1).replace(".", ",") : "—"}
                      </p>
                      <p className="text-xs text-gray-500">Média</p>
                    </div>
                    <div className="flex gap-2">
                      <Link href={`/dashboard/admin/pesquisas/${s.id}`}>
                        <Button size="sm" variant="outline">Ver respostas</Button>
                      </Link>
                      <form action={toggleSurvey}>
                        <input type="hidden" name="id" value={s.id} />
                        <input type="hidden" name="active" value={s.isActive ? "0" : "1"} />
                        <Button size="sm" variant={s.isActive ? "destructive" : "success"} type="submit">
                          {s.isActive ? "Encerrar" : "Reabrir"}
                        </Button>
                      </form>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
