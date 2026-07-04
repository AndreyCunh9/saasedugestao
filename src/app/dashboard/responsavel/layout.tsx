import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { db } from "@/lib/db"
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar"

export default async function ResponsavelLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  if (!session || session.user.role !== "RESPONSAVEL") redirect("/login")

  let tenantName: string | undefined
  let tenantLogoUrl: string | undefined
  let tenantPrimaryColor: string | undefined

  if (session.user.tenantId) {
    const tenant = await db.tenant.findUnique({
      where: { id: session.user.tenantId },
      select: { name: true, logoUrl: true, primaryColor: true },
    })
    tenantName = tenant?.name
    tenantLogoUrl = tenant?.logoUrl ?? undefined
    tenantPrimaryColor = tenant?.primaryColor
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <DashboardSidebar
        variant="responsavel"
        tenantName={tenantName}
        tenantLogoUrl={tenantLogoUrl}
        primaryColor={tenantPrimaryColor}
      />
      <main className="flex-1 overflow-y-auto pt-14 md:pt-0">
        {children}
      </main>
    </div>
  )
}
