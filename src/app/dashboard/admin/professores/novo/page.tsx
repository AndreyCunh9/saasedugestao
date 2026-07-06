import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import bcrypt from "bcryptjs"
import { ArrowLeft } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SubmitButton } from "@/components/ui/submit-button"
import { Input } from "@/components/ui/input"
import Link from "next/link"

export default async function NovoProfessorPage() {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  async function createTeacher(formData: FormData) {
    "use server"
    const sess = await auth()
    if (!sess?.user.tenantId) return

    const name = formData.get("name") as string
    const email = formData.get("email") as string
    const password = formData.get("password") as string
    const phone = (formData.get("phone") as string) || null

    if (!name || !email || !password) return

    const existingUser = await db.user.findUnique({ where: { email } })

    let userId: string

    if (existingUser) {
      userId = existingUser.id
    } else {
      const passwordHash = await bcrypt.hash(password, 10)
      const newUser = await db.user.create({
        data: { name, email, passwordHash, phone, isActive: true },
      })
      userId = newUser.id
    }

    const alreadyLinked = await db.userTenant.findFirst({
      where: { userId, tenantId: sess.user.tenantId, role: "PROFESSOR" },
    })

    if (!alreadyLinked) {
      await db.userTenant.create({
        data: { userId, tenantId: sess.user.tenantId, role: "PROFESSOR", isActive: true },
      })
    }

    redirect("/dashboard/admin/professores")
  }

  return (
    <div className="p-6 max-w-xl">
      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/dashboard/admin/professores"
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Professores
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm font-medium text-gray-900">Novo Professor</span>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Cadastrar Professor</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createTeacher} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Nome completo <span className="text-red-500">*</span>
              </label>
              <Input name="name" required placeholder="Nome do professor" />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                E-mail <span className="text-red-500">*</span>
              </label>
              <Input name="email" type="email" required placeholder="professor@escola.com.br" />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Telefone
              </label>
              <Input name="phone" placeholder="(00) 00000-0000" />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Senha provisória <span className="text-red-500">*</span>
              </label>
              <Input
                name="password"
                type="password"
                required
                placeholder="Mínimo 8 caracteres"
                minLength={8}
              />
              <p className="mt-1 text-xs text-gray-400">
                O professor poderá alterar a senha no primeiro acesso.
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Link href="/dashboard/admin/professores">
                <Button type="button" variant="outline">Cancelar</Button>
              </Link>
              <SubmitButton pendingText="Cadastrando...">Cadastrar professor</SubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
