import { createClient } from '@/lib/supabase/client';
import { getAuthenticatedUser } from '@/lib/auth-user';

export type CadastroLinkPublico = {
  id: string;
  usuario_id: string;
  token: string;
  rotulo: string | null;
  valido_ate: string;
  revogado: boolean;
  revogado_em: string | null;
  acessos: number;
  ultimo_acesso_em: string | null;
  criado_em: string;
  atualizado_em: string;
};

const OBJETIVOS = [
  'Casa própria',
  'Carro novo',
  'Investir no seu negócio',
  'Viajar mais',
  'Quitar dívidas',
  'Gerar renda',
  'Emprego',
  'Aposentadoria',
] as const;

export { OBJETIVOS };

export async function getCadastroLinks(): Promise<CadastroLinkPublico[]> {
  const user = await getAuthenticatedUser();
  const supabase = createClient();
  const { data, error } = await supabase
    .from('cadastro_links_publicos')
    .select('*')
    .eq('usuario_id', user.id)
    .order('criado_em', { ascending: false });
  if (error) throw new Error('Não foi possível carregar os links de cadastro.');
  return (data as CadastroLinkPublico[]) ?? [];
}

export async function gerarCadastroLink(validadeDias: number, rotulo?: string): Promise<CadastroLinkPublico> {
  const user = await getAuthenticatedUser();
  const supabase = createClient();
  const token = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
  const validoAte = new Date(Date.now() + validadeDias * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from('cadastro_links_publicos')
    .insert({
      usuario_id: user.id,
      token,
      rotulo: rotulo || null,
      valido_ate: validoAte,
    })
    .select()
    .single();
  if (error || !data) throw new Error('Não foi possível gerar o link de cadastro.');
  return data as CadastroLinkPublico;
}

export async function revogarCadastroLink(id: string): Promise<void> {
  const user = await getAuthenticatedUser();
  const supabase = createClient();
  const { error } = await supabase
    .from('cadastro_links_publicos')
    .update({ revogado: true, revogado_em: new Date().toISOString() })
    .eq('id', id)
    .eq('usuario_id', user.id);
  if (error) throw new Error('Não foi possível revogar o link.');
}

export async function getCadastroLinkByToken(token: string): Promise<CadastroLinkPublico | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('cadastro_links_publicos')
    .select('*')
    .eq('token', token)
    .single();
  if (error || !data) return null;
  return data as CadastroLinkPublico;
}

export async function incrementarAcessoLink(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.rpc('increment_cadastro_link_acessos', { link_id: id });
  if (error) {
    // Fallback manual
    await supabase.from('cadastro_links_publicos').update({ acessos: (await supabase.from('cadastro_links_publicos').select('acessos').eq('id', id).single()).data?.acessos + 1 || 1, ultimo_acesso_em: new Date().toISOString() }).eq('id', id);
  }
}

export function generateCadastroLink(link: CadastroLinkPublico): string {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || (typeof window !== 'undefined' ? window.location.origin : '');
  return `${baseUrl}/cadastro/${link.token}`;
}

export function linkValido(link: CadastroLinkPublico): boolean {
  if (link.revogado) return false;
  return new Date(link.valido_ate).getTime() > Date.now();
}
