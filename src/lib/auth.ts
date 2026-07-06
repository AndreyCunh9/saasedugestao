import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { db } from "@/lib/db"
import type { UserRole } from "@/generated/prisma/enums"

export const { handlers, signIn, signOut, auth } = NextAuth({
  // Aceita o host da requisição (necessário para túneis como ngrok e para
  // implantação atrás de proxy). A URL é derivada de cada requisição.
  trustHost: true,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "E-mail", type: "email" },
        password: { label: "Senha", type: "password" },
        tenantSlug: { label: "Escola", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null

        const user = await db.user.findUnique({
          where: { email: credentials.email as string },
          include: {
            tenants: {
              where: { isActive: true },
              include: { tenant: true },
            },
          },
        })

        if (!user || !user.passwordHash || !user.isActive) return null

        const isValid = await bcrypt.compare(
          credentials.password as string,
          user.passwordHash
        )
        if (!isValid) return null

        const tenantSlug = credentials.tenantSlug as string | undefined
        let activeTenant = user.tenants[0]

        if (tenantSlug) {
          activeTenant =
            user.tenants.find((ut: (typeof user.tenants)[0]) => ut.tenant.slug === tenantSlug) ??
            user.tenants[0]
        }

        // Sem vínculo ativo com nenhuma escola (ex.: professor desligado),
        // o acesso é negado — exceto para o super admin da plataforma.
        if (!user.isSuperAdmin && !activeTenant) return null

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          isSuperAdmin: user.isSuperAdmin,
          tenantId: activeTenant?.tenantId ?? null,
          tenantSlug: activeTenant?.tenant.slug ?? null,
          tenantName: activeTenant?.tenant.name ?? null,
          role: activeTenant?.role ?? null,
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.isSuperAdmin = (user as any).isSuperAdmin
        token.tenantId = (user as any).tenantId
        token.tenantSlug = (user as any).tenantSlug
        token.tenantName = (user as any).tenantName
        token.role = (user as any).role
      }
      return token
    },
    async session({ session, token }) {
      session.user.id = token.id as string
      session.user.isSuperAdmin = token.isSuperAdmin as boolean
      session.user.tenantId = token.tenantId as string | null
      session.user.tenantSlug = token.tenantSlug as string | null
      session.user.tenantName = token.tenantName as string | null
      session.user.role = token.role as UserRole | null
      return session
    },
  },
})
