"use server"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { revalidatePath } from "next/cache"
import { attachResponsibleToStudent, parseResponsibleForm } from "@/lib/responsaveis"

const ADMIN_ROLES = ["ADMIN_ESCOLA", "DIRETOR", "COORDENADOR", "SECRETARIA"]

/**
 * Vincula (e opcionalmente dá acesso ao portal a) um responsável para um
 * aluno já matriculado. Usada na página de detalhe do aluno.
 */
export async function addResponsibleToStudent(formData: FormData) {
  const session = await auth()
  if (!session?.user.tenantId) return
  const role = session.user.role
  if (!session.user.isSuperAdmin && (!role || !ADMIN_ROLES.includes(role))) return

  const studentId = (formData.get("studentId") as string) || ""
  const input = parseResponsibleForm(formData)
  if (!studentId || !input) return

  // Garante que o aluno pertence à escola da sessão
  const student = await db.student.findFirst({
    where: { id: studentId, tenantId: session.user.tenantId },
    select: { id: true },
  })
  if (!student) return

  input.isMainContact = formData.get("respMainContact") === "on"

  await attachResponsibleToStudent(session.user.tenantId, studentId, input)
  revalidatePath(`/dashboard/admin/alunos/${studentId}`)
}
