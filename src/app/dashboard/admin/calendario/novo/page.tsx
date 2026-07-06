import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SubmitButton } from "@/components/ui/submit-button"
import { Input } from "@/components/ui/input"
import Link from "next/link"

export default async function NovoEventoPage() {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  async function createEvent(formData: FormData) {
    "use server"
    const sess = await auth()
    if (!sess?.user.tenantId) return

    const title = formData.get("title") as string
    const description = (formData.get("description") as string) || null
    const date = new Date(formData.get("date") as string)
    const endDateStr = formData.get("endDate") as string
    const endDate = endDateStr ? new Date(endDateStr) : null
    const type = formData.get("type") as string
    const isHoliday = formData.get("isHoliday") === "on"

    if (!title || !date) return

    await db.schoolCalendar.create({
      data: {
        tenantId: sess.user.tenantId,
        title,
        description,
        date,
        endDate,
        type: type as any,
        isHoliday,
      },
    })
    redirect("/dashboard/admin/calendario")
  }

  return (
    <div className="p-6 max-w-xl">
      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/dashboard/admin/calendario"
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Calendário
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm font-medium text-gray-900">Novo Evento</span>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Novo Evento</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createEvent} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Título <span className="text-red-500">*</span>
              </label>
              <Input name="title" required placeholder="Ex: Festa Junina" />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Tipo <span className="text-red-500">*</span>
              </label>
              <select
                name="type"
                required
                className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="EVENTO">Evento</option>
                <option value="FERIADO">Feriado</option>
                <option value="REUNIAO">Reunião</option>
                <option value="RECESSO">Recesso</option>
                <option value="PROVA">Prova</option>
                <option value="ENTREGA_BOLETIM">Entrega de Boletim</option>
                <option value="OUTRO">Outro</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Data <span className="text-red-500">*</span>
                </label>
                <Input name="date" type="date" required />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Data de término
                </label>
                <Input name="endDate" type="date" />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Descrição
              </label>
              <textarea
                name="description"
                rows={3}
                placeholder="Descrição opcional..."
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer">
                <input type="checkbox" name="isHoliday" className="h-4 w-4 rounded border-gray-300" />
                É feriado (dia sem aulas)
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Link href="/dashboard/admin/calendario">
                <Button type="button" variant="outline">Cancelar</Button>
              </Link>
              <SubmitButton pendingText="Adicionando...">Adicionar evento</SubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
