import { db } from "@/lib/db"

/**
 * Retorna o cadastro de responsável vinculado ao usuário logado,
 * com os alunos e as matrículas ativas de cada um.
 */
export async function getResponsibleWithStudents(userId: string) {
  return db.responsible.findFirst({
    where: { userId },
    include: {
      students: {
        where: { student: { isActive: true } },
        include: {
          student: {
            include: {
              classEnrollments: {
                where: { isActive: true },
                include: { class: true },
              },
            },
          },
        },
      },
    },
  })
}

export type ResponsibleWithStudents = NonNullable<
  Awaited<ReturnType<typeof getResponsibleWithStudents>>
>

export type ResponsibleStudent = ResponsibleWithStudents["students"][number]["student"]

/**
 * Seleciona o aluno ativo da lista do responsável, respeitando o
 * parâmetro ?studentId= quando presente e válido.
 */
export function pickStudent(
  responsible: ResponsibleWithStudents | null,
  studentIdParam?: string
): ResponsibleStudent | null {
  if (!responsible || responsible.students.length === 0) return null
  const students = responsible.students.map((rs) => rs.student)
  return students.find((s) => s.id === studentIdParam) ?? students[0]
}
