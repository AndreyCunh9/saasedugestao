# Roadmap — EduGestão

Documento de evolução do produto, organizado por fase. Serve tanto como plano técnico quanto como apoio à conversa comercial: deixa claro o que já está pronto e o que entra em cada etapa após a contratação.

---

## Fase 0 — Pronto para demonstração (concluído)

Já implementado e validado. É o que se apresenta ao cliente.

- **Autenticação e perfis** — login com NextAuth, quatro perfis (super admin, administração da escola, professor, responsável) e proteção de rotas por perfil.
- **Administração da escola** — dashboard com indicadores, cadastro e listagem de alunos, turmas, professores, comunicados, calendário e configurações.
- **Portal do Professor** — chamada (frequência), diário de classe, lançamento de notas e comunicados.
- **Portal do Responsável** — agenda do dia, boletim, solicitação de declarações, agenda escolar, relatório individual, comunicações e dados do aluno.
- **Super Admin** — gestão de escolas (com provisionamento de subconta Asaas), planos, usuários e assinaturas.
- **Matrícula com responsável** — cria o vínculo da família e o acesso ao portal no mesmo formulário.
- **Acesso automático da família** — login = CPF do aluno @ domínio da escola; senha = data de nascimento.
- **Inativação em cascata** — ao inativar a matrícula de um aluno, o acesso dos responsáveis é encerrado (respeitando quem tem outro filho ativo).
- **Cobrança recorrente** — geração de mensalidades em lote (ex.: 12x) com numeração automática.
- **White-label** — logo e cor da escola aplicadas ao painel e aos portais; link de login por escola (`/login?escola=<slug>`).
- **Responsividade** — menu adaptado a celular (gaveta com botão) e listas em formato de cartão em telas pequenas.

---

## Fase 1 — Antes do primeiro cliente pagante (essencial para operar)

Requisitos para uma escola usar o sistema em produção de verdade.

1. **Financeiro real com Asaas + webhook de pagamento** *(prioridade máxima)*
   - Conectar a interface às cobranças reais (boleto e PIX) já codificadas em `src/app/actions/financeiro.ts`.
   - Implementar o recebedor de webhook do Asaas para baixa automática do pagamento (hoje a baixa é manual).
   - Avaliar o uso da assinatura/parcelamento nativo do Asaas para as mensalidades recorrentes.

2. **LGPD e proteção de dados** *(obrigatório no mercado brasileiro)*
   - O sistema armazena dados sensíveis de menores (saúde, endereço, CPF): definir base legal, política de privacidade e termo de consentimento.
   - Criptografar a chave de API do Asaas de cada escola (hoje armazenada em texto puro).

3. **Troca de senha obrigatória no primeiro acesso**
   - A senha inicial da família é a data de nascimento; forçar a redefinição no primeiro login.

4. **Camada única de autorização e validação**
   - Centralizar a verificação de perfil (papel) e a validação de dados de entrada (com Zod, já instalado) em todas as server actions.

5. **Envio de e-mails transacionais (Resend)**
   - Boas-vindas com o acesso ao portal, avisos de cobrança e de vencimento. Infra já prevista no `.env` (`RESEND_API_KEY`, `EMAIL_FROM`).

6. **Edição e exclusão dos cadastros restantes**
   - Completar edição de turmas, comunicados e eventos de calendário (hoje há apenas criação em alguns módulos).

---

## Fase 2 — Maturidade e escala

Sustentação do produto conforme a base de escolas cresce. Não aparece na tela, mas é o que garante confiabilidade.

- **Testes automatizados** dos fluxos críticos (matrícula, financeiro, lançamento de notas).
- **Monitoramento de erros** em produção (ex.: Sentry) e registro de auditoria de ações sensíveis.
- **Segurança de acesso** — limite de tentativas de login e revalidação de sessão por requisição (encerrar imediatamente o acesso de um usuário desligado que já esteja logado).
- **Upload de arquivos** (logo, fotos, documentos de declaração) via armazenamento em nuvem — Cloudflare R2 já previsto no `.env`.
- **Relatórios e exportações** (frequência, inadimplência, boletim em PDF).

---

## Fase 3 — Diferenciais competitivos

Funcionalidades que ampliam o valor percebido e a retenção.

- **Aplicativo/PWA** para responsáveis, com notificações push.
- **Comunicação integrada** (WhatsApp) para comunicados e lembretes de cobrança.
- **Portal do aluno** e materiais didáticos.
- **Painel de indicadores pedagógicos** (evolução de desempenho por turma e por disciplina).
- **Múltiplas unidades** por rede de ensino sob o mesmo grupo.

---

*Observação: as fases 1 a 3 são executadas após a contratação, conforme prioridade acordada com cada escola. A ordem dentro de cada fase pode ser ajustada segundo a necessidade do cliente.*
