BEGIN;

-- ============================================================
-- ADD RLS POLICIES FOR PLAYBOOKS ADMIN MANAGEMENT
-- Allow Administrators to INSERT, UPDATE, DELETE playbooks and messages
-- ============================================================

-- Playbooks Atendimento - Admin can manage
CREATE POLICY "Playbooks: Administrador pode gerenciar"
  ON public.playbooks_atendimento FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.perfil = 'Administrador'
        AND profiles.ativo = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.perfil = 'Administrador'
        AND profiles.ativo = true
    )
  );

-- Playbook Mensagens - Admin can manage
CREATE POLICY "PlaybookMensagens: Administrador pode gerenciar"
  ON public.playbook_mensagens FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.perfil = 'Administrador'
        AND profiles.ativo = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.perfil = 'Administrador'
        AND profiles.ativo = true
    )
  );

-- Also allow Gestor to manage if needed (optional, based on requirements)
-- For now, only Administrador as per the repository code

COMMIT;