"use client"

import { useState } from "react"
import { recalculateSubscription } from "@/app/actions/escola"
import { Button } from "@/components/ui/button"
import { RefreshCw } from "lucide-react"

export function RecalcularButton({ tenantId }: { tenantId: string }) {
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  async function handleClick() {
    setLoading(true)
    try {
      await recalculateSubscription(tenantId)
      setDone(true)
      setTimeout(() => setDone(false), 3000)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button size="sm" variant="outline" isLoading={loading} onClick={handleClick}>
      <RefreshCw className="h-3.5 w-3.5" />
      {done ? "Atualizado ✓" : "Recalcular"}
    </Button>
  )
}
