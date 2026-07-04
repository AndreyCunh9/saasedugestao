# EduGestão — SaaS de Gestão Escolar

Plataforma SaaS multi-tenant para gestão de escolas de educação infantil e fundamental, voltada ao mercado brasileiro. Cada escola (tenant) possui seus próprios usuários, alunos, turmas, financeiro e comunicação, com isolamento de dados por escola.

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions, Turbopack) |
| Linguagem | TypeScript |
| Banco de dados | PostgreSQL + Prisma 7 (client gerado em `src/generated/prisma`) |
| Autenticação | NextAuth v5 (Credentials, sessão JWT, senhas com bcrypt) |
| Estilo | Tailwind CSS 4 + componentes próprios (`src/components/ui`) |
| Pagamentos | Asaas (subcontas por escola, boleto, PIX e split) — parcialmente integrado |

## Perfis de acesso

O sistema possui quatro áreas, roteadas por perfil no [src/proxy.ts](src/proxy.ts) (no Next.js 16, `proxy.ts` é a convenção que substituiu o `middleware.ts`):

1. **Super Admin** (`/super-admin`) — dono da plataforma. Gerencia escolas, planos, usuários e assinaturas; provisiona subcontas Asaas.
2. **Administração da escola** (`/dashboard/admin`) — diretor, coordenador e secretaria. Alunos, turmas, professores, financeiro, comunicados, calendário, declarações e configurações.
3. **Professor** (`/dashboard/professor`) — chamada, diário de classe, lançamento de notas e comunicados.
4. **Responsável** (`/dashboard/responsavel`) — agenda do dia, boletim, solicitação de declarações, agenda escolar, relatório individual, comunicações e dados do aluno.

O vínculo usuário-escola-perfil fica na tabela `user_tenants` (um usuário pode pertencer a mais de uma escola). A sessão carrega `tenantId`, `role` e `isSuperAdmin`, e as consultas filtram pelo `tenantId` da sessão.

## Como rodar

### Pré-requisitos

- Node.js 20+
- PostgreSQL em execução

### Passo a passo

```bash
# 1. Instalar dependências
npm install

# 2. Configurar variáveis de ambiente
#    Copie .env.example para .env e preencha ao menos DATABASE_URL e AUTH_SECRET
cp .env.example .env

# 3. Criar as tabelas
npm run db:migrate

# 4. Popular com dados de demonstração
npm run db:seed

# 5. Iniciar em desenvolvimento
npm run dev
```

Acesse http://localhost:3000 — a raiz exibe a landing page institucional; o acesso ao sistema é feito em `/login`.

### Scripts disponíveis

| Script | Descrição |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção (com verificação de tipos) |
| `npm run start` | Servidor de produção (após o build) |
| `npm run db:migrate` | Aplica migrações do Prisma |
| `npm run db:seed` | Popula dados de demonstração (idempotente — pode rodar mais de uma vez) |
| `npm run db:reset` | Zera o banco e roda migrações + seed |
| `npm run db:studio` | Interface visual do banco (Prisma Studio) |

## Credenciais de demonstração

O seed cria a escola **Escola Espaço Kids** (Salvador/BA) com dados realistas: 3 turmas, 24 alunos, 4 bimestres, 192 notas, 120 registros de frequência, mensalidades em vários status, comunicados, eventos de calendário e declarações.

| Perfil | E-mail | Senha |
|---|---|---|
| Super Admin | `admin@edugestao.com.br` | `Admin@2025` |
| Diretor | `diretor@escola-demo.com.br` | `Demo@2025` |
| Secretária | `secretaria@escola-demo.com.br` | `Demo@2025` |
| Professora | `professora@escola-demo.com.br` | `Demo@2025` |
| Responsável | `responsavel@escola-demo.com.br` | `Demo@2025` |
| Responsável (acesso automático) | `11144477735@escolaespacokids.com.br` | `15032018` |

A responsável possui dois filhos matriculados (Pedro e Laura), o que permite demonstrar o seletor de aluno do portal.

### Acesso da família (regra automática)

O acesso dos responsáveis é gerado automaticamente na matrícula (ou depois, na página do aluno):

- **Login**: CPF do aluno (somente números) `@` domínio da escola (campo `domain` do tenant — na demo, `escolaespacokids.com.br`).
- **Senha inicial**: data de nascimento do aluno no formato `DDMMAAAA`.

Exige o CPF do aluno cadastrado. A regra é única para toda a escola, dispensando a comunicação de senhas individuais. Recomenda-se implementar troca obrigatória de senha no primeiro acesso (pendência da Etapa 2).

Ao inativar a matrícula de um aluno, o acesso dos responsáveis dele é encerrado automaticamente — exceto se o responsável ainda tiver outro filho com matrícula ativa na escola. Ao reativar a matrícula, o acesso do responsável é restaurado.

### Logo e login por escola (white-label)

Cada escola pode definir sua própria logo em **Configurações → Logo da escola** (campo `logoUrl` do tenant). A logo aparece no painel administrativo, nos portais do professor e do responsável.

A tela de login é multi-tenant:

- `/login` — login genérico, com a marca da plataforma (EduGestão).
- `/login?escola=<slug>` — login personalizado da escola, exibindo a logo e o nome dela e travando o acesso àquela escola. É o link que a escola divulga às famílias. Ex.: `/login?escola=escola-demo`.

A escola demo já vem com uma logo de exemplo (`public/logo-escola-demo.svg`).

### Roteiro de demonstração sugerido

1. **Landing** (`/`) — proposta de valor e planos.
2. **Diretor** — dashboard com indicadores, cadastros e financeiro preenchidos.
3. **Professora** — realizar a chamada do dia e preencher o diário de classe.
4. **Responsável** — a agenda preenchida pela professora aparece imediatamente; mostrar boletim e solicitar uma declaração.
5. **Diretor** — aprovar a declaração recém-solicitada em Declarações.
6. **Super Admin** — visão SaaS: escolas, planos, assinaturas e MRR.

## Estrutura do projeto

```
prisma/
  schema.prisma          # Modelagem completa (tenants, planos, alunos, notas, financeiro...)
  seed.ts                # Dados de demonstração (idempotente)
src/
  proxy.ts               # Proteção de rotas e roteamento por perfil (middleware do Next 16)
  app/
    page.tsx             # Landing page institucional
    login/               # Tela de login (NextAuth Credentials)
    super-admin/         # Área do dono da plataforma
    dashboard/
      admin/             # Área administrativa da escola
      professor/         # Portal do professor
      responsavel/       # Portal do responsável
    actions/             # Server actions compartilhadas (escola, financeiro/Asaas)
    api/auth/            # Handler do NextAuth
  components/
    ui/                  # Button, Card, Badge, Input
    layout/              # Sidebars por perfil
    responsavel/         # Seletor de aluno
  lib/
    auth.ts              # Configuração do NextAuth (sessão JWT com tenant e role)
    db.ts                # Cliente Prisma
    asaas.ts             # Cliente HTTP da API Asaas (plataforma e subcontas)
    responsavel.ts       # Helper: alunos vinculados ao responsável logado
```

## Estado atual dos módulos

| Módulo | Estado |
|---|---|
| Autenticação e proteção de rotas | Funcional |
| Admin: alunos, turmas, professores, comunicados, calendário, configurações | Funcional (criação e listagem; sem edição/exclusão) |
| Admin: financeiro | Parcial — grava cobranças locais; integração Asaas (boleto/PIX) existe em `actions/financeiro.ts` mas ainda não está ligada à interface |
| Admin: declarações | Funcional (aprovação/rejeição com verificação de perfil e escola) |
| Portal do Professor | Funcional (chamada, diário, notas, comunicados) |
| Portal do Responsável | Funcional (7 telas, incluindo solicitação de declarações) |
| Super Admin | Funcional (escolas com provisionamento Asaas, planos, usuários, assinaturas) |
| Landing page | Funcional |

## Pendências antes de produção (Etapa 2)

- Conectar a interface do financeiro às actions reais do Asaas e implementar o webhook de confirmação de pagamento (hoje a baixa é manual).
- Centralizar a verificação de perfil (`role`) em todas as server actions e validar entradas com Zod (a biblioteca já está instalada).
- Edição e inativação de cadastros (alunos, turmas, professores).
- Criptografar a chave de API Asaas de cada escola (hoje em texto puro no banco) e forçar troca da senha provisória do professor no primeiro acesso.
- Alinhar `ASAAS_BASE_URL` entre código (sandbox por padrão) e `.env.example` (produção), e adicionar `PLATFORM_SPLIT_PERCENT` e `ASAAS_PLATFORM_WALLET_ID` ao `.env.example`.
