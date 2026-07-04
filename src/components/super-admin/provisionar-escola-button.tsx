"use client"

import { useState } from "react"
import { provisionSchool } from "@/app/actions/escola"
import { Button } from "@/components/ui/button"
import { Zap } from "lucide-react"

export function ProvisionarEscolaButton({
  tenantId,
  tenantName,
}: {
  tenantId: string
  tenantName: string
}) {
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState("")

  async function handleClick() {
    if (!confirm(`Criar subconta Asaas para "${tenantName}"? Esta ação também criará a assinatura SaaS.`)) return

    setLoading(true)
    setError("")
    try {
      await provisionSchool(tenantId)
      setDone(true)
    } catch (err: any) {
      setError(err.message ?? "Erro desconhecido")
    } finally {
      setLoading(false)
    }
  }

  if (done) return <span className="text-xs text-green-600 font-medium">Provisionado ✓</span>

  return (
    <div className="flex flex-col items-end gap-1">
      <Button size="sm" variant="default" isLoading={loading} onClick={handleClick}>
        <Zap className="h-3.5 w-3.5" />
        Provisionar Asaas
      </Button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  )
}
