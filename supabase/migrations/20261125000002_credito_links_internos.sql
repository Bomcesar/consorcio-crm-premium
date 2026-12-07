-- Migration: 20261125000002_credito_links_internos.sql
-- Objetivo: links e materiais de apoio dentro de cada card de Credito Investimento.
-- Principio: apenas adicoes. Nao DROP, Nao apagar tabelas, preservar dados.

CREATE TABLE IF NOT EXISTS public.credito_links (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  credito_id uuid NOT NULL REFERENCES public.creditos_investimento(id) ON DELETE CASCADE,
  usuario_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  url text NOT NULL,
  descricao text,
  criado_em timestamp with time zone DEFAULT now() NOT NULL,
  atualizado_em timestamp with time zone DEFAULT now() NOT NULL
);

DROP TRIGGER IF EXISTS trg_credito_links_updated ON public.credito_links;
CREATE TRIGGER trg_credito_links_updated BEFORE UPDATE ON public.credito_links
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.credito_links ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Consultor gerencia seus links do card" ON public.credito_links;
CREATE POLICY "Consultor gerencia seus links do card"
  ON public.credito_links FOR ALL
  USING (auth.role() = 'authenticated' AND usuario_id = auth.uid())
  WITH CHECK (auth.role() = 'authenticated' AND usuario_id = auth.uid());

DROP POLICY IF EXISTS "Admin le todos os links do card" ON public.credito_links;
CREATE POLICY "Admin le todos os links do card"
  ON public.credito_links FOR SELECT
  USING (auth.role() = 'authenticated' AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.perfil IN ('Administrador', 'Gestor')));
