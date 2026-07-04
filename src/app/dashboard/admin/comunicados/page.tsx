import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { MessageSquare, Plus, Pin } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatDate } from "@/lib/utils"
import Link from "next/link"

const roleLabel: Record<string, string> = {
  PROFESSOR: "Professores",
  RESPONSAVEL: "Responsáveis",
  ALUNO: "Alunos",
  SECRETARIA: "Secretaria",
  COORDENADOR: "Coordenação",
  DIRETOR: "Direção",
  ADMIN_ESCOLA: "Administração",
}

export default async function ComunicadosPage() {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  const communications = await db.communication.findMany({
    where: { tenantId: session.user.tenantId },
    include: {
      author: { select: { name: true } },
      _count: { select: { reads: true } },
    },
    orderBy: [{ isPinned: "desc" }, { publishAt: "desc" }],
    take: 30,
  })

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Comunicados</h1>
          <p className="text-sm text-gray-500">{communications.length} comunicado(s)</p>
        </div>
        <Link href="/dashboard/admin/comunicados/novo">
          <Button>
            <Plus className="h-4 w-4" />
            Novo Comunicado
          </Button>
        </Link>
      </div>

      <div className="space-y-3">
        {communications.length === 0 ? (
          <div className="py-16 text-center">
            <MessageSquare className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm text-gray-500">Nenhum comunicado publicado.</p>
            <Link href="/dashboard/admin/comunicados/novo" className="mt-4 inline-block">
              <Button variant="outline">Criar primeiro comunicado</Button>
            </Link>
          </div>
        ) : (
          communications.map((c) => (
            <Card key={c.id} className={c.isPinned ? "border-blue-200 bg-blue-50/40" : ""}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {c.isPinned && <Pin className="h-4 w-4 flex-shrink-0 text-blue-600" />}
                      <p className="font-semibold text-gray-900 truncate">{c.title}</p>
                    </div>
                    <p className="mt-1 text-sm text-gray-600 line-clamp-2">{c.content}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-400">
                      <span>{c.author.name}</span>
                      <span>•</span>
                      <span>{formatDate(c.publishAt)}</span>
                      <span>•</span>
                      <span>{c._count.reads} leitura(s)</span>
                    </div>
                  </div>
                  <div className="flex flex-shrink-0 flex-col items-end gap-1">
                    {c.targetRole ? (
                      <Badge variant="secondary">{roleLabel[c.targetRole] ?? c.targetRole}</Badge>
                    ) : (
                      <Badge variant="default">Todos</Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
