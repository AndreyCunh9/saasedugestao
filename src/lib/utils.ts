import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(value: number | string | { toNumber(): number }) {
  const num = typeof value === "object" ? value.toNumber() : Number(value)
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(num)
}

export function formatDate(date: Date | string, opts?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("pt-BR", {
    // Datas "sem hora" (vencimento, evento, nascimento) são gravadas como
    // meia-noite UTC. Formatar em UTC evita o deslocamento de um dia que
    // ocorreria ao exibir no fuso de Brasília (UTC-3).
    timeZone: "UTC",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...opts,
  }).format(new Date(date))
}

export function formatDateTime(date: Date | string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date))
}

/**
 * Intervalo [início, fim) de "hoje" no fuso de Brasília, expresso em
 * meia-noite UTC — para casar com datas "sem hora" (agenda, evento) que são
 * gravadas em meia-noite UTC. Funciona igual em dev (BRT) e produção (UTC).
 */
export function brTodayUtcRange() {
  const todayStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())
  const start = new Date(`${todayStr}T00:00:00.000Z`)
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000)
  return { start, end }
}

/** Meia-noite de hoje (horário local), usado como corte de vencimento. */
export function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

/**
 * Status efetivo de uma cobrança considerando a data: uma cobrança PENDENTE
 * com vencimento anterior a hoje é tratada como VENCIDO. Mantém a regra de
 * "vencida" consistente entre o dashboard e a tela financeira.
 */
export function effectiveChargeStatus(status: string, dueDate: Date | string): string {
  if (status === "PENDENTE" && new Date(dueDate) < startOfToday()) return "VENCIDO"
  return status
}

/**
 * Status efetivo de uma pesquisa pelo período de vigência:
 * ENCERRADA (manual ou prazo esgotado), AGENDADA (antes do início) ou ABERTA.
 * O término é inclusivo: no último dia a pesquisa ainda aceita respostas.
 */
export function surveyPeriodStatus(survey: {
  isActive: boolean
  startsAt: Date | string
  endsAt: Date | string | null
}): "ABERTA" | "AGENDADA" | "ENCERRADA" {
  if (!survey.isActive) return "ENCERRADA"
  const now = new Date()
  if (new Date(survey.startsAt) > now) return "AGENDADA"
  if (survey.endsAt) {
    const fim = new Date(survey.endsAt)
    fim.setHours(23, 59, 59, 999)
    if (fim < now) return "ENCERRADA"
  }
  return "ABERTA"
}

export function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim()
}
