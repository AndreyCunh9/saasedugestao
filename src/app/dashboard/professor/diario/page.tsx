import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import Link from "next/link"
import { BookOpen } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SubmitButton } from "@/components/ui/submit-button"
import { Input } from "@/components/ui/input"

function todayISO() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, "0")
  const d = String(now.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

export default async function DiarioPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const session = await auth()
  if (!session) redirect("/login")

  const params = await searchParams
  const dateParam = typeof params.date === "string" ? params.date : todayISO()
  const salvo = params.salvo === "1"

  const teacherClasses = await db.teacherClass.findMany({
    where: { teacherId: session.user.id, class: { isActive: true } },
    include: { class: true },
  })

  const classIdParam = typeof params.classId === "string" ? params.classId : teacherClasses[0]?.classId
  const selectedClass = teacherClasses.find((tc) => tc.classId === classIdParam)?.class

  const agendaDate = new Date(dateParam)

  const existingAgenda = selectedClass
    ? await db.dailyAgenda.findFirst({
        where: { classId: selectedClass.id, date: agendaDate },
      })
    : null

  async function saveAgenda(formData: FormData) {
    "use server"
    const sess = await auth()
    if (!sess) redirect("/login")

    const classId = formData.get("classId") as string
    const dateStr = formData.get("date") as string
    if (!classId || !dateStr) return

    // Garante que a turma pertence ao professor logado
    const link = await db.teacherClass.findFirst({
      where: { classId, teacherId: sess.user.id },
    })
    if (!link) return

    const date = new Date(dateStr)
    const subject = ((formData.get("subject") as string) || "Geral").trim()
    const observations = ((formData.get("observations") as string) || "").trim() || null
    const parseLines = (value: FormDataEntryValue | null) =>
      String(value ?? "")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)

    const activitiesDone = parseLines(formData.get("activitiesDone"))
    const activitiesHome = parseLines(formData.get("activitiesHome"))

    await db.dailyAgenda.upsert({
      where: { classId_date_subject: { classId, date, subject } },
      update: { activitiesDone, activitiesHome, observations, teacherId: sess.user.id },
      create: {
        classId,
        teacherId: sess.user.id,
        date,
        subject,
        activitiesDone,
        activitiesHome,
        observations,
      },
    })
    revalidatePath("/dashboard/professor/diario")
    revalidatePath("/dashboard/responsavel")
    redirect(
      `/dashboard/professor/diario?classId=${classId}&date=${dateStr}&salvo=1`
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Diário de Classe</h1>
        <p className="text-sm text-gray-500">
          Registre as atividades do dia — os responsáveis acompanham pela agenda
        </p>
      </div>

      {salvo && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
          <svg className="h-5 w-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
          </svg>
          Diário salvo com sucesso! Os responsáveis já podem ver na agenda do dia.
        </div>
      )}

      {/* Seletor de turma e data */}
      <form method="GET" className="flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Turma</label>
          <select
            name="classId"
            defaultValue={selectedClass?.id}
            className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {teacherClasses.map((tc) => (
              <option key={tc.classId} value={tc.classId}>
                {tc.class.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Data</label>
          <input
            type="date"
            name="date"
            defaultValue={dateParam}
            className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <Button type="submit" variant="outline">Carregar</Button>
      </form>

      {teacherClasses.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm text-gray-500">Nenhuma turma atribuída a você.</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>
              {selectedClass?.name} — {new Date(`${dateParam}T12:00:00`).toLocaleDateString("pt-BR")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form action={saveAgenda} className="space-y-4">
              <input type="hidden" name="classId" value={selectedClass?.id} />
              <input type="hidden" name="date" value={dateParam} />

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Disciplina</label>
                <Input
                  name="subject"
                  placeholder="Geral"
                  defaultValue={existingAgenda?.subject ?? "Geral"}
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Atividades realizadas em sala <span className="text-gray-400">(uma por linha)</span>
                  </label>
                  <textarea
                    name="activitiesDone"
                    rows={6}
                    placeholder={"Contação de história\nAtividade de coordenação motora"}
                    defaultValue={existingAgenda?.activitiesDone.join("\n") ?? ""}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Atividades para casa <span className="text-gray-400">(uma por linha)</span>
                  </label>
                  <textarea
                    name="activitiesHome"
                    rows={6}
                    placeholder={"Atividade da folha sobre as vogais\nLeitura da historinha do caderno"}
                    defaultValue={existingAgenda?.activitiesHome.join("\n") ?? ""}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Observações</label>
                <textarea
                  name="observations"
                  rows={3}
                  placeholder="Observações gerais do dia (opcional)"
                  defaultValue={existingAgenda?.observations ?? ""}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Link href="/dashboard/professor">
                  <Button type="button" variant="outline">Cancelar</Button>
                </Link>
                <SubmitButton variant="success" pendingText="Salvando diário...">
                  {existingAgenda ? "Atualizar diário" : "Salvar diário"}
                </SubmitButton>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
