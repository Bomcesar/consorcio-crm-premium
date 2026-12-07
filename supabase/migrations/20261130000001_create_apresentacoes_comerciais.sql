-- Migration: Apresentação Comercial Interativa
-- Created: 2026-11-30

-- Tabela principal de apresentações comerciais
CREATE TABLE IF NOT EXISTS public.apresentacoes_comerciais (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    nome TEXT NOT NULL,
    descricao TEXT,
    marca TEXT NOT NULL DEFAULT 'ademicon' CHECK (marca IN ('ademicon', 'consultor')),
    slides JSONB NOT NULL DEFAULT '[]',
    ativo BOOLEAN NOT NULL DEFAULT false,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tabela de indicadores institucionais (editáveis pelo admin)
CREATE TABLE IF NOT EXISTS public.indicadores_institucionais (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    label TEXT NOT NULL,
    valor TEXT NOT NULL,
    descricao TEXT,
    ativo BOOLEAN NOT NULL DEFAULT true,
    ordem INTEGER NOT NULL DEFAULT 0,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tabela de sessões de reunião (registro de respostas, objeções, decisões, próximos passos)
CREATE TABLE IF NOT EXISTS public.reunioes_comerciais (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    apresentacao_id UUID REFERENCES public.apresentacoes_comerciais(id) ON DELETE SET NULL,
    cliente_id UUID REFERENCES public.clientes(id) ON DELETE SET NULL,
    lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
    etapa_atual INTEGER NOT NULL DEFAULT 1, -- 1 a 5
    status TEXT NOT NULL DEFAULT 'em_andamento' CHECK (status IN ('em_andamento', 'finalizada', 'cancelada')),
    respostas JSONB DEFAULT '{}', -- respostas por etapa
    objeoes JSONB DEFAULT '[]', -- objeções registradas
    decisoes JSONB DEFAULT '[]', -- decisões tomadas
    proximos_passos JSONB DEFAULT '[]', -- próximos passos
    observacoes_gerais TEXT,
    simulacao_id UUID REFERENCES public.simulacoes_consorcio_financiamento(id) ON DELETE SET NULL,
    iniciada_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    finalizada_em TIMESTAMPTZ,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_apresentacoes_usuario ON public.apresentacoes_comerciais(usuario_id);
CREATE INDEX IF NOT EXISTS idx_apresentacoes_ativo ON public.apresentacoes_comerciais(ativo) WHERE ativo = true;
CREATE INDEX IF NOT EXISTS idx_indicadores_institucionais_ativo ON public.indicadores_institucionais(ativo) WHERE ativo = true;
CREATE INDEX IF NOT EXISTS idx_indicadores_institucionais_ordem ON public.indicadores_institucionais(ordem);
CREATE INDEX IF NOT EXISTS idx_reunioes_usuario ON public.reunioes_comerciais(usuario_id);
CREATE INDEX IF NOT EXISTS idx_reunioes_cliente ON public.reunioes_comerciais(cliente_id);
CREATE INDEX IF NOT EXISTS idx_reunioes_lead ON public.reunioes_comerciais(lead_id);
CREATE INDEX IF NOT EXISTS idx_reunioes_status ON public.reunioes_comerciais(status);
CREATE INDEX IF NOT EXISTS idx_reunioes_apresentacao ON public.reunioes_comerciais(apresentacao_id);
CREATE INDEX IF NOT EXISTS idx_reunioes_simulacao ON public.reunioes_comerciais(simulacao_id);

-- RLS Policies
ALTER TABLE public.apresentacoes_comerciais ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.indicadores_institucionais ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reunioes_comerciais ENABLE ROW LEVEL SECURITY;

-- Apresentações: usuários veem apenas suas, admins/gestores veem todas
CREATE POLICY "Users can view own apresentacoes" ON public.apresentacoes_comerciais
    FOR SELECT USING (
        auth.uid() = usuario_id OR
        EXISTS (
            SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.perfil IN ('Administrador', 'Gestor Pleno', 'Gestor')
        )
    );

CREATE POLICY "Users can insert own apresentacoes" ON public.apresentacoes_comerciais
    FOR INSERT WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Users can update own apresentacoes" ON public.apresentacoes_comerciais
    FOR UPDATE USING (auth.uid() = usuario_id);

CREATE POLICY "Users can delete own apresentacoes" ON public.apresentacoes_comerciais
    FOR DELETE USING (auth.uid() = usuario_id);

-- Indicadores institucionais: todos autenticados veem ativos, apenas admins gerenciam
CREATE POLICY "Authenticated users can view active indicadores" ON public.indicadores_institucionais
    FOR SELECT USING (auth.role() = 'authenticated' AND ativo = true);

CREATE POLICY "Admins can manage indicadores" ON public.indicadores_institucionais
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.perfil IN ('Administrador', 'Gestor Pleno', 'Gestor')
        )
    );

-- Reuniões: usuários veem apenas suas, admins/gestores veem todas
CREATE POLICY "Users can view own reunioes" ON public.reunioes_comerciais
    FOR SELECT USING (
        auth.uid() = usuario_id OR
        EXISTS (
            SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.perfil IN ('Administrador', 'Gestor Pleno', 'Gestor')
        )
    );

CREATE POLICY "Users can insert own reunioes" ON public.reunioes_comerciais
    FOR INSERT WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Users can update own reunioes" ON public.reunioes_comerciais
    FOR UPDATE USING (auth.uid() = usuario_id);

-- Trigger para atualizado_em
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.atualizado_em = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_apresentacoes_updated_at ON public.apresentacoes_comerciais;
CREATE TRIGGER update_apresentacoes_updated_at BEFORE UPDATE ON public.apresentacoes_comerciais
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_indicadores_updated_at ON public.indicadores_institucionais;
CREATE TRIGGER update_indicadores_updated_at BEFORE UPDATE ON public.indicadores_institucionais
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_reunioes_updated_at ON public.reunioes_comerciais;
CREATE TRIGGER update_reunioes_updated_at BEFORE UPDATE ON public.reunioes_comerciais
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Seed de indicadores institucionais padrão
INSERT INTO public.indicadores_institucionais (label, valor, descricao, ativo, ordem) VALUES
    ('Anos de Mercado', '25+', 'Anos de experiência no mercado de consórcios', true, 1),
    ('Clientes Atendidos', '500.000+', 'Total de clientes já atendidos', true, 2),
    ('Crédito Liberado', 'R$ 50 Bi+', 'Volume total de crédito liberado', true, 3),
    ('Taxa de Satisfação', '98%', 'Índice de satisfação dos clientes', true, 4),
    ('Grupos Ativos', '1.200+', 'Grupos de consórcio em andamento', true, 5),
    ('Estados Atendidos', '27', 'Presença em todos os estados brasileiros', true, 6)
ON CONFLICT DO NOTHING;