import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { Calendar, Plus } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"

const typeLabel: Record<string, string> = {
  FERIADO: "Feriado",
  EVENTO: "Evento",
  REUNIAO: "Reunião",
  RECESSO: "Recesso",
  PROVA: "Prova",
  ENTREGA_BOLETIM: "Entrega Boletim",
  OUTRO: "Outro",
}

const typeColor: Record<string, string> = {
  FERIADO: "bg-red-100 text-red-700",
  EVENTO: "bg-blue-100 text-blue-700",
  REUNIAO: "bg-purple-100 text-purple-700",
  RECESSO: "bg-orange-100 text-orange-700",
  PROVA: "bg-yellow-100 text-yellow-700",
  ENTREGA_BOLETIM: "bg-green-100 text-green-700",
  OUTRO: "bg-gray-100 text-gray-700",
}

function formatDateBR(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", day: "2-digit", month: "2-digit", year: "numeric" }).format(date)
}

function getMonthLabel(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", month: "long", year: "numeric" }).format(date)
}

export default async function CalendarioPage() {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  const events = await db.schoolCalendar.findMany({
    where: {
      tenantId: session.user.tenantId,
      date: { gte: new Date(new Date().getFullYear(), 0, 1) },
    },
    orderBy: { date: "asc" },
    take: 100,
  })

  // Group by month
  const byMonth: Record<string, typeof events> = {}
  for (const ev of events) {
    const key = getMonthLabel(ev.date)
    if (!byMonth[key]) byMonth[key] = []
    byMonth[key].push(ev)
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Calendário Escolar</h1>
          <p className="text-sm text-gray-500">{events.length} evento(s) neste ano</p>
        </div>
        <Link href="/dashboard/admin/calendario/novo">
          <Button>
            <Plus className="h-4 w-4" />
            Novo Evento
          </Button>
        </Link>
      </div>

      {Object.keys(byMonth).length === 0 ? (
        <div className="py-16 text-center">
          <Calendar className="mx-auto h-10 w-10 text-gray-300" />
          <p className="mt-3 text-sm text-gray-500">Nenhum evento no calendário.</p>
          <Link href="/dashboard/admin/calendario/novo" className="mt-4 inline-block">
            <Button variant="outline">Adicionar primeiro evento</Button>
          </Link>
        </div>
      ) : (
        Object.entries(byMonth).map(([month, items]) => (
          <Card key={month}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base capitalize">{month}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {items.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center gap-3 rounded-lg border border-gray-100 bg-gray-50 p-3"
                >
                  <div className="text-center w-12 flex-shrink-0">
                    <p className="text-lg font-bold text-gray-900">
                      {new Date(ev.date).getUTCDate().toString().padStart(2, "0")}
                    </p>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900">{ev.title}</p>
                    {ev.description && (
                      <p className="text-xs text-gray-500 mt-0.5">{ev.description}</p>
                    )}
                    {ev.endDate && (
                      <p className="text-xs text-gray-400">até {formatDateBR(ev.endDate)}</p>
                    )}
                  </div>
                  <span className={`flex-shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${typeColor[ev.type] ?? typeColor.OUTRO}`}>
                    {typeLabel[ev.type] ?? ev.type}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )
}
