"use client"

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts"

// Paleta validada (dataviz): azul da marca, verde (recebido), âmbar (em aberto)
const AZUL = "#2563EB"
const VERDE = "#16A34A"
const AMBAR = "#D97706"
const GRADE = "#F3F4F6"
const INK_MUTED = "#6B7280"

const brl = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v)

export interface FinanceMonth {
  mes: string
  recebido: number
  emAberto: number
}

/** Barras: recebido × em aberto por mês (últimos 6 meses). */
export function FinanceChart({ data }: { data: FinanceMonth[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} barGap={2} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={GRADE} />
        <XAxis
          dataKey="mes"
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12, fill: INK_MUTED }}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={56}
          tick={{ fontSize: 11, fill: INK_MUTED }}
          tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)} mil` : String(v))}
        />
        <Tooltip
          formatter={(value: any, name: any) => [brl(Number(value)), String(name)]}
          labelStyle={{ color: "#111827", fontWeight: 600 }}
          contentStyle={{ borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 13 }}
          cursor={{ fill: "rgba(0,0,0,0.04)" }}
        />
        <Legend
          formatter={(value: string) => (
            <span style={{ color: "#374151", fontSize: 13 }}>{value}</span>
          )}
          iconType="circle"
          iconSize={9}
        />
        <Bar dataKey="recebido" name="Recebido" fill={VERDE} radius={[4, 4, 0, 0]} maxBarSize={26} />
        <Bar dataKey="emAberto" name="Em aberto" fill={AMBAR} radius={[4, 4, 0, 0]} maxBarSize={26} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export interface AttendanceWeek {
  semana: string
  frequencia: number
}

/** Linha: frequência média (%) por semana. Série única — o título nomeia. */
export function AttendanceChart({ data }: { data: AttendanceWeek[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: 8, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={GRADE} />
        <XAxis
          dataKey="semana"
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12, fill: INK_MUTED }}
        />
        <YAxis
          domain={[0, 100]}
          tickLine={false}
          axisLine={false}
          width={40}
          tick={{ fontSize: 11, fill: INK_MUTED }}
          tickFormatter={(v: number) => `${v}%`}
        />
        <Tooltip
          formatter={(value: any) => [`${Number(value).toFixed(1).replace(".", ",")}%`, "Frequência"]}
          labelFormatter={(label: any) => `Semana de ${label}`}
          labelStyle={{ color: "#111827", fontWeight: 600 }}
          contentStyle={{ borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 13 }}
        />
        <Line
          type="monotone"
          dataKey="frequencia"
          stroke={AZUL}
          strokeWidth={2}
          dot={{ r: 3, fill: AZUL, strokeWidth: 0 }}
          activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
