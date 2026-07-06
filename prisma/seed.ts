import "dotenv/config"
import { PrismaClient } from "../src/generated/prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import bcrypt from "bcryptjs"

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const db = new PrismaClient({ adapter })

async function main() {
  console.log("🌱 Iniciando seed...")

  // ── PLANOS ──────────────────────────────────────────────
  // Recursos incrementais: cada plano inclui tudo do anterior.
  const FEATURES_BASICO = [
    "Portal do Responsável (acesso web)",
    "Agenda do dia (atividades e lição de casa)",
    "Boletim online",
    "Chamada e controle de frequência",
    "Comunicados e avisos",
    "Calendário escolar",
  ]
  const FEATURES_PROFISSIONAL = [
    ...FEATURES_BASICO,
    "Financeiro com boleto e PIX (Asaas)",
    "Mensalidades recorrentes automáticas",
    "Controle de inadimplência",
    "Declarações e documentos escolares",
    "Relatórios gerenciais",
  ]
  const FEATURES_ENTERPRISE = [
    ...FEATURES_PROFISSIONAL,
    "Subconta Asaas própria por escola (split de repasse)",
    "Múltiplas unidades / rede de ensino",
    "API de integração",
    "Onboarding assistido",
    "Suporte prioritário",
  ]

  const planBasico = await db.plan.upsert({
    where: { id: "plan-basico" },
    update: {
      priceMonthly: 199, priceYearly: 1990, pricePerStudent: 0, freeStudentsLimit: 100,
      maxStudents: 100, maxTeachers: 10, features: FEATURES_BASICO,
    },
    create: {
      id: "plan-basico",
      name: "Básico",
      maxStudents: 100,
      maxTeachers: 10,
      priceMonthly: 199,
      priceYearly: 1990,
      pricePerStudent: 0,
      freeStudentsLimit: 100,
      features: FEATURES_BASICO,
      isActive: true,
    },
  })

  const planProfissional = await db.plan.upsert({
    where: { id: "plan-profissional" },
    update: {
      priceMonthly: 399, priceYearly: 3990, pricePerStudent: 2, freeStudentsLimit: 100,
      maxStudents: 500, maxTeachers: 50, features: FEATURES_PROFISSIONAL,
    },
    create: {
      id: "plan-profissional",
      name: "Profissional",
      maxStudents: 500,
      maxTeachers: 50,
      priceMonthly: 399,
      priceYearly: 3990,
      pricePerStudent: 2,
      freeStudentsLimit: 100,
      features: FEATURES_PROFISSIONAL,
      isActive: true,
    },
  })

  const planEnterprise = await db.plan.upsert({
    where: { id: "plan-enterprise" },
    update: {
      priceMonthly: 799, priceYearly: 7990, pricePerStudent: 1.5, freeStudentsLimit: 200,
      maxStudents: 9999, maxTeachers: 9999, features: FEATURES_ENTERPRISE,
    },
    create: {
      id: "plan-enterprise",
      name: "Enterprise",
      maxStudents: 9999,
      maxTeachers: 9999,
      priceMonthly: 799,
      priceYearly: 7990,
      pricePerStudent: 1.5,
      freeStudentsLimit: 200,
      features: FEATURES_ENTERPRISE,
      isActive: true,
    },
  })

  console.log("✅ Planos criados:", planBasico.name, planProfissional.name, planEnterprise.name)

  // ── SUPER ADMIN ──────────────────────────────────────────
  const superAdminPassword = await bcrypt.hash("Admin@2025", 10)

  const superAdmin = await db.user.upsert({
    where: { email: "admin@edugestao.com.br" },
    update: {},
    create: {
      name: "Super Admin",
      email: "admin@edugestao.com.br",
      passwordHash: superAdminPassword,
      isSuperAdmin: true,
      isActive: true,
    },
  })

  console.log("✅ Super Admin criado:", superAdmin.email)

  // ── ESCOLA DEMO ──────────────────────────────────────────
  const escolaDemo = await db.tenant.upsert({
    where: { slug: "escola-demo" },
    update: { domain: "escolaespacokids.com.br", logoUrl: "/logo-espaco-kids.png" },
    create: {
      name: "Escola Espaço Kids",
      slug: "escola-demo",
      domain: "escolaespacokids.com.br",
      logoUrl: "/logo-espaco-kids.png",
      primaryColor: "#2563EB",
      phone: "(71) 3000-0000",
      address: "Rua das Flores, 100",
      city: "Salvador",
      state: "BA",
      isActive: true,
      planId: planProfissional.id,
    },
  })

  console.log("✅ Escola demo criada:", escolaDemo.name)

  // ── USUÁRIOS DA ESCOLA DEMO ──────────────────────────────

  const senhaDemo = await bcrypt.hash("Demo@2025", 10)

  // Diretor
  const diretor = await db.user.upsert({
    where: { email: "diretor@escola-demo.com.br" },
    update: {},
    create: {
      name: "Carlos Diretor",
      email: "diretor@escola-demo.com.br",
      passwordHash: senhaDemo,
      isActive: true,
    },
  })
  await db.userTenant.upsert({
    where: { userId_tenantId_role: { userId: diretor.id, tenantId: escolaDemo.id, role: "DIRETOR" } },
    update: {},
    create: { userId: diretor.id, tenantId: escolaDemo.id, role: "DIRETOR", isActive: true },
  })

  // Secretária
  const secretaria = await db.user.upsert({
    where: { email: "secretaria@escola-demo.com.br" },
    update: {},
    create: {
      name: "Ana Secretária",
      email: "secretaria@escola-demo.com.br",
      passwordHash: senhaDemo,
      isActive: true,
    },
  })
  await db.userTenant.upsert({
    where: { userId_tenantId_role: { userId: secretaria.id, tenantId: escolaDemo.id, role: "SECRETARIA" } },
    update: {},
    create: { userId: secretaria.id, tenantId: escolaDemo.id, role: "SECRETARIA", isActive: true },
  })

  // Professora
  const professora = await db.user.upsert({
    where: { email: "professora@escola-demo.com.br" },
    update: {},
    create: {
      name: "Maria Professora",
      email: "professora@escola-demo.com.br",
      passwordHash: senhaDemo,
      isActive: true,
    },
  })
  await db.userTenant.upsert({
    where: { userId_tenantId_role: { userId: professora.id, tenantId: escolaDemo.id, role: "PROFESSOR" } },
    update: {},
    create: { userId: professora.id, tenantId: escolaDemo.id, role: "PROFESSOR", isActive: true },
  })

  // Responsável
  const responsavel = await db.user.upsert({
    where: { email: "responsavel@escola-demo.com.br" },
    update: {},
    create: {
      name: "Juliana Responsável",
      email: "responsavel@escola-demo.com.br",
      passwordHash: senhaDemo,
      isActive: true,
    },
  })
  await db.userTenant.upsert({
    where: { userId_tenantId_role: { userId: responsavel.id, tenantId: escolaDemo.id, role: "RESPONSAVEL" } },
    update: {},
    create: { userId: responsavel.id, tenantId: escolaDemo.id, role: "RESPONSAVEL", isActive: true },
  })

  // Turma demo
  const turma = await db.class.upsert({
    where: { id: "turma-1a-demo" },
    update: {},
    create: {
      id: "turma-1a-demo",
      tenantId: escolaDemo.id,
      name: "1º Ano A",
      grade: "1º Ano",
      shift: "MANHA",
      year: 2025,
      isActive: true,
    },
  })

  // Vincular professora à turma (chave única composta não aceita null no upsert)
  const vinculoProfessora = await db.teacherClass.findFirst({
    where: { classId: turma.id, teacherId: professora.id, subject: null },
  })
  if (!vinculoProfessora) {
    await db.teacherClass.create({
      data: { classId: turma.id, teacherId: professora.id, isMain: true },
    })
  }

  // Aluno demo
  const aluno = await db.student.upsert({
    where: { enrollmentCode: "DEMO-001" },
    update: { cpf: "111.444.777-35" },
    create: {
      tenantId: escolaDemo.id,
      name: "Pedro Silva",
      birthDate: new Date("2018-03-15"),
      gender: "MASCULINO",
      cpf: "111.444.777-35",
      enrollmentCode: "DEMO-001",
      isActive: true,
    },
  })

  // Vincular aluno à turma
  await db.classStudent.upsert({
    where: { classId_studentId: { classId: turma.id, studentId: aluno.id } },
    update: {},
    create: { classId: turma.id, studentId: aluno.id, isActive: true },
  })

  // Vincular responsável ao aluno
  const respRecord = await db.responsible.upsert({
    where: { id: "resp-juliana-demo" },
    update: {},
    create: {
      id: "resp-juliana-demo",
      name: "Juliana Responsável",
      phone: "(71) 99999-0000",
      relationship: "Mãe",
      isMainContact: true,
      userId: responsavel.id,
    },
  })
  await db.responsibleStudent.upsert({
    where: { responsibleId_studentId: { responsibleId: respRecord.id, studentId: aluno.id } },
    update: {},
    create: { responsibleId: respRecord.id, studentId: aluno.id, canPickup: true },
  })

  // Agenda do dia demo
  await db.dailyAgenda.upsert({
    where: {
      classId_date_subject: {
        classId: turma.id,
        date: new Date(new Date().setHours(0, 0, 0, 0)),
        subject: "Geral",
      },
    },
    update: {},
    create: {
      classId: turma.id,
      teacherId: professora.id,
      date: new Date(new Date().setHours(0, 0, 0, 0)),
      subject: "Geral",
      activitiesDone: [
        "Contação de história: A lagarta que virou borboleta",
        "Atividade de coordenação motora",
        "Pintura com tinta guache",
        "Música e dança",
      ],
      activitiesHome: [
        "Fazer a atividade da folha sobre as vogais.",
        "Ler a historinha enviada no caderno de leitura.",
        "Trazer uma imagem ou objeto que comece com a letra inicial do nome.",
      ],
    },
  })

  // ══════════════════════════════════════════════════════════
  // DADOS RICOS DE DEMONSTRAÇÃO
  // ══════════════════════════════════════════════════════════

  const ano = new Date().getFullYear()

  // ── PERÍODOS LETIVOS (bimestres) ─────────────────────────
  const bimestres = [
    { id: `periodo-${ano}-b1`, name: `1º Bimestre ${ano}`, start: `${ano}-02-01`, end: `${ano}-04-20` },
    { id: `periodo-${ano}-b2`, name: `2º Bimestre ${ano}`, start: `${ano}-04-21`, end: `${ano}-07-31` },
    { id: `periodo-${ano}-b3`, name: `3º Bimestre ${ano}`, start: `${ano}-08-01`, end: `${ano}-10-10` },
    { id: `periodo-${ano}-b4`, name: `4º Bimestre ${ano}`, start: `${ano}-10-11`, end: `${ano}-12-20` },
  ]
  for (const b of bimestres) {
    await db.period.upsert({
      where: { id: b.id },
      update: {},
      create: {
        id: b.id,
        tenantId: escolaDemo.id,
        name: b.name,
        startDate: new Date(b.start),
        endDate: new Date(b.end),
        year: ano,
        isActive: true,
      },
    })
  }
  console.log("✅ Períodos letivos criados")

  // ── TURMAS ADICIONAIS ────────────────────────────────────
  const turma2A = await db.class.upsert({
    where: { id: "turma-2a-demo" },
    update: {},
    create: {
      id: "turma-2a-demo",
      tenantId: escolaDemo.id,
      name: "2º Ano A",
      grade: "2º Ano",
      shift: "TARDE",
      year: ano,
      room: "Sala 04",
      isActive: true,
    },
  })
  const turmaMaternal = await db.class.upsert({
    where: { id: "turma-maternal-demo" },
    update: {},
    create: {
      id: "turma-maternal-demo",
      tenantId: escolaDemo.id,
      name: "Maternal B",
      grade: "Maternal",
      shift: "MANHA",
      year: ano,
      room: "Sala 01",
      isActive: true,
    },
  })
  const vinculo2A = await db.teacherClass.findFirst({
    where: { classId: turma2A.id, teacherId: professora.id, subject: null },
  })
  if (!vinculo2A) {
    await db.teacherClass.create({
      data: { classId: turma2A.id, teacherId: professora.id, isMain: true },
    })
  }

  // ── ALUNOS ───────────────────────────────────────────────
  const alunosDemo: { code: string; name: string; birth: string; gender: "MASCULINO" | "FEMININO"; classId: string }[] = [
    // 1º Ano A
    { code: "DEMO-003", name: "Alice Ferreira", birth: "2018-05-22", gender: "FEMININO", classId: turma.id },
    { code: "DEMO-004", name: "Miguel Santos", birth: "2018-01-30", gender: "MASCULINO", classId: turma.id },
    { code: "DEMO-005", name: "Helena Oliveira", birth: "2018-09-14", gender: "FEMININO", classId: turma.id },
    { code: "DEMO-006", name: "Arthur Costa", birth: "2018-07-08", gender: "MASCULINO", classId: turma.id },
    { code: "DEMO-007", name: "Laura Almeida", birth: "2018-11-02", gender: "FEMININO", classId: turma.id },
    { code: "DEMO-008", name: "Davi Nascimento", birth: "2018-04-19", gender: "MASCULINO", classId: turma.id },
    { code: "DEMO-009", name: "Sophia Rodrigues", birth: "2018-08-25", gender: "FEMININO", classId: turma.id },
    { code: "DEMO-010", name: "Bernardo Lima", birth: "2018-02-11", gender: "MASCULINO", classId: turma.id },
    { code: "DEMO-011", name: "Valentina Carvalho", birth: "2018-10-07", gender: "FEMININO", classId: turma.id },
    { code: "DEMO-012", name: "Theo Barbosa", birth: "2018-06-16", gender: "MASCULINO", classId: turma.id },
    { code: "DEMO-013", name: "Isabela Rocha", birth: "2018-03-28", gender: "FEMININO", classId: turma.id },
    // 2º Ano A
    { code: "DEMO-014", name: "Gabriel Souza", birth: "2017-05-10", gender: "MASCULINO", classId: turma2A.id },
    { code: "DEMO-015", name: "Manuela Dias", birth: "2017-12-01", gender: "FEMININO", classId: turma2A.id },
    { code: "DEMO-016", name: "Rafael Martins", birth: "2017-08-17", gender: "MASCULINO", classId: turma2A.id },
    { code: "DEMO-017", name: "Cecília Gomes", birth: "2017-04-05", gender: "FEMININO", classId: turma2A.id },
    { code: "DEMO-018", name: "Heitor Ribeiro", birth: "2017-09-23", gender: "MASCULINO", classId: turma2A.id },
    { code: "DEMO-019", name: "Lívia Fernandes", birth: "2017-06-30", gender: "FEMININO", classId: turma2A.id },
    { code: "DEMO-020", name: "Lorenzo Pereira", birth: "2017-11-12", gender: "MASCULINO", classId: turma2A.id },
    { code: "DEMO-021", name: "Maitê Azevedo", birth: "2017-07-26", gender: "FEMININO", classId: turma2A.id },
    // Maternal B
    { code: "DEMO-022", name: "Benjamin Cardoso", birth: "2022-03-09", gender: "MASCULINO", classId: turmaMaternal.id },
    { code: "DEMO-023", name: "Maya Teixeira", birth: "2022-01-21", gender: "FEMININO", classId: turmaMaternal.id },
    { code: "DEMO-024", name: "Noah Moreira", birth: "2022-08-04", gender: "MASCULINO", classId: turmaMaternal.id },
  ]

  const alunosCriados: { id: string; classId: string }[] = [{ id: aluno.id, classId: turma.id }]
  for (const a of alunosDemo) {
    const criado = await db.student.upsert({
      where: { enrollmentCode: a.code },
      update: {},
      create: {
        tenantId: escolaDemo.id,
        name: a.name,
        birthDate: new Date(a.birth),
        gender: a.gender,
        enrollmentCode: a.code,
        city: "Salvador",
        state: "BA",
        isActive: true,
      },
    })
    await db.classStudent.upsert({
      where: { classId_studentId: { classId: a.classId, studentId: criado.id } },
      update: {},
      create: { classId: a.classId, studentId: criado.id, isActive: true },
    })
    alunosCriados.push({ id: criado.id, classId: a.classId })
  }
  console.log(`✅ ${alunosCriados.length} alunos matriculados`)

  // Segunda filha da responsável demo (demonstra o seletor de aluno)
  const filha = await db.student.upsert({
    where: { enrollmentCode: "DEMO-002" },
    update: {},
    create: {
      tenantId: escolaDemo.id,
      name: "Laura Silva",
      birthDate: new Date("2022-05-18"),
      gender: "FEMININO",
      enrollmentCode: "DEMO-002",
      city: "Salvador",
      state: "BA",
      isActive: true,
    },
  })
  await db.classStudent.upsert({
    where: { classId_studentId: { classId: turmaMaternal.id, studentId: filha.id } },
    update: {},
    create: { classId: turmaMaternal.id, studentId: filha.id, isActive: true },
  })
  await db.responsibleStudent.upsert({
    where: { responsibleId_studentId: { responsibleId: respRecord.id, studentId: filha.id } },
    update: {},
    create: { responsibleId: respRecord.id, studentId: filha.id, canPickup: true },
  })

  const alunos1A = alunosCriados.filter((a) => a.classId === turma.id)

  // ── NOTAS (1º e 2º bimestres, turma 1º Ano A) ────────────
  const totalNotas = await db.grade.count({ where: { classId: turma.id } })
  if (totalNotas === 0) {
    const disciplinas = ["Português", "Matemática", "Ciências", "Artes"]
    const tiposNota = ["PROVA", "TRABALHO"] as const
    const notas: any[] = []
    for (const [pi, periodoId] of [`periodo-${ano}-b1`, `periodo-${ano}-b2`].entries()) {
      for (const [i, a] of alunos1A.entries()) {
        for (const [di, subject] of disciplinas.entries()) {
          for (const [ti, type] of tiposNota.entries()) {
            const valor = 5 + ((i * 3 + di * 2 + ti + pi) % 11) * 0.5 // 5,0 a 10,0
            notas.push({
              studentId: a.id,
              classId: turma.id,
              periodId: periodoId,
              subject,
              value: valor,
              type,
              teacherId: professora.id,
              date: new Date(pi === 0 ? `${ano}-04-10` : `${ano}-06-25`),
            })
          }
        }
      }
    }
    await db.grade.createMany({ data: notas })
    console.log(`✅ ${notas.length} notas lançadas`)
  }

  // ── FREQUÊNCIA (últimos 10 dias letivos, turma 1º Ano A) ─
  const totalChamadas = await db.attendance.count({ where: { classId: turma.id } })
  if (totalChamadas === 0) {
    const diasLetivos: Date[] = []
    const cursor = new Date()
    cursor.setDate(cursor.getDate() - 1)
    while (diasLetivos.length < 10) {
      const diaSemana = cursor.getDay()
      if (diaSemana !== 0 && diaSemana !== 6) {
        const y = cursor.getFullYear()
        const m = String(cursor.getMonth() + 1).padStart(2, "0")
        const d = String(cursor.getDate()).padStart(2, "0")
        diasLetivos.push(new Date(`${y}-${m}-${d}`))
      }
      cursor.setDate(cursor.getDate() - 1)
    }

    const chamadas: any[] = []
    for (const [di, dia] of diasLetivos.entries()) {
      for (const [i, a] of alunos1A.entries()) {
        let status = "PRESENTE"
        if ((i + di) % 17 === 0) status = "AUSENTE"
        else if ((i + di) % 13 === 0) status = "JUSTIFICADO"
        chamadas.push({
          studentId: a.id,
          classId: turma.id,
          date: dia,
          status,
          teacherId: professora.id,
        })
      }
    }
    await db.attendance.createMany({ data: chamadas })
    console.log(`✅ ${chamadas.length} registros de frequência criados`)
  }

  // ── FINANCEIRO (mensalidades em vários status) ───────────
  const totalCobrancas = await db.financialCharge.count({ where: { tenantId: escolaDemo.id } })
  if (totalCobrancas === 0) {
    const hoje = new Date()
    const mesAtual = new Date(hoje.getFullYear(), hoje.getMonth(), 10)
    const mesAnterior = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 10)
    const mesNome = new Intl.DateTimeFormat("pt-BR", { month: "long" })

    const cobrancas: any[] = []
    for (const [i, a] of alunosCriados.entries()) {
      // Mensalidade do mês anterior: maioria paga, algumas vencidas
      const pagouAnterior = i % 4 !== 0
      cobrancas.push({
        tenantId: escolaDemo.id,
        studentId: a.id,
        description: `Mensalidade ${mesNome.format(mesAnterior)}/${mesAnterior.getFullYear()}`,
        amount: 450,
        dueDate: mesAnterior,
        type: "MENSALIDADE",
        status: pagouAnterior ? "PAGO" : "VENCIDO",
        ...(pagouAnterior
          ? {
              paidAt: new Date(mesAnterior.getTime() - 2 * 24 * 60 * 60 * 1000),
              paidAmount: 450,
            }
          : {}),
      })
      // Mensalidade do mês atual: parte paga, parte pendente
      const pagouAtual = i % 3 === 0
      cobrancas.push({
        tenantId: escolaDemo.id,
        studentId: a.id,
        description: `Mensalidade ${mesNome.format(mesAtual)}/${mesAtual.getFullYear()}`,
        amount: 450,
        dueDate: mesAtual,
        type: "MENSALIDADE",
        status: pagouAtual ? "PAGO" : "PENDENTE",
        ...(pagouAtual
          ? { paidAt: new Date(mesAtual.getTime() - 24 * 60 * 60 * 1000), paidAmount: 450 }
          : {}),
      })
    }
    // Algumas cobranças de material
    for (const a of alunosCriados.slice(0, 5)) {
      cobrancas.push({
        tenantId: escolaDemo.id,
        studentId: a.id,
        description: `Material didático ${ano}`,
        amount: 320,
        dueDate: mesAtual,
        type: "MATERIAL",
        status: "PENDENTE",
      })
    }
    await db.financialCharge.createMany({ data: cobrancas })
    console.log(`✅ ${cobrancas.length} cobranças criadas`)
  }

  // ── COMUNICADOS ──────────────────────────────────────────
  const totalComunicados = await db.communication.count({ where: { tenantId: escolaDemo.id } })
  if (totalComunicados === 0) {
    const diasAtras = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000)
    await db.communication.createMany({
      data: [
        {
          tenantId: escolaDemo.id,
          authorId: diretor.id,
          title: "Reunião de Pais e Mestres",
          content:
            "Prezadas famílias,\n\nConvidamos todos os responsáveis para a Reunião de Pais e Mestres, que acontecerá na próxima semana. Serão apresentados o desempenho das turmas e as orientações para o próximo bimestre.\n\nContamos com a presença de todos!",
          isPinned: true,
          publishAt: diasAtras(2),
        },
        {
          tenantId: escolaDemo.id,
          authorId: secretaria.id,
          title: "Atualização cadastral",
          content:
            "Solicitamos aos responsáveis que mantenham os dados de contato atualizados junto à secretaria, especialmente telefone e endereço, para garantir a comunicação em casos de emergência.",
          targetRole: "RESPONSAVEL",
          publishAt: diasAtras(5),
        },
        {
          tenantId: escolaDemo.id,
          authorId: diretor.id,
          title: "Entrega dos diários de classe",
          content:
            "Professores, lembrem-se de registrar o diário de classe diariamente no sistema. Os responsáveis acompanham as atividades em tempo real pela agenda digital.",
          targetRole: "PROFESSOR",
          publishAt: diasAtras(7),
        },
      ],
    })
    console.log("✅ Comunicados criados")
  }

  // ── CALENDÁRIO ESCOLAR ───────────────────────────────────
  const totalEventos = await db.schoolCalendar.count({ where: { tenantId: escolaDemo.id } })
  if (totalEventos === 0) {
    const emDias = (n: number) => new Date(Date.now() + n * 24 * 60 * 60 * 1000)
    await db.schoolCalendar.createMany({
      data: [
        {
          tenantId: escolaDemo.id,
          title: "Reunião de Pais e Mestres",
          description: "Apresentação do desempenho das turmas e orientações do bimestre.",
          date: emDias(7),
          type: "REUNIAO",
        },
        {
          tenantId: escolaDemo.id,
          title: "Festa da Família",
          description: "Manhã de integração com apresentações dos alunos e piquenique.",
          date: emDias(14),
          type: "EVENTO",
        },
        {
          tenantId: escolaDemo.id,
          title: "Avaliações bimestrais",
          description: "Semana de provas do bimestre.",
          date: emDias(21),
          endDate: emDias(25),
          type: "PROVA",
        },
        {
          tenantId: escolaDemo.id,
          title: "Feriado — Independência da Bahia",
          date: emDias(30),
          type: "FERIADO",
          isHoliday: true,
        },
        {
          tenantId: escolaDemo.id,
          title: "Entrega de boletins",
          description: "Boletins disponíveis no portal do responsável.",
          date: emDias(35),
          type: "ENTREGA_BOLETIM",
        },
      ],
    })
    console.log("✅ Eventos do calendário criados")
  }

  // ── DECLARAÇÕES ──────────────────────────────────────────
  const totalDeclaracoes = await db.declaration.count({ where: { tenantId: escolaDemo.id } })
  if (totalDeclaracoes === 0) {
    await db.declaration.createMany({
      data: [
        {
          tenantId: escolaDemo.id,
          studentId: aluno.id,
          type: "MATRICULA",
          status: "PENDENTE",
          requestedBy: responsavel.id,
          requestedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
          observations: "Preciso da declaração para apresentar no trabalho.",
        },
        {
          tenantId: escolaDemo.id,
          studentId: aluno.id,
          type: "FREQUENCIA",
          status: "CONCLUIDO",
          requestedBy: responsavel.id,
          requestedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
          processedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
          processedBy: secretaria.id,
        },
      ],
    })
    console.log("✅ Declarações criadas")
  }

  // ── PESQUISA DEMO ────────────────────────────────────────
  const totalPesquisas = await db.survey.count({ where: { tenantId: escolaDemo.id } })
  if (totalPesquisas === 0) {
    await db.survey.create({
      data: {
        tenantId: escolaDemo.id,
        title: "O que acharam da Festa da Família?",
        description:
          "Queremos saber a opinião das famílias sobre a nossa Festa da Família. Sua avaliação nos ajuda a melhorar os próximos eventos!",
        eventDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        startsAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        endsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        createdBy: diretor.id,
        isActive: true,
      },
    })
    console.log("✅ Pesquisa demo criada")
  }

  // ── SOLICITAÇÃO DE RELATÓRIO DEMO ────────────────────────
  const totalSolicitacoes = await db.reportRequest.count({ where: { tenantId: escolaDemo.id } })
  if (totalSolicitacoes === 0) {
    await db.reportRequest.create({
      data: {
        tenantId: escolaDemo.id,
        studentId: aluno.id,
        type: "COMPORTAMENTAL",
        status: "PENDENTE",
        note: "Gostaria de saber como o Pedro tem se comportado nas atividades em grupo.",
        requestedBy: responsavel.id,
      },
    })
    console.log("✅ Solicitação de relatório demo criada")
  }

  console.log("✅ Usuários e dados demo criados")
  console.log("")
  console.log("═══════════════════════════════════════════")
  console.log("  CREDENCIAIS DE ACESSO")
  console.log("═══════════════════════════════════════════")
  console.log("  Super Admin:")
  console.log("  E-mail: admin@edugestao.com.br")
  console.log("  Senha:  Admin@2025")
  console.log("")
  console.log("  Escola demo (Escola Espaço Kids):")
  console.log("  Diretor:    diretor@escola-demo.com.br")
  console.log("  Secretária: secretaria@escola-demo.com.br")
  console.log("  Professora: professora@escola-demo.com.br")
  console.log("  Responsável:responsavel@escola-demo.com.br")
  console.log("  Senha de todos: Demo@2025")
  console.log("═══════════════════════════════════════════")
}

main()
  .catch((e) => {
    console.error("❌ Erro no seed:", e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
