import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SubmitButton } from "@/components/ui/submit-button"
import { Input } from "@/components/ui/input"
import Link from "next/link"

export default async function NovoComunicadoPage() {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  async function createCommunication(formData: FormData) {
    "use server"
    const sess = await auth()
    if (!sess?.user.tenantId) return

    const title = formData.get("title") as string
    const content = formData.get("content") as string
    const targetRole = (formData.get("targetRole") as string) || null
    const isPinned = formData.get("isPinned") === "on"
    const publishAt = formData.get("publishAt")
      ? new Date(formData.get("publishAt") as string)
      : new Date()

    if (!title || !content) return

    await db.communication.create({
      data: {
        tenantId: sess.user.tenantId,
        authorId: sess.user.id,
        title,
        content,
        targetRole: targetRole as any || null,
        isPinned,
        publishAt,
      },
    })
    redirect("/dashboard/admin/comunicados")
  }

  return (
    <div className="p-6 max-w-xl">
      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/dashboard/admin/comunicados"
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Comunicados
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm font-medium text-gray-900">Novo Comunicado</span>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Novo Comunicado</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createCommunication} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Título <span className="text-red-500">*</span>
              </label>
              <Input name="title" required placeholder="Título do comunicado" />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Conteúdo <span className="text-red-500">*</span>
              </label>
              <textarea
                name="content"
                required
                rows={6}
                placeholder="Escreva o comunicado aqui..."
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Destinatários
                </label>
                <select
                  name="targetRole"
                  className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">Todos</option>
                  <option value="RESPONSAVEL">Responsáveis</option>
                  <option value="PROFESSOR">Professores</option>
                  <option value="SECRETARIA">Secretaria</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Data de publicação
                </label>
                <Input name="publishAt" type="datetime-local" />
              </div>
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer">
                <input type="checkbox" name="isPinned" className="h-4 w-4 rounded border-gray-300" />
                Fixar no topo
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Link href="/dashboard/admin/comunicados">
                <Button type="button" variant="outline">Cancelar</Button>
              </Link>
              <SubmitButton pendingText="Publicando...">Publicar comunicado</SubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
