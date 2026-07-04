"use client"

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div style={{ padding: 40, fontFamily: "sans-serif" }}>
      <h2 style={{ color: "#dc2626", marginBottom: 8 }}>Erro no Dashboard</h2>
      <pre style={{ background: "#fef2f2", padding: 16, borderRadius: 8, fontSize: 13, whiteSpace: "pre-wrap" }}>
        {error.message}
      </pre>
      <button
        onClick={reset}
        style={{ marginTop: 16, padding: "8px 16px", background: "#2563eb", color: "#fff", borderRadius: 6, border: "none", cursor: "pointer" }}
      >
        Tentar novamente
      </button>
    </div>
  )
}
