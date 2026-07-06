import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect, notFound } from "next/navigation"
import { formatDate, formatCurrency } from "@/lib/utils"
import { addResponsibleToStudent } from "@/app/actions/responsaveis"
import { setStudentActive } from "@/app/actions/inativacao"
import { studentAccessLogin } from "@/lib/responsaveis"
import { GraduationCap, Phone, MapPin, ArrowLeft, UserPlus } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SubmitButton } from "@/components/ui/submit-button"
import { Input } from "@/components/ui/input"
import Link from "next/link"

export default async function AlunoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  const { id } = await params

  const student = await db.student.findFirst({
    where: { id, tenantId: session.user.tenantId },
    include: {
      classEnrollments: {
        where: { isActive: true },
        include: {
          class: {
            include: {
              teachers: {
                where: { isMain: true },
                include: { teacher: { select: { name: true } } },
                take: 1,
              },
            },
          },
        },
      },
      responsibles: {
        include: { responsible: true },
      },
      declarations: {
        orderBy: { requestedAt: "desc" },
        take: 5,
      },
      financialCharges: {
        orderBy: { dueDate: "desc" },
        take: 5,
      },
    },
  })

  if (!student) notFound()

  const tenant = await db.tenant.findUnique({
    where: { id: session.user.tenantId },
    select: { domain: true, slug: true },
  })
  const accessLogin = student.cpf && tenant ? studentAccessLogin(student.cpf, tenant) : null

  const statusVariant: Record<string, "warning" | "success" | "destructive" | "secondary"> = {
    PENDENTE: "warning",
    PAGO: "success",
    VENCIDO: "destructive",
    CANCELADO: "secondary",
    ESTORNADO: "secondary",
    PARCIALMENTE_PAGO: "warning",
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard/admin/alunos"
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Alunos
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm text-gray-900 font-medium">{student.name}</span>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-2xl font-bold text-blue-700">
          {student.name.charAt(0).toUpperCase()}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{student.name}</h1>
          <div className="mt-1 flex items-center gap-3 text-sm text-gray-500">
            <span>{student.enrollmentCode}</span>
            {student.classEnrollments[0] && (
              <>
                <span>•</span>
                <span>{student.classEnrollments[0].class.name}</span>
              </>
            )}
          </div>
        </div>
        <div className="ml-auto flex items-center gap-3">
          {student.bolsaFamilia && <Badge variant="success">Bolsa Família</Badge>}
          <Badge variant={student.isActive ? "success" : "secondary"}>
            {student.isActive ? "Matrícula ativa" : "Matrícula inativa"}
          </Badge>
          <form action={setStudentActive}>
            <input type="hidden" name="studentId" value={student.id} />
            <input type="hidden" name="active" value={student.isActive ? "0" : "1"} />
            <SubmitButton
              size="sm"
              variant={student.isActive ? "destructive" : "success"}
              pendingText="Processando..."
            >
              {student.isActive ? "Inativar matrícula" : "Reativar matrícula"}
            </SubmitButton>
          </form>
        </div>
      </div>

      {!student.isActive && (
        <p className="rounded-lg bg-yellow-50 p-3 text-sm text-yellow-700">
          Aluno com matrícula inativa: ele não aparece na chamada, no diário nem no portal do
          responsável. O histórico de notas, frequência e cobranças permanece registrado. Ao
          reativar, matricule-o novamente em uma turma.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Dados pessoais */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <GraduationCap className="h-4 w-4" />
              Dados Pessoais
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row label="Nome completo" value={student.name} />
            <Row label="Data de nascimento" value={formatDate(student.birthDate)} />
            {student.gender && <Row label="Gênero" value={student.gender} />}
            {student.cpf && <Row label="CPF" value={student.cpf} />}
            {student.rg && <Row label="RG" value={student.rg} />}
            {student.sus && <Row label="Cartão SUS" value={student.sus} />}
            {student.bloodType && <Row label="Tipo sanguíneo" value={student.bloodType} />}
            {student.nisNumber && <Row label="NIS" value={student.nisNumber} />}
          </CardContent>
        </Card>

        {/* Endereço e saúde */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MapPin className="h-4 w-4" />
              Endereço e Saúde
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {student.address && <Row label="Endereço" value={student.address} />}
            {student.city && <Row label="Cidade" value={`${student.city}${student.state ? ` — ${student.state}` : ""}`} />}
            {student.zipCode && <Row label="CEP" value={student.zipCode} />}
            {student.allergies && <Row label="Alergias" value={student.allergies} />}
            {student.medications && <Row label="Medicamentos" value={student.medications} />}
            {student.observations && <Row label="Observações" value={student.observations} />}
          </CardContent>
        </Card>

        {/* Responsáveis */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Phone className="h-4 w-4" />
              Responsáveis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {student.responsibles.length === 0 ? (
              <p className="text-sm text-gray-500">
                Nenhum responsável cadastrado. Adicione abaixo para a família acompanhar o aluno pelo portal.
              </p>
            ) : (
              <div className="space-y-3">
                {student.responsibles.map((rs) => (
                  <div key={rs.id} className="rounded-lg border border-gray-100 p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium text-gray-900">{rs.responsible.name}</p>
                      <div className="flex gap-1.5">
                        {rs.responsible.isMainContact && (
                          <Badge variant="secondary" className="text-xs">Principal</Badge>
                        )}
                        <Badge variant={rs.responsible.userId ? "success" : "outline"} className="text-xs">
                          {rs.responsible.userId ? "Com acesso ao portal" : "Sem acesso ao portal"}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500">{rs.responsible.relationship}</p>
                    <p className="text-xs text-gray-600 mt-1">{rs.responsible.phone}</p>
                    {rs.responsible.email && (
                      <p className="text-xs text-gray-600">{rs.responsible.email}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Adicionar responsável / conceder acesso */}
            <details className="rounded-lg border border-dashed border-gray-200">
              <summary className="flex cursor-pointer items-center gap-2 p-3 text-sm font-medium text-blue-600 hover:text-blue-700">
                <UserPlus className="h-4 w-4" />
                Adicionar responsável
              </summary>
              <form action={addResponsibleToStudent} className="space-y-3 border-t border-gray-100 p-3">
                <input type="hidden" name="studentId" value={student.id} />

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Nome <span className="text-red-500">*</span>
                    </label>
                    <Input name="respName" required placeholder="Nome completo" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Parentesco <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="respRelationship"
                      required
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
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Telefone <span className="text-red-500">*</span>
                    </label>
                    <Input name="respPhone" required placeholder="(00) 00000-0000" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">CPF</label>
                    <Input name="respCpf" placeholder="000.000.000-00" />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                  <input type="checkbox" name="respMainContact" className="h-4 w-4 rounded border-gray-300" />
                  Contato principal
                </label>

                <label className="flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                  <input type="checkbox" name="respCreateAccess" className="h-4 w-4 rounded border-gray-300" />
                  Criar acesso ao portal do responsável
                </label>

                {accessLogin ? (
                  <p className="rounded-lg bg-blue-50 p-3 text-xs text-blue-700">
                    O acesso será gerado automaticamente: <strong>login</strong> {accessLogin} e{" "}
                    <strong>senha</strong> = data de nascimento do aluno (DDMMAAAA).
                  </p>
                ) : (
                  <p className="rounded-lg bg-yellow-50 p-3 text-xs text-yellow-700">
                    Para gerar o acesso ao portal, cadastre primeiro o CPF do aluno — o login é formado
                    pelo CPF do aluno @ domínio da escola, e a senha é a data de nascimento (DDMMAAAA).
                  </p>
                )}

                <div className="flex justify-end">
                  <SubmitButton size="sm" pendingText="Salvando...">Salvar responsável</SubmitButton>
                </div>
              </form>
            </details>
          </CardContent>
        </Card>

        {/* Cobranças recentes */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Cobranças</CardTitle>
          </CardHeader>
          <CardContent>
            {student.financialCharges.length === 0 ? (
              <p className="text-sm text-gray-500">Nenhuma cobrança registrada.</p>
            ) : (
              <div className="space-y-2">
                {student.financialCharges.map((fc) => (
                  <div key={fc.id} className="flex items-center justify-between text-sm">
                    <div>
                      <p className="font-medium text-gray-900">{fc.description}</p>
                      <p className="text-xs text-gray-500">{formatDate(fc.dueDate)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{formatCurrency(fc.amount)}</p>
                      <Badge variant={statusVariant[fc.status] ?? "secondary"} className="text-xs">
                        {fc.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-gray-500">{label}</span>
      <span className="text-right text-gray-900">{value}</span>
    </div>
  )
}
