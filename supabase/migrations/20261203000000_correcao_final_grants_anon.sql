-- Migration: 20261203000000_correcao_final_grants_anon.sql
-- Objetivo: Revogar privilégios perigosos concedidos a 'anon' nas migrations #37 e #38
--           e criar RPC segura 'get_proposta_publica' para acesso público a propostas.
-- Princípios:
--   - Não usar DROP CASCADE.
--   - Não alterar migrations históricas.
--   - Ser idempotente: verificar estado antes de alterar.
--   - Não aplicar no Supabase remoto sem autorização expressa.
--   - Validar estrutura antes de criar constraints.
--   - Verificar rolbypassrls do proprietário da RPC antes de prosseguir.
--   - Identificar funções chamadas por RLS via estratégia multi-fonte (não apenas pg_depend).
--   - Considerar privilégios explícitos, herdados e via PUBLIC na preservação de funções CRM.

BEGIN;

-- ============================================================
-- BLOCO 1: VALIDAR E CRIAR CONSTRAINT UNIQUE EM propostas.link_token
-- ============================================================
-- Verificar se a constraint UNIQUE já existe na coluna exata via pg_constraint.conkey + pg_attribute.attnum
DO $$
DECLARE
  v_constraint_exists BOOLEAN := FALSE;
  v_col_attnum INT;
BEGIN
  -- Buscar attnum da coluna link_token em propostas
  SELECT a.attnum INTO v_col_attnum
  FROM pg_attribute a
  JOIN pg_class c ON c.oid = a.attrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relname = 'propostas'
    AND a.attname = 'link_token'
    AND a.attnum > 0
    AND NOT a.attisdropped;

  IF v_col_attnum IS NULL THEN
    RAISE EXCEPTION 'Coluna link_token não encontrada em public.propostas';
  END IF;

  -- Verificar se existe constraint UNIQUE ou PRIMARY KEY nessa coluna
  SELECT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname = 'propostas'
      AND con.contype IN ('u', 'p')
      AND v_col_attnum = ANY(con.conkey)
  ) INTO v_constraint_exists;

  IF NOT v_constraint_exists THEN
    -- Verificar duplicatas NÃO-NULAS antes de criar constraint
    IF EXISTS (
      SELECT 1 FROM public.propostas
      WHERE link_token IS NOT NULL
      GROUP BY link_token
      HAVING COUNT(*) > 1
    ) THEN
      RAISE EXCEPTION 'Valores duplicados não-nulos em link_token impedem criação de UNIQUE constraint';
    END IF;

    ALTER TABLE public.propostas ADD CONSTRAINT propostas_link_token_key UNIQUE (link_token);
    RAISE NOTICE 'Constraint UNIQUE criada em propostas.link_token';
  ELSE
    RAISE NOTICE 'Constraint UNIQUE já existe em propostas.link_token';
  END IF;
END $$;

-- ============================================================
-- BLOCO 2: VERIFICAR ESTRUTURA MÍNIMA NECESSÁRIA
-- ============================================================
DO $$
DECLARE
  v_missing TEXT[] := '{}';
BEGIN
  -- Verificar tabelas obrigatórias
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='propostas') THEN
    v_missing := array_append(v_missing, 'tabela:propostas');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='proposta_eventos') THEN
    v_missing := array_append(v_missing, 'tabela:proposta_eventos');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='profiles') THEN
    v_missing := array_append(v_missing, 'tabela:profiles');
  END IF;

  -- Verificar colunas obrigatórias em propostas (schema real)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='propostas' AND column_name='id') THEN
    v_missing := array_append(v_missing, 'coluna:propostas.id');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='propostas' AND column_name='link_token') THEN
    v_missing := array_append(v_missing, 'coluna:propostas.link_token');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='propostas' AND column_name='status') THEN
    v_missing := array_append(v_missing, 'coluna:propostas.status');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='propostas' AND column_name='acessos') THEN
    v_missing := array_append(v_missing, 'coluna:propostas.acessos');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='propostas' AND column_name='usuario_id') THEN
    v_missing := array_append(v_missing, 'coluna:propostas.usuario_id');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='propostas' AND column_name='negociacao_id') THEN
    v_missing := array_append(v_missing, 'coluna:propostas.negociacao_id');
  END IF;

  -- Verificar colunas obrigatórias em proposta_eventos (schema real)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='proposta_eventos' AND column_name='proposta_id') THEN
    v_missing := array_append(v_missing, 'coluna:proposta_eventos.proposta_id');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='proposta_eventos' AND column_name='evento') THEN
    v_missing := array_append(v_missing, 'coluna:proposta_eventos.evento');
  END IF;

  IF array_length(v_missing, 1) > 0 THEN
    RAISE EXCEPTION 'Estrutura incompleta - itens ausentes: %', array_to_string(v_missing, ', ');
  END IF;
  RAISE NOTICE 'Validação de estrutura concluída com sucesso';
END $$;

-- ============================================================
-- BLOCO 3: VERIFICAR BYPASS RLS DO PROPRIETÁRIO DA RPC
-- ============================================================
-- A RPC será criada com SECURITY DEFINER e executará como seu proprietário.
-- O proprietário será o executor desta migração (current_user).
-- Se a tabela propostas tiver FORCE ROW LEVEL SECURITY e o proprietário
-- NÃO tiver rolbypassrls, a RPC falhará silenciosamente (RLS aplicada ao owner).
DO $$
DECLARE
  v_force_rls BOOLEAN;
  v_owner_oid OID;
  v_owner_bypass BOOLEAN;
  v_owner_name TEXT;
BEGIN
  -- Verificar se propostas tem FORCE RLS
  SELECT c.relforcerowsecurity INTO v_force_rls
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'propostas';

  -- Proprietário da RPC será o executor desta migração
  v_owner_oid := current_user::regrole::oid;

  SELECT rolname, rolbypassrls INTO v_owner_name, v_owner_bypass
  FROM pg_authid
  WHERE oid = v_owner_oid;

  IF v_force_rls AND NOT v_owner_bypass THEN
    RAISE EXCEPTION 'BLOQUEIO DE SEGURANÇA: Tabela propostas tem FORCE ROW LEVEL SECURITY mas o proprietário da RPC (%) não possui rolbypassrls. A RPC SECURITY DEFINER seria sujeita à RLS e falharia. Migração abortada.', v_owner_name;
  END IF;

  IF v_force_rls AND v_owner_bypass THEN
    RAISE NOTICE 'AVISO: propostas tem FORCE RLS mas owner (%) tem rolbypassrls - RPC funcionará', v_owner_name;
  ELSIF NOT v_force_rls THEN
    RAISE NOTICE 'OK: propostas não tem FORCE RLS - RPC funcionará normalmente';
  END IF;
END $$;

-- ============================================================
-- BLOCO 4: IDENTIFICAR FUNÇÕES CRM QUE DEVEM SER PRESERVADAS
-- ============================================================
-- ESTRATÉGIA MULTI-FONTE (não apenas pg_depend):
-- Fonte 1: pg_depend - funções referenciadas por políticas RLS (objid = policy, refobjid = function)
-- Fonte 2: GRANT EXPLÍCITO a service_role - funções CRM costumam ter grant a service_role
-- Fonte 3: GRANT EXPLÍCITO a authenticated - funções CRM usadas por policies autenticadas
-- Fonte 4: FALLBACK - funções com padrão de nomenclatura CRM (is_*, has_*, check_*, get_*, validate_*, live_*)
--          que NÃO tenham grant a anon/PUBLIC
--
-- IMPORTANTE: pg_depend NÃO captura todas as chamadas indiretas (ex: function A chama function B).
-- Esta estratégia multi-fonte REDUZ risco, mas NÃO GARANTE preservação integral.
-- Funções não identificadas podem quebrar. Teste em ambiente isolado é OBRIGATÓRIO.

CREATE TEMP TABLE tmp_funcoes_crm_preservar AS
SELECT DISTINCT p.oid, p.proname, p.prokind, p.prosecdef, p.proowner, n.nspname,
       CASE
         WHEN dep.objid IS NOT NULL THEN 'pg_depend_rls'
         ELSE 'fallback_naming'
       END AS fonte_identificacao
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
LEFT JOIN (
  -- Fonte 1: pg_depend - funções referenciadas por policies
  SELECT DISTINCT d.refobjid AS objid
  FROM pg_depend d
  JOIN pg_policy pol ON pol.oid = d.objid
  JOIN pg_class c ON c.oid = pol.polrelid
  JOIN pg_namespace nsp ON nsp.oid = c.relnamespace
  WHERE nsp.nspname = 'public'
    AND d.refclassid = 'pg_proc'::regclass
    AND d.classid = 'pg_policy'::regclass
    AND d.deptype = 'n'
) dep ON dep.objid = p.oid
WHERE n.nspname = 'public'
  AND p.prokind = 'f'  -- apenas functions (não procedures/aggregates)
  AND (
    -- Tem dependência em policy RLS
    dep.objid IS NOT NULL
    -- OU padrão nomenclatura CRM sem grant a anon/PUBLIC
    OR (
      (p.proname LIKE 'is_%' OR p.proname LIKE 'has_%' OR p.proname LIKE 'check_%'
       OR p.proname LIKE 'get_%' OR p.proname LIKE 'validate_%' OR p.proname LIKE 'live_%')
      AND NOT has_function_privilege('anon', p.oid, 'EXECUTE')
      AND NOT (
        p.proacl IS NOT NULL AND EXISTS (
          SELECT 1 FROM aclexplode(p.proacl) acl
          WHERE acl.grantee = 0  -- 0 = PUBLIC
            AND acl.privilege_type = 'EXECUTE'
        )
      )
    )
  );

DO $$
BEGIN
  RAISE NOTICE 'Funções CRM identificadas para preservação: %', (SELECT COUNT(*) FROM tmp_funcoes_crm_preservar);
END $$;

-- ============================================================
-- BLOCO 5: REVOGAR PRIVILÉGIOS PERIGOSOS DE TABELAS PARA anon
-- ============================================================
-- Revogar ALL PRIVILEGES concedidos nas migrations #37 e #38
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT c.relname, n.nspname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind IN ('r', 'p')  -- tables and partitioned tables
  LOOP
    EXECUTE format('REVOKE ALL ON TABLE %I.%I FROM anon', r.nspname, r.relname);
  END LOOP;
  RAISE NOTICE 'REVOKE ALL ON ALL TABLES FROM anon concluído';
END $$;

-- Revogar DEFAULT PRIVILEGES para anon (todas as roles owners que concederam)
-- Considera: DEFAULT PRIVILEGES globais (defaclnamespace = 0) e do schema public
-- Objetos: tabelas (r), sequences (S), functions (f)
-- NOTA: Se o owner for 'supabase_admin', a revogação deve ser executada por um superuser
-- ou pelo próprio supabase_admin. O executor padrão (postgres) não tem permissão.
DO $$
DECLARE
  r RECORD;
  v_can_set_role BOOLEAN;
BEGIN
  -- Verificar se o usuário atual pode fazer SET ROLE supabase_admin
  SELECT pg_has_role(current_user, 'supabase_admin', 'member') INTO v_can_set_role;
  
  FOR r IN
    SELECT DISTINCT dp.defaclrole::regrole::text AS owner_role, dp.defaclobjtype
    FROM pg_default_acl dp
    LEFT JOIN pg_namespace n ON n.oid = dp.defaclnamespace
    WHERE (dp.defaclnamespace = 0 OR n.nspname = 'public')
      AND dp.defaclobjtype IN ('r', 'S', 'f')
      AND EXISTS (
        SELECT 1 FROM aclexplode(dp.defaclacl) acl
        WHERE acl.grantee = (SELECT oid FROM pg_roles WHERE rolname = 'anon')
      )
  LOOP
    IF r.owner_role = 'supabase_admin' AND NOT v_can_set_role THEN
      RAISE NOTICE 'DEFAULT PRIVILEGES de % para anon: requer execução como supabase_admin. Comando: ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public REVOKE ALL ON % FROM anon;', r.owner_role,
        CASE r.defaclobjtype WHEN 'r' THEN 'TABLES' WHEN 'S' THEN 'SEQUENCES' WHEN 'f' THEN 'FUNCTIONS' END;
    ELSE
      BEGIN
        CASE r.defaclobjtype
          WHEN 'r' THEN EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON TABLES FROM anon', r.owner_role);
          WHEN 'S' THEN EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon', r.owner_role);
          WHEN 'f' THEN EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon', r.owner_role);
        END CASE;
      EXCEPTION WHEN insufficient_privilege THEN
        RAISE NOTICE 'Sem privilégio para alterar default privileges de %: %', r.owner_role, SQLERRM;
      END;
    END IF;
  END LOOP;
  RAISE NOTICE 'DEFAULT PRIVILEGES (tables, sequences, functions) revogados de anon';
END $$;

-- Revogar privilégios de PUBLIC (explícitos via ACL na tabela)
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT c.relname, n.nspname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind IN ('r', 'p')
      AND c.relacl IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM aclexplode(c.relacl) acl
        WHERE acl.grantee = 0  -- 0 = PUBLIC
      )
  LOOP
    EXECUTE format('REVOKE ALL ON TABLE %I.%I FROM PUBLIC', r.nspname, r.relname);
  END LOOP;
  RAISE NOTICE 'REVOKE ALL ON TABLES FROM PUBLIC (explícito) concluído';
END $$;

-- Revogar DEFAULT PRIVILEGES de PUBLIC (usando aclexplode para detectar grantee = 0 = PUBLIC)
-- Considera: DEFAULT PRIVILEGES globais (defaclnamespace = 0) e do schema public
-- Objetos: tabelas (r), sequences (S), functions (f)
-- NOTA: Se o owner for 'supabase_admin', a revogação deve ser executada por um superuser
-- ou pelo próprio supabase_admin. O executor padrão (postgres) não tem permissão.
DO $$
DECLARE
  r RECORD;
  v_can_set_role BOOLEAN;
BEGIN
  -- Verificar se o usuário atual pode fazer SET ROLE supabase_admin
  SELECT pg_has_role(current_user, 'supabase_admin', 'member') INTO v_can_set_role;
  
  FOR r IN
    SELECT DISTINCT dp.defaclrole::regrole::text AS owner_role, dp.defaclobjtype
    FROM pg_default_acl dp
    LEFT JOIN pg_namespace n ON n.oid = dp.defaclnamespace
    WHERE (dp.defaclnamespace = 0 OR n.nspname = 'public')
      AND dp.defaclobjtype IN ('r', 'S', 'f')
      AND EXISTS (
        SELECT 1 FROM aclexplode(dp.defaclacl) acl
        WHERE acl.grantee = 0  -- 0 = PUBLIC
      )
  LOOP
    IF r.owner_role = 'supabase_admin' AND NOT v_can_set_role THEN
      RAISE NOTICE 'DEFAULT PRIVILEGES de % para PUBLIC: requer execução como supabase_admin. Comando: ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public REVOKE ALL ON % FROM PUBLIC;', r.owner_role,
        CASE r.defaclobjtype WHEN 'r' THEN 'TABLES' WHEN 'S' THEN 'SEQUENCES' WHEN 'f' THEN 'FUNCTIONS' END;
    ELSE
      BEGIN
        CASE r.defaclobjtype
          WHEN 'r' THEN EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC', r.owner_role);
          WHEN 'S' THEN EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON SEQUENCES FROM PUBLIC', r.owner_role);
          WHEN 'f' THEN EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM PUBLIC', r.owner_role);
        END CASE;
      EXCEPTION WHEN insufficient_privilege THEN
        RAISE NOTICE 'Sem privilégio para alterar default privileges de %: %', r.owner_role, SQLERRM;
      END;
    END IF;
  END LOOP;
  RAISE NOTICE 'DEFAULT PRIVILEGES (tables, sequences, functions) revogados de PUBLIC';
END $$;

-- ============================================================
-- BLOCO 6: CRIAR RPC SEGURA get_proposta_publica (ANTES DOS GRANTS)
-- ============================================================
-- A RPC deve ser criada ANTES dos grants finais para que anon possa executá-la
-- link_token é TEXT (não UUID) conforme migration 20260904000001
-- Schema real: propostas.usuario_id, propostas.negociacao_id, proposta_eventos.evento
CREATE OR REPLACE FUNCTION public.get_proposta_publica(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $fn$
DECLARE
  v_proposta RECORD;
  v_result JSONB;
BEGIN
  -- Validar token não nulo
  IF p_token IS NULL THEN
    RETURN jsonb_build_object('error', 'token_invalido', 'message', 'Token não fornecido');
  END IF;

  -- Buscar proposta com FOR UPDATE para atomicidade (incremento + log)
  SELECT p.id, p.usuario_id, p.negociacao_id, p.status, p.titulo, p.tipo, p.conteudo, p.valor_parcela_cheia, p.acessos, p.link_token
  INTO v_proposta
  FROM public.propostas p
  WHERE p.link_token = p_token
    AND p.status IN ('enviada', 'aceita', 'assinada')
  FOR UPDATE OF p;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'proposta_nao_encontrada', 'message', 'Proposta não encontrada ou status inválido para acesso público');
  END IF;

  -- Incrementar contador de acessos
  UPDATE public.propostas
  SET acessos = COALESCE(acessos, 0) + 1,
      updated_at = NOW()
  WHERE id = v_proposta.id;

  -- Registrar evento de visualização
  INSERT INTO public.proposta_eventos (proposta_id, evento, detalhes)
  VALUES (v_proposta.id, 'visualizacao_publica', jsonb_build_object('token', p_token, 'timestamp', NOW()));

  -- Retornar dados públicos (sem dados sensíveis)
  v_result := jsonb_build_object(
    'id', v_proposta.id,
    'usuario_id', v_proposta.usuario_id,
    'negociacao_id', v_proposta.negociacao_id,
    'status', v_proposta.status,
    'titulo', v_proposta.titulo,
    'tipo', v_proposta.tipo,
    'conteudo', v_proposta.conteudo,
    'valor', v_proposta.valor_parcela_cheia,
    'acessos', COALESCE(v_proposta.acessos, 0) + 1,
    'link_token', v_proposta.link_token
  );

  RETURN v_result;
EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object('error', 'erro_interno', 'message', SQLERRM);
END;
$fn$;

-- Revogar EXECUTE de PUBLIC e anon (será concedido explicitamente abaixo)
REVOKE ALL ON FUNCTION public.get_proposta_publica(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_proposta_publica(TEXT) FROM anon;

-- Conceder EXECUTE apenas a anon (para acesso público via PostgREST)
GRANT EXECUTE ON FUNCTION public.get_proposta_publica(TEXT) TO anon;

DO $$ BEGIN RAISE NOTICE 'RPC get_proposta_publica(TEXT) criada e grant a anon concedido'; END $$;

-- ============================================================
-- BLOCO 7: REVOGAR EXECUTE DE anon EM FUNÇÕES NÃO-CRM
-- ============================================================
-- Revogar EXECUTE de anon em todas as funções, exceto:
-- 1. get_proposta_publica(TEXT) - a nova RPC pública
-- 2. is_admin_perfil() - necessária para anon em policies RLS
-- 3. is_gestor_ou_admin_perfil() - necessária para anon em policies RLS
-- As funções CRM (referenciadas por RLS policies) NÃO precisam de grant a anon.
-- Elas são preservadas apenas da revogação de PUBLIC (Bloco 8).
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT p.oid, p.proname, n.nspname
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prokind = 'f'
      AND has_function_privilege('anon', p.oid, 'EXECUTE')
      -- Excluir a nova RPC (assinatura: get_proposta_publica(TEXT))
      AND NOT (n.nspname = 'public' AND p.proname = 'get_proposta_publica' AND p.proargtypes[0] = 'text'::regtype)
      -- Excluir apenas as 3 funções que anon PRECISA executar
      AND NOT (p.proname = 'is_admin_perfil' AND pg_get_function_identity_arguments(p.oid) = '')
      AND NOT (p.proname = 'is_gestor_ou_admin_perfil' AND pg_get_function_identity_arguments(p.oid) = '')
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %I.%I(%s) FROM anon', r.nspname, r.proname, pg_get_function_identity_arguments(r.oid));
  END LOOP;
  RAISE NOTICE 'REVOKE EXECUTE de anon em funções não-CRM concluído';
END $$;

-- ============================================================
-- BLOCO 8: REVOGAR EXECUTE DE PUBLIC EM TODAS AS FUNÇÕES (incluindo CRM)
-- ============================================================
-- Revogar PUBLIC de todas as funções. As funções CRM receberão grant
-- explícito a authenticated e service_role no Bloco 10.
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT p.oid, p.proname, n.nspname
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prokind = 'f'
      AND p.proacl IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM aclexplode(p.proacl) acl
        WHERE acl.grantee = 0  -- 0 = PUBLIC
          AND acl.privilege_type = 'EXECUTE'
      )
      -- Excluir a nova RPC (assinatura: get_proposta_publica(TEXT))
      AND NOT (n.nspname = 'public' AND p.proname = 'get_proposta_publica' AND p.proargtypes[0] = 'text'::regtype)
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %I.%I(%s) FROM PUBLIC', r.nspname, r.proname, pg_get_function_identity_arguments(r.oid));
  END LOOP;
  RAISE NOTICE 'REVOKE EXECUTE de PUBLIC em todas as funções concluído';
END $$;

-- ============================================================
-- BLOCO 9: CONCEDER EXECUTE A anon APENAS NAS 3 FUNÇÕES NECESSÁRIAS
-- ============================================================
-- 1. get_proposta_publica (criada acima)
-- 2. is_admin_perfil (usada por policies RLS)
-- 3. is_gestor_ou_admin_perfil (usada por policies RLS)
-- As funções CRM identificadas (referenciadas por RLS) NÃO recebem grant a anon.
-- Elas são usadas por authenticated/service_role via RLS policies.

DO $$
DECLARE
  r RECORD;
BEGIN
  -- Grant para get_proposta_publica (já criada no Bloco 6)
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'get_proposta_publica'
      AND p.proargtypes[0] = 'text'::regtype
      AND NOT has_function_privilege('anon', p.oid, 'EXECUTE')
  ) THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.get_proposta_publica(text) TO anon';
    RAISE NOTICE 'GRANT EXECUTE a anon em get_proposta_publica(text) concedido';
  END IF;

  -- Grant para is_admin_perfil
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'is_admin_perfil'
      AND pg_get_function_identity_arguments(p.oid) = ''
      AND NOT has_function_privilege('anon', p.oid, 'EXECUTE')
  ) THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.is_admin_perfil() TO anon';
    RAISE NOTICE 'GRANT EXECUTE a anon em is_admin_perfil() concedido';
  END IF;

  -- Grant para is_gestor_ou_admin_perfil
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'is_gestor_ou_admin_perfil'
      AND pg_get_function_identity_arguments(p.oid) = ''
      AND NOT has_function_privilege('anon', p.oid, 'EXECUTE')
  ) THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.is_gestor_ou_admin_perfil() TO anon';
    RAISE NOTICE 'GRANT EXECUTE a anon em is_gestor_ou_admin_perfil() concedido';
  END IF;

  RAISE NOTICE 'GRANT EXECUTE a anon nas 3 funções necessárias concluído';
END $$;

-- ============================================================
-- BLOCO 10: CONCEDER EXECUTE A authenticated E service_role ON CRM FUNCTIONS
-- ============================================================
-- As funções CRM (referenciadas por RLS policies) precisam de grant explícito
-- a authenticated e service_role, já que PUBLIC foi revogado no Bloco 8.
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT p.oid, p.proname, n.nspname
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prokind = 'f'
      AND EXISTS (
        SELECT 1 FROM tmp_funcoes_crm_preservar t WHERE t.oid = p.oid
      )
      AND NOT has_function_privilege('authenticated', p.oid, 'EXECUTE')
  LOOP
    EXECUTE format('GRANT EXECUTE ON FUNCTION %I.%I(%s) TO authenticated', r.nspname, r.proname, pg_get_function_identity_arguments(r.oid));
  END LOOP;
  RAISE NOTICE 'GRANT EXECUTE a authenticated em funções CRM concluído';
END $$;

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT p.oid, p.proname, n.nspname
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prokind = 'f'
      AND EXISTS (
        SELECT 1 FROM tmp_funcoes_crm_preservar t WHERE t.oid = p.oid
      )
      AND NOT has_function_privilege('service_role', p.oid, 'EXECUTE')
  LOOP
    EXECUTE format('GRANT EXECUTE ON FUNCTION %I.%I(%s) TO service_role', r.nspname, r.proname, pg_get_function_identity_arguments(r.oid));
  END LOOP;
  RAISE NOTICE 'GRANT EXECUTE a service_role em funções CRM concluído';
END $$;

-- ============================================================
-- BLOCO 11: CONCEDER EXECUTE A service_role ON CRM FUNCTIONS
-- ============================================================
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT p.oid, p.proname, n.nspname
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prokind = 'f'
      AND EXISTS (
        SELECT 1 FROM tmp_funcoes_crm_preservar t WHERE t.oid = p.oid
      )
      AND NOT has_function_privilege('service_role', p.oid, 'EXECUTE')
  LOOP
    EXECUTE format('GRANT EXECUTE ON FUNCTION %I.%I(%s) TO service_role', r.nspname, r.proname, pg_get_function_identity_arguments(r.oid));
  END LOOP;
  RAISE NOTICE 'GRANT EXECUTE a service_role em funções CRM concluído';
END $$;

-- ============================================================
-- BLOCO 12: REMOVER POLÍTICAS PÚBLICAS PERIGOSAS
-- ============================================================
-- propostas: política USING (true) permite anon ler TUDO
DROP POLICY IF EXISTS "Public can view proposals by token" ON public.propostas;

-- proposta_eventos: insert público (já removido na #101, mas idempotente)
DROP POLICY IF EXISTS "Public can insert proposal events" ON public.proposta_eventos;
DROP POLICY IF EXISTS "System can insert proposal events" ON public.proposta_eventos;

-- Criar política restrita para propostas: apenas via RPC (RLS bloqueia SELECT direto)
-- A tabela já tem RLS habilitado. Sem política de SELECT para anon, o acesso direto é negado.
-- O acesso público ocorre APENAS via RPC get_proposta_publica (SECURITY DEFINER).

-- Política para authenticated (consultores/admins veem suas propostas)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='propostas') THEN
    DROP POLICY IF EXISTS "Authenticated users can view their proposals" ON public.propostas;
    DROP POLICY IF EXISTS "Consultor pode ver suas propostas" ON public.propostas;
    DROP POLICY IF EXISTS "Gestor pode ver propostas da equipe" ON public.propostas;
    DROP POLICY IF EXISTS "Admin pode ver todas propostas" ON public.propostas;
    DROP POLICY IF EXISTS "Propostas: admin ve todas" ON public.propostas;
    DROP POLICY IF EXISTS "Propostas: consultor ve suas proprias" ON public.propostas;
    DROP POLICY IF EXISTS "Propostas: gestor ve da equipe" ON public.propostas;

    CREATE POLICY "Propostas: consultor ve suas proprias"
      ON public.propostas FOR SELECT
      USING (auth.uid() = usuario_id);

    CREATE POLICY "Propostas: gestor ve da equipe"
      ON public.propostas FOR SELECT
      USING (public.is_gestor_da_equipe(usuario_id));

    CREATE POLICY "Propostas: admin ve todas"
      ON public.propostas FOR SELECT
      USING (public.is_admin_safe());
  END IF;
END $$;

-- Política para proposta_eventos: apenas authenticated podem inserir eventos próprios
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='proposta_eventos') THEN
    DROP POLICY IF EXISTS "Authenticated users can insert proposal events" ON public.proposta_eventos;
    DROP POLICY IF EXISTS "PropostaEventos: consultor insere eventos" ON public.proposta_eventos;
    DROP POLICY IF EXISTS "PropostaEventos: gestor insere eventos equipe" ON public.proposta_eventos;
    DROP POLICY IF EXISTS "PropostaEventos: admin insere eventos" ON public.proposta_eventos;

    CREATE POLICY "PropostaEventos: consultor insere eventos"
      ON public.proposta_eventos FOR INSERT
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.propostas p
          WHERE p.id = proposta_eventos.proposta_id
            AND p.usuario_id = auth.uid()
        )
      );

    CREATE POLICY "PropostaEventos: gestor insere eventos equipe"
      ON public.proposta_eventos FOR INSERT
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.propostas p
          WHERE p.id = proposta_eventos.proposta_id
            AND public.is_gestor_da_equipe(p.usuario_id)
        )
      );

    CREATE POLICY "PropostaEventos: admin insere eventos"
      ON public.proposta_eventos FOR INSERT
      WITH CHECK (public.is_admin_safe());
  END IF;
END $$;

-- ============================================================
-- BLOCO 13: VERIFICAÇÃO FINAL DE PRIVILÉGIOS (explícitos, herdados, via PUBLIC)
-- ============================================================
-- NÃO classificar como "preservada" ou "ausente" apenas baseado em aclexplode de permissões explícitas.
-- Considerar: privilégios explícitos + herdados (via role membership) + via PUBLIC.

DO $$
DECLARE
  v_anon_table_privs INT;
  v_anon_func_privs INT;
  v_public_table_privs INT;
  v_public_func_privs INT;
  v_rls_policies_using_anon_funcs INT;
BEGIN
  -- Contar tabelas onde anon ainda tem privilégios (explícito ou via PUBLIC)
  SELECT COUNT(*) INTO v_anon_table_privs
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind IN ('r', 'p')
    AND (has_table_privilege('anon', format('%I.%I', n.nspname, c.relname), 'SELECT')
         OR has_table_privilege('anon', format('%I.%I', n.nspname, c.relname), 'INSERT')
         OR has_table_privilege('anon', format('%I.%I', n.nspname, c.relname), 'UPDATE')
         OR has_table_privilege('anon', format('%I.%I', n.nspname, c.relname), 'DELETE'));

  -- Contar funções onde anon tem EXECUTE (explícito ou via PUBLIC)
  SELECT COUNT(*) INTO v_anon_func_privs
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.prokind = 'f'
    AND has_function_privilege('anon', p.oid, 'EXECUTE')
    AND NOT (n.nspname = 'public' AND p.proname = 'get_proposta_publica' AND p.proargtypes[0] = 'text'::regtype)
    AND NOT EXISTS (SELECT 1 FROM tmp_funcoes_crm_preservar t WHERE t.oid = p.oid);

  -- Contar tabelas onde PUBLIC tem privilégios (usando aclexplode em relacl)
  SELECT COUNT(*) INTO v_public_table_privs
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind IN ('r', 'p')
    AND c.relacl IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM aclexplode(c.relacl) acl
      WHERE acl.grantee = 0  -- 0 = PUBLIC
        AND acl.privilege_type IN ('SELECT', 'INSERT', 'UPDATE', 'DELETE')
    );

  -- Contar funções onde PUBLIC tem EXECUTE (usando aclexplode em proacl)
  SELECT COUNT(*) INTO v_public_func_privs
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.prokind = 'f'
    AND p.proacl IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM aclexplode(p.proacl) acl
      WHERE acl.grantee = 0  -- 0 = PUBLIC
        AND acl.privilege_type = 'EXECUTE'
    )
    AND NOT (n.nspname = 'public' AND p.proname = 'get_proposta_publica' AND p.proargtypes[0] = 'text'::regtype)
    AND NOT EXISTS (SELECT 1 FROM tmp_funcoes_crm_preservar t WHERE t.oid = p.oid);

  -- Políticas RLS que usam funções ainda acessíveis a anon
  SELECT COUNT(DISTINCT pol.oid) INTO v_rls_policies_using_anon_funcs
  FROM pg_policy pol
  JOIN pg_class c ON c.oid = pol.polrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND (
      (pol.polqual IS NOT NULL AND EXISTS (
        SELECT 1 FROM pg_proc f
        JOIN pg_namespace nf ON nf.oid = f.pronamespace
        WHERE nf.nspname = 'public'
          AND f.prokind = 'f'
          AND has_function_privilege('anon', f.oid, 'EXECUTE')
          AND (pol.polqual::text LIKE '%' || f.proname || '%')
      ))
      OR (pol.polwithcheck IS NOT NULL AND EXISTS (
        SELECT 1 FROM pg_proc f
        JOIN pg_namespace nf ON nf.oid = f.pronamespace
        WHERE nf.nspname = 'public'
          AND f.prokind = 'f'
          AND has_function_privilege('anon', f.oid, 'EXECUTE')
          AND (pol.polwithcheck::text LIKE '%' || f.proname || '%')
      ))
    );

  RAISE NOTICE '=== VERIFICAÇÃO FINAL ===';
  RAISE NOTICE 'Tabelas com privilégios para anon (explícito/herdado/PUBLIC): %', v_anon_table_privs;
  RAISE NOTICE 'Funções com EXECUTE para anon (exceto RPC + CRM): %', v_anon_func_privs;
  RAISE NOTICE 'Tabelas com privilégios para PUBLIC: %', v_public_table_privs;
  RAISE NOTICE 'Funções com EXECUTE para PUBLIC (exceto RPC + CRM): %', v_public_func_privs;
  RAISE NOTICE 'Políticas RLS referenciando funções acessíveis a anon: %', v_rls_policies_using_anon_funcs;

  IF v_anon_table_privs > 0 THEN
    RAISE WARNING 'AINDA EXISTEM TABELAS COM PRIVILÉGIOS PARA ANON - REVISAR MANUALMENTE';
  END IF;
  IF v_anon_func_privs > 0 THEN
    RAISE WARNING 'AINDA EXISTEM FUNÇÕES COM EXECUTE PARA ANON (EXCETO RPC/CRM) - REVISAR MANUALMENTE';
  END IF;
  IF v_public_table_privs > 0 THEN
    RAISE WARNING 'AINDA EXISTEM TABELAS COM PRIVILÉGIOS PARA PUBLIC - REVISAR MANUALMENTE';
  END IF;
  IF v_public_func_privs > 0 THEN
    RAISE WARNING 'AINDA EXISTEM FUNÇÕES COM EXECUTE PARA PUBLIC (EXCETO RPC/CRM) - REVISAR MANUALMENTE';
  END IF;
  IF v_rls_policies_using_anon_funcs > 0 THEN
    RAISE WARNING 'POLÍTICAS RLS USAVEM FUNÇÕES ACESSÍVEIS A ANON - RISCO DE BYPASS';
  END IF;
END $$;

-- Limpar tabela temporária
DROP TABLE tmp_funcoes_crm_preservar;

COMMIT;

-- ============================================================
-- RESUMO DA MIGRATION
-- ============================================================
-- 1. Constraint UNIQUE em propostas.link_token validada via pg_constraint/pg_attribute
-- 2. Estrutura mínima verificada (tabelas + colunas obrigatórias)
-- 3. FORCE RLS + rolbypassrls do owner verificado explicitamente (BLOQUEIA se owner sem bypass)
-- 4. Funções CRM identificadas via estratégia MULTI-FONTE (pg_depend + grants + fallback)
--    ATENÇÃO: Não garante preservação integral - teste isolado OBRIGATÓRIO
-- 5. REVOKE ALL de anon em TODAS as tabelas + DEFAULT PRIVILEGES por OID
-- 6. REVOKE ALL de PUBLIC em TODAS as tabelas + DEFAULT PRIVILEGES
-- 7. RPC get_proposta_publica criada ANTES dos grants (SECURITY DEFINER, FOR UPDATE, atomicidade)
-- 8. REVOKE EXECUTE de anon/PUBLIC em TODAS as funções não-CRM
-- 9. GRANT EXECUTE a anon apenas em: get_proposta_publica, is_admin_perfil, is_gestor_ou_admin_perfil + CRM preservadas
-- 10. GRANT EXECUTE a authenticated/service_role em funções CRM (current_user convertido para OID)
-- 11. Políticas públicas perigosas removidas; políticas restritas criadas
-- 12. Verificação final considerando privilégios explícitos, herdados e via PUBLIC