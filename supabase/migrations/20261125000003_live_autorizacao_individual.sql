-- Migration: 20261125000003_live_autorizacao_individual.sql
-- Objetivo: tornar live.iniciar uma permissão de concessão individual.
--           Revoga o grant automático para todos os usuários ativos.
--           O Administrador concede individualmente via user_permission_grants.
--           Atualiza RLS de live_rooms para exigir live.iniciar no servidor.
-- Principio: apenas alterações de permissão e RLS. Nao apaga dados.

-- ============================================================
-- 1. REVOGAR live.iniciar DE TODOS OS USUÁRIOS
-- ============================================================
-- live.iniciar passa a ser concedido apenas individualmente pelo Administrador.
-- live.participar e as demais permissões permanecem concedidas a todos.
DELETE FROM public.user_permission_grants
WHERE permissao_id = (SELECT id FROM public.user_permissions WHERE codigo = 'live.iniciar');

-- ============================================================
-- 2. ATUALIZAR RLS: exigir live.iniciar para criar live_rooms
-- ============================================================
DROP POLICY IF EXISTS "Anfitriao cria a live" ON public.live_rooms;
CREATE POLICY "Anfitriao cria a live"
  ON public.live_rooms FOR INSERT
  WITH CHECK (
    auth.role() = 'authenticated'
    AND anfitriao_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.user_permission_grants g
      JOIN public.user_permissions p ON p.id = g.permissao_id
      WHERE g.usuario_id = auth.uid() AND p.codigo = 'live.iniciar'
    )
  );
