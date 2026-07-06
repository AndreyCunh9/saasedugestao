import { LoginForm } from "@/components/auth/login-form"
import { db } from "@/lib/db"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "Entrar" }

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const escolaSlug = typeof params.escola === "string" ? params.escola : undefined

  let escola = escolaSlug
    ? await db.tenant.findUnique({
        where: { slug: escolaSlug },
        select: { name: true, logoUrl: true, slug: true, isActive: true },
      })
    : null

  // Sem ?escola= na URL: se a plataforma tem UMA única escola ativa,
  // o login assume a identidade dela automaticamente.
  if (!escola) {
    const ativas = await db.tenant.findMany({
      where: { isActive: true },
      select: { name: true, logoUrl: true, slug: true, isActive: true },
      take: 2,
    })
    if (ativas.length === 1) escola = ativas[0]
  }

  const escolaValida = escola?.isActive ? escola : null

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100 p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          {escolaValida?.logoUrl ? (
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-white shadow-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={escolaValida.logoUrl}
                alt={escolaValida.name}
                className="h-full w-full object-contain p-1"
              />
            </div>
          ) : (
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg">
              <svg className="h-9 w-9" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
              </svg>
            </div>
          )}
          <h1 className="text-2xl font-bold text-gray-900">
            {escolaValida?.name ?? "EduGestão"}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {escolaValida ? "Portal da escola" : "Sistema de Gestão Escolar"}
          </p>
        </div>
        <LoginForm tenantSlug={escolaValida?.slug} />
      </div>
    </div>
  )
}
