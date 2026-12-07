export type CreditoEtapa =
  | "novo_lead"
  | "primeiro_contato"
  | "em_conversa"
  | "qualificado"
  | "reuniao_agendada"
  | "apresentacao_realizada"
  | "proposta_enviada"
  | "em_negociacao"
  | "venda_realizada"
  | "pos_venda"
  | "perdido"
  | "sem_interesse";

export type PlaybookSegmento =
  | "motors"
  | "imoveis"
  | "servicos"
  | "outros_bens_moveis"
  | "contemplacao";

export type PlaybookCategoria =
  | "orientacoes_comerciais"
  | "perguntas_estrategicas"
  | "mensagens_prontas"
  | "argumentos_venda"
  | "tratamento_objecoes"
  | "acoes_recomendadas";

export type MsgWhatsappTipo =
  | "abertura"
  | "quebra_padrao"
  | "interesse"
  | "qualificacao"
  | "educacao_financeira"
  | "apresentacao_credito"
  | "convite_reuniao"
  | "confirmacao_reuniao"
  | "trata_objecoes"
  | "envio_proposta"
  | "fechamento"
  | "reativacao";

export const CREDITO_ETAPAS: CreditoEtapa[] = [
  "novo_lead",
  "primeiro_contato",
  "em_conversa",
  "qualificado",
  "reuniao_agendada",
  "apresentacao_realizada",
  "proposta_enviada",
  "em_negociacao",
  "venda_realizada",
  "pos_venda",
  "perdido",
  "sem_interesse",
];

export const CREDITO_ETAPA_LABEL: Record<CreditoEtapa, string> = {
  novo_lead: "Novo lead",
  primeiro_contato: "Primeiro contato",
  em_conversa: "Em conversa",
  qualificado: "Qualificado",
  reuniao_agendada: "Reuniao agendada",
  apresentacao_realizada: "Apresentacao realizada",
  proposta_enviada: "Proposta enviada",
  em_negociacao: "Em negociacao",
  venda_realizada: "Venda realizada",
  pos_venda: "Pos-venda",
  perdido: "Perdido",
  sem_interesse: "Sem interesse",
};

export const PLAYBOOK_CATEGORIA_LABEL: Record<PlaybookCategoria, string> = {
  orientacoes_comerciais: "Orientações Comerciais",
  perguntas_estrategicas: "Perguntas Estratégicas",
  mensagens_prontas: "Mensagens Prontas",
  argumentos_venda: "Argumentos de Venda",
  tratamento_objecoes: "Tratamento de Objeções",
  acoes_recomendadas: "Ações Recomendadas",
};

export interface CreditoInvestimento {
  id: string;
  usuario_id: string;
  lead_id: string | null;
  cliente_id: string | null;
  nome: string;
  telefone: string;
  email: string | null;
  origem_lead: string | null;
  valor_desejado: number;
  capacidade_mensal: number;
  parcela_cheia: number;
  parcela_reduzida: number;
  objetivo: string | null;
  modelo_veiculo: string | null;
  descricao: string | null;
  modalidade: string | null;
  estrategia: string | null;
  urgencia_aquisicao: string | null;
  disponibilidade_lance: boolean;
  canal_comunicacao_pref: string | null;
  objecoes_identificadas: string | null;
  proxima_acao: string | null;
  data_retorno: string | null;
  observacoes: string | null;
  etapa: CreditoEtapa;
  probabilidade: number;
  criado_em: string;
  atualizado_em: string;
}

export interface PlaybookAtendimento {
  id: string;
  nome: string;
  descricao: string | null;
  segmento: PlaybookSegmento;
  ativo: boolean;
  criado_em: string;
  atualizado_em: string;
}

export interface PlaybookMensagem {
  id: string;
  playbook_id: string;
  etapa: CreditoEtapa;
  tipo: MsgWhatsappTipo;
  categoria: PlaybookCategoria;
  titulo: string;
  conteudo: string;
  ordem: number;
  ativo: boolean;
  criado_em: string;
  atualizado_em: string;
}

export interface CreditoHistorico {
  id: string;
  credito_id: string;
  etapa_anterior: CreditoEtapa | null;
  etapa_nova: CreditoEtapa;
  usuario_id: string | null;
  observacao: string | null;
  criado_em: string;
}

export interface CreditoMensagemRegistrada {
  id: string;
  credito_id: string;
  playbook_msg_id: string | null;
  mensagem_texto: string;
  tipo: MsgWhatsappTipo | null;
  copiado_em: string;
  usuario_id: string;
}

export interface CreditoTarefa {
  id: string;
  credito_id: string;
  usuario_id: string;
  titulo: string;
  observacao: string | null;
  data_prevista: string;
  concluida: boolean;
  concluida_em: string | null;
  criado_em: string;
  atualizado_em: string;
}

export interface CreditoReuniao {
  id: string;
  credito_id: string;
  usuario_id: string;
  titulo: string;
  data_hora: string;
  local: string | null;
  google_meet_link: string | null;
  confirmado: boolean;
  compareceu: boolean | null;
  resultado: string | null;
  observacoes: string | null;
  criado_em: string;
  atualizado_em: string;
}

export interface CreditosSimulacao {
  id: string;
  credito_id: string;
  usuario_id: string;
  valor: number;
  grupo: string | null;
  cota: number | null;
  prazo: number | null;
  taxa: number | null;
  observacoes: string | null;
  criado_em: string;
}

export type FinalidadeAquisicao =
  | "uso_proprio"
  | "aplicativo"
  | "locacao"
  | "transporte_executivo"
  | "van"
  | "frota_empresarial"
  | "outro";

export const FINALIDADE_AQUISICAO_LABEL: Record<FinalidadeAquisicao, string> = {
  uso_proprio: "Uso próprio",
  aplicativo: "Aplicativo",
  locacao: "Locação",
  transporte_executivo: "Transporte executivo",
  van: "Van",
  frota_empresarial: "Frota empresarial",
  outro: "Outro",
};

export type ModeloNegocio =
  | "veiculos_aplicativo"
  | "locacao_carros"
  | "vans_passageiros"
  | "transporte_executivo"
  | "frota_empresarial"
  | "utilitarios"
  | "entregas_servicos"
  | "outro";

export const MODELO_NEGOCIO_LABEL: Record<ModeloNegocio, string> = {
  veiculos_aplicativo: "Veículos para motoristas de aplicativo",
  locacao_carros: "Locação de carros para motoristas",
  vans_passageiros: "Vans para transporte de passageiros",
  transporte_executivo: "Transporte executivo",
  frota_empresarial: "Frota empresarial",
  utilitarios: "Veículos utilitários",
  entregas_servicos: "Entregas e serviços",
  outro: "Outro",
};

export type FonteDadosFinanciamento = "proposta_real" | "estimativa_sistema";

export type SituacaoContemplacao =
  | "nao_contemplado"
  | "contemplado_sorteio"
  | "contemplado_lance"
  | "aguardando_documentacao";

export type LanceTipo = "proprio" | "embutido" | "nao_se_aplica";

export interface SimulacaoConsorcioFinanciamento {
  id: string;
  usuario_id: string;
  credito_id: string | null;
  nome_simulacao: string;
  lead_ou_cliente: string | null;
  telefone: string | null;
  objetivo_aquisicao: string | null;
  tipo_veiculo: string | null;
  marca_modelo: string | null;
  valor_estimado_bem: number;
  quantidade_veiculos: number;
  finalidade: FinalidadeAquisicao | null;
  observacoes: string | null;
  modelo_negocio: ModeloNegocio | null;
  criado_em: string;
  atualizado_em: string;
}

export interface SimulacaoFinanciamento {
  id: string;
  simulacao_id: string;
  valor_unitario: number;
  quantidade: number;
  valor_total_bens: number;
  entrada_unitaria: number;
  entrada_total: number;
  valor_financiado: number;
  taxa_juros_mensal: number | null;
  cet_anual: number | null;
  cet_mensal: number | null;
  prazo_meses: number;
  parcela_informada: number | null;
  tarifas_seguro_encargos: number;
  total_parcelas: number | null;
  total_desembolsado: number | null;
  custo_total_aquisicao: number | null;
  parcela_calculada_estimada: number | null;
  fonte_dados: FonteDadosFinanciamento | null;
  criado_em: string;
  atualizado_em: string;
}

export interface SimulacaoConsorcio {
  id: string;
  simulacao_id: string;
  valor_carta_credito: number;
  quantidade_cartas: number;
  valor_total_credito: number;
  prazo_grupo: number;
  taxa_administracao_total: number;
  fundo_reserva: number;
  seguro: number;
  outros_encargos_contratuais: number;
  parcela_informada: number | null;
  indice_reajuste: string | null;
  recursos_lance: number;
  lance_proprio_ou_embutido: LanceTipo | null;
  observacoes_grupo: string | null;
  credito_contratado: number;
  encargos_contratuais_total: number;
  total_estimado_pagamentos: number | null;
  recursos_proprios_necessarios: number | null;
  regras_reajuste: string | null;
  situacao_contemplacao: SituacaoContemplacao | null;
  criado_em: string;
  atualizado_em: string;
}

export interface SimulacaoViabilidadeFrota {
  id: string;
  simulacao_id: string;
  quantidade_veiculos: number;
  valor_unitario: number;
  receita_mensal_estimada_por_veiculo: number;
  dias_operacao_mes: number;
  taxa_ocupacao_estimada: number;
  manutencao_mensal: number;
  seguro: number;
  ipva_licenciamento: number;
  rastreamento: number;
  limpeza: number;
  gestao_operacional: number;
  outros_custos: number;
  valor_parcela_ou_custo_aquisicao: number;
  receita_bruta_estimada: number | null;
  custos_operacionais_estimados: number | null;
  resultado_operacional_antes_aquisicao: number | null;
  resultado_estimado_apos_parcelas: number | null;
  margem_operacional_estimada: number | null;
  ponto_equilibrio_operacional: number | null;
  cenario_conservador: CenarioFrota;
  cenario_intermediario: CenarioFrota;
  cenario_otimista: CenarioFrota;
  criado_em: string;
  atualizado_em: string;
}

export interface SimulacaoCompleta {
  simulacao: SimulacaoConsorcioFinanciamento;
  financiamento: SimulacaoFinanciamento | null;
  consorcio: SimulacaoConsorcio | null;
  viabilidade: SimulacaoViabilidadeFrota | null;
}

export interface SimulacaoFormData {
  nome_simulacao: string;
  credito_id: string | null;
  lead_ou_cliente: string;
  telefone: string;
  objetivo_aquisicao: string;
  tipo_veiculo: string;
  marca_modelo: string;
  valor_estimado_bem: number;
  quantidade_veiculos: number;
  finalidade: FinalidadeAquisicao | null;
  observacoes: string;
  modelo_negocio: ModeloNegocio | null;
  financiamento: SimulacaoFinanciamentoFormData;
  consorcio: SimulacaoConsorcioFormData;
  viabilidade: SimulacaoViabilidadeFrotaFormData;
}

export interface SimulacaoFinanciamentoFormData {
  valor_unitario: number;
  quantidade: number;
  entrada_unitaria: number;
  taxa_juros_mensal: number | null;
  cet_anual: number | null;
  cet_mensal: number | null;
  prazo_meses: number;
  parcela_informada: number | null;
  tarifas_seguro_encargos: number;
  fonte_dados: FonteDadosFinanciamento | null;
  // Computed fields (stored in DB, calculated in frontend)
  valor_total_bens: number;
  entrada_total: number;
  valor_financiado: number;
  total_parcelas: number | null;
  total_desembolsado: number | null;
  custo_total_aquisicao: number | null;
  parcela_calculada_estimada: number | null;
}

export interface SimulacaoConsorcioFormData {
  valor_carta_credito: number;
  quantidade_cartas: number;
  prazo_grupo: number;
  taxa_administracao_total: number;
  fundo_reserva: number;
  seguro: number;
  outros_encargos_contratuais: number;
  parcela_informada: number | null;
  indice_reajuste: string;
  recursos_lance: number;
  lance_proprio_ou_embutido: LanceTipo | null;
  observacoes_grupo: string;
  situacao_contemplacao: SituacaoContemplacao | null;
  // Computed fields (stored in DB, calculated in frontend)
  valor_total_credito: number;
  credito_contratado: number;
  encargos_contratuais_total: number;
  total_estimado_pagamentos: number | null;
  recursos_proprios_necessarios: number | null;
}

export interface SimulacaoViabilidadeFrotaFormData {
  quantidade_veiculos: number;
  valor_unitario: number;
  receita_mensal_estimada_por_veiculo: number;
  dias_operacao_mes: number;
  taxa_ocupacao_estimada: number;
  manutencao_mensal: number;
  seguro: number;
  ipva_licenciamento: number;
  rastreamento: number;
  limpeza: number;
  gestao_operacional: number;
  outros_custos: number;
  valor_parcela_ou_custo_aquisicao: number;
  cenario_conservador: CenarioFrota;
  cenario_intermediario: CenarioFrota;
  cenario_otimista: CenarioFrota;
}

export interface CenarioFrota {
  receita_bruta: number;
  custos_operacionais: number;
  resultado_antes_aquisicao: number;
  resultado_apos_parcelas: number;
  margem: number;
}

export interface ComparativoLadoALado {
  valor_bem: { financiamento: number; consorcio: number };
  capital_inicial: { financiamento: number; consorcio: number };
  parcela_mensal: { financiamento: number; consorcio: number };
  prazo_contratual: { financiamento: number; consorcio: number };
  encargos: { financiamento: number; consorcio: number };
  custo_total_estimado: { financiamento: number; consorcio: number };
  momento_disponibilidade: { financiamento: string; consorcio: string };
  riscos_condicoes: { financiamento: string[]; consorcio: string[] };
  impacto_orcamento_mensal: { financiamento: number; consorcio: number };
}