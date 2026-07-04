import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { db } from "@/lib/db"
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar"

const ADMIN_ROLES = ["ADMIN_ESCOLA", "DIRETOR", "COORDENADOR", "SECRETARIA"]

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  if (!session || !session.user.role || !ADMIN_ROLES.includes(session.user.role)) {
    redirect("/login")
  }

  const tenant = session.user.tenantId
    ? await db.tenant.findUnique({
        where: { id: session.user.tenantId },
        select: { name: true, logoUrl: true, primaryColor: true },
      })
    : null

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <DashboardSidebar
        variant="admin"
        tenantName={tenant?.name}
        tenantLogoUrl={tenant?.logoUrl ?? undefined}
        primaryColor={tenant?.primaryColor}
      />
      <main className="flex-1 overflow-y-auto pt-14 md:pt-0">{children}</main>
    </div>
  )
}
