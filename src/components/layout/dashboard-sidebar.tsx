"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  UserCog,
  FileText,
  DollarSign,
  MessageSquare,
  Calendar,
  Settings,
  BookOpen,
  Home,
  UserCheck,
  Star,
  CalendarDays,
  BarChart2,
  ClipboardList,
  MessageCircle,
  User,
  LogOut,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react"

type NavItem = { href: string; label: string; icon: LucideIcon; exact?: boolean }
type Variant = "admin" | "professor" | "responsavel"

interface VariantConfig {
  title: string
  fallbackIcon: LucideIcon
  navItems: NavItem[]
  // Classes literais (Tailwind não aceita nomes de classe dinâmicos)
  iconBg: string
  activeBg: string
  activeText: string
  activeIcon: string
}

const CONFIG: Record<Variant, VariantConfig> = {
  admin: {
    title: "Painel Administrativo",
    fallbackIcon: LayoutDashboard,
    iconBg: "bg-indigo-600",
    activeBg: "bg-indigo-50",
    activeText: "text-indigo-700",
    activeIcon: "text-indigo-600",
    navItems: [
      { href: "/dashboard/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { href: "/dashboard/admin/alunos", label: "Alunos", icon: GraduationCap },
      { href: "/dashboard/admin/turmas", label: "Turmas", icon: BookOpen },
      { href: "/dashboard/admin/professores", label: "Professores", icon: UserCog },
      { href: "/dashboard/admin/financeiro", label: "Financeiro", icon: DollarSign },
      { href: "/dashboard/admin/declaracoes", label: "Declarações", icon: FileText },
      { href: "/dashboard/admin/comunicados", label: "Comunicados", icon: MessageSquare },
      { href: "/dashboard/admin/pesquisas", label: "Pesquisas", icon: BarChart2 },
      { href: "/dashboard/admin/calendario", label: "Calendário Escolar", icon: Calendar },
      { href: "/dashboard/admin/configuracoes", label: "Configurações", icon: Settings },
    ],
  },
  professor: {
    title: "Portal do Professor",
    fallbackIcon: BookOpen,
    iconBg: "bg-green-600",
    activeBg: "bg-green-50",
    activeText: "text-green-700",
    activeIcon: "text-green-600",
    navItems: [
      { href: "/dashboard/professor", label: "Início", icon: Home, exact: true },
      { href: "/dashboard/professor/diario", label: "Diário de Classe", icon: BookOpen },
      { href: "/dashboard/professor/chamada", label: "Chamada", icon: UserCheck },
      { href: "/dashboard/professor/notas", label: "Lançar Notas", icon: Star },
      { href: "/dashboard/professor/solicitacoes", label: "Solicitações de Relatório", icon: ClipboardList },
      { href: "/dashboard/professor/comunicados", label: "Comunicados", icon: MessageSquare },
    ],
  },
  responsavel: {
    title: "Portal do Responsável",
    fallbackIcon: BookOpen,
    iconBg: "bg-blue-600",
    activeBg: "bg-blue-50",
    activeText: "text-blue-700",
    activeIcon: "text-blue-600",
    navItems: [
      { href: "/dashboard/responsavel", label: "Início", icon: Home, exact: true },
      { href: "/dashboard/responsavel/agenda-dia", label: "Agenda do Dia", icon: CalendarDays },
      { href: "/dashboard/responsavel/boletim", label: "Boletim Escolar", icon: BarChart2 },
      { href: "/dashboard/responsavel/declaracoes", label: "Solicitar Declarações", icon: FileText },
      { href: "/dashboard/responsavel/agenda-escolar", label: "Agenda Escolar", icon: Calendar },
      { href: "/dashboard/responsavel/relatorio", label: "Relatório Individual do Aluno", icon: ClipboardList },
      { href: "/dashboard/responsavel/comunicacoes", label: "Comunicações", icon: MessageCircle },
      { href: "/dashboard/responsavel/dados", label: "Dados do Aluno", icon: User },
    ],
  },
}

// Evita o aviso do TS de import não usado (Users é reservado para uso futuro no menu)
void Users

/** Converte um hex (#RGB ou #RRGGBB) em rgba com a opacidade informada. */
function hexToRgba(hex: string, alpha: number): string | undefined {
  const m = /^#?([a-f\d]{3}|[a-f\d]{6})$/i.exec(hex.trim())
  if (!m) return undefined
  let h = m[1]
  if (h.length === 3) h = h.split("").map((c) => c + c).join("")
  const n = parseInt(h, 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

interface Props {
  variant: Variant
  tenantName?: string
  tenantLogoUrl?: string
  primaryColor?: string
}

export function DashboardSidebar({ variant, tenantName, tenantLogoUrl, primaryColor }: Props) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const cfg = CONFIG[variant]
  const FallbackIcon = cfg.fallbackIcon
  const brand = primaryColor && hexToRgba(primaryColor, 1) ? primaryColor : undefined
  const brandTint = brand ? hexToRgba(brand, 0.12) : undefined

  const Logo = ({ size }: { size: "sm" | "lg" }) =>
    tenantLogoUrl ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={tenantLogoUrl}
        alt={tenantName ?? "Logo da escola"}
        className={cn("w-auto object-contain", size === "lg" ? "h-14" : "h-8")}
      />
    ) : (
      <div
        className={cn(
          "flex items-center justify-center rounded-2xl text-white",
          !brand && cfg.iconBg,
          size === "lg" ? "h-14 w-14" : "h-8 w-8"
        )}
        style={brand ? { backgroundColor: brand } : undefined}
      >
        <FallbackIcon className={size === "lg" ? "h-7 w-7" : "h-4 w-4"} />
      </div>
    )

  return (
    <>
      {/* Barra superior — apenas no celular */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-3 border-b border-gray-200 bg-white px-4 md:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir menu"
          className="rounded-lg p-1.5 text-gray-600 hover:bg-gray-100"
        >
          <Menu className="h-6 w-6" />
        </button>
        <Logo size="sm" />
        <span className="truncate text-sm font-semibold text-gray-700">
          {tenantName ?? cfg.title}
        </span>
      </div>

      {/* Fundo escurecido do drawer — apenas no celular */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Menu lateral: gaveta no celular, fixo no desktop */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-gray-200 bg-white transition-transform duration-200 md:static md:z-auto md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="relative flex flex-col items-center gap-2 border-b border-gray-100 p-6">
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Fechar menu"
            className="absolute right-3 top-3 rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 md:hidden"
          >
            <X className="h-5 w-5" />
          </button>
          <Logo size="lg" />
          <div className="text-center">
            <p className="text-xs font-semibold text-gray-700">{cfg.title}</p>
            {tenantName && <p className="text-xs text-gray-500">{tenantName}</p>}
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3">
          {cfg.navItems.map((item) => {
            const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href)
            const brandActive = isActive && brand
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? brand
                      ? "" // cor aplicada via style (white-label)
                      : cn(cfg.activeBg, cfg.activeText)
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                )}
                style={brandActive ? { backgroundColor: brandTint, color: brand } : undefined}
              >
                <item.icon
                  className={cn("h-5 w-5 flex-shrink-0", !brandActive && (isActive ? cfg.activeIcon : "text-gray-400"))}
                  style={brandActive ? { color: brand } : undefined}
                />
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="border-t border-gray-100 p-3">
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-900"
          >
            <LogOut className="h-5 w-5 text-gray-400" />
            Sair
          </button>
        </div>
      </aside>
    </>
  )
}
