import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { attachResponsibleToStudent, parseResponsibleForm } from "@/lib/responsaveis"
import { ArrowLeft } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SubmitButton } from "@/components/ui/submit-button"
import { Input } from "@/components/ui/input"
import Link from "next/link"

export default async function NovoAlunoPage() {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  const classes = await db.class.findMany({
    where: { tenantId: session.user.tenantId, isActive: true },
    select: { id: true, name: true, grade: true },
    orderBy: { name: "asc" },
  })

  async function createStudent(formData: FormData) {
    "use server"
    const sess = await auth()
    if (!sess?.user.tenantId) return

    const name = formData.get("name") as string
    const birthDate = new Date(formData.get("birthDate") as string)
    const gender = formData.get("gender") as string | null
    const cpf = (formData.get("cpf") as string) || null
    const address = (formData.get("address") as string) || null
    const city = (formData.get("city") as string) || null
    const state = (formData.get("state") as string) || null
    const classId = (formData.get("classId") as string) || null
    const bolsaFamilia = formData.get("bolsaFamilia") === "on"

    if (!name || !birthDate) return

    const student = await db.student.create({
      data: {
        tenantId: sess.user.tenantId,
        name,
        birthDate,
        gender: gender as any || null,
        cpf,
        address,
        city,
        state,
        bolsaFamilia,
      },
    })

    if (classId) {
      // Garante que a turma pertence à escola da sessão
      const turma = await db.class.findFirst({
        where: { id: classId, tenantId: sess.user.tenantId },
        select: { id: true },
      })
      if (turma) {
        await db.classStudent.create({
          data: { classId, studentId: student.id, isActive: true },
        })
      }
    }

    // Responsável (opcional): cria a ficha e, se solicitado, o acesso ao portal
    const responsibleInput = parseResponsibleForm(formData)
    if (responsibleInput) {
      await attachResponsibleToStudent(sess.user.tenantId, student.id, responsibleInput)
    }

    redirect(`/dashboard/admin/alunos/${student.id}`)
  }

  return (
    <div className="p-6 max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/dashboard/admin/alunos"
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Alunos
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm font-medium text-gray-900">Novo Aluno</span>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Cadastrar Aluno</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createStudent} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Nome completo <span className="text-red-500">*</span>
                </label>
                <Input name="name" required placeholder="Nome do aluno" />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Data de nascimento <span className="text-red-500">*</span>
                </label>
                <Input name="birthDate" type="date" required />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Gênero
                </label>
                <select
                  name="gender"
                  className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">Selecionar...</option>
                  <option value="MASCULINO">Masculino</option>
                  <option value="FEMININO">Feminino</option>
                  <option value="OUTRO">Outro</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">CPF</label>
                <Input name="cpf" placeholder="000.000.000-00" />
                <p className="mt-1 text-xs text-gray-400">
                  Necessário para gerar o acesso da família ao portal.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Turma</label>
                <select
                  name="classId"
                  className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">Selecionar turma...</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.grade}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Endereço</label>
                <Input name="address" placeholder="Rua, número, bairro" />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Cidade</label>
                <Input name="city" placeholder="Cidade" />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Estado</label>
                <Input name="state" placeholder="BA" maxLength={2} />
              </div>

              <div className="sm:col-span-2">
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer">
                  <input type="checkbox" name="bolsaFamilia" className="h-4 w-4 rounded border-gray-300" />
                  Beneficiário do Bolsa Família
                </label>
              </div>
            </div>

            {/* Responsável */}
            <div className="border-t border-gray-100 pt-4">
              <h3 className="text-sm font-semibold text-gray-900">Responsável</h3>
              <p className="mt-0.5 text-xs text-gray-500">
                Opcional — preencha para registrar o responsável e, se desejar, liberar o acesso ao portal da família.
              </p>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Nome do responsável</label>
                  <Input name="respName" placeholder="Nome completo" />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Parentesco</label>
                  <select
                    name="respRelationship"
                    className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">Selecionar...</option>
                    <option value="Mãe">Mãe</option>
                    <option value="Pai">Pai</option>
                    <option value="Avó">Avó</option>
                    <option value="Avô">Avô</option>
                    <option value="Tia">Tia</option>
                    <option value="Tio">Tio</option>
                    <option value="Responsável legal">Responsável legal</option>
                    <option value="Outro">Outro</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Telefone</label>
                  <Input name="respPhone" placeholder="(00) 00000-0000" />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">CPF</label>
                  <Input name="respCpf" placeholder="000.000.000-00" />
                </div>

                <div className="sm:col-span-2">
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer">
                    <input type="checkbox" name="respCreateAccess" className="h-4 w-4 rounded border-gray-300" />
                    Criar acesso ao portal do responsável
                  </label>
                  <p className="mt-1.5 rounded-lg bg-blue-50 p-3 text-xs text-blue-700">
                    O acesso é gerado automaticamente: <strong>login</strong> = CPF do aluno (somente números)
                    @ domínio da escola e <strong>senha</strong> = data de nascimento do aluno (DDMMAAAA).
                    Requer o CPF do aluno preenchido acima.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Link href="/dashboard/admin/alunos">
                <Button type="button" variant="outline">Cancelar</Button>
              </Link>
              <SubmitButton pendingText="Cadastrando...">Cadastrar aluno</SubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
