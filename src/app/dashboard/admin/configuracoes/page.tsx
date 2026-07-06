import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { Settings } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SubmitButton } from "@/components/ui/submit-button"
import { Input } from "@/components/ui/input"

export default async function ConfiguracoesPage() {
  const session = await auth()
  if (!session?.user.tenantId) redirect("/login")

  const tenant = await db.tenant.findUnique({
    where: { id: session.user.tenantId },
  })

  if (!tenant) redirect("/dashboard/admin")

  async function updateTenant(formData: FormData) {
    "use server"
    const sess = await auth()
    if (!sess?.user.tenantId) return

    await db.tenant.update({
      where: { id: sess.user.tenantId },
      data: {
        name: formData.get("name") as string,
        phone: (formData.get("phone") as string) || null,
        address: (formData.get("address") as string) || null,
        city: (formData.get("city") as string) || null,
        state: (formData.get("state") as string) || null,
        zipCode: (formData.get("zipCode") as string) || null,
        cnpj: (formData.get("cnpj") as string) || null,
        logoUrl: (formData.get("logoUrl") as string)?.trim() || null,
        primaryColor: (formData.get("primaryColor") as string) || "#2563EB",
      },
    })
    revalidatePath("/dashboard/admin/configuracoes")
    revalidatePath("/dashboard/admin", "layout")
  }

  return (
    <div className="p-6 space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Configurações</h1>
        <p className="text-sm text-gray-500">Dados e preferências da escola</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Settings className="h-4 w-4" />
            Dados da Escola
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updateTenant} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Nome da escola
                </label>
                <Input
                  name="name"
                  defaultValue={tenant.name}
                  required
                  placeholder="Nome da escola"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Logo da escola
                </label>
                <div className="flex items-center gap-3">
                  <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                    {tenant.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={tenant.logoUrl} alt="Logo atual" className="h-full w-full object-contain" />
                    ) : (
                      <span className="text-xs text-gray-400">Sem logo</span>
                    )}
                  </div>
                  <div className="flex-1">
                    <Input
                      name="logoUrl"
                      defaultValue={tenant.logoUrl ?? ""}
                      placeholder="https://.../logo.png"
                    />
                    <p className="mt-1 text-xs text-gray-400">
                      Cole o endereço (URL) da imagem da logo. Ela aparece no painel, nos portais e na
                      tela de login da escola.
                    </p>
                  </div>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Telefone
                </label>
                <Input
                  name="phone"
                  defaultValue={tenant.phone ?? ""}
                  placeholder="(00) 0000-0000"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  CNPJ
                </label>
                <Input
                  name="cnpj"
                  defaultValue={tenant.cnpj ?? ""}
                  placeholder="00.000.000/0001-00"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Endereço
                </label>
                <Input
                  name="address"
                  defaultValue={tenant.address ?? ""}
                  placeholder="Rua, número, bairro"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Cidade
                </label>
                <Input
                  name="city"
                  defaultValue={tenant.city ?? ""}
                  placeholder="Cidade"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Estado
                </label>
                <Input
                  name="state"
                  defaultValue={tenant.state ?? ""}
                  placeholder="BA"
                  maxLength={2}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  CEP
                </label>
                <Input
                  name="zipCode"
                  defaultValue={tenant.zipCode ?? ""}
                  placeholder="00000-000"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Cor principal
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    name="primaryColor"
                    defaultValue={tenant.primaryColor}
                    className="h-10 w-10 cursor-pointer rounded border border-gray-300"
                  />
                  <Input
                    name="primaryColorText"
                    defaultValue={tenant.primaryColor}
                    placeholder="#2563EB"
                    className="flex-1"
                    readOnly
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <SubmitButton pendingText="Salvando...">Salvar alterações</SubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Informações do plano</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-gray-600">
          <div className="flex justify-between">
            <span>Slug (URL da escola)</span>
            <span className="font-mono text-gray-900">{tenant.slug}</span>
          </div>
          {tenant.planId && (
            <div className="flex justify-between">
              <span>Plano ativo</span>
              <span className="font-medium text-gray-900">Ativo</span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
