import { db } from "@/lib/db"
import bcrypt from "bcryptjs"

export interface ResponsibleFormInput {
  name: string
  relationship: string
  phone: string
  cpf: string | null
  isMainContact: boolean
  createAccess: boolean
}

/**
 * Extrai os campos de responsável de um formulário (prefixo "resp").
 * Retorna null quando a seção não foi preenchida (nome/parentesco/telefone
 * são o mínimo para registrar um responsável).
 */
export function parseResponsibleForm(formData: FormData): ResponsibleFormInput | null {
  const name = ((formData.get("respName") as string) || "").trim()
  const relationship = ((formData.get("respRelationship") as string) || "").trim()
  const phone = ((formData.get("respPhone") as string) || "").trim()
  const cpf = ((formData.get("respCpf") as string) || "").trim() || null
  const createAccess = formData.get("respCreateAccess") === "on"

  if (!name || !relationship || !phone) return null
  return { name, relationship, phone, cpf, isMainContact: true, createAccess }
}

/**
 * Domínio de e-mail de acesso da escola: usa o campo `domain` do tenant
 * e, na ausência dele, um subdomínio derivado do slug.
 */
export function tenantEmailDomain(tenant: { domain: string | null; slug: string }) {
  return tenant.domain ?? `${tenant.slug}.edugestao.com.br`
}

/** Login de acesso da família: CPF do aluno (somente dígitos) @ domínio da escola. */
export function studentAccessLogin(studentCpf: string, tenant: { domain: string | null; slug: string }) {
  const cpfDigits = studentCpf.replace(/\D/g, "")
  if (cpfDigits.length !== 11) return null
  return `${cpfDigits}@${tenantEmailDomain(tenant)}`
}

/** Senha inicial da família: data de nascimento do aluno no formato DDMMAAAA. */
export function studentAccessPassword(birthDate: Date) {
  const dd = String(birthDate.getUTCDate()).padStart(2, "0")
  const mm = String(birthDate.getUTCMonth() + 1).padStart(2, "0")
  return `${dd}${mm}${birthDate.getUTCFullYear()}`
}

/**
 * Monta a cadeia completa de acesso do responsável a um aluno:
 * User (login) -> UserTenant (perfil RESPONSAVEL na escola) ->
 * Responsible (ficha) -> ResponsibleStudent (vínculo com o aluno).
 *
 * O acesso é sempre automático: login = CPF do aluno @ domínio da escola e
 * senha inicial = data de nascimento (DDMMAAAA). Exige o CPF do aluno
 * cadastrado; sem CPF, apenas a ficha e o vínculo são criados (sem login).
 * O chamador é responsável por validar sessão, perfil e tenant do aluno.
 */
export async function attachResponsibleToStudent(
  tenantId: string,
  studentId: string,
  input: ResponsibleFormInput
) {
  const student = await db.student.findFirst({
    where: { id: studentId, tenantId },
    select: { id: true, cpf: true, birthDate: true },
  })
  if (!student) return

  let userId: string | null = null

  // 1) Conta de login (automática, exige CPF do aluno)
  if (input.createAccess && student.cpf) {
    const tenant = await db.tenant.findUnique({
      where: { id: tenantId },
      select: { domain: true, slug: true },
    })
    const email = tenant ? studentAccessLogin(student.cpf, tenant) : null

    if (email) {
      const existingUser = await db.user.findUnique({ where: { email } })
      if (existingUser) {
        userId = existingUser.id
      } else {
        const passwordHash = await bcrypt.hash(studentAccessPassword(student.birthDate), 10)
        const user = await db.user.create({
          data: {
            name: input.name,
            email,
            phone: input.phone,
            passwordHash,
            isActive: true,
          },
        })
        userId = user.id
      }

      // 2) Perfil RESPONSAVEL na escola
      const linked = await db.userTenant.findFirst({
        where: { userId, tenantId, role: "RESPONSAVEL" },
      })
      if (!linked) {
        await db.userTenant.create({
          data: { userId, tenantId, role: "RESPONSAVEL", isActive: true },
        })
      }
    }
  }

  // 3) Ficha do responsável (reaproveita a ficha já ligada à conta)
  let responsible = userId ? await db.responsible.findFirst({ where: { userId } }) : null
  if (!responsible) {
    responsible = await db.responsible.create({
      data: {
        name: input.name,
        relationship: input.relationship,
        phone: input.phone,
        cpf: input.cpf,
        isMainContact: input.isMainContact,
        userId,
      },
    })
  }

  // 4) Vínculo com o aluno
  await db.responsibleStudent.upsert({
    where: { responsibleId_studentId: { responsibleId: responsible.id, studentId } },
    update: {},
    create: { responsibleId: responsible.id, studentId, canPickup: true },
  })
}
