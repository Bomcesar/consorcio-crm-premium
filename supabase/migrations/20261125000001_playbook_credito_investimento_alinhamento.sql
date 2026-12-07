-- Migration: 20261125000001_playbook_credito_investimento_alinhamento.sql
-- Objetivo: alinhar Playbook Comercial MOTORS e Credito Investimento.
--           Adiciona campos de classificacao (descricao, modalidade, estrategia)
--           e cria tabela de links publicos de cadastro de interessados.
-- Principio: apenas adicoes. Nao DROP, Nao apagar tabelas, preservar dados.

-- ============================================================
-- 1. NOVAS COLUNAS EM creditos_investimento
-- ============================================================
ALTER TABLE public.creditos_investimento
  ADD COLUMN IF NOT EXISTS descricao text;

ALTER TABLE public.creditos_investimento
  ADD COLUMN IF NOT EXISTS modalidade text;

ALTER TABLE public.creditos_investimento
  ADD COLUMN IF NOT EXISTS estrategia text;

-- ============================================================
-- 2. TABELA DE LINKS PUBLICOS DE CADASTRO
-- ============================================================
CREATE TABLE IF NOT EXISTS public.cadastro_links_publicos (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  usuario_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  rotulo text,
  valido_ate timestamp with time zone NOT NULL,
  revogado boolean NOT NULL DEFAULT false,
  revogado_em timestamp with time zone,
  acessos integer NOT NULL DEFAULT 0,
  ultimo_acesso_em timestamp with time zone,
  criado_em timestamp with time zone DEFAULT now() NOT NULL,
  atualizado_em timestamp with time zone DEFAULT now() NOT NULL
);

-- ============================================================
-- 3. TRIGGER DE atualizado_em
-- ============================================================
DROP TRIGGER IF EXISTS trg_cadastro_links_publicos_updated ON public.cadastro_links_publicos;
CREATE TRIGGER trg_cadastro_links_publicos_updated BEFORE UPDATE ON public.cadastro_links_publicos
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- 4. ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE public.cadastro_links_publicos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Consultor gerencia seus links" ON public.cadastro_links_publicos;
CREATE POLICY "Consultor gerencia seus links"
  ON public.cadastro_links_publicos FOR ALL
  USING (auth.role() = 'authenticated' AND usuario_id = auth.uid())
  WITH CHECK (auth.role() = 'authenticated' AND usuario_id = auth.uid());

DROP POLICY IF EXISTS "Admin le todos os links" ON public.cadastro_links_publicos;
CREATE POLICY "Admin le todos os links"
  ON public.cadastro_links_publicos FOR SELECT
  USING (auth.role() = 'authenticated' AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.perfil IN ('Administrador', 'Gestor')));
