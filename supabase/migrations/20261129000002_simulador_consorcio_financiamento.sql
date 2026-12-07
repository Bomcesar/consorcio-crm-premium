-- Migration: Simulador Consórcio x Financiamento
-- Created: 2026-11-29

-- Tabela principal de simulações
CREATE TABLE IF NOT EXISTS simulacoes_consorcio_financiamento (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    credito_id UUID REFERENCES creditos_investimento(id) ON DELETE SET NULL,
    nome_simulacao TEXT NOT NULL,
    lead_ou_cliente TEXT,
    telefone TEXT,
    objetivo_aquisicao TEXT,
    tipo_veiculo TEXT,
    marca_modelo TEXT,
    valor_estimado_bem NUMERIC(15,2) NOT NULL DEFAULT 0,
    quantidade_veiculos INTEGER NOT NULL DEFAULT 1,
    finalidade TEXT, -- uso_proprio, aplicativo, locacao, transporte_executivo, van, frota_empresarial, outro
    observacoes TEXT,
    modelo_negocio TEXT, -- veiculos_aplicativo, locacao_carros, vans_passageiros, transporte_executivo, frota_empresarial, utilitarios, entregas_servicos, outro
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Cenário A - Financiamento
CREATE TABLE IF NOT EXISTS simulacao_financiamento (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    simulacao_id UUID NOT NULL REFERENCES simulacoes_consorcio_financiamento(id) ON DELETE CASCADE,
    valor_unitario NUMERIC(15,2) NOT NULL DEFAULT 0,
    quantidade INTEGER NOT NULL DEFAULT 1,
    valor_total_bens NUMERIC(15,2) GENERATED ALWAYS AS (valor_unitario * quantidade) STORED,
    entrada_unitaria NUMERIC(15,2) NOT NULL DEFAULT 0,
    entrada_total NUMERIC(15,2) GENERATED ALWAYS AS (entrada_unitaria * quantidade) STORED,
    valor_financiado NUMERIC(15,2) GENERATED ALWAYS AS ((valor_unitario - entrada_unitaria) * quantidade) STORED,
    taxa_juros_mensal NUMERIC(8,4), -- percentual mensal, ex: 1.5 = 1.5% a.m.
    cet_anual NUMERIC(8,4), -- CET anual percentual
    cet_mensal NUMERIC(8,4), -- CET mensal percentual
    prazo_meses INTEGER NOT NULL DEFAULT 0,
    parcela_informada NUMERIC(15,2), -- parcela informada pela instituição
    tarifas_seguro_encargos NUMERIC(15,2) NOT NULL DEFAULT 0,
    total_parcelas NUMERIC(15,2), -- calculado: parcela * prazo
    total_desembolsado NUMERIC(15,2), -- calculado: entrada_total + total_parcelas + tarifas
    custo_total_aquisicao NUMERIC(15,2), -- calculado: total_desembolsado
    parcela_calculada_estimada NUMERIC(15,2), -- estimativa pelo sistema Price
    fonte_dados TEXT, -- 'proposta_real' | 'estimativa_sistema'
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Cenário B - Consórcio
CREATE TABLE IF NOT EXISTS simulacao_consorcio (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    simulacao_id UUID NOT NULL REFERENCES simulacoes_consorcio_financiamento(id) ON DELETE CASCADE,
    valor_carta_credito NUMERIC(15,2) NOT NULL DEFAULT 0,
    quantidade_cartas INTEGER NOT NULL DEFAULT 1,
    valor_total_credito NUMERIC(15,2) GENERATED ALWAYS AS (valor_carta_credito * quantidade_cartas) STORED,
    prazo_grupo INTEGER NOT NULL DEFAULT 0,
    taxa_administracao_total NUMERIC(15,2) NOT NULL DEFAULT 0,
    fundo_reserva NUMERIC(15,2) NOT NULL DEFAULT 0,
    seguro NUMERIC(15,2) NOT NULL DEFAULT 0,
    outros_encargos_contratuais NUMERIC(15,2) NOT NULL DEFAULT 0,
    parcela_informada NUMERIC(15,2),
    indice_reajuste TEXT,
    recursos_lance NUMERIC(15,2) NOT NULL DEFAULT 0,
    lance_proprio_ou_embutido TEXT, -- 'proprio', 'embutido', 'nao_se_aplica'
    observacoes_grupo TEXT,
    credito_contratado NUMERIC(15,2) GENERATED ALWAYS AS (valor_carta_credito * quantidade_cartas) STORED,
    encargos_contratuais_total NUMERIC(15,2) GENERATED ALWAYS AS (taxa_administracao_total + fundo_reserva + seguro + outros_encargos_contratuais) STORED,
    total_estimado_pagamentos NUMERIC(15,2), -- calculado: parcela_informada * prazo_grupo + encargos
    recursos_proprios_necessarios NUMERIC(15,2), -- lance + eventuais diferenças
    regras_reajuste TEXT,
    situacao_contemplacao TEXT, -- 'nao_contemplado', 'contemplado_sorteio', 'contemplado_lance', 'aguardando_documentacao'
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Viabilidade da Frota
CREATE TABLE IF NOT EXISTS simulacao_viabilidade_frota (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    simulacao_id UUID NOT NULL REFERENCES simulacoes_consorcio_financiamento(id) ON DELETE CASCADE,
    quantidade_veiculos INTEGER NOT NULL DEFAULT 1,
    valor_unitario NUMERIC(15,2) NOT NULL DEFAULT 0,
    receita_mensal_estimada_por_veiculo NUMERIC(15,2) NOT NULL DEFAULT 0,
    dias_operacao_mes INTEGER NOT NULL DEFAULT 22,
    taxa_ocupacao_estimada NUMERIC(5,2) NOT NULL DEFAULT 100.00, -- percentual
    manutencao_mensal NUMERIC(15,2) NOT NULL DEFAULT 0,
    seguro NUMERIC(15,2) NOT NULL DEFAULT 0,
    ipva_licenciamento NUMERIC(15,2) NOT NULL DEFAULT 0,
    rastreamento NUMERIC(15,2) NOT NULL DEFAULT 0,
    limpeza NUMERIC(15,2) NOT NULL DEFAULT 0,
    gestao_operacional NUMERIC(15,2) NOT NULL DEFAULT 0,
    outros_custos NUMERIC(15,2) NOT NULL DEFAULT 0,
    valor_parcela_ou_custo_aquisicao NUMERIC(15,2) NOT NULL DEFAULT 0,
    -- Campos calculados (armazenados para performance)
    receita_bruta_estimada NUMERIC(15,2),
    custos_operacionais_estimados NUMERIC(15,2),
    resultado_operacional_antes_aquisicao NUMERIC(15,2),
    resultado_estimado_apos_parcelas NUMERIC(15,2),
    margem_operacional_estimada NUMERIC(5,2),
    ponto_equilibrio_operacional NUMERIC(15,2),
    -- Cenários
    cenario_conservador JSONB DEFAULT '{}',
    cenario_intermediario JSONB DEFAULT '{}',
    cenario_otimista JSONB DEFAULT '{}',
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_simulacoes_usuario ON simulacoes_consorcio_financiamento(usuario_id);
CREATE INDEX IF NOT EXISTS idx_simulacoes_credito ON simulacoes_consorcio_financiamento(credito_id);
CREATE INDEX IF NOT EXISTS idx_simulacao_financiamento_simulacao ON simulacao_financiamento(simulacao_id);
CREATE INDEX IF NOT EXISTS idx_simulacao_consorcio_simulacao ON simulacao_consorcio(simulacao_id);
CREATE INDEX IF NOT EXISTS idx_simulacao_viabilidade_simulacao ON simulacao_viabilidade_frota(simulacao_id);

-- RLS Policies
ALTER TABLE simulacoes_consorcio_financiamento ENABLE ROW LEVEL SECURITY;
ALTER TABLE simulacao_financiamento ENABLE ROW LEVEL SECURITY;
ALTER TABLE simulacao_consorcio ENABLE ROW LEVEL SECURITY;
ALTER TABLE simulacao_viabilidade_frota ENABLE ROW LEVEL SECURITY;

-- Policy: usuários veem apenas suas simulações, admins/gestores veem todas
CREATE POLICY "Users can view own simulacoes" ON simulacoes_consorcio_financiamento
    FOR SELECT USING (
        auth.uid() = usuario_id OR
        EXISTS (
            SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.perfil IN ('Administrador', 'Gestor Pleno', 'Gestor')
        )
    );

CREATE POLICY "Users can insert own simulacoes" ON simulacoes_consorcio_financiamento
    FOR INSERT WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Users can update own simulacoes" ON simulacoes_consorcio_financiamento
    FOR UPDATE USING (auth.uid() = usuario_id);

CREATE POLICY "Users can delete own simulacoes" ON simulacoes_consorcio_financiamento
    FOR DELETE USING (auth.uid() = usuario_id);

-- Child tables policies (via simulacao_id)
CREATE POLICY "Users can view own simulacao_financiamento" ON simulacao_financiamento
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM simulacoes_consorcio_financiamento s
            WHERE s.id = simulacao_financiamento.simulacao_id
            AND (s.usuario_id = auth.uid() OR
                EXISTS (
                    SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.perfil IN ('Administrador', 'Gestor Pleno', 'Gestor')
                )
            )
        )
    );

CREATE POLICY "Users can insert own simulacao_financiamento" ON simulacao_financiamento
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM simulacoes_consorcio_financiamento s
            WHERE s.id = simulacao_financiamento.simulacao_id
            AND s.usuario_id = auth.uid()
        )
    );

CREATE POLICY "Users can update own simulacao_financiamento" ON simulacao_financiamento
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM simulacoes_consorcio_financiamento s
            WHERE s.id = simulacao_financiamento.simulacao_id
            AND s.usuario_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete own simulacao_financiamento" ON simulacao_financiamento
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM simulacoes_consorcio_financiamento s
            WHERE s.id = simulacao_financiamento.simulacao_id
            AND s.usuario_id = auth.uid()
        )
    );

CREATE POLICY "Users can view own simulacao_consorcio" ON simulacao_consorcio
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM simulacoes_consorcio_financiamento s
            WHERE s.id = simulacao_consorcio.simulacao_id
            AND (s.usuario_id = auth.uid() OR
                EXISTS (
                    SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.perfil IN ('Administrador', 'Gestor Pleno', 'Gestor')
                )
            )
        )
    );

CREATE POLICY "Users can insert own simulacao_consorcio" ON simulacao_consorcio
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM simulacoes_consorcio_financiamento s
            WHERE s.id = simulacao_consorcio.simulacao_id
            AND s.usuario_id = auth.uid()
        )
    );

CREATE POLICY "Users can update own simulacao_consorcio" ON simulacao_consorcio
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM simulacoes_consorcio_financiamento s
            WHERE s.id = simulacao_consorcio.simulacao_id
            AND s.usuario_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete own simulacao_consorcio" ON simulacao_consorcio
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM simulacoes_consorcio_financiamento s
            WHERE s.id = simulacao_consorcio.simulacao_id
            AND s.usuario_id = auth.uid()
        )
    );

CREATE POLICY "Users can view own simulacao_viabilidade_frota" ON simulacao_viabilidade_frota
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM simulacoes_consorcio_financiamento s
            WHERE s.id = simulacao_viabilidade_frota.simulacao_id
            AND (s.usuario_id = auth.uid() OR
                EXISTS (
                    SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.perfil IN ('Administrador', 'Gestor Pleno', 'Gestor')
                )
            )
        )
    );

CREATE POLICY "Users can insert own simulacao_viabilidade_frota" ON simulacao_viabilidade_frota
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM simulacoes_consorcio_financiamento s
            WHERE s.id = simulacao_viabilidade_frota.simulacao_id
            AND s.usuario_id = auth.uid()
        )
    );

CREATE POLICY "Users can update own simulacao_viabilidade_frota" ON simulacao_viabilidade_frota
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM simulacoes_consorcio_financiamento s
            WHERE s.id = simulacao_viabilidade_frota.simulacao_id
            AND s.usuario_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete own simulacao_viabilidade_frota" ON simulacao_viabilidade_frota
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM simulacoes_consorcio_financiamento s
            WHERE s.id = simulacao_viabilidade_frota.simulacao_id
            AND s.usuario_id = auth.uid()
        )
    );

-- Trigger para atualizado_em
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.atualizado_em = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_simulacoes_updated_at ON simulacoes_consorcio_financiamento;
CREATE TRIGGER update_simulacoes_updated_at BEFORE UPDATE ON simulacoes_consorcio_financiamento
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_simulacao_financiamento_updated_at ON simulacao_financiamento;
CREATE TRIGGER update_simulacao_financiamento_updated_at BEFORE UPDATE ON simulacao_financiamento
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_simulacao_consorcio_updated_at ON simulacao_consorcio;
CREATE TRIGGER update_simulacao_consorcio_updated_at BEFORE UPDATE ON simulacao_consorcio
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_simulacao_viabilidade_updated_at ON simulacao_viabilidade_frota;
CREATE TRIGGER update_simulacao_viabilidade_updated_at BEFORE UPDATE ON simulacao_viabilidade_frota
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();