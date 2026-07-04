import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"

export default async function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  if (!session?.user.isSuperAdmin) redirect("/login")

  return (
    <div className="flex h-screen overflow-hidden bg-gray-900">
      <aside className="flex w-64 flex-col border-r border-gray-700 bg-gray-900">
        <div className="flex items-center gap-3 border-b border-gray-700 p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 text-white text-xs font-bold">
            SA
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Super Admin</p>
            <p className="text-xs text-gray-400">EduGestão</p>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {[
            { href: "/super-admin", label: "Dashboard" },
            { href: "/super-admin/escolas", label: "Escolas" },
            { href: "/super-admin/planos", label: "Planos" },
            { href: "/super-admin/usuarios", label: "Usuários" },
            { href: "/super-admin/assinaturas", label: "Assinaturas" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center rounded-lg px-3 py-2.5 text-sm font-medium text-gray-300 transition-colors hover:bg-gray-800 hover:text-white"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="flex-1 overflow-y-auto bg-gray-50">{children}</main>
    </div>
  )
}
