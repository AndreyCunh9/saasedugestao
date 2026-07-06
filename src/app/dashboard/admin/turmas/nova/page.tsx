import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SubmitButton } from "@/components/ui/submit-button"
import { Input } from "@/components/ui/input"
import Link from "next/link"

export default async function NovaTurmaPage() {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  const teachers = await db.userTenant.findMany({
    where: { tenantId: session.user.tenantId, role: "PROFESSOR", isActive: true },
    include: { user: { select: { id: true, name: true } } },
    orderBy: { user: { name: "asc" } },
  })

  async function createClass(formData: FormData) {
    "use server"
    const sess = await auth()
    if (!sess?.user.tenantId) return

    const name = formData.get("name") as string
    const grade = formData.get("grade") as string
    const shift = formData.get("shift") as string
    const year = parseInt(formData.get("year") as string)
    const maxStudents = parseInt(formData.get("maxStudents") as string) || 30
    const room = (formData.get("room") as string) || null
    const teacherId = (formData.get("teacherId") as string) || null

    if (!name || !grade || !shift || isNaN(year)) return

    const cls = await db.class.create({
      data: {
        tenantId: sess.user.tenantId,
        name,
        grade,
        shift: shift as any,
        year,
        maxStudents,
        room,
        isActive: true,
      },
    })

    if (teacherId) {
      await db.teacherClass.create({
        data: { classId: cls.id, teacherId, isMain: true },
      })
    }

    redirect("/dashboard/admin/turmas")
  }

  const currentYear = new Date().getFullYear()

  return (
    <div className="p-6 max-w-xl">
      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/dashboard/admin/turmas"
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Turmas
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm font-medium text-gray-900">Nova Turma</span>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Nova Turma</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createClass} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Nome da turma <span className="text-red-500">*</span>
                </label>
                <Input name="name" required placeholder="Ex: 3º Ano A" />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Série / Nível <span className="text-red-500">*</span>
                </label>
                <Input name="grade" required placeholder="Ex: 3º Ano" />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Turno <span className="text-red-500">*</span>
                </label>
                <select
                  name="shift"
                  required
                  className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="MANHA">Manhã</option>
                  <option value="TARDE">Tarde</option>
                  <option value="NOITE">Noite</option>
                  <option value="INTEGRAL">Integral</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Ano letivo <span className="text-red-500">*</span>
                </label>
                <Input
                  name="year"
                  type="number"
                  required
                  defaultValue={currentYear}
                  min={2020}
                  max={2030}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Máx. alunos
                </label>
                <Input name="maxStudents" type="number" defaultValue={30} min={1} />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Sala
                </label>
                <Input name="room" placeholder="Ex: Sala 101" />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Professor titular
                </label>
                <select
                  name="teacherId"
                  className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">Selecionar professor...</option>
                  {teachers.map((t) => (
                    <option key={t.user.id} value={t.user.id}>
                      {t.user.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Link href="/dashboard/admin/turmas">
                <Button type="button" variant="outline">Cancelar</Button>
              </Link>
              <SubmitButton pendingText="Criando...">Criar turma</SubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
