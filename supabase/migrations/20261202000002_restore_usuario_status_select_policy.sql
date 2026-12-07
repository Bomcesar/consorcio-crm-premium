-- Restaurar política de leitura (SELECT) na tabela usuario_status
-- A migration 20261111000000 removeu "Authenticated users can view status"
-- sem substituir por uma política restritiva, deixando a tabela sem
-- política de leitura, o que causa falha no upsert da rota /api/presence.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy
    WHERE polrelid = 'usuario_status'::regclass
      AND polname = 'Users can view their own status'
  ) THEN
    CREATE POLICY "Users can view their own status"
      ON public.usuario_status
      FOR SELECT
      USING (auth.uid() = usuario_id);
  END IF;
END $$;
