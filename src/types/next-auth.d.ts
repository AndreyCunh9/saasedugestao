import type { UserRole } from "@/generated/prisma/enums"
import type { DefaultSession } from "next-auth"

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string
      isSuperAdmin: boolean
      tenantId: string | null
      tenantSlug: string | null
      tenantName: string | null
      role: UserRole | null
    }
  }
}
