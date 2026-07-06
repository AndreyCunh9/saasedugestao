"use server"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { revalidatePath } from "next/cache"

const ADMIN_ROLES = ["ADMIN_ESCOLA", "DIRETOR", "COORDENADOR", "SECRETARIA"]

/**
 * Sincroniza as turmas de um professor com a seleção enviada (checkboxes).
 * Vínculos desmarcados são removidos; novos são criados como titular.
 * O histórico de chamadas/notas/diários não é afetado (referencia o usuário).
 */
export async function updateTeacherClasses(formData: FormData) {
  const session = await auth()
  if (!session?.user.tenantId) return
  const role = session.user.role
  if (!session.user.isSuperAdmin && (!role || !ADMIN_ROLES.includes(role))) return

  const tenantId = session.user.tenantId
  const userId = (formData.get("userId") as string) || ""
  if (!userId) return

  // Garante que é professor desta escola
  const link = await db.userTenant.findFirst({
    where: { userId, tenantId, role: "PROFESSOR" },
  })
  if (!link) return

  const validClasses = await db.class.findMany({
    where: { tenantId, isActive: true },
    select: { id: true },
  })
  const validIds = new Set(validClasses.map((c) => c.id))
  const desired = new Set(
    (formData.getAll("classIds") as string[]).filter((id) => validIds.has(id))
  )

  const current = await db.teacherClass.findMany({
    where: { teacherId: userId, class: { tenantId } },
  })

  const toRemove = current.filter((tc) => !desired.has(tc.classId)).map((tc) => tc.id)
  if (toRemove.length > 0) {
    await db.teacherClass.deleteMany({ where: { id: { in: toRemove } } })
  }

  const currentIds = new Set(current.map((tc) => tc.classId))
  for (const classId of desired) {
    if (currentIds.has(classId)) continue
    await db.teacherClass.create({
      data: { classId, teacherId: userId, isMain: true },
    })
  }

  revalidatePath("/dashboard/admin/professores")
}
