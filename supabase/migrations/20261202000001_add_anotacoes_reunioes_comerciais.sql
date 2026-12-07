-- Adicionar coluna de anotacoes (desenhos/tracos) nas reunioes comerciais
ALTER TABLE public.reunioes_comerciais
ADD COLUMN IF NOT EXISTS anotacoes JSONB DEFAULT '[]';
