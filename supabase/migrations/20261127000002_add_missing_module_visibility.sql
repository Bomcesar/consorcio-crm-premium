BEGIN;

-- ============================================================
-- ADD MISSING MODULE_VISIBILITY RECORDS
-- Ensure "Credito Investimento" and "Playbooks" have visibility
-- records for all perfis that have them in allowedRoles
-- ============================================================

-- Credito Investimento
INSERT INTO public.module_visibility (perfil, modulo, href, titulo, visivel)
VALUES
  ('Administrador', 'Credito Investimento', '/credito-investimento', 'Credito Investimento', true),
  ('Gestor Pleno', 'Credito Investimento', '/credito-investimento', 'Credito Investimento', true),
  ('Gestor', 'Credito Investimento', '/credito-investimento', 'Credito Investimento', true),
  ('Consultor Pleno', 'Credito Investimento', '/credito-investimento', 'Credito Investimento', true),
  ('Consultor', 'Credito Investimento', '/credito-investimento', 'Credito Investimento', true),
  ('Secretaria', 'Credito Investimento', '/credito-investimento', 'Credito Investimento', true),
  ('Indicador', 'Credito Investimento', '/credito-investimento', 'Credito Investimento', true),
  ('Trainee', 'Credito Investimento', '/credito-investimento', 'Credito Investimento', true)
ON CONFLICT (perfil, modulo) DO NOTHING;

-- Playbooks
INSERT INTO public.module_visibility (perfil, modulo, href, titulo, visivel)
VALUES
  ('Administrador', 'Playbooks', '/playbooks', 'Playbooks', true),
  ('Gestor Pleno', 'Playbooks', '/playbooks', 'Playbooks', true),
  ('Gestor', 'Playbooks', '/playbooks', 'Playbooks', true),
  ('Consultor Pleno', 'Playbooks', '/playbooks', 'Playbooks', true),
  ('Consultor', 'Playbooks', '/playbooks', 'Playbooks', true),
  ('Consultor em prévia', 'Playbooks', '/playbooks', 'Playbooks', true),
  ('Líder em treinamento', 'Playbooks', '/playbooks', 'Playbooks', true),
  ('Indicador', 'Playbooks', '/playbooks', 'Playbooks', true),
  ('Trainee', 'Playbooks', '/playbooks', 'Playbooks', true),
  ('Secretaria', 'Playbooks', '/playbooks', 'Playbooks', true)
ON CONFLICT (perfil, modulo) DO NOTHING;

-- Also ensure all other modules from NAV_ITEMS_BASE have records for all perfis
-- Central de Indicadores
INSERT INTO public.module_visibility (perfil, modulo, href, titulo, visivel)
VALUES
  ('Consultor', 'Central de Indicadores', '/central-de-indicadores', 'Central de Indicadores', true),
  ('Consultor Pleno', 'Central de Indicadores', '/central-de-indicadores', 'Central de Indicadores', true),
  ('Gestor', 'Central de Indicadores', '/central-de-indicadores', 'Central de Indicadores', true),
  ('Gestor Pleno', 'Central de Indicadores', '/central-de-indicadores', 'Central de Indicadores', true),
  ('Trainee', 'Central de Indicadores', '/central-de-indicadores', 'Central de Indicadores', true),
  ('Secretaria', 'Central de Indicadores', '/central-de-indicadores', 'Central de Indicadores', true),
  ('Indicador', 'Central de Indicadores', '/central-de-indicadores', 'Central de Indicadores', true),
  ('Líder em treinamento', 'Central de Indicadores', '/central-de-indicadores', 'Central de Indicadores', true),
  ('Consultor em prévia', 'Central de Indicadores', '/central-de-indicadores', 'Central de Indicadores', true)
ON CONFLICT (perfil, modulo) DO NOTHING;

-- Parceiros
INSERT INTO public.module_visibility (perfil, modulo, href, titulo, visivel)
VALUES
  ('Administrador', 'Parceiros', '/parceiros', 'Parceiros', true),
  ('Gestor Pleno', 'Parceiros', '/parceiros', 'Parceiros', true),
  ('Gestor', 'Parceiros', '/parceiros', 'Parceiros', true),
  ('Trainee', 'Parceiros', '/parceiros', 'Parceiros', true)
ON CONFLICT (perfil, modulo) DO NOTHING;

-- Recrutamento
INSERT INTO public.module_visibility (perfil, modulo, href, titulo, visivel)
VALUES
  ('Administrador', 'Recrutamento', '/recrutamento', 'Recrutamento', true),
  ('Gestor Pleno', 'Recrutamento', '/recrutamento', 'Recrutamento', true),
  ('Gestor', 'Recrutamento', '/recrutamento', 'Recrutamento', true),
  ('Trainee', 'Recrutamento', '/recrutamento', 'Recrutamento', true)
ON CONFLICT (perfil, modulo) DO NOTHING;

-- Links de Cadastro
INSERT INTO public.module_visibility (perfil, modulo, href, titulo, visivel)
VALUES
  ('Administrador', 'Links de Cadastro', '/cadastro-links', 'Links de Cadastro', true),
  ('Gestor', 'Links de Cadastro', '/cadastro-links', 'Links de Cadastro', true),
  ('Gestor Pleno', 'Links de Cadastro', '/cadastro-links', 'Links de Cadastro', true),
  ('Consultor', 'Links de Cadastro', '/cadastro-links', 'Links de Cadastro', true),
  ('Consultor Pleno', 'Links de Cadastro', '/cadastro-links', 'Links de Cadastro', true),
  ('Consultor em prévia', 'Links de Cadastro', '/cadastro-links', 'Links de Cadastro', true),
  ('Líder em treinamento', 'Links de Cadastro', '/cadastro-links', 'Links de Cadastro', true),
  ('Indicador', 'Links de Cadastro', '/cadastro-links', 'Links de Cadastro', true),
  ('Trainee', 'Links de Cadastro', '/cadastro-links', 'Links de Cadastro', true),
  ('Secretaria', 'Links de Cadastro', '/cadastro-links', 'Links de Cadastro', true)
ON CONFLICT (perfil, modulo) DO NOTHING;

-- Metas
INSERT INTO public.module_visibility (perfil, modulo, href, titulo, visivel)
VALUES
  ('Administrador', 'Metas', '/metas', 'Metas', true),
  ('Gestor Pleno', 'Metas', '/metas', 'Metas', true),
  ('Gestor', 'Metas', '/metas', 'Metas', true)
ON CONFLICT (perfil, modulo) DO NOTHING;

-- Mensagens Dinâmicas (already in fix_module_visibility_records.sql but ensure all)
INSERT INTO public.module_visibility (perfil, modulo, href, titulo, visivel)
VALUES
  ('Gestor Pleno', 'Mensagens Dinâmicas', '/mensagens-dinamicas', 'Mensagens Dinâmicas', true),
  ('Consultor Pleno', 'Mensagens Dinâmicas', '/mensagens-dinamicas', 'Mensagens Dinâmicas', true),
  ('Consultor', 'Mensagens Dinâmicas', '/mensagens-dinamicas', 'Mensagens Dinâmicas', true),
  ('Líder em treinamento', 'Mensagens Dinâmicas', '/mensagens-dinamicas', 'Mensagens Dinâmicas', true),
  ('Indicador', 'Mensagens Dinâmicas', '/mensagens-dinamicas', 'Mensagens Dinâmicas', true),
  ('Trainee', 'Mensagens Dinâmicas', '/mensagens-dinamicas', 'Mensagens Dinâmicas', true),
  ('Secretaria', 'Mensagens Dinâmicas', '/mensagens-dinamicas', 'Mensagens Dinâmicas', true),
  ('Consultor em prévia', 'Mensagens Dinâmicas', '/mensagens-dinamicas', 'Mensagens Dinâmicas', true)
ON CONFLICT (perfil, modulo) DO NOTHING;

-- Live de Voz
INSERT INTO public.module_visibility (perfil, modulo, href, titulo, visivel)
VALUES
  ('Administrador', 'Live de Voz', '/live-voz', 'Live de Voz', true),
  ('Gestor Pleno', 'Live de Voz', '/live-voz', 'Live de Voz', true),
  ('Gestor', 'Live de Voz', '/live-voz', 'Live de Voz', true),
  ('Consultor Pleno', 'Live de Voz', '/live-voz', 'Live de Voz', true),
  ('Consultor', 'Live de Voz', '/live-voz', 'Live de Voz', true),
  ('Secretaria', 'Live de Voz', '/live-voz', 'Live de Voz', true),
  ('Indicador', 'Live de Voz', '/live-voz', 'Live de Voz', true),
  ('Trainee', 'Live de Voz', '/live-voz', 'Live de Voz', true)
ON CONFLICT (perfil, modulo) DO NOTHING;

-- Usuários Online
INSERT INTO public.module_visibility (perfil, modulo, href, titulo, visivel)
VALUES
  ('Administrador', 'Usuários Online', '/usuarios-online', 'Usuários Online', true),
  ('Gestor Pleno', 'Usuários Online', '/usuarios-online', 'Usuários Online', true),
  ('Gestor', 'Usuários Online', '/usuarios-online', 'Usuários Online', true),
  ('Consultor Pleno', 'Usuários Online', '/usuarios-online', 'Usuários Online', true),
  ('Consultor', 'Usuários Online', '/usuarios-online', 'Usuários Online', true),
  ('Secretaria', 'Usuários Online', '/usuarios-online', 'Usuários Online', true),
  ('Indicador', 'Usuários Online', '/usuarios-online', 'Usuários Online', true),
  ('Trainee', 'Usuários Online', '/usuarios-online', 'Usuários Online', true)
ON CONFLICT (perfil, modulo) DO NOTHING;

-- Cobranças
INSERT INTO public.module_visibility (perfil, modulo, href, titulo, visivel)
SELECT p.perfil, 'Cobranças', '/cobranca', 'Cobranças', true
FROM (SELECT unnest(ARRAY['Administrador','Gestor Pleno','Gestor','Consultor Pleno','Consultor','Consultor em prévia','Líder em treinamento','Indicador','Trainee','Secretaria']) AS perfil) p
ON CONFLICT (perfil, modulo) DO NOTHING;

-- Comissões
INSERT INTO public.module_visibility (perfil, modulo, href, titulo, visivel)
SELECT p.perfil, 'Comissões', '/comissoes', 'Comissões', true
FROM (SELECT unnest(ARRAY['Administrador','Gestor Pleno','Gestor','Consultor Pleno','Consultor','Consultor em prévia','Líder em treinamento','Indicador','Trainee','Secretaria']) AS perfil) p
ON CONFLICT (perfil, modulo) DO NOTHING;

COMMIT;