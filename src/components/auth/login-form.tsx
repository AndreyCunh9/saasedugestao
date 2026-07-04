"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

export function LoginForm({ tenantSlug }: { tenantSlug?: string }) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    const formData = new FormData(e.currentTarget)
    const result = await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      tenantSlug: tenantSlug ?? "",
      redirect: false,
    })

    if (result?.error) {
      setError("E-mail ou senha incorretos.")
      setIsLoading(false)
    } else {
      window.location.href = "/dashboard"
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Acessar o sistema</CardTitle>
        <CardDescription>Informe suas credenciais para continuar</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            id="email"
            name="email"
            type="email"
            label="E-mail"
            placeholder="seu@email.com"
            required
            autoComplete="email"
          />
          <Input
            id="password"
            name="password"
            type="password"
            label="Senha"
            placeholder="••••••••"
            required
            autoComplete="current-password"
          />
          {error && (
            <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}
          <Button type="submit" isLoading={isLoading} className="w-full">
            Entrar
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
