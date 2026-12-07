'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectItem } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/components/ui/toast';
import { Loader2, Plus, Copy, Trash2, FileText, Calculator, ArrowLeft, ArrowRight } from 'lucide-react';

import {
  getSimulacoes,
  getSimulacaoCompleta,
  criarSimulacao,
  atualizarSimulacao,
  excluirSimulacao,
  upsertSimulacaoFinanciamento,
  upsertSimulacaoConsorcio,
  upsertSimulacaoViabilidade,
  duplicarSimulacao,
  getCreditos,
} from '@/repositories/client/credito-investimento/credito-investimento.repository';

import type {
  SimulacaoConsorcioFinanciamento,
  SimulacaoFinanciamento,
  SimulacaoConsorcio,
  SimulacaoViabilidadeFrota,
  SimulacaoCompleta,
  FinalidadeAquisicao,
  ModeloNegocio,
  FonteDadosFinanciamento,
  SituacaoContemplacao,
  LanceTipo,
  SimulacaoFinanciamentoFormData,
  SimulacaoConsorcioFormData,
  SimulacaoViabilidadeFrotaFormData,
  ComparativoLadoALado,
  CenarioFrota,
} from '@/lib/credito-investimento/types';

import {
  FINALIDADE_AQUISICAO_LABEL,
  MODELO_NEGOCIO_LABEL,
} from '@/lib/credito-investimento/types';

type AbaAtiva = 'dados' | 'financiamento' | 'consorcio' | 'viabilidade' | 'comparativo' | 'relatorio';

const SITUACAO_CONTEMPLACAO_LABEL: Record<SituacaoContemplacao, string> = {
  nao_contemplado: 'Não contemplado',
  contemplado_sorteio: 'Contemplado por sorteio',
  contemplado_lance: 'Contemplado por lance',
  aguardando_documentacao: 'Aguardando documentação',
};

function formatDateBR(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatDateTimeBR(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value)) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value)) return '0%';
  return `${value.toFixed(2).replace('.', ',')}%`;
}

function parseCurrency(value: string): number {
  const cleaned = value.replace(/\D/g, '');
  return cleaned ? parseInt(cleaned, 10) / 100 : 0;
}

function parsePercent(value: string): number {
  const cleaned = value.replace('%', '').replace(',', '.').trim();
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
}

function calculatePricePayment(principal: number, monthlyRate: number, months: number): number {
  if (principal <= 0 || monthlyRate <= 0 || months <= 0) return 0;
  const rate = monthlyRate / 100;
  return principal * (rate * Math.pow(1 + rate, months)) / (Math.pow(1 + rate, months) - 1);
}

function calcularCenarioFrota(
  quantidade: number,
  valorUnitario: number,
  receitaPorVeiculo: number,
  diasOperacao: number,
  taxaOcupacao: number,
  manutencao: number,
  seguro: number,
  ipva: number,
  rastreamento: number,
  limpeza: number,
  gestao: number,
  outros: number,
  parcelaAquisicao: number
): CenarioFrota {
  const receitaBruta = quantidade * receitaPorVeiculo * (taxaOcupacao / 100);
  const custosOperacionais = quantidade * (manutencao + seguro + ipva + rastreamento + limpeza + gestao + outros);
  const resultadoAntes = receitaBruta - custosOperacionais;
  const resultadoApos = resultadoAntes - (quantidade * parcelaAquisicao);
  const margem = receitaBruta > 0 ? (resultadoApos / receitaBruta) * 100 : 0;
  return {
    receita_bruta: receitaBruta,
    custos_operacionais: custosOperacionais,
    resultado_antes_aquisicao: resultadoAntes,
    resultado_apos_parcelas: resultadoApos,
    margem: margem,
  };
}

export default function SimuladorClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get('edit');

  const [simulacoes, setSimulacoes] = React.useState<SimulacaoConsorcioFinanciamento[]>([]);
  const [creditos, setCreditos] = React.useState<Array<{ id: string; nome: string }>>([]);
  const [carregando, setCarregando] = React.useState(true);
  const [abaAtiva, setAbaAtiva] = React.useState<AbaAtiva>('dados');
  const [salvando, setSalvando] = React.useState(false);
  const [simulacaoId, setSimulacaoId] = React.useState<string | null>(null);

  const [dados, setDados] = React.useState({
    nome_simulacao: '',
    credito_id: '',
    lead_ou_cliente: '',
    telefone: '',
    objetivo_aquisicao: '',
    tipo_veiculo: '',
    marca_modelo: '',
    valor_estimado_bem: 0,
    quantidade_veiculos: 1,
    finalidade: null as FinalidadeAquisicao | null,
    observacoes: '',
    modelo_negocio: null as ModeloNegocio | null,
  });

  const [financiamento, setFinanciamento] = React.useState<SimulacaoFinanciamentoFormData>({
    valor_unitario: 0,
    quantidade: 1,
    entrada_unitaria: 0,
    taxa_juros_mensal: null,
    cet_anual: null,
    cet_mensal: null,
    prazo_meses: 0,
    parcela_informada: null,
    tarifas_seguro_encargos: 0,
    fonte_dados: 'estimativa_sistema',
    valor_total_bens: 0,
    entrada_total: 0,
    valor_financiado: 0,
    total_parcelas: null,
    total_desembolsado: null,
    custo_total_aquisicao: null,
    parcela_calculada_estimada: null,
  });

  const [consorcio, setConsorcio] = React.useState<SimulacaoConsorcioFormData>({
    valor_carta_credito: 0,
    quantidade_cartas: 1,
    prazo_grupo: 0,
    taxa_administracao_total: 0,
    fundo_reserva: 0,
    seguro: 0,
    outros_encargos_contratuais: 0,
    parcela_informada: null,
    indice_reajuste: '',
    recursos_lance: 0,
    lance_proprio_ou_embutido: null,
    observacoes_grupo: '',
    situacao_contemplacao: null,
    valor_total_credito: 0,
    credito_contratado: 0,
    encargos_contratuais_total: 0,
    total_estimado_pagamentos: null,
    recursos_proprios_necessarios: null,
  });

  const [viabilidade, setViabilidade] = React.useState<SimulacaoViabilidadeFrotaFormData>({
    quantidade_veiculos: 1,
    valor_unitario: 0,
    receita_mensal_estimada_por_veiculo: 0,
    dias_operacao_mes: 22,
    taxa_ocupacao_estimada: 100,
    manutencao_mensal: 0,
    seguro: 0,
    ipva_licenciamento: 0,
    rastreamento: 0,
    limpeza: 0,
    gestao_operacional: 0,
    outros_custos: 0,
    valor_parcela_ou_custo_aquisicao: 0,
    cenario_conservador: { receita_bruta: 0, custos_operacionais: 0, resultado_antes_aquisicao: 0, resultado_apos_parcelas: 0, margem: 0 },
    cenario_intermediario: { receita_bruta: 0, custos_operacionais: 0, resultado_antes_aquisicao: 0, resultado_apos_parcelas: 0, margem: 0 },
    cenario_otimista: { receita_bruta: 0, custos_operacionais: 0, resultado_antes_aquisicao: 0, resultado_apos_parcelas: 0, margem: 0 },
  });

  const carregarCreditos = async () => {
    const data = await getCreditos();
    setCreditos(data.map((c) => ({ id: c.id, nome: c.nome })));
  };

  const carregarSimulacoes = async () => {
    const data = await getSimulacoes();
    setSimulacoes(data);
  };

  const carregarSimulacaoCompleta = async (id: string) => {
    const data = await getSimulacaoCompleta(id);
    if (!data) return;

    setSimulacaoId(data.simulacao.id);
    setDados({
      nome_simulacao: data.simulacao.nome_simulacao,
      credito_id: data.simulacao.credito_id || '',
      lead_ou_cliente: data.simulacao.lead_ou_cliente || '',
      telefone: data.simulacao.telefone || '',
      objetivo_aquisicao: data.simulacao.objetivo_aquisicao || '',
      tipo_veiculo: data.simulacao.tipo_veiculo || '',
      marca_modelo: data.simulacao.marca_modelo || '',
      valor_estimado_bem: data.simulacao.valor_estimado_bem,
      quantidade_veiculos: data.simulacao.quantidade_veiculos,
      finalidade: data.simulacao.finalidade as FinalidadeAquisicao | null,
      observacoes: data.simulacao.observacoes || '',
      modelo_negocio: data.simulacao.modelo_negocio as ModeloNegocio | null,
    });

    if (data.financiamento) {
      setFinanciamento({
        valor_unitario: data.financiamento.valor_unitario,
        quantidade: data.financiamento.quantidade,
        entrada_unitaria: data.financiamento.entrada_unitaria,
        taxa_juros_mensal: data.financiamento.taxa_juros_mensal,
        cet_anual: data.financiamento.cet_anual,
        cet_mensal: data.financiamento.cet_mensal,
        prazo_meses: data.financiamento.prazo_meses,
        parcela_informada: data.financiamento.parcela_informada,
        tarifas_seguro_encargos: data.financiamento.tarifas_seguro_encargos,
        fonte_dados: data.financiamento.fonte_dados as FonteDadosFinanciamento | null,
        valor_total_bens: data.financiamento.valor_total_bens,
        entrada_total: data.financiamento.entrada_total,
        valor_financiado: data.financiamento.valor_financiado,
        total_parcelas: data.financiamento.total_parcelas,
        total_desembolsado: data.financiamento.total_desembolsado,
        custo_total_aquisicao: data.financiamento.custo_total_aquisicao,
        parcela_calculada_estimada: data.financiamento.parcela_calculada_estimada,
      });
    }

    if (data.consorcio) {
      setConsorcio({
        valor_carta_credito: data.consorcio.valor_carta_credito,
        quantidade_cartas: data.consorcio.quantidade_cartas,
        prazo_grupo: data.consorcio.prazo_grupo,
        taxa_administracao_total: data.consorcio.taxa_administracao_total,
        fundo_reserva: data.consorcio.fundo_reserva,
        seguro: data.consorcio.seguro,
        outros_encargos_contratuais: data.consorcio.outros_encargos_contratuais,
        parcela_informada: data.consorcio.parcela_informada,
        indice_reajuste: data.consorcio.indice_reajuste || '',
        recursos_lance: data.consorcio.recursos_lance,
        lance_proprio_ou_embutido: data.consorcio.lance_proprio_ou_embutido as LanceTipo | null,
        observacoes_grupo: data.consorcio.observacoes_grupo || '',
        situacao_contemplacao: data.consorcio.situacao_contemplacao as SituacaoContemplacao | null,
        valor_total_credito: data.consorcio.valor_total_credito,
        credito_contratado: data.consorcio.credito_contratado,
        encargos_contratuais_total: data.consorcio.encargos_contratuais_total,
        total_estimado_pagamentos: data.consorcio.total_estimado_pagamentos,
        recursos_proprios_necessarios: data.consorcio.recursos_proprios_necessarios,
      });
    }

    if (data.viabilidade) {
      setViabilidade({
        quantidade_veiculos: data.viabilidade.quantidade_veiculos,
        valor_unitario: data.viabilidade.valor_unitario,
        receita_mensal_estimada_por_veiculo: data.viabilidade.receita_mensal_estimada_por_veiculo,
        dias_operacao_mes: data.viabilidade.dias_operacao_mes,
        taxa_ocupacao_estimada: data.viabilidade.taxa_ocupacao_estimada,
        manutencao_mensal: data.viabilidade.manutencao_mensal,
        seguro: data.viabilidade.seguro,
        ipva_licenciamento: data.viabilidade.ipva_licenciamento,
        rastreamento: data.viabilidade.rastreamento,
        limpeza: data.viabilidade.limpeza,
        gestao_operacional: data.viabilidade.gestao_operacional,
        outros_custos: data.viabilidade.outros_custos,
        valor_parcela_ou_custo_aquisicao: data.viabilidade.valor_parcela_ou_custo_aquisicao,
        cenario_conservador: data.viabilidade.cenario_conservador as CenarioFrota,
        cenario_intermediario: data.viabilidade.cenario_intermediario as CenarioFrota,
        cenario_otimista: data.viabilidade.cenario_otimista as CenarioFrota,
      });
    }
  };

  React.useEffect(() => {
    carregarCreditos();
    carregarSimulacoes();
    if (editId) {
      carregarSimulacaoCompleta(editId);
    }
    setCarregando(false);
  }, [editId]);

  const handleSalvar = async (proximaAba?: AbaAtiva) => {
    setSalvando(true);
    try {
      let id = simulacaoId;

      const simulacaoPayload = {
        ...dados,
        credito_id: dados.credito_id || null,
        finalidade: dados.finalidade,
        modelo_negocio: dados.modelo_negocio,
        valor_estimado_bem: Number(dados.valor_estimado_bem),
        quantidade_veiculos: Number(dados.quantidade_veiculos),
      };

      if (!id) {
        const nova = await criarSimulacao(simulacaoPayload as Omit<SimulacaoConsorcioFinanciamento, 'id' | 'criado_em' | 'atualizado_em'>);
        id = nova.id;
        setSimulacaoId(id);
        router.replace(`/credito-investimento/simulador?edit=${id}`);
      } else {
        await atualizarSimulacao(id, simulacaoPayload);
      }

      if (id) {
        // Exclude GENERATED ALWAYS AS STORED columns from payload
        const { valor_total_bens, entrada_total, valor_financiado, ...finRest } = financiamento;
        const { valor_total_credito, credito_contratado, encargos_contratuais_total, ...consRest } = consorcio;

        const finPayload = { ...finRest, simulacao_id: id } as Omit<SimulacaoFinanciamento, 'id' | 'criado_em' | 'atualizado_em'>;
        const consPayload = { ...consRest, simulacao_id: id } as Omit<SimulacaoConsorcio, 'id' | 'criado_em' | 'atualizado_em'>;
        const inter = cenarios.intermediario;
        const pontoEquilibrio = inter.custos_operacionais > 0 ? inter.receita_bruta / inter.custos_operacionais : null;
        const viabPayload = {
          ...viabilidade,
          simulacao_id: id,
          receita_bruta_estimada: inter.receita_bruta,
          custos_operacionais_estimados: inter.custos_operacionais,
          resultado_operacional_antes_aquisicao: inter.resultado_antes_aquisicao,
          resultado_estimado_apos_parcelas: inter.resultado_apos_parcelas,
          margem_operacional_estimada: inter.margem,
          ponto_equilibrio_operacional: pontoEquilibrio,
          cenario_conservador: cenarios.conservador,
          cenario_intermediario: cenarios.intermediario,
          cenario_otimista: cenarios.otimista,
        } as Omit<SimulacaoViabilidadeFrota, 'id' | 'criado_em' | 'atualizado_em'>;

        await Promise.all([
          upsertSimulacaoFinanciamento(finPayload),
          upsertSimulacaoConsorcio(consPayload),
          upsertSimulacaoViabilidade(viabPayload),
        ]);
      }

      toast.success('Simulação salva com sucesso.');
      await carregarSimulacoes();

      if (proximaAba) setAbaAtiva(proximaAba);
    } catch {
      toast.error('Erro ao salvar simulação.');
    } finally {
      setSalvando(false);
    }
  };

  const handleDuplicar = async () => {
    if (!simulacaoId) return;
    try {
      const nova = await duplicarSimulacao(simulacaoId);
      toast.success('Simulação duplicada.');
      router.push(`/credito-investimento/simulador?edit=${nova.id}`);
    } catch {
      toast.error('Erro ao duplicar simulação.');
    }
  };

  const handleExcluir = async () => {
    if (!simulacaoId || !confirm('Tem certeza que deseja excluir esta simulação?')) return;
    try {
      await excluirSimulacao(simulacaoId);
      toast.success('Simulação excluída.');
      router.push('/credito-investimento/simulador');
    } catch {
      toast.error('Erro ao excluir simulação.');
    }
  };

  const handleNovaSimulacao = () => {
    router.push('/credito-investimento/simulador');
  };

  const getComparativo = (): ComparativoLadoALado => {
    const valorBem = financiamento.valor_unitario * financiamento.quantidade;
    const creditoTotal = consorcio.valor_carta_credito * consorcio.quantidade_cartas;

    const entradaTotal = financiamento.entrada_unitaria * financiamento.quantidade;
    const recursosLance = consorcio.recursos_lance;

    const taxaJuros = financiamento.taxa_juros_mensal || 0;
    const valorFinanciado = valorBem - entradaTotal;
    const parcelaFinCalculada = taxaJuros > 0 && financiamento.prazo_meses > 0
      ? calculatePricePayment(valorFinanciado, taxaJuros, financiamento.prazo_meses)
      : 0;
    const parcelaFin = financiamento.parcela_informada ?? parcelaFinCalculada;
    const totalParcelasFin = parcelaFin * financiamento.prazo_meses;
    const totalDesembolsadoFin = entradaTotal + totalParcelasFin + financiamento.tarifas_seguro_encargos;

    const encargosCons = consorcio.taxa_administracao_total + consorcio.fundo_reserva + consorcio.seguro + consorcio.outros_encargos_contratuais;
    const parcelaConsCalculada = consorcio.parcela_informada ?? 0;
    const totalParcelasCons = parcelaConsCalculada * consorcio.prazo_grupo;
    const totalDesembolsadoCons = recursosLance + totalParcelasCons + encargosCons;

    return {
      valor_bem: { financiamento: valorBem, consorcio: creditoTotal },
      capital_inicial: { financiamento: entradaTotal, consorcio: recursosLance },
      parcela_mensal: { financiamento: parcelaFin, consorcio: parcelaConsCalculada },
      prazo_contratual: { financiamento: financiamento.prazo_meses, consorcio: consorcio.prazo_grupo },
      encargos: { financiamento: financiamento.tarifas_seguro_encargos, consorcio: encargosCons },
      custo_total_estimado: { financiamento: totalDesembolsadoFin, consorcio: totalDesembolsadoCons },
      momento_disponibilidade: { financiamento: 'Imediato', consorcio: 'Mediante contemplação' },
      riscos_condicoes: { financiamento: ['Juros flutuantes', 'Endividamento'], consorcio: ['Contemplação incerta', 'Reajuste de parcela'] },
      impacto_orcamento_mensal: { financiamento: parcelaFin, consorcio: parcelaConsCalculada },
    };
  };

  const cenarios = {
    conservador: calcularCenarioFrota(
      viabilidade.quantidade_veiculos,
      viabilidade.valor_unitario,
      viabilidade.receita_mensal_estimada_por_veiculo * 0.8,
      viabilidade.dias_operacao_mes,
      viabilidade.taxa_ocupacao_estimada * 0.8,
      viabilidade.manutencao_mensal * 1.2,
      viabilidade.seguro * 1.2,
      viabilidade.ipva_licenciamento * 1.1,
      viabilidade.rastreamento * 1.1,
      viabilidade.limpeza * 1.1,
      viabilidade.gestao_operacional * 1.1,
      viabilidade.outros_custos * 1.1,
      viabilidade.valor_parcela_ou_custo_aquisicao
    ),
    intermediario: calcularCenarioFrota(
      viabilidade.quantidade_veiculos,
      viabilidade.valor_unitario,
      viabilidade.receita_mensal_estimada_por_veiculo,
      viabilidade.dias_operacao_mes,
      viabilidade.taxa_ocupacao_estimada,
      viabilidade.manutencao_mensal,
      viabilidade.seguro,
      viabilidade.ipva_licenciamento,
      viabilidade.rastreamento,
      viabilidade.limpeza,
      viabilidade.gestao_operacional,
      viabilidade.outros_custos,
      viabilidade.valor_parcela_ou_custo_aquisicao
    ),
    otimista: calcularCenarioFrota(
      viabilidade.quantidade_veiculos,
      viabilidade.valor_unitario,
      viabilidade.receita_mensal_estimada_por_veiculo * 1.2,
      viabilidade.dias_operacao_mes,
      viabilidade.taxa_ocupacao_estimada * 1.1,
      viabilidade.manutencao_mensal * 0.9,
      viabilidade.seguro * 0.9,
      viabilidade.ipva_licenciamento * 0.95,
      viabilidade.rastreamento * 0.95,
      viabilidade.limpeza * 0.95,
      viabilidade.gestao_operacional * 0.95,
      viabilidade.outros_custos * 0.95,
      viabilidade.valor_parcela_ou_custo_aquisicao
    ),
  };

  if (carregando) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const comparativo = getComparativo();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Simulador Consórcio x Financiamento</h1>
        <div className="flex gap-2">
          {simulacaoId && (
            <Button variant="outline" onClick={handleDuplicar}>
              <Copy className="h-4 w-4 mr-2" />
              Duplicar
            </Button>
          )}
          <Button onClick={handleNovaSimulacao}>
            <Plus className="h-4 w-4 mr-2" />
            Nova Simulação
          </Button>
        </div>
      </div>

      <Tabs value={abaAtiva} defaultValue="dados" onValueChange={(v) => setAbaAtiva(v as AbaAtiva)} className="space-y-4">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="dados">Dados</TabsTrigger>
          <TabsTrigger value="financiamento">Financiamento</TabsTrigger>
          <TabsTrigger value="consorcio">Consórcio</TabsTrigger>
          <TabsTrigger value="viabilidade">Viabilidade</TabsTrigger>
          <TabsTrigger value="comparativo">Comparativo</TabsTrigger>
          <TabsTrigger value="relatorio">Relatório</TabsTrigger>
        </TabsList>

        <TabsContent value="dados" className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Dados da Simulação</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="nome_simulacao">Nome da Simulação *</Label>
                  <Input id="nome_simulacao" value={dados.nome_simulacao} onChange={(e) => setDados({ ...dados, nome_simulacao: e.target.value })} placeholder="Ex: Simulação Frota Entregas" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="credito_id">Crédito/Investimento</Label>
                  <Select value={dados.credito_id} onValueChange={(value) => setDados({ ...dados, credito_id: value })}>
                    <SelectItem value="">Selecione...</SelectItem>
                    {creditos.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                    ))}
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lead_ou_cliente">Lead / Cliente</Label>
                  <Input id="lead_ou_cliente" value={dados.lead_ou_cliente} onChange={(e) => setDados({ ...dados, lead_ou_cliente: e.target.value })} placeholder="Nome do lead ou cliente" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="telefone">Telefone</Label>
                  <Input id="telefone" type="tel" value={dados.telefone} onChange={(e) => setDados({ ...dados, telefone: e.target.value })} placeholder="(11) 99999-9999" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="objetivo_aquisicao">Objetivo da Aquisição</Label>
                  <Input id="objetivo_aquisicao" value={dados.objetivo_aquisicao} onChange={(e) => setDados({ ...dados, objetivo_aquisicao: e.target.value })} placeholder="Ex: Renovação de frota para entregas" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tipo_veiculo">Tipo de Veículo</Label>
                  <Input id="tipo_veiculo" value={dados.tipo_veiculo} onChange={(e) => setDados({ ...dados, tipo_veiculo: e.target.value })} placeholder="Ex: Van, Caminhão Leve, Utilitário" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="marca_modelo">Marca / Modelo</Label>
                  <Input id="marca_modelo" value={dados.marca_modelo} onChange={(e) => setDados({ ...dados, marca_modelo: e.target.value })} placeholder="Ex: Mercedes-Benz Sprinter 416" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="valor_estimado_bem">Valor Estimado do Bem (R$)</Label>
                  <Input id="valor_estimado_bem" type="number" step="0.01" value={dados.valor_estimado_bem} onChange={(e) => setDados({ ...dados, valor_estimado_bem: parseFloat(e.target.value) || 0 })} placeholder="0,00" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="quantidade_veiculos">Quantidade de Veículos</Label>
                  <Input id="quantidade_veiculos" type="number" min="1" value={dados.quantidade_veiculos} onChange={(e) => setDados({ ...dados, quantidade_veiculos: parseInt(e.target.value) || 1 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="finalidade">Finalidade da Aquisição</Label>
                  <Select value={dados.finalidade || ''} onValueChange={(value) => setDados({ ...dados, finalidade: value as FinalidadeAquisicao | null })}>
                    <SelectItem value="">Selecione...</SelectItem>
                    <SelectItem value="uso_proprio">Uso Próprio</SelectItem>
                    <SelectItem value="aplicativo">Aplicativo</SelectItem>
                    <SelectItem value="locacao">Locação</SelectItem>
                    <SelectItem value="transporte_executivo">Transporte Executivo</SelectItem>
                    <SelectItem value="van">Van</SelectItem>
                    <SelectItem value="frota_empresarial">Frota Empresarial</SelectItem>
                    <SelectItem value="outro">Outro</SelectItem>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="modelo_negocio">Modelo de Negócio</Label>
                  <Select value={dados.modelo_negocio || ''} onValueChange={(value) => setDados({ ...dados, modelo_negocio: value as ModeloNegocio | null })}>
                    <SelectItem value="">Selecione...</SelectItem>
                    <SelectItem value="veiculos_aplicativo">Veículos para Aplicativo</SelectItem>
                    <SelectItem value="locacao_carros">Locação de Carros</SelectItem>
                    <SelectItem value="vans_passageiros">Vans de Passageiros</SelectItem>
                    <SelectItem value="transporte_executivo">Transporte Executivo</SelectItem>
                    <SelectItem value="frota_empresarial">Frota Empresarial</SelectItem>
                    <SelectItem value="utilitarios">Utilitários</SelectItem>
                    <SelectItem value="entregas_servicos">Entregas e Serviços</SelectItem>
                    <SelectItem value="outro">Outro</SelectItem>
                  </Select>
                </div>
                <div className="md:col-span-2 space-y-2">
                  <Label htmlFor="observacoes">Observações</Label>
                  <Textarea id="observacoes" value={dados.observacoes} onChange={(e) => setDados({ ...dados, observacoes: e.target.value })} rows={3} placeholder="Observações adicionais..." />
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={handleNovaSimulacao} disabled={salvando}>
              Nova
            </Button>
            {simulacaoId && (
              <Button variant="destructive" onClick={handleExcluir} disabled={salvando}>
                <Trash2 className="h-4 w-4 mr-2" />
                Excluir
              </Button>
            )}
            <Button onClick={() => handleSalvar('financiamento')} disabled={salvando || !dados.nome_simulacao}>
              {salvando ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : 'Salvar e continuar'}
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="financiamento" className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Cenário A - Financiamento</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="valor_unitario">Valor Unitário (R$)</Label>
                  <Input id="valor_unitario" type="number" step="0.01" value={financiamento.valor_unitario} onChange={(e) => setFinanciamento({ ...financiamento, valor_unitario: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="quantidade">Quantidade</Label>
                  <Input id="quantidade" type="number" min="1" value={financiamento.quantidade} onChange={(e) => setFinanciamento({ ...financiamento, quantidade: parseInt(e.target.value) || 1 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="entrada_unitaria">Entrada Unitária (R$)</Label>
                  <Input id="entrada_unitaria" type="number" step="0.01" value={financiamento.entrada_unitaria} onChange={(e) => setFinanciamento({ ...financiamento, entrada_unitaria: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="taxa_juros_mensal">Taxa de Juros Mensal (% a.m.)</Label>
                  <Input id="taxa_juros_mensal" type="number" step="0.01" value={financiamento.taxa_juros_mensal ?? ''} onChange={(e) => setFinanciamento({ ...financiamento, taxa_juros_mensal: e.target.value ? parseFloat(e.target.value) : null })} placeholder="Ex: 1.5" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cet_anual">CET Anual (%)</Label>
                  <Input id="cet_anual" type="number" step="0.01" value={financiamento.cet_anual ?? ''} onChange={(e) => setFinanciamento({ ...financiamento, cet_anual: e.target.value ? parseFloat(e.target.value) : null })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cet_mensal">CET Mensal (%)</Label>
                  <Input id="cet_mensal" type="number" step="0.01" value={financiamento.cet_mensal ?? ''} onChange={(e) => setFinanciamento({ ...financiamento, cet_mensal: e.target.value ? parseFloat(e.target.value) : null })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="prazo_meses">Prazo (meses)</Label>
                  <Input id="prazo_meses" type="number" min="1" value={financiamento.prazo_meses} onChange={(e) => setFinanciamento({ ...financiamento, prazo_meses: parseInt(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="parcela_informada">Parcela Informada (R$)</Label>
                  <Input id="parcela_informada" type="number" step="0.01" value={financiamento.parcela_informada ?? ''} onChange={(e) => setFinanciamento({ ...financiamento, parcela_informada: e.target.value ? parseFloat(e.target.value) : null })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tarifas_seguro_encargos">Tarifas, Seguro e Encargos (R$)</Label>
                  <Input id="tarifas_seguro_encargos" type="number" step="0.01" value={financiamento.tarifas_seguro_encargos} onChange={(e) => setFinanciamento({ ...financiamento, tarifas_seguro_encargos: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fonte_dados">Fonte dos Dados</Label>
                  <Select value={financiamento.fonte_dados || ''} onValueChange={(value) => setFinanciamento({ ...financiamento, fonte_dados: value as FonteDadosFinanciamento | null })}>
                    <SelectItem value="">Selecione...</SelectItem>
                    <SelectItem value="proposta_real">Proposta Real</SelectItem>
                    <SelectItem value="estimativa_sistema">Estimativa do Sistema</SelectItem>
                  </Select>
                </div>
              </div>

              <div className="p-4 bg-muted/50 rounded-lg space-y-2">
                <h4 className="font-medium">Cálculos Automáticos</h4>
                <div className="grid gap-2 md:grid-cols-4 text-sm">
                  <div><span className="text-muted-foreground">Valor Total dos Bens:</span> {formatCurrency(financiamento.valor_unitario * financiamento.quantidade)}</div>
                  <div><span className="text-muted-foreground">Entrada Total:</span> {formatCurrency(financiamento.entrada_unitaria * financiamento.quantidade)}</div>
                  <div><span className="text-muted-foreground">Valor Financiado:</span> {formatCurrency((financiamento.valor_unitario - financiamento.entrada_unitaria) * financiamento.quantidade)}</div>
                  <div>
                    <span className="text-muted-foreground">Parcela Estimada (Price):</span>{' '}
                    {financiamento.taxa_juros_mensal && financiamento.prazo_meses > 0
                      ? formatCurrency(calculatePricePayment((financiamento.valor_unitario - financiamento.entrada_unitaria) * financiamento.quantidade, financiamento.taxa_juros_mensal, financiamento.prazo_meses))
                      : '—'}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setAbaAtiva('dados')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
            <Button onClick={() => handleSalvar('consorcio')} disabled={salvando}>
              {salvando ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : 'Salvar e continuar'}
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="consorcio" className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Cenário B - Consórcio</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="valor_carta_credito">Valor da Carta de Crédito (R$)</Label>
                  <Input id="valor_carta_credito" type="number" step="0.01" value={consorcio.valor_carta_credito} onChange={(e) => setConsorcio({ ...consorcio, valor_carta_credito: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="quantidade_cartas">Quantidade de Cartas</Label>
                  <Input id="quantidade_cartas" type="number" min="1" value={consorcio.quantidade_cartas} onChange={(e) => setConsorcio({ ...consorcio, quantidade_cartas: parseInt(e.target.value) || 1 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="prazo_grupo">Prazo do Grupo (meses)</Label>
                  <Input id="prazo_grupo" type="number" min="1" value={consorcio.prazo_grupo} onChange={(e) => setConsorcio({ ...consorcio, prazo_grupo: parseInt(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="taxa_administracao_total">Taxa de Administração Total (R$)</Label>
                  <Input id="taxa_administracao_total" type="number" step="0.01" value={consorcio.taxa_administracao_total} onChange={(e) => setConsorcio({ ...consorcio, taxa_administracao_total: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fundo_reserva">Fundo de Reserva (R$)</Label>
                  <Input id="fundo_reserva" type="number" step="0.01" value={consorcio.fundo_reserva} onChange={(e) => setConsorcio({ ...consorcio, fundo_reserva: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="seguro">Seguro (R$)</Label>
                  <Input id="seguro" type="number" step="0.01" value={consorcio.seguro} onChange={(e) => setConsorcio({ ...consorcio, seguro: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="outros_encargos_contratuais">Outros Encargos Contratuais (R$)</Label>
                  <Input id="outros_encargos_contratuais" type="number" step="0.01" value={consorcio.outros_encargos_contratuais} onChange={(e) => setConsorcio({ ...consorcio, outros_encargos_contratuais: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="parcela_informada">Parcela Informada (R$)</Label>
                  <Input id="parcela_informada" type="number" step="0.01" value={consorcio.parcela_informada ?? ''} onChange={(e) => setConsorcio({ ...consorcio, parcela_informada: e.target.value ? parseFloat(e.target.value) : null })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="indice_reajuste">Índice de Reajuste</Label>
                  <Input id="indice_reajuste" value={consorcio.indice_reajuste} onChange={(e) => setConsorcio({ ...consorcio, indice_reajuste: e.target.value })} placeholder="Ex: IPCA, IGPM" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="recursos_lance">Recursos para Lance (R$)</Label>
                  <Input id="recursos_lance" type="number" step="0.01" value={consorcio.recursos_lance} onChange={(e) => setConsorcio({ ...consorcio, recursos_lance: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lance_proprio_ou_embutido">Lance Próprio ou Embutido</Label>
                  <Select value={consorcio.lance_proprio_ou_embutido || ''} onValueChange={(value) => setConsorcio({ ...consorcio, lance_proprio_ou_embutido: value as LanceTipo | null })}>
                    <SelectItem value="">Selecione...</SelectItem>
                    <SelectItem value="proprio">Próprio</SelectItem>
                    <SelectItem value="embutido">Embutido</SelectItem>
                    <SelectItem value="nao_se_aplica">Não se Aplica</SelectItem>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="situacao_contemplacao">Situação de Contemplação</Label>
                  <Select value={consorcio.situacao_contemplacao || ''} onValueChange={(value) => setConsorcio({ ...consorcio, situacao_contemplacao: value as SituacaoContemplacao | null })}>
                    <SelectItem value="">Selecione...</SelectItem>
                    <SelectItem value="nao_contemplado">Não Contemplado</SelectItem>
                    <SelectItem value="contemplado_sorteio">Contemplado por Sorteio</SelectItem>
                    <SelectItem value="contemplado_lance">Contemplado por Lance</SelectItem>
                    <SelectItem value="aguardando_documentacao">Aguardando Documentação</SelectItem>
                  </Select>
                </div>
                <div className="md:col-span-3 space-y-2">
                  <Label htmlFor="observacoes_grupo">Observações do Grupo</Label>
                  <Textarea id="observacoes_grupo" value={consorcio.observacoes_grupo} onChange={(e) => setConsorcio({ ...consorcio, observacoes_grupo: e.target.value })} rows={2} placeholder="Observações sobre o grupo de consórcio..." />
                </div>
              </div>

              <div className="p-4 bg-muted/50 rounded-lg space-y-2">
                <h4 className="font-medium">Cálculos Automáticos</h4>
                <div className="grid gap-2 md:grid-cols-4 text-sm">
                  <div><span className="text-muted-foreground">Valor Total do Crédito:</span> {formatCurrency(consorcio.valor_carta_credito * consorcio.quantidade_cartas)}</div>
                  <div><span className="text-muted-foreground">Encargos Contratuais Totais:</span> {formatCurrency(consorcio.taxa_administracao_total + consorcio.fundo_reserva + consorcio.seguro + consorcio.outros_encargos_contratuais)}</div>
                  <div><span className="text-muted-foreground">Total Estimado de Pagamentos:</span> {consorcio.parcela_informada ? formatCurrency(consorcio.parcela_informada * consorcio.prazo_grupo + consorcio.taxa_administracao_total + consorcio.fundo_reserva + consorcio.seguro + consorcio.outros_encargos_contratuais) : '—'}</div>
                  <div><span className="text-muted-foreground">Recursos Próprios Necessários:</span> {formatCurrency(consorcio.recursos_lance)}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setAbaAtiva('financiamento')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
            <Button onClick={() => handleSalvar('viabilidade')} disabled={salvando}>
              {salvando ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : 'Salvar e continuar'}
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="viabilidade" className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Viabilidade da Frota</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="quantidade_veiculos">Quantidade de Veículos</Label>
                  <Input id="quantidade_veiculos" type="number" min="1" value={viabilidade.quantidade_veiculos} onChange={(e) => setViabilidade({ ...viabilidade, quantidade_veiculos: parseInt(e.target.value) || 1 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="valor_unitario">Valor Unitário (R$)</Label>
                  <Input id="valor_unitario" type="number" step="0.01" value={viabilidade.valor_unitario} onChange={(e) => setViabilidade({ ...viabilidade, valor_unitario: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="receita_mensal_estimada_por_veiculo">Receita Mensal Estimada por Veículo (R$)</Label>
                  <Input id="receita_mensal_estimada_por_veiculo" type="number" step="0.01" value={viabilidade.receita_mensal_estimada_por_veiculo} onChange={(e) => setViabilidade({ ...viabilidade, receita_mensal_estimada_por_veiculo: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dias_operacao_mes">Dias de Operação no Mês</Label>
                  <Input id="dias_operacao_mes" type="number" min="1" max="31" value={viabilidade.dias_operacao_mes} onChange={(e) => setViabilidade({ ...viabilidade, dias_operacao_mes: parseInt(e.target.value) || 22 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="taxa_ocupacao_estimada">Taxa de Ocupação Estimada (%)</Label>
                  <Input id="taxa_ocupacao_estimada" type="number" step="0.01" min="0" max="100" value={viabilidade.taxa_ocupacao_estimada} onChange={(e) => setViabilidade({ ...viabilidade, taxa_ocupacao_estimada: parseFloat(e.target.value) || 100 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="manutencao_mensal">Manutenção Mensal (R$)</Label>
                  <Input id="manutencao_mensal" type="number" step="0.01" value={viabilidade.manutencao_mensal} onChange={(e) => setViabilidade({ ...viabilidade, manutencao_mensal: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="seguro">Seguro (R$)</Label>
                  <Input id="seguro" type="number" step="0.01" value={viabilidade.seguro} onChange={(e) => setViabilidade({ ...viabilidade, seguro: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ipva_licenciamento">IPVA / Licenciamento (R$)</Label>
                  <Input id="ipva_licenciamento" type="number" step="0.01" value={viabilidade.ipva_licenciamento} onChange={(e) => setViabilidade({ ...viabilidade, ipva_licenciamento: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rastreamento">Rastreamento (R$)</Label>
                  <Input id="rastreamento" type="number" step="0.01" value={viabilidade.rastreamento} onChange={(e) => setViabilidade({ ...viabilidade, rastreamento: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="limpeza">Limpeza (R$)</Label>
                  <Input id="limpeza" type="number" step="0.01" value={viabilidade.limpeza} onChange={(e) => setViabilidade({ ...viabilidade, limpeza: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gestao_operacional">Gestão Operacional (R$)</Label>
                  <Input id="gestao_operacional" type="number" step="0.01" value={viabilidade.gestao_operacional} onChange={(e) => setViabilidade({ ...viabilidade, gestao_operacional: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="outros_custos">Outros Custos (R$)</Label>
                  <Input id="outros_custos" type="number" step="0.01" value={viabilidade.outros_custos} onChange={(e) => setViabilidade({ ...viabilidade, outros_custos: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="valor_parcela_ou_custo_aquisicao">Valor da Parcela ou Custo de Aquisição (R$)</Label>
                  <Input id="valor_parcela_ou_custo_aquisicao" type="number" step="0.01" value={viabilidade.valor_parcela_ou_custo_aquisicao} onChange={(e) => setViabilidade({ ...viabilidade, valor_parcela_ou_custo_aquisicao: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>

              <div className="p-4 bg-muted/50 rounded-lg space-y-4">
                <h4 className="font-medium">Cenários de Viabilidade</h4>
                <div className="grid gap-4 md:grid-cols-3">
                  {(['conservador', 'intermediario', 'otimista'] as const).map((key) => {
                    const c = cenarios[key];
                    return (
                      <div key={key} className="p-3 border rounded-lg">
                        <h5 className="font-medium capitalize mb-2">{key}</h5>
                        <div className="text-sm space-y-1">
                          <div>Receita Bruta: {formatCurrency(c.receita_bruta)}</div>
                          <div>Custos Operacionais: {formatCurrency(c.custos_operacionais)}</div>
                          <div>Resultado Antes Aquisição: {formatCurrency(c.resultado_antes_aquisicao)}</div>
                          <div>Resultado Após Parcelas: {formatCurrency(c.resultado_apos_parcelas)}</div>
                          <div>Margem: {formatPercent(c.margem)}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setAbaAtiva('consorcio')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
            <Button onClick={() => handleSalvar('comparativo')} disabled={salvando}>
              {salvando ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : 'Salvar e continuar'}
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="comparativo" className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Comparativo Lado a Lado</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2"></th>
                      <th className="text-left p-2 font-medium">Financiamento</th>
                      <th className="text-left p-2 font-medium">Consórcio</th>
                      <th className="text-left p-2 font-medium">Diferença</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b"><td className="p-2 font-medium">Valor do Bem / Crédito Total</td><td className="p-2">{formatCurrency(comparativo.valor_bem.financiamento)}</td><td className="p-2">{formatCurrency(comparativo.valor_bem.consorcio)}</td><td className="p-2">{formatCurrency(comparativo.valor_bem.financiamento - comparativo.valor_bem.consorcio)}</td></tr>
                    <tr className="border-b"><td className="p-2 font-medium">Entrada / Lance</td><td className="p-2">{formatCurrency(comparativo.capital_inicial.financiamento)}</td><td className="p-2">{formatCurrency(comparativo.capital_inicial.consorcio)}</td><td className="p-2">{formatCurrency(comparativo.capital_inicial.financiamento - comparativo.capital_inicial.consorcio)}</td></tr>
                    <tr className="border-b"><td className="p-2 font-medium">Valor Financiado</td><td className="p-2">{formatCurrency(financiamento.valor_unitario * financiamento.quantidade - financiamento.entrada_unitaria * financiamento.quantidade)}</td><td className="p-2">—</td><td className="p-2">—</td></tr>
                    <tr className="border-b"><td className="p-2 font-medium">Taxa Juros Mensal</td><td className="p-2">{formatPercent(financiamento.taxa_juros_mensal)}</td><td className="p-2">—</td><td className="p-2">—</td></tr>
                    <tr className="border-b"><td className="p-2 font-medium">CET Anual</td><td className="p-2">{formatPercent(financiamento.cet_anual)}</td><td className="p-2">—</td><td className="p-2">—</td></tr>
                    <tr className="border-b"><td className="p-2 font-medium">Prazo (meses)</td><td className="p-2">{comparativo.prazo_contratual.financiamento}</td><td className="p-2">{comparativo.prazo_contratual.consorcio}</td><td className="p-2">—</td></tr>
                    <tr className="border-b"><td className="p-2 font-medium">Parcela Mensal</td><td className="p-2">{formatCurrency(comparativo.parcela_mensal.financiamento)}</td><td className="p-2">{formatCurrency(comparativo.parcela_mensal.consorcio)}</td><td className="p-2">{formatCurrency(comparativo.parcela_mensal.financiamento - comparativo.parcela_mensal.consorcio)}</td></tr>
                    <tr className="border-b"><td className="p-2 font-medium">Total Parcelas</td><td className="p-2">{formatCurrency(comparativo.parcela_mensal.financiamento * comparativo.prazo_contratual.financiamento)}</td><td className="p-2">{formatCurrency(comparativo.parcela_mensal.consorcio * comparativo.prazo_contratual.consorcio)}</td><td className="p-2">{formatCurrency((comparativo.parcela_mensal.financiamento * comparativo.prazo_contratual.financiamento) - (comparativo.parcela_mensal.consorcio * comparativo.prazo_contratual.consorcio))}</td></tr>
                    <tr className="border-b"><td className="p-2 font-medium">Tarifas/Encargos</td><td className="p-2">{formatCurrency(comparativo.encargos.financiamento)}</td><td className="p-2">{formatCurrency(comparativo.encargos.consorcio)}</td><td className="p-2">{formatCurrency(comparativo.encargos.financiamento - comparativo.encargos.consorcio)}</td></tr>
                    <tr className="border-b"><td className="p-2 font-medium"><strong>Total Desembolsado</strong></td><td className="p-2 font-medium">{formatCurrency(comparativo.custo_total_estimado.financiamento)}</td><td className="p-2 font-medium">{formatCurrency(comparativo.custo_total_estimado.consorcio)}</td><td className="p-2 font-medium">{formatCurrency(comparativo.custo_total_estimado.financiamento - comparativo.custo_total_estimado.consorcio)}</td></tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setAbaAtiva('viabilidade')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
            <Button onClick={() => handleSalvar('relatorio')} disabled={salvando}>
              {salvando ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : 'Salvar e continuar'}
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="relatorio" className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Relatório da Simulação</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <h4 className="font-medium mb-2">Dados Gerais</h4>
                  <dl className="space-y-1 text-sm">
                    <div className="grid grid-cols-2 gap-2"><dt className="text-muted-foreground">Nome:</dt><dd>{dados.nome_simulacao || '—'}</dd></div>
                    <div className="grid grid-cols-2 gap-2"><dt className="text-muted-foreground">Cliente:</dt><dd>{dados.lead_ou_cliente || '—'}</dd></div>
                    <div className="grid grid-cols-2 gap-2"><dt className="text-muted-foreground">Telefone:</dt><dd>{dados.telefone || '—'}</dd></div>
                    <div className="grid grid-cols-2 gap-2"><dt className="text-muted-foreground">Objetivo:</dt><dd>{dados.objetivo_aquisicao || '—'}</dd></div>
                    <div className="grid grid-cols-2 gap-2"><dt className="text-muted-foreground">Veículo:</dt><dd>{dados.tipo_veiculo || '—'} - {dados.marca_modelo || '—'}</dd></div>
                    <div className="grid grid-cols-2 gap-2"><dt className="text-muted-foreground">Valor Estimado:</dt><dd>{formatCurrency(dados.valor_estimado_bem)}</dd></div>
                    <div className="grid grid-cols-2 gap-2"><dt className="text-muted-foreground">Quantidade:</dt><dd>{dados.quantidade_veiculos}</dd></div>
                    <div className="grid grid-cols-2 gap-2"><dt className="text-muted-foreground">Finalidade:</dt><dd>{dados.finalidade ? FINALIDADE_AQUISICAO_LABEL[dados.finalidade] : '—'}</dd></div>
                    <div className="grid grid-cols-2 gap-2"><dt className="text-muted-foreground">Modelo Negócio:</dt><dd>{dados.modelo_negocio ? MODELO_NEGOCIO_LABEL[dados.modelo_negocio] : '—'}</dd></div>
                  </dl>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Resumo Financeiro</h4>
                  <dl className="space-y-1 text-sm">
                    <div className="grid grid-cols-2 gap-2"><dt className="text-muted-foreground">Total Financiamento:</dt><dd>{formatCurrency(comparativo.custo_total_estimado.financiamento)}</dd></div>
                    <div className="grid grid-cols-2 gap-2"><dt className="text-muted-foreground">Total Consórcio:</dt><dd>{formatCurrency(comparativo.custo_total_estimado.consorcio)}</dd></div>
                    <div className="grid grid-cols-2 gap-2"><dt className="text-muted-foreground">Diferença (Fin - Cons):</dt><dd className={comparativo.custo_total_estimado.financiamento - comparativo.custo_total_estimado.consorcio < 0 ? 'text-green-600' : 'text-red-600'}>
                      {formatCurrency(comparativo.custo_total_estimado.financiamento - comparativo.custo_total_estimado.consorcio)}
                    </dd></div>
                    <div className="grid grid-cols-2 gap-2"><dt className="text-muted-foreground">Melhor Opção:</dt><dd className="font-medium">
                      {comparativo.custo_total_estimado.financiamento - comparativo.custo_total_estimado.consorcio < 0 ? 'Financiamento' : 'Consórcio'}
                    </dd></div>
                  </dl>
                </div>
                <div className="md:col-span-2">
                  <h4 className="font-medium mb-2">Viabilidade - Cenário Intermediário</h4>
                  <dl className="space-y-1 text-sm">
                    <div className="grid grid-cols-4 gap-2"><dt className="text-muted-foreground">Receita Bruta:</dt><dd className="col-span-3">{formatCurrency(cenarios.intermediario.receita_bruta)}</dd></div>
                    <div className="grid grid-cols-4 gap-2"><dt className="text-muted-foreground">Custos Operacionais:</dt><dd className="col-span-3">{formatCurrency(cenarios.intermediario.custos_operacionais)}</dd></div>
                    <div className="grid grid-cols-4 gap-2"><dt className="text-muted-foreground">Resultado Antes Aquisição:</dt><dd className="col-span-3">{formatCurrency(cenarios.intermediario.resultado_antes_aquisicao)}</dd></div>
                    <div className="grid grid-cols-4 gap-2"><dt className="text-muted-foreground">Resultado Após Parcelas:</dt><dd className="col-span-3">{formatCurrency(cenarios.intermediario.resultado_apos_parcelas)}</dd></div>
                    <div className="grid grid-cols-4 gap-2"><dt className="text-muted-foreground">Margem Operacional:</dt><dd className="col-span-3">{formatPercent(cenarios.intermediario.margem)}</dd></div>
                    <div className="grid grid-cols-4 gap-2"><dt className="text-muted-foreground">Ponto Equilíbrio:</dt><dd className="col-span-3">{cenarios.intermediario.custos_operacionais > 0 ? (cenarios.intermediario.receita_bruta / cenarios.intermediario.custos_operacionais).toFixed(2) : '—'}</dd></div>
                  </dl>
                </div>
                <div className="md:col-span-2">
                  <h4 className="font-medium mb-2">Observações</h4>
                  <p className="text-sm text-muted-foreground">{dados.observacoes || 'Sem observações.'}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAbaAtiva('comparativo')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
            <Button onClick={() => handleSalvar()} disabled={salvando}>
              {salvando ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : 'Salvar Simulação'}
              <FileText className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </TabsContent>
      </Tabs>

      {simulacoes.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Simulações Salvas</CardTitle></CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2">Nome</th>
                    <th className="text-left p-2">Cliente</th>
                    <th className="text-left p-2">Valor</th>
                    <th className="text-left p-2">Qtd</th>
                    <th className="text-left p-2">Atualizado</th>
                    <th className="text-left p-2">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {simulacoes.map((s) => (
                    <tr key={s.id} className="border-b hover:bg-muted/50">
                      <td className="p-2 font-medium">{s.nome_simulacao}</td>
                      <td className="p-2">{s.lead_ou_cliente || '—'}</td>
                      <td className="p-2">{formatCurrency(s.valor_estimado_bem)}</td>
                      <td className="p-2">{s.quantidade_veiculos}</td>
                      <td className="p-2">{formatDateTimeBR(s.atualizado_em)}</td>
                      <td className="p-2">
                        <Button variant="ghost" size="icon" onClick={() => router.push(`/credito-investimento/simulador?edit=${s.id}`)} title="Editar">
                          <Calculator className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}