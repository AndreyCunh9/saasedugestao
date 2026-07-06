"use client"

import { useFormStatus } from "react-dom"
import { Button, buttonVariants } from "./button"
import type { VariantProps } from "class-variance-authority"

interface SubmitButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Texto exibido enquanto a ação está sendo processada. */
  pendingText?: string
}

/**
 * Botão de envio para formulários com server actions: mostra spinner e
 * texto de progresso enquanto a ação roda, e evita cliques duplicados.
 */
export function SubmitButton({
  children,
  pendingText = "Salvando...",
  ...props
}: SubmitButtonProps) {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" isLoading={pending} {...props}>
      {pending ? pendingText : children}
    </Button>
  )
}
