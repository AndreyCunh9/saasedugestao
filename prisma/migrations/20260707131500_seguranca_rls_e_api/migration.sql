-- Segurança: fecha o schema `public` para a API pública do Supabase (PostgREST).
--
-- Contexto: o app conecta via Prisma como o papel `postgres` (dono das tabelas),
-- que IGNORA o RLS e mantém todos os privilégios. Portanto, nada abaixo afeta a
-- aplicação — o objetivo é apenas bloquear o acesso direto pela API pública
-- (papéis `anon` e `authenticated`), que o projeto não utiliza.
--
-- Idempotente: pode rodar mais de uma vez sem erro (inclusive após
-- `prisma migrate reset`, que recria o banco do zero).

-- 1) Habilita RLS em todas as tabelas do schema `public`.
--    Sem políticas de acesso, o efeito é negar toda leitura/escrita via
--    `anon`/`authenticated`. Resolve os alertas "RLS Disabled in Public".
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN
    SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', r.tablename);
  END LOOP;
END $$;

-- 2) Reforço (defesa em profundidade): revoga privilégios dos papéis da API
--    pública e impede que tabelas futuras herdem acesso por padrão.
--    Protegido por checagem de existência dos papéis, pois em PostgreSQL local
--    (ambiente de desenvolvimento) `anon`/`authenticated` não existem.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
  END IF;
END $$;

-- 3) Automação: habilita RLS AUTOMATICAMENTE em qualquer tabela nova criada no
--    schema `public` daqui em diante (novas migrations, etc.), para que o alerta
--    "RLS Disabled in Public" não volte a aparecer. A criação de event trigger
--    exige privilégio elevado; foi validada no Supabase deste projeto e funciona
--    no PostgreSQL local (superusuário). Onde não houver privilégio, o bloco DO
--    ignora silenciosamente e o RLS das tabelas existentes (passo 1) permanece.
CREATE OR REPLACE FUNCTION public.auto_enable_rls()
RETURNS event_trigger
LANGUAGE plpgsql
AS $fn$
DECLARE obj record;
BEGIN
  FOR obj IN
    SELECT * FROM pg_event_trigger_ddl_commands()
    WHERE command_tag = 'CREATE TABLE' AND object_type = 'table'
  LOOP
    IF split_part(obj.object_identity, '.', 1) = 'public' THEN
      EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY;', obj.object_identity);
    END IF;
  END LOOP;
END;
$fn$;

DO $$
BEGIN
  DROP EVENT TRIGGER IF EXISTS trg_auto_enable_rls;
  CREATE EVENT TRIGGER trg_auto_enable_rls
    ON ddl_command_end
    WHEN TAG IN ('CREATE TABLE')
    EXECUTE FUNCTION public.auto_enable_rls();
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'Sem privilégio para criar event trigger; RLS aplicado apenas via passo 1.';
END $$;
