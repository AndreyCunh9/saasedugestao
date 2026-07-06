import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SubmitButton } from "@/components/ui/submit-button"
import { Input } from "@/components/ui/input"
import Link from "next/link"

const ADMIN_ROLES = ["ADMIN_ESCOLA", "DIRETOR", "COORDENADOR", "SECRETARIA"]

export default async function NovaPesquisaPage() {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  async function createSurvey(formData: FormData) {
    "use server"
    const sess = await auth()
    if (!sess?.user.tenantId) return
    const role = sess.user.role
    if (!sess.user.isSuperAdmin && (!role || !ADMIN_ROLES.includes(role))) return

    const title = ((formData.get("title") as string) || "").trim()
    const description = ((formData.get("description") as string) || "").trim() || null
    const eventDateStr = (formData.get("eventDate") as string) || ""
    const startsAtStr = (formData.get("startsAt") as string) || ""
    const endsAtStr = (formData.get("endsAt") as string) || ""
    if (!title) return

    const startsAt = startsAtStr ? new Date(startsAtStr) : new Date()
    const endsAt = endsAtStr ? new Date(endsAtStr) : null
    // Término não pode ser anterior ao início
    if (endsAt && endsAt < startsAt) return

    await db.survey.create({
      data: {
        tenantId: sess.user.tenantId,
        title,
        description,
        eventDate: eventDateStr ? new Date(eventDateStr) : null,
        startsAt,
        endsAt,
        createdBy: sess.user.id,
        isActive: true,
      },
    })
    redirect("/dashboard/admin/pesquisas")
  }

  return (
    <div className="p-6 max-w-xl">
      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/dashboard/admin/pesquisas"
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Pesquisas
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm font-medium text-gray-900">Nova Pesquisa</span>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Nova Pesquisa</CardTitle>
          <p className="text-xs text-gray-400">
            A pesquisa aparece na página inicial dos responsáveis, que respondem com nota
            de 1 a 5 e comentário opcional.
          </p>
        </CardHeader>
        <CardContent>
          <form action={createSurvey} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Pergunta <span className="text-red-500">*</span>
              </label>
              <Input
                name="title"
                required
                placeholder="Ex.: O que acharam da Festa da Família?"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Descrição</label>
              <textarea
                name="description"
                rows={3}
                placeholder="Contexto ou detalhes do evento (opcional)"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Data do evento</label>
              <Input name="eventDate" type="date" />
              <p className="mt-1 text-xs text-gray-400">Opcional — aparece junto à pergunta.</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Início das respostas</label>
                <Input name="startsAt" type="date" className="w-full" />
                <p className="mt-1 text-xs text-gray-400">Em branco = imediato.</p>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Término das respostas</label>
                <Input name="endsAt" type="date" className="w-full" />
                <p className="mt-1 text-xs text-gray-400">
                  A pesquisa sai do portal após esta data. Em branco = sem prazo.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Link href="/dashboard/admin/pesquisas">
                <Button type="button" variant="outline">Cancelar</Button>
              </Link>
              <SubmitButton pendingText="Publicando...">Publicar pesquisa</SubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
