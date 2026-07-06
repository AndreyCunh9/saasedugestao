import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { Calendar } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatDate } from "@/lib/utils"

const typeLabel: Record<string, string> = {
  FERIADO: "Feriado",
  EVENTO: "Evento",
  REUNIAO: "Reunião",
  RECESSO: "Recesso",
  PROVA: "Prova",
  ENTREGA_BOLETIM: "Entrega de Boletim",
  OUTRO: "Outro",
}

const typeVariant: Record<string, "default" | "success" | "warning" | "destructive" | "secondary"> = {
  FERIADO: "destructive",
  EVENTO: "default",
  REUNIAO: "warning",
  RECESSO: "secondary",
  PROVA: "warning",
  ENTREGA_BOLETIM: "success",
  OUTRO: "secondary",
}

export default async function AgendaEscolarPage() {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  const events = await db.schoolCalendar.findMany({
    where: {
      tenantId: session.user.tenantId,
      date: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
    },
    orderBy: { date: "asc" },
    take: 50,
  })

  // Agrupa por mês/ano
  const groups = new Map<string, typeof events>()
  for (const event of events) {
    const key = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", month: "long", year: "numeric" }).format(event.date)
    const list = groups.get(key) ?? []
    list.push(event)
    groups.set(key, list)
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Agenda Escolar</h1>
        <p className="text-sm text-gray-500">Datas comemorativas, eventos e feriados da escola</p>
      </div>

      {events.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Calendar className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm text-gray-500">Nenhum evento futuro cadastrado.</p>
          </CardContent>
        </Card>
      ) : (
        Array.from(groups.entries()).map(([month, monthEvents]) => (
          <Card key={month}>
            <CardHeader>
              <CardTitle className="capitalize">{month}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {monthEvents.map((event) => (
                  <div
                    key={event.id}
                    className="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50 p-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 flex-col items-center justify-center rounded-lg bg-white shadow-sm ring-1 ring-gray-200">
                        <span className="text-lg font-bold leading-none text-gray-900">
                          {new Date(event.date).getUTCDate()}
                        </span>
                        <span className="text-[10px] uppercase text-gray-500">
                          {new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", month: "short" }).format(event.date).replace(".", "")}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{event.title}</p>
                        {event.description && (
                          <p className="text-xs text-gray-500">{event.description}</p>
                        )}
                        {event.endDate && (
                          <p className="text-xs text-gray-400">
                            Até {formatDate(event.endDate)}
                          </p>
                        )}
                      </div>
                    </div>
                    <Badge variant={typeVariant[event.type] ?? "secondary"}>
                      {typeLabel[event.type] ?? event.type}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )
}
