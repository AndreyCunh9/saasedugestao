import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const PUBLIC_PATHS = ["/login", "/api/auth", "/_next", "/favicon.ico", "/public"]
const SUPER_ADMIN_PATHS = ["/super-admin"]

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Landing page pública (comparação exata para não liberar todas as rotas)
  if (pathname === "/") {
    return NextResponse.next()
  }

  // Arquivos estáticos servidos de /public (logo, imagens, etc.)
  if (/\.(svg|png|jpe?g|gif|webp|ico|txt|xml|woff2?|ttf)$/i.test(pathname)) {
    return NextResponse.next()
  }

  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next()
  }

  const session = await auth()

  if (!session) {
    const loginUrl = new URL("/login", request.url)
    loginUrl.searchParams.set("callbackUrl", pathname)
    return NextResponse.redirect(loginUrl)
  }

  if (SUPER_ADMIN_PATHS.some((p) => pathname.startsWith(p))) {
    if (!session.user.isSuperAdmin) {
      return NextResponse.redirect(new URL("/dashboard", request.url))
    }
    return NextResponse.next()
  }

  const role = session.user.role

  // Roteamento por perfil
  if (pathname.startsWith("/dashboard")) {
    if (role === "RESPONSAVEL" && !pathname.startsWith("/dashboard/responsavel")) {
      return NextResponse.redirect(new URL("/dashboard/responsavel", request.url))
    }
    if (role === "PROFESSOR" && !pathname.startsWith("/dashboard/professor")) {
      return NextResponse.redirect(new URL("/dashboard/professor", request.url))
    }
    if (
      (role === "SECRETARIA" || role === "ADMIN_ESCOLA" || role === "DIRETOR" || role === "COORDENADOR") &&
      !pathname.startsWith("/dashboard/admin")
    ) {
      return NextResponse.redirect(new URL("/dashboard/admin", request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
