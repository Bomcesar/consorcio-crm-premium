-- Migration: 20261127000001_playbook_segmentos_comerciais.sql
-- Objetivo: Atualizar enum playbook_segmento para os 5 segmentos comerciais obrigatórios
--           1. Motors
--           2. Imóveis
--           3. Serviços
--           4. Outros Bens Móveis
--           5. Contemplação
-- Crédito Investimento é modalidade/finalidade, não segmento comercial.
-- Princípio: migração segura, sem perda de dados (tabelas vazias no momento).

-- ============================================================
-- 1. CRIAR NOVO ENUM COM OS 5 SEGMENTOS CORRETOS
-- ============================================================
CREATE TYPE public.playbook_segmento_novo AS ENUM (
  'motors',
  'imoveis',
  'servicos',
  'outros_bens_moveis',
  'contemplacao'
);

-- ============================================================
-- 2. ALTERAR COLUNA PARA USAR NOVO ENUM
-- ============================================================
ALTER TABLE public.playbooks_atendimento
  ALTER COLUMN segmento TYPE public.playbook_segmento_novo
  USING segmento::text::public.playbook_segmento_novo;

-- ============================================================
-- 3. REMOVER ENUM ANTIGO E RENOMEAR NOVO
-- ============================================================
DROP TYPE public.playbook_segmento;
ALTER TYPE public.playbook_segmento_novo RENAME TO playbook_segmento;

-- ============================================================
-- 4. ATUALIZAR TAMBÉM EM playbook_mensagens SE HOUVER DEPENDÊNCIA
-- ============================================================
-- Nota: playbook_mensagens referencia playbooks_atendimento por playbook_id (FK)
-- Não há coluna segmento direta em playbook_mensagens.

-- ============================================================
-- 5. VERIFICAÇÃO
-- ============================================================
-- SELECT enumlabel FROM pg_enum WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'playbook_segmento');
-- Esperado: motors, imoveis, servicos, outros_bens_moveis, contemplacao