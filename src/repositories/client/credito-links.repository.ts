import { createClient } from '@/lib/supabase/client';
import { getAuthenticatedUser } from '@/lib/auth-user';

export type CreditoLink = {
  id: string;
  credito_id: string;
  usuario_id: string;
  url: string;
  descricao: string | null;
  criado_em: string;
  atualizado_em: string;
};

export async function getCreditoLinks(creditoId: string): Promise<CreditoLink[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('credito_links')
    .select('*')
    .eq('credito_id', creditoId)
    .order('criado_em', { ascending: true });
  if (error) throw new Error('Não foi possível carregar os links.');
  return (data as CreditoLink[]) ?? [];
}

export async function criarCreditoLink(payload: { credito_id: string; url: string; descricao?: string }): Promise<CreditoLink> {
  const user = await getAuthenticatedUser();
  const supabase = createClient();
  const { data, error } = await supabase
    .from('credito_links')
    .insert({ credito_id: payload.credito_id, url: payload.url, descricao: payload.descricao || null, usuario_id: user.id })
    .select()
    .single();
  if (error || !data) throw new Error('Não foi possível adicionar o link.');
  return data as CreditoLink;
}

export async function atualizarCreditoLink(id: string, payload: { url?: string; descricao?: string }): Promise<CreditoLink> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('credito_links')
    .update(payload)
    .eq('id', id)
    .select()
    .single();
  if (error || !data) throw new Error('Não foi possível atualizar o link.');
  return data as CreditoLink;
}

export async function removerCreditoLink(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from('credito_links').delete().eq('id', id);
  if (error) throw new Error('Não foi possível remover o link.');
}
