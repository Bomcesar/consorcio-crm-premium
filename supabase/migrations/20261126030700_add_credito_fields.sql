-- Add email field to creditos_investimento
ALTER TABLE public.creditos_investimento
ADD COLUMN IF NOT EXISTS email text;

-- Add parcela_cheia and parcela_reduzida fields
ALTER TABLE public.creditos_investimento
ADD COLUMN IF NOT EXISTS parcela_cheia numeric DEFAULT 0;

ALTER TABLE public.creditos_investimento
ADD COLUMN IF NOT EXISTS parcela_reduzida numeric DEFAULT 0;

-- modelo_veiculo will be deprecated in favor of descricao (already exists)
-- No need to remove modelo_veiculo to preserve existing data