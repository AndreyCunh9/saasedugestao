import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"

export default async function DashboardPage() {
  const session = await auth()
  if (!session) redirect("/login")

  if (session.user.isSuperAdmin) redirect("/super-admin")

  const role = session.user.role

  if (role === "RESPONSAVEL") redirect("/dashboard/responsavel")
  if (role === "PROFESSOR") redirect("/dashboard/professor")
  if (
    role === "ADMIN_ESCOLA" ||
    role === "DIRETOR" ||
    role === "COORDENADOR" ||
    role === "SECRETARIA"
  ) {
    redirect("/dashboard/admin")
  }

  redirect("/login")
}
