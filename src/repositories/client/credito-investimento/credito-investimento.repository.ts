import { createClient } from '@/lib/supabase/client';
import { getAuthenticatedUser, isAdminOrGestor } from '@/lib/auth-user';
import type { CreditoInvestimento, CreditoEtapa, CreditoHistorico, CreditoTarefa, CreditoReuniao, CreditosSimulacao, CreditoMensagemRegistrada, PlaybookMensagem, PlaybookAtendimento, PlaybookCategoria, SimulacaoConsorcioFinanciamento, SimulacaoFinanciamento, SimulacaoConsorcio, SimulacaoViabilidadeFrota, SimulacaoCompleta } from '@/lib/credito-investimento/types';

export type { PlaybookAtendimento, PlaybookMensagem, PlaybookCategoria, SimulacaoConsorcioFinanciamento, SimulacaoFinanciamento, SimulacaoConsorcio, SimulacaoViabilidadeFrota, SimulacaoCompleta };

function logError(context: string, error: unknown) {
  console.error(`[CreditoInvestimento] ${context}:`, JSON.stringify(error, null, 2));
}

export async function getCreditos(): Promise<CreditoInvestimento[]> {
  const user = await getAuthenticatedUser();
  const supabase = createClient();
  let query = supabase.from('creditos_investimento').select('*').order('atualizado_em', { ascending: false });
  if (!isAdminOrGestor(user)) query = query.eq('usuario_id', user.id);
  const { data, error } = await query;
  if (error) { logError('getCreditos', error); throw new Error('Nao foi possível carregar os creditos.'); }
  return (data as CreditoInvestimento[]) ?? [];
}

export async function getCreditosPorEtapa(): Promise<Record<string, CreditoInvestimento[]>> {
  const creditos = await getCreditos();
  const agrupado: Record<string, CreditoInvestimento[]> = {};
  for (const c of creditos) {
    if (!agrupado[c.etapa]) agrupado[c.etapa] = [];
    agrupado[c.etapa].push(c);
  }
  return agrupado;
}

export async function criarCredito(payload: Omit<CreditoInvestimento, 'id' | 'criado_em' | 'atualizado_em'>): Promise<CreditoInvestimento> {
  const user = await getAuthenticatedUser();
  const supabase = createClient();
  const { data, error } = await supabase.from('creditos_investimento').insert({ ...payload, usuario_id: user.id }).select().single();
  if (error || !data) { logError('criarCredito', error); throw new Error('Nao foi possível criar o credito.'); }
  return data as CreditoInvestimento;
}

export async function atualizarCredito(id: string, payload: Partial<CreditoInvestimento>): Promise<CreditoInvestimento> {
  const user = await getAuthenticatedUser();
  const supabase = createClient();
  const base = supabase.from('creditos_investimento').update(payload).eq('id', id);
  const query = isAdminOrGestor(user) ? base : base.eq('usuario_id', user.id);
  const { data, error } = await query.select().single();
  if (error || !data) { logError('atualizarCredito', error); throw new Error('Nao foi possível atualizar o credito.'); }
  return data as CreditoInvestimento;
}

export async function moverCreditoEtapa(id: string, novaEtapa: CreditoEtapa, observacao?: string): Promise<CreditoInvestimento> {
  return atualizarCredito(id, { etapa: novaEtapa } as Partial<CreditoInvestimento>);
}

export async function getCreditosHistorico(creditoId: string): Promise<CreditoHistorico[]> {
  const supabase = createClient();
  const { data, error } = await supabase.from('credito_historico').select('*').eq('credito_id', creditoId).order('criado_em', { ascending: false });
  if (error) { logError('getCreditosHistorico', error); throw new Error('Nao foi possível carregar o historico.'); }
  return (data as CreditoHistorico[]) ?? [];
}

export async function getCreditosTarefas(creditoId: string): Promise<CreditoTarefa[]> {
  const supabase = createClient();
  const { data, error } = await supabase.from('credito_tarefas').select('*').eq('credito_id', creditoId).order('data_prevista', { ascending: true });
  if (error) { logError('getCreditosTarefas', error); throw new Error('Nao foi possível carregar as tarefas.'); }
  return (data as CreditoTarefa[]) ?? [];
}

export async function criarTarefa(payload: Omit<CreditoTarefa, 'id' | 'criado_em' | 'atualizado_em'>): Promise<CreditoTarefa> {
  const user = await getAuthenticatedUser();
  const supabase = createClient();
  const { data, error } = await supabase.from('credito_tarefas').insert({ ...payload, usuario_id: user.id }).select().single();
  if (error || !data) { logError('criarTarefa', error); throw new Error('Nao foi possível criar a tarefa.'); }
  return data as CreditoTarefa;
}

export async function concluirTarefa(id: string): Promise<CreditoTarefa> {
  const supabase = createClient();
  const { data, error } = await supabase.from('credito_tarefas').update({ concluida: true, concluida_em: new Date().toISOString() }).eq('id', id).select().single();
  if (error || !data) { logError('concluirTarefa', error); throw new Error('Nao foi possível concluir a tarefa.'); }
  return data as CreditoTarefa;
}

export async function criarReuniao(payload: Omit<CreditoReuniao, 'id' | 'criado_em' | 'atualizado_em'>): Promise<CreditoReuniao> {
  const user = await getAuthenticatedUser();
  const supabase = createClient();
  const { data, error } = await supabase.from('credito_reunioes').insert({ ...payload, usuario_id: user.id }).select().single();
  if (error || !data) { logError('criarReuniao', error); throw new Error('Nao foi possível agendar a reuniao.'); }
  return data as CreditoReuniao;
}

export async function getCreditosReunioes(creditoId: string): Promise<CreditoReuniao[]> {
  const supabase = createClient();
  const { data, error } = await supabase.from('credito_reunioes').select('*').eq('credito_id', creditoId).order('data_hora', { ascending: false });
  if (error) { logError('getCreditosReunioes', error); throw new Error('Nao foi possível carregar as reunioes.'); }
  return (data as CreditoReuniao[]) ?? [];
}
export async function registrarSimulacao(payload: Omit<CreditosSimulacao, 'id' | 'criado_em'>): Promise<CreditosSimulacao> {
  const user = await getAuthenticatedUser();
  const supabase = createClient();
  const { data, error } = await supabase.from('creditos_simulacoes').insert({ ...payload, usuario_id: user.id }).select().single();
  if (error || !data) { logError('registrarSimulacao', error); throw new Error('Nao foi possível registrar a simulacao.'); }
  return data as CreditosSimulacao;
}

export async function registrarMensagemRegistrada(payload: Omit<CreditoMensagemRegistrada, 'id' | 'copiado_em'>): Promise<CreditoMensagemRegistrada> {
  const user = await getAuthenticatedUser();
  const supabase = createClient();
  const { data, error } = await supabase.from('credito_mensagens_registradas').insert({ ...payload, usuario_id: user.id }).select().single();
  if (error || !data) { logError('registrarMensagemRegistrada', error); throw new Error('Nao foi possível registrar a mensagem.'); }
  return data as CreditoMensagemRegistrada;
}

export async function getCreditosMensagens(creditoId: string): Promise<CreditoMensagemRegistrada[]> {
  const supabase = createClient();
  const { data, error } = await supabase.from('credito_mensagens_registradas').select('*').eq('credito_id', creditoId).order('copiado_em', { ascending: false });
  if (error) { logError('getCreditosMensagens', error); throw new Error('Nao foi possível carregar as mensagens.'); }
  return (data as CreditoMensagemRegistrada[]) ?? [];
}

export async function getPlaybookMensagens(etapa?: string, tipo?: string): Promise<PlaybookMensagem[]> {
  const supabase = createClient();
  let query = supabase.from('playbook_mensagens').select('*').eq('ativo', true).order('ordem', { ascending: true });
  if (etapa) query = query.eq('etapa', etapa);
  if (tipo) query = query.eq('tipo', tipo);
  const { data, error } = await query;
  if (error) { logError('getPlaybookMensagens', error); throw new Error('Nao foi possível carregar as mensagens do playbook.'); }
  return (data as PlaybookMensagem[]) ?? [];
}

export async function getPlaybooks(): Promise<PlaybookAtendimento[]> {
  const supabase = createClient();
  const { data, error } = await supabase.from('playbooks_atendimento').select('*').eq('ativo', true);
  if (error) { logError('getPlaybooks', error); throw new Error('Nao foi possível carregar os playbooks.'); }
  return (data as PlaybookAtendimento[]) ?? [];
}

export async function getPlaybooksAdmin(): Promise<PlaybookAtendimento[]> {
  const user = await getAuthenticatedUser();
  if (!isAdminOrGestor(user)) throw new Error('Acesso negado: apenas Administrador ou Gestor.');
  const supabase = createClient();
  const { data, error } = await supabase.from('playbooks_atendimento').select('*').order('criado_em', { ascending: false });
  if (error) { logError('getPlaybooksAdmin', error); throw new Error('Nao foi possível carregar os playbooks.'); }
  return (data as PlaybookAtendimento[]) ?? [];
}

export async function criarPlaybook(payload: Omit<PlaybookAtendimento, 'id' | 'criado_em' | 'atualizado_em'>): Promise<PlaybookAtendimento> {
  const user = await getAuthenticatedUser();
  if (!isAdminOrGestor(user)) throw new Error('Acesso negado: apenas Administrador ou Gestor.');
  const supabase = createClient();
  const { data, error } = await supabase.from('playbooks_atendimento').insert(payload).select().single();
  if (error || !data) { logError('criarPlaybook', error); throw new Error('Nao foi possível criar o playbook.'); }
  return data as PlaybookAtendimento;
}

export async function atualizarPlaybook(id: string, payload: Partial<PlaybookAtendimento>): Promise<PlaybookAtendimento> {
  const user = await getAuthenticatedUser();
  if (!isAdminOrGestor(user)) throw new Error('Acesso negado: apenas Administrador ou Gestor.');
  const supabase = createClient();
  const { data, error } = await supabase.from('playbooks_atendimento').update(payload).eq('id', id).select().single();
  if (error || !data) { logError('atualizarPlaybook', error); throw new Error('Nao foi possível atualizar o playbook.'); }
  return data as PlaybookAtendimento;
}

export async function excluirPlaybook(id: string): Promise<void> {
  const user = await getAuthenticatedUser();
  if (!isAdminOrGestor(user)) throw new Error('Acesso negado: apenas Administrador ou Gestor.');
  const supabase = createClient();
  const { error } = await supabase.from('playbooks_atendimento').delete().eq('id', id);
  if (error) { logError('excluirPlaybook', error); throw new Error('Nao foi possível excluir o playbook.'); }
}

export async function getPlaybookMensagensByPlaybook(playbookId: string): Promise<PlaybookMensagem[]> {
  const supabase = createClient();
  const { data, error } = await supabase.from('playbook_mensagens').select('*').eq('playbook_id', playbookId).order('ordem', { ascending: true });
  if (error) { logError('getPlaybookMensagensByPlaybook', error); throw new Error('Nao foi possível carregar as mensagens do playbook.'); }
  return (data as PlaybookMensagem[]) ?? [];
}

export async function criarPlaybookMensagem(payload: Omit<PlaybookMensagem, 'id' | 'criado_em' | 'atualizado_em'>): Promise<PlaybookMensagem> {
  const user = await getAuthenticatedUser();
  if (!isAdminOrGestor(user)) throw new Error('Acesso negado: apenas Administrador ou Gestor.');
  const supabase = createClient();
  const { data, error } = await supabase.from('playbook_mensagens').insert(payload).select().single();
  if (error || !data) { logError('criarPlaybookMensagem', error); throw new Error('Nao foi possível criar a mensagem.'); }
  return data as PlaybookMensagem;
}

export async function atualizarPlaybookMensagem(id: string, payload: Partial<PlaybookMensagem>): Promise<PlaybookMensagem> {
  const user = await getAuthenticatedUser();
  if (!isAdminOrGestor(user)) throw new Error('Acesso negado: apenas Administrador ou Gestor.');
  const supabase = createClient();
  const { data, error } = await supabase.from('playbook_mensagens').update(payload).eq('id', id).select().single();
  if (error || !data) { logError('atualizarPlaybookMensagem', error); throw new Error('Nao foi possível atualizar a mensagem.'); }
  return data as PlaybookMensagem;
}

export async function excluirPlaybookMensagem(id: string): Promise<void> {
  const user = await getAuthenticatedUser();
  if (!isAdminOrGestor(user)) throw new Error('Acesso negado: apenas Administrador ou Gestor.');
  const supabase = createClient();
  const { error } = await supabase.from('playbook_mensagens').delete().eq('id', id);
  if (error) { logError('excluirPlaybookMensagem', error); throw new Error('Nao foi possível excluir a mensagem.'); }
}

export async function reordenarPlaybookMensagens(mensagens: { id: string; ordem: number }[]): Promise<void> {
  const user = await getAuthenticatedUser();
  if (!isAdminOrGestor(user)) throw new Error('Acesso negado: apenas Administrador ou Gestor.');
  const supabase = createClient();
  for (const msg of mensagens) {
    const { error } = await supabase.from('playbook_mensagens').update({ ordem: msg.ordem }).eq('id', msg.id);
    if (error) { logError('reordenarPlaybookMensagens', error); throw new Error('Nao foi possível reordenar as mensagens.'); }
  }
}

// ===== SIMULADOR CONSÓRCIO X FINANCIAMENTO =====

export async function getSimulacoes(): Promise<SimulacaoConsorcioFinanciamento[]> {
  const user = await getAuthenticatedUser();
  const supabase = createClient();
  let query = supabase.from('simulacoes_consorcio_financiamento').select('*').order('atualizado_em', { ascending: false });
  if (!isAdminOrGestor(user)) query = query.eq('usuario_id', user.id);
  const { data, error } = await query;
  if (error) { logError('getSimulacoes', error); throw new Error('Nao foi possível carregar as simulações.'); }
  return (data as SimulacaoConsorcioFinanciamento[]) ?? [];
}

export async function getSimulacaoCompleta(id: string): Promise<SimulacaoCompleta | null> {
  const user = await getAuthenticatedUser();
  const supabase = createClient();
  let query = supabase.from('simulacoes_consorcio_financiamento').select('*').eq('id', id);
  if (!isAdminOrGestor(user)) query = query.eq('usuario_id', user.id);
  const { data: simulacao, error: simError } = await query.single();
  if (simError || !simulacao) return null;

  const { data: financiamento } = await supabase.from('simulacao_financiamento').select('*').eq('simulacao_id', id).maybeSingle();
  const { data: consorcio } = await supabase.from('simulacao_consorcio').select('*').eq('simulacao_id', id).maybeSingle();
  const { data: viabilidade } = await supabase.from('simulacao_viabilidade_frota').select('*').eq('simulacao_id', id).maybeSingle();

  return {
    simulacao: simulacao as SimulacaoConsorcioFinanciamento,
    financiamento: financiamento as SimulacaoFinanciamento | null,
    consorcio: consorcio as SimulacaoConsorcio | null,
    viabilidade: viabilidade as SimulacaoViabilidadeFrota | null,
  };
}

export async function criarSimulacao(payload: Omit<SimulacaoConsorcioFinanciamento, 'id' | 'criado_em' | 'atualizado_em'>): Promise<SimulacaoConsorcioFinanciamento> {
  const user = await getAuthenticatedUser();
  const supabase = createClient();
  const { data, error } = await supabase.from('simulacoes_consorcio_financiamento').insert({ ...payload, usuario_id: user.id }).select().single();
  if (error || !data) { logError('criarSimulacao', error); throw new Error('Nao foi possível criar a simulação.'); }
  return data as SimulacaoConsorcioFinanciamento;
}

export async function atualizarSimulacao(id: string, payload: Partial<SimulacaoConsorcioFinanciamento>): Promise<SimulacaoConsorcioFinanciamento> {
  const user = await getAuthenticatedUser();
  const supabase = createClient();
  const base = supabase.from('simulacoes_consorcio_financiamento').update(payload).eq('id', id);
  const query = isAdminOrGestor(user) ? base : base.eq('usuario_id', user.id);
  const { data, error } = await query.select().single();
  if (error || !data) { logError('atualizarSimulacao', error); throw new Error('Nao foi possível atualizar a simulação.'); }
  return data as SimulacaoConsorcioFinanciamento;
}

export async function excluirSimulacao(id: string): Promise<void> {
  const user = await getAuthenticatedUser();
  const supabase = createClient();
  const base = supabase.from('simulacoes_consorcio_financiamento').delete().eq('id', id);
  const query = isAdminOrGestor(user) ? base : base.eq('usuario_id', user.id);
  const { error } = await query;
  if (error) { logError('excluirSimulacao', error); throw new Error('Nao foi possível excluir a simulação.'); }
}

export async function upsertSimulacaoFinanciamento(payload: Omit<SimulacaoFinanciamento, 'id' | 'criado_em' | 'atualizado_em'>): Promise<SimulacaoFinanciamento> {
  const user = await getAuthenticatedUser();
  const supabase = createClient();
  const { data: existing } = await supabase.from('simulacao_financiamento').select('id').eq('simulacao_id', payload.simulacao_id).maybeSingle();
  let query;
  if (existing) {
    query = supabase.from('simulacao_financiamento').update(payload).eq('simulacao_id', payload.simulacao_id);
  } else {
    query = supabase.from('simulacao_financiamento').insert(payload);
  }
  const { data, error } = await query.select().single();
  if (error || !data) { logError('upsertSimulacaoFinanciamento', { error, payload, existing: !!existing }); throw new Error(`Nao foi possivel salvar o financiamento: ${error?.message || 'Unknown error'}`); }
  return data as SimulacaoFinanciamento;
}

export async function upsertSimulacaoConsorcio(payload: Omit<SimulacaoConsorcio, 'id' | 'criado_em' | 'atualizado_em'>): Promise<SimulacaoConsorcio> {
  const user = await getAuthenticatedUser();
  const supabase = createClient();
  const { data: existing } = await supabase.from('simulacao_consorcio').select('id').eq('simulacao_id', payload.simulacao_id).maybeSingle();
  let query;
  if (existing) {
    query = supabase.from('simulacao_consorcio').update(payload).eq('simulacao_id', payload.simulacao_id);
  } else {
    query = supabase.from('simulacao_consorcio').insert(payload);
  }
  const { data, error } = await query.select().single();
  if (error || !data) { logError('upsertSimulacaoConsorcio', { error, payload, existing: !!existing }); throw new Error(`Nao foi possivel salvar o consorcio: ${error?.message || 'Unknown error'}`); }
  return data as SimulacaoConsorcio;
}

export async function upsertSimulacaoViabilidade(payload: Omit<SimulacaoViabilidadeFrota, 'id' | 'criado_em' | 'atualizado_em'>): Promise<SimulacaoViabilidadeFrota> {
  const user = await getAuthenticatedUser();
  const supabase = createClient();
  const { data: existing } = await supabase.from('simulacao_viabilidade_frota').select('id').eq('simulacao_id', payload.simulacao_id).maybeSingle();
  let query;
  if (existing) {
    query = supabase.from('simulacao_viabilidade_frota').update(payload).eq('simulacao_id', payload.simulacao_id);
  } else {
    query = supabase.from('simulacao_viabilidade_frota').insert(payload);
  }
  const { data, error } = await query.select().single();
  if (error || !data) { logError('upsertSimulacaoViabilidade', { error, payload, existing: !!existing }); throw new Error(`Nao foi possivel salvar a viabilidade: ${error?.message || 'Unknown error'}`); }
  return data as SimulacaoViabilidadeFrota;
}

export async function duplicarSimulacao(id: string): Promise<SimulacaoConsorcioFinanciamento> {
  const completa = await getSimulacaoCompleta(id);
  if (!completa) throw new Error('Simulação não encontrada.');

  const { id: _id, criado_em: _criado_em, atualizado_em: _atualizado_em, ...simulacaoData } = completa.simulacao;

  const novaSimulacao = await criarSimulacao({
    ...simulacaoData,
    nome_simulacao: `${completa.simulacao.nome_simulacao} (Cópia)`,
  });

  if (completa.financiamento) {
    const { id: _fid, criado_em: _fcriado, atualizado_em: _fatualizado, ...finData } = completa.financiamento;
    await upsertSimulacaoFinanciamento({ ...finData, simulacao_id: novaSimulacao.id });
  }
  if (completa.consorcio) {
    const { id: _cid, criado_em: _ccriado, atualizado_em: _catualizado, ...conData } = completa.consorcio;
    await upsertSimulacaoConsorcio({ ...conData, simulacao_id: novaSimulacao.id });
  }
  if (completa.viabilidade) {
    const { id: _vid, criado_em: _vcriado, atualizado_em: _vatualizado, ...viaData } = completa.viabilidade;
    await upsertSimulacaoViabilidade({ ...viaData, simulacao_id: novaSimulacao.id });
  }

  return novaSimulacao;
}
