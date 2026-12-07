-- Migration: 20261125000004_live_autorizacao_consistencia.sql
-- Objetivo: corrigir a autorizacao de Live para que Administrador e Gestor
--           possam iniciar por padrao, enquanto os demais perfis precisam
--           de concessao individual de live.iniciar.
--           Cria tabela de historico de concessoes/revogacoes.
--           Atualiza RLS de live_rooms INSERT.
-- Principio: apenas alteracoes de permissao e RLS. Nao apaga dados.

-- ============================================================
-- 1. CONCEDER live.iniciar A ADMINISTRADOR E GESTOR POR PADRAO
-- ============================================================
INSERT INTO public.user_permission_grants (usuario_id, permissao_id)
SELECT u.id, p.id
FROM public.profiles u
CROSS JOIN public.user_permissions p
WHERE p.codigo = 'live.iniciar'
  AND u.ativo = TRUE
  AND u.perfil IN ('Administrador', 'Gestor')
ON CONFLICT (usuario_id, permissao_id) DO NOTHING;

-- ============================================================
-- 2. TABELA DE HISTÓRICO DE CONCESSÕES/REVOGAÇÕES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.live_autorizacao_historico (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  usuario_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  acao text NOT NULL CHECK (acao IN ('concedida', 'revogada')),
  concedido_por uuid REFERENCES public.profiles(id),
  motivo text,
  criado_em timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public.live_autorizacao_historico ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin le historico live" ON public.live_autorizacao_historico;
CREATE POLICY "Admin le historico live"
  ON public.live_autorizacao_historico FOR SELECT
  USING (auth.role() = 'authenticated' AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.perfil = 'Administrador'));

DROP POLICY IF EXISTS "Admin insere historico live" ON public.live_autorizacao_historico;
CREATE POLICY "Admin insere historico live"
  ON public.live_autorizacao_historico FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.perfil = 'Administrador'));

-- ============================================================
-- 3. ATUALIZAR RLS: Administrador e Gestor por padrão
-- ============================================================
DROP POLICY IF EXISTS "Anfitriao cria a live" ON public.live_rooms;
CREATE POLICY "Anfitriao cria a live"
  ON public.live_rooms FOR INSERT
  WITH CHECK (
    auth.role() = 'authenticated'
    AND anfitriao_id = auth.uid()
    AND (
      -- Administrador e Gestor podem iniciar por padrão
      EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.perfil IN ('Administrador', 'Gestor') AND p.ativo = TRUE)
      -- Demais perfis precisam de concessão individual vigente
      OR EXISTS (
        SELECT 1 FROM public.user_permission_grants g
        JOIN public.user_permissions p ON p.id = g.permissao_id
        JOIN public.profiles u ON u.id = g.usuario_id
        WHERE g.usuario_id = auth.uid() AND p.codigo = 'live.iniciar' AND u.ativo = TRUE
      )
    )
  );
