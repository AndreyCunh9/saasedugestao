// ============================================================
// Asaas API — dois contextos:
//   1. Conta da PLATAFORMA  → cobra assinaturas das escolas
//   2. Subconta da ESCOLA   → cobra mensalidades dos alunos
// ============================================================

const PLATFORM_BASE_URL = process.env.ASAAS_BASE_URL ?? "https://sandbox.asaas.com/api/v3"
const PLATFORM_API_KEY = process.env.ASAAS_API_KEY ?? ""

async function request<T>(
  baseUrl: string,
  apiKey: string,
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      access_token: apiKey,
      ...options.headers,
    },
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Asaas ${res.status} em ${path}: ${body}`)
  }
  return res.json() as Promise<T>
}

// Requisição na conta da plataforma
function platformRequest<T>(path: string, options?: RequestInit) {
  return request<T>(PLATFORM_BASE_URL, PLATFORM_API_KEY, path, options)
}

// Requisição na subconta de uma escola específica
function schoolRequest<T>(schoolApiKey: string, path: string, options?: RequestInit) {
  return request<T>(PLATFORM_BASE_URL, schoolApiKey, path, options)
}

// ============================================================
// SUBCONTAS (conta filha por escola)
// ============================================================

export interface AsaasSubaccount {
  id: string
  name: string
  cpfCnpj: string
  apiKey: string
  walletId: string
  loginEmail: string
}

export async function createSchoolSubaccount(data: {
  name: string
  cpfCnpj: string    // CNPJ da escola
  email: string
  phone?: string
  mobilePhone?: string
  address: string
  addressNumber: string
  province: string   // bairro
  postalCode: string
  city?: string
  state?: string
}): Promise<AsaasSubaccount> {
  return platformRequest<AsaasSubaccount>("/accounts", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function getSubaccountApiKey(accountId: string): Promise<{ apiKey: string }> {
  return platformRequest<{ apiKey: string }>(`/accounts/${accountId}/apiKey`)
}

// ============================================================
// CLIENTES
// ============================================================

export interface AsaasCustomer {
  id: string
  name: string
  cpfCnpj: string
  email?: string
  phone?: string
}

export async function createOrFindCustomer(
  apiKey: string,
  data: { name: string; cpfCnpj: string; email?: string; phone?: string }
): Promise<AsaasCustomer> {
  const existing = await schoolRequest<{ data: AsaasCustomer[] }>(
    apiKey,
    `/customers?cpfCnpj=${data.cpfCnpj}`
  )
  if (existing.data.length > 0) return existing.data[0]

  return schoolRequest<AsaasCustomer>(apiKey, "/customers", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

// ============================================================
// COBRANÇAS — mensalidades dos alunos (subconta da escola)
// ============================================================

export interface AsaasCharge {
  id: string
  customer: string
  billingType: "BOLETO" | "PIX" | "CREDIT_CARD" | "UNDEFINED"
  value: number
  dueDate: string
  description?: string
  status: string
  invoiceUrl?: string
  bankSlipUrl?: string
  pixTransaction?: {
    qrCode?: { encodedImage?: string; payload?: string }
  }
}

export async function createStudentCharge(
  schoolApiKey: string,
  data: {
    customer: string
    billingType: "BOLETO" | "PIX" | "CREDIT_CARD" | "UNDEFINED"
    value: number
    dueDate: string // "YYYY-MM-DD"
    description?: string
    // split de taxa da plataforma (opcional)
    split?: Array<{ walletId: string; fixedValue?: number; percentualValue?: number }>
  }
): Promise<AsaasCharge> {
  return schoolRequest<AsaasCharge>(schoolApiKey, "/payments", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function getChargeStatus(
  schoolApiKey: string,
  chargeId: string
): Promise<AsaasCharge> {
  return schoolRequest<AsaasCharge>(schoolApiKey, `/payments/${chargeId}`)
}

export async function getPixQrCode(
  schoolApiKey: string,
  chargeId: string
): Promise<{ encodedImage: string; payload: string; expirationDate: string }> {
  return schoolRequest(schoolApiKey, `/payments/${chargeId}/pixQrCode`)
}

// ============================================================
// COBRANÇAS — assinaturas das escolas (conta da plataforma)
// ============================================================

export interface AsaasSubscription {
  id: string
  customer: string
  billingType: string
  value: number
  nextDueDate: string
  cycle: "MONTHLY" | "YEARLY"
  status: string
}

export async function createOrFindPlatformCustomer(data: {
  name: string
  cpfCnpj: string
  email?: string
  phone?: string
}): Promise<AsaasCustomer> {
  const existing = await platformRequest<{ data: AsaasCustomer[] }>(
    `/customers?cpfCnpj=${data.cpfCnpj}`
  )
  if (existing.data.length > 0) return existing.data[0]

  return platformRequest<AsaasCustomer>("/customers", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function createSchoolSubscription(data: {
  customer: string
  billingType: "BOLETO" | "PIX" | "CREDIT_CARD"
  value: number
  nextDueDate: string // primeiro vencimento
  cycle: "MONTHLY" | "YEARLY"
  description?: string
}): Promise<AsaasSubscription> {
  return platformRequest<AsaasSubscription>("/subscriptions", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function updateSubscriptionValue(
  subscriptionId: string,
  value: number
): Promise<AsaasSubscription> {
  return platformRequest<AsaasSubscription>(`/subscriptions/${subscriptionId}`, {
    method: "PUT",
    body: JSON.stringify({ value }),
  })
}
