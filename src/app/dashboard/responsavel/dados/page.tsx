import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { User } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatDate, getInitials } from "@/lib/utils"
import { getResponsibleWithStudents, pickStudent } from "@/lib/responsavel"
import { StudentSelector } from "@/components/responsavel/student-selector"

function InfoRow({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex justify-between gap-4 py-2 text-sm">
      <span className="text-gray-500">{label}</span>
      <span className="text-right font-medium text-gray-900">{value || "—"}</span>
    </div>
  )
}

export default async function DadosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const session = await auth()
  if (!session) redirect("/login")

  const params = await searchParams
  const studentIdParam = typeof params.studentId === "string" ? params.studentId : undefined

  const responsible = await getResponsibleWithStudents(session.user.id)
  const student = pickStudent(responsible, studentIdParam)
  const activeClass = student?.classEnrollments[0]?.class

  const allResponsibles = student
    ? await db.responsibleStudent.findMany({
        where: { studentId: student.id },
        include: { responsible: true },
      })
    : []

  const shiftLabel: Record<string, string> = {
    MANHA: "Manhã",
    TARDE: "Tarde",
    NOITE: "Noite",
    INTEGRAL: "Integral",
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dados do Aluno</h1>
        <p className="text-sm text-gray-500">Informações cadastrais registradas na escola</p>
      </div>

      {responsible && student && (
        <StudentSelector
          responsible={responsible}
          selectedId={student.id}
          basePath="/dashboard/responsavel/dados"
        />
      )}

      {!student ? (
        <Card>
          <CardContent className="py-16 text-center">
            <User className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm text-gray-500">
              Nenhum aluno vinculado ao seu cadastro. Entre em contato com a secretaria.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Cabeçalho do aluno */}
          <Card>
            <CardContent className="flex items-center gap-4 p-5">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-lg font-bold text-blue-700">
                {getInitials(student.name)}
              </div>
              <div className="flex-1">
                <p className="text-lg font-semibold text-gray-900">{student.name}</p>
                <p className="text-sm text-gray-500">
                  Matrícula: {student.enrollmentCode}
                  {activeClass ? ` • ${activeClass.name} (${shiftLabel[activeClass.shift] ?? activeClass.shift})` : ""}
                </p>
              </div>
              <Badge variant={student.isActive ? "success" : "secondary"}>
                {student.isActive ? "Ativo" : "Inativo"}
              </Badge>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            {/* Dados pessoais */}
            <Card>
              <CardHeader>
                <CardTitle>Dados pessoais</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-gray-100">
                <InfoRow label="Data de nascimento" value={formatDate(student.birthDate)} />
                <InfoRow
                  label="Gênero"
                  value={
                    student.gender === "MASCULINO"
                      ? "Masculino"
                      : student.gender === "FEMININO"
                        ? "Feminino"
                        : student.gender
                  }
                />
                <InfoRow label="Matriculado em" value={formatDate(student.enrolledAt)} />
                <InfoRow label="Endereço" value={student.address} />
                <InfoRow
                  label="Cidade/UF"
                  value={student.city ? `${student.city}${student.state ? `/${student.state}` : ""}` : null}
                />
              </CardContent>
            </Card>

            {/* Saúde */}
            <Card>
              <CardHeader>
                <CardTitle>Saúde</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-gray-100">
                <InfoRow label="Tipo sanguíneo" value={student.bloodType} />
                <InfoRow label="Alergias" value={student.allergies} />
                <InfoRow label="Medicações" value={student.medications} />
                <InfoRow label="Observações" value={student.observations} />
              </CardContent>
            </Card>
          </div>

          {/* Responsáveis */}
          <Card>
            <CardHeader>
              <CardTitle>Responsáveis</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {allResponsibles.map((rs) => (
                  <div
                    key={rs.id}
                    className="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50 p-4"
                  >
                    <div>
                      <p className="font-medium text-gray-900">{rs.responsible.name}</p>
                      <p className="text-xs text-gray-500">
                        {rs.responsible.relationship} • {rs.responsible.phone}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {rs.responsible.isMainContact && <Badge>Contato principal</Badge>}
                      {rs.canPickup && <Badge variant="success">Pode buscar</Badge>}
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs text-gray-400">
                Encontrou alguma informação desatualizada? Entre em contato com a secretaria da escola.
              </p>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
