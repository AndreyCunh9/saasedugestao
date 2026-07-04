import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { Megaphone, Pin } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatDate } from "@/lib/utils"

export default async function ProfessorComunicadosPage() {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  const communications = await db.communication.findMany({
    where: {
      tenantId: session.user.tenantId,
      publishAt: { lte: new Date() },
      OR: [{ targetRole: null }, { targetRole: "PROFESSOR" }],
      AND: [{ OR: [{ expiresAt: null }, { expiresAt: { gte: new Date() } }] }],
    },
    include: { author: { select: { name: true } } },
    orderBy: [{ isPinned: "desc" }, { publishAt: "desc" }],
    take: 50,
  })

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Comunicados</h1>
        <p className="text-sm text-gray-500">Avisos da coordenação e da direção</p>
      </div>

      {communications.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Megaphone className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm text-gray-500">Nenhum comunicado publicado.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {communications.map((c) => (
            <Card key={c.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {c.isPinned && <Pin className="h-4 w-4 text-yellow-500" />}
                    <h2 className="font-semibold text-gray-900">{c.title}</h2>
                  </div>
                  <Badge variant={c.targetRole ? "default" : "secondary"}>
                    {c.targetRole === "PROFESSOR" ? "Professores" : "Todos"}
                  </Badge>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm text-gray-600">{c.content}</p>
                <p className="mt-3 text-xs text-gray-400">
                  {c.author.name} • {formatDate(c.publishAt)}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
