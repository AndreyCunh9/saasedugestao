"use server"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { revalidatePath } from "next/cache"

const ADMIN_ROLES = ["ADMIN_ESCOLA", "DIRETOR", "COORDENADOR", "SECRETARIA"]

async function requireAdminSession() {
  const session = await auth()
  if (!session?.user.tenantId) return null
  const role = session.user.role
  if (!session.user.isSuperAdmin && (!role || !ADMIN_ROLES.includes(role))) return null
  return session
}

/**
 * Inativa ou reativa a matrícula de um aluno.
 * Ao inativar, encerra também os vínculos com turmas — o aluno sai da
 * chamada, do diário e do portal do responsável, mas todo o histórico
 * (notas, frequência, cobranças) é preservado.
 */
export async function setStudentActive(formData: FormData) {
  const session = await requireAdminSession()
  if (!session) return

  const studentId = (formData.get("studentId") as string) || ""
  const active = formData.get("active") === "1"
  if (!studentId) return

  const student = await db.student.findFirst({
    where: { id: studentId, tenantId: session.user.tenantId! },
    select: { id: true },
  })
  if (!student) return

  const tenantId = session.user.tenantId!

  await db.student.update({
    where: { id: studentId },
    data: { isActive: active },
  })

  if (!active) {
    await db.classStudent.updateMany({
      where: { studentId },
      data: { isActive: false },
    })
  }

  // Cascata para os responsáveis com acesso ao portal
  const links = await db.responsibleStudent.findMany({
    where: { studentId },
    include: { responsible: { select: { userId: true } } },
  })

  for (const link of links) {
    const userId = link.responsible.userId
    if (!userId) continue

    if (!active) {
      // Só corta o acesso do responsável se ele não tiver OUTRO filho ativo nesta escola
      const outrosAtivos = await db.responsibleStudent.count({
        where: {
          responsibleId: link.responsibleId,
          studentId: { not: studentId },
          student: { tenantId, isActive: true },
        },
      })
      if (outrosAtivos === 0) {
        await db.userTenant.updateMany({
          where: { userId, tenantId, role: "RESPONSAVEL" },
          data: { isActive: false },
        })
      }
    } else {
      // Ao reativar o aluno, reativa o acesso dos responsáveis dele
      await db.userTenant.updateMany({
        where: { userId, tenantId, role: "RESPONSAVEL" },
        data: { isActive: true },
      })
    }
  }

  revalidatePath("/dashboard/admin/alunos")
  revalidatePath(`/dashboard/admin/alunos/${studentId}`)
}

/**
 * Inativa ou reativa o vínculo de um professor com a escola.
 * Ao inativar, remove as atribuições de turma e o professor perde o acesso
 * (o login só considera vínculos ativos). O histórico de notas, chamadas e
 * diários lançados por ele é preservado. Se o professor atuar em outra
 * escola da plataforma, o acesso à outra escola não é afetado.
 */
export async function setTeacherActive(formData: FormData) {
  const session = await requireAdminSession()
  if (!session) return

  const userId = (formData.get("userId") as string) || ""
  const active = formData.get("active") === "1"
  if (!userId) return

  const link = await db.userTenant.findFirst({
    where: { userId, tenantId: session.user.tenantId!, role: "PROFESSOR" },
  })
  if (!link) return

  await db.userTenant.update({
    where: { id: link.id },
    data: { isActive: active },
  })

  if (!active) {
    await db.teacherClass.deleteMany({
      where: {
        teacherId: userId,
        class: { tenantId: session.user.tenantId! },
      },
    })
  }

  revalidatePath("/dashboard/admin/professores")
}
