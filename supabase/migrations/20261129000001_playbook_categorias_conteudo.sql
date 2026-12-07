-- Migration: 20261129000001_playbook_categorias_conteudo.sql
-- Objetivo: Adicionar categorias de conteúdo ao Playbook para funcionar como Manual Comercial Completo
--           6 Categorias: Orientacoes Comerciais, Perguntas Estrategicas, Mensagens Prontas,
--                        Argumentos de Venda, Tratamento de Objeções, Ações Recomendadas
-- Princípio: apenas adições. Não DROP, preservar dados existentes.

-- ============================================================
-- 1. CRIAR ENUM PARA CATEGORIAS DE CONTEÚDO DO PLAYBOOK
-- ============================================================
CREATE TYPE public.playbook_categoria AS ENUM (
  'orientacoes_comerciais',
  'perguntas_estrategicas',
  'mensagens_prontas',
  'argumentos_venda',
  'tratamento_objecoes',
  'acoes_recomendadas'
);

-- ============================================================
-- 2. ADICIONAR COLUNA CATEGORIA EM playbook_mensagens
-- ============================================================
ALTER TABLE public.playbook_mensagens
  ADD COLUMN IF NOT EXISTS categoria public.playbook_categoria 
  DEFAULT 'mensagens_prontas' NOT NULL;

-- ============================================================
-- 3. ATUALIZAR REGISTROS EXISTENTES PARA CATEGORIA PADRÃO
-- ============================================================
-- Registros existentes ficam como 'mensagens_prontas' por padrão
UPDATE public.playbook_mensagens 
SET categoria = 'mensagens_prontas' 
WHERE categoria IS NULL;

-- ============================================================
-- 4. ADICIONAR ÍNDICE PARA PERFORMANCE DE FILTROS
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_playbook_mensagens_categoria 
  ON public.playbook_mensagens(categoria);

CREATE INDEX IF NOT EXISTS idx_playbook_mensagens_playbook_categoria 
  ON public.playbook_mensagens(playbook_id, categoria);

-- ============================================================
-- 5. ADICIONAR COLUNA DESCRICAO EM playbooks_atendimento
-- ============================================================
ALTER TABLE public.playbooks_atendimento
  ADD COLUMN IF NOT EXISTS descricao text;

-- ============================================================
-- 6. VERIFICAÇÃO
-- ============================================================
-- SELECT enumlabel FROM pg_enum WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'playbook_categoria');
-- Esperado: orientacoes_comerciais, perguntas_estrategicas, mensagens_prontas, argumentos_venda, tratamento_objecoes, acoes_recomendadas