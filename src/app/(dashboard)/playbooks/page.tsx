"use client";

import * as React from "react";
import { Loader2, FileText, Search, Filter, ChevronDown, ChevronUp, FolderOpen, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { toast } from "@/components/ui/toast";
import { getPlaybooks, getPlaybookMensagensByPlaybook, type PlaybookAtendimento, type PlaybookMensagem } from "@/repositories/client/credito-investimento/credito-investimento.repository";
import { CREDITO_ETAPAS, CREDITO_ETAPA_LABEL, PLAYBOOK_CATEGORIA_LABEL } from "@/lib/credito-investimento/types";
import type { MsgWhatsappTipo, PlaybookSegmento, PlaybookCategoria } from "@/lib/credito-investimento/types";

const SEGMENTOS: { value: PlaybookSegmento; label: string }[] = [
  { value: "motors", label: "Motors" },
  { value: "imoveis", label: "Imóveis" },
  { value: "servicos", label: "Serviços" },
  { value: "outros_bens_moveis", label: "Outros Bens Móveis" },
  { value: "contemplacao", label: "Contemplação" },
];

const TIPOS_MENSAGEM: { value: MsgWhatsappTipo; label: string }[] = [
  { value: "abertura", label: "Abertura" },
  { value: "quebra_padrao", label: "Quebra Padrão" },
  { value: "interesse", label: "Interesse" },
  { value: "qualificacao", label: "Qualificação" },
  { value: "educacao_financeira", label: "Educação Financeira" },
  { value: "apresentacao_credito", label: "Apresentação Crédito" },
  { value: "convite_reuniao", label: "Convite Reunião" },
  { value: "confirmacao_reuniao", label: "Confirmação Reunião" },
  { value: "trata_objecoes", label: "Trata Objeções" },
  { value: "envio_proposta", label: "Envio Proposta" },
  { value: "fechamento", label: "Fechamento" },
  { value: "reativacao", label: "Reativação" },
];

const CATEGORIAS: { value: PlaybookCategoria; label: string }[] = [
  { value: "orientacoes_comerciais", label: "Orientações Comerciais" },
  { value: "perguntas_estrategicas", label: "Perguntas Estratégicas" },
  { value: "mensagens_prontas", label: "Mensagens Prontas" },
  { value: "argumentos_venda", label: "Argumentos de Venda" },
  { value: "tratamento_objecoes", label: "Tratamento de Objeções" },
  { value: "acoes_recomendadas", label: "Ações Recomendadas" },
];

type PlaybookComMensagens = PlaybookAtendimento & {
  mensagens: PlaybookMensagem[];
};

export default function PlaybooksPage() {
  const [playbooks, setPlaybooks] = React.useState<PlaybookComMensagens[]>([]);
  const [carregando, setCarregando] = React.useState(true);
  const [busca, setBusca] = React.useState("");
  const [segmentoFiltro, setSegmentoFiltro] = React.useState<PlaybookSegmento | "todas">("todas");
  const [etapaFiltro, setEtapaFiltro] = React.useState<string>("todas");
  const [tipoFiltro, setTipoFiltro] = React.useState<MsgWhatsappTipo | "todos">("todos");
  const [categoriaFiltro, setCategoriaFiltro] = React.useState<PlaybookCategoria | "todas">("todas");
  const [expandedPlaybooks, setExpandedPlaybooks] = React.useState<Set<string>>(new Set());

  const carregar = React.useCallback(async () => {
    try {
      const pbs = await getPlaybooks();
      const playbooksComMensagens = await Promise.all(
        pbs.map(async (pb) => {
          const mensagens = await getPlaybookMensagensByPlaybook(pb.id);
          return { ...pb, mensagens };
        })
      );
      setPlaybooks(playbooksComMensagens);
    } catch {
      toast.error("Não foi possível carregar os playbooks.");
    } finally {
      setCarregando(false);
    }
  }, []);

  React.useEffect(() => {
    setCarregando(true);
    void carregar();
  }, [carregar]);

  const playbooksFiltrados = React.useMemo(() => {
    return playbooks
      .filter((pb) => {
        if (segmentoFiltro !== "todas" && pb.segmento !== segmentoFiltro) return false;
        return true;
      })
      .map((pb) => {
        const mensagensFiltradas = pb.mensagens.filter((m) => {
          const matchBusca = !busca ||
            m.titulo.toLowerCase().includes(busca.toLowerCase()) ||
            m.conteudo.toLowerCase().includes(busca.toLowerCase());
          const matchEtapa = etapaFiltro === "todas" || m.etapa === etapaFiltro;
          const matchTipo = tipoFiltro === "todos" || m.tipo === tipoFiltro;
          const matchCategoria = categoriaFiltro === "todas" || m.categoria === categoriaFiltro;
          return matchBusca && matchEtapa && matchTipo && matchCategoria;
        });
        return { ...pb, mensagens: mensagensFiltradas };
      })
      .filter((pb) => pb.mensagens.length > 0);
  }, [playbooks, busca, segmentoFiltro, etapaFiltro, tipoFiltro]);

  const toggleExpand = (playbookId: string) => {
    setExpandedPlaybooks((prev) => {
      const next = new Set(prev);
      if (next.has(playbookId)) next.delete(playbookId);
      else next.add(playbookId);
      return next;
    });
  };

  const expandAll = () => {
    setExpandedPlaybooks(new Set(playbooksFiltrados.map((p) => p.id)));
  };

  const collapseAll = () => {
    setExpandedPlaybooks(new Set());
  };

  if (carregando) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Playbooks</h1>
          <p className="text-sm text-muted-foreground">
            Scripts e roteiros de atendimento organizados por segmento comercial
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={expandAll}>
            <ChevronDown className="mr-2 h-4 w-4" /> Expandir Todos
          </Button>
          <Button variant="outline" size="sm" onClick={collapseAll}>
            <ChevronUp className="mr-2 h-4 w-4" /> Recolher Todos
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <div className="relative flex-1 min-w-[250px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por título ou conteúdo da mensagem..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="space-y-1 min-w-[180px]">
              <Label htmlFor="segmento-filtro" className="text-xs text-muted-foreground">Segmento</Label>
              <select
                id="segmento-filtro"
                value={segmentoFiltro}
                onChange={(e) => setSegmentoFiltro(e.target.value as PlaybookSegmento | "todas")}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="todas">Todos os segmentos</option>
                {SEGMENTOS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1 min-w-[180px]">
              <Label htmlFor="etapa-filtro" className="text-xs text-muted-foreground">Etapa</Label>
              <select
                id="etapa-filtro"
                value={etapaFiltro}
                onChange={(e) => setEtapaFiltro(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="todas">Todas as etapas</option>
                {CREDITO_ETAPAS.map((e) => (
                  <option key={e} value={e}>{CREDITO_ETAPA_LABEL[e] || e}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1 min-w-[180px]">
              <Label htmlFor="tipo-filtro" className="text-xs text-muted-foreground">Tipo de Mensagem</Label>
              <select
                id="tipo-filtro"
                value={tipoFiltro}
                onChange={(e) => setTipoFiltro(e.target.value as MsgWhatsappTipo | "todos")}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="todos">Todos os tipos</option>
                {TIPOS_MENSAGEM.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1 min-w-[180px]">
              <Label htmlFor="categoria-filtro" className="text-xs text-muted-foreground">Categoria</Label>
              <select
                id="categoria-filtro"
                value={categoriaFiltro}
                onChange={(e) => setCategoriaFiltro(e.target.value as PlaybookCategoria | "todas")}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="todas">Todas as categorias</option>
                {CATEGORIAS.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {playbooksFiltrados.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-medium">Nenhum playbook encontrado</h3>
            <p className="text-sm text-muted-foreground">
              {busca || segmentoFiltro !== "todas" || etapaFiltro !== "todas" || tipoFiltro !== "todos"
                ? "Tente ajustar os filtros de busca."
                : "Nenhum playbook cadastrado ou mensagens disponíveis para os filtros selecionados."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {SEGMENTOS.map((segmento) => {
            const playbooksDoSegmento = playbooksFiltrados.filter((p) => p.segmento === segmento.value);
            if (playbooksDoSegmento.length === 0) return null;

            return (
              <div key={segmento.value} className="space-y-3">
                <div className="flex items-center gap-2 px-2 py-1">
                  <Badge variant="outline" className="text-sm">
                    {segmento.label}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    ({playbooksDoSegmento.length} playbook{playbooksDoSegmento.length !== 1 ? "s" : ""})
                  </span>
                </div>
                <div className="space-y-2">
                  {playbooksDoSegmento.map((playbook) => {
                    const isExpanded = expandedPlaybooks.has(playbook.id);
                    return (
                      <Card key={playbook.id} className="overflow-hidden">
                        <CardHeader className="py-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => toggleExpand(playbook.id)}
                                aria-expanded={isExpanded}
                                aria-controls={`playbook-content-${playbook.id}`}
                              >
                                {isExpanded ? (
                                  <ChevronUp className="h-5 w-5" />
                                ) : (
                                  <ChevronDown className="h-5 w-5" />
                                )}
                              </Button>
                              <div className="flex items-center gap-2">
                                <FolderOpen className="h-5 w-5 text-muted-foreground" />
                                <div>
                                  <p className="font-medium truncate">{playbook.nome}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {playbook.mensagens.length} mensagem{playbook.mensagens.length !== 1 ? "ns" : ""}
                                    {playbook.ativo ? " • Ativo" : " • Inativo"}
                                  </p>
                                </div>
                              </div>
                            </div>
                            <Badge variant={playbook.ativo ? "default" : "destructive"} className="text-xs">
                              {playbook.ativo ? "Ativo" : "Inativo"}
                            </Badge>
                          </div>
                        </CardHeader>
                        <Collapsible open={isExpanded} onOpenChange={() => toggleExpand(playbook.id)}>
                          <CollapsibleContent className="pb-4 px-6">
                            <div className="space-y-3 border-t pt-4">
                              {playbook.mensagens.length === 0 ? (
                                <p className="text-sm text-muted-foreground text-center py-4">
                                  Nenhuma mensagem corresponde aos filtros atuais.
                                </p>
                              ) : (
                                <>
                                  {CATEGORIAS.map((categoria) => {
                                    const mensagensDaCategoria = playbook.mensagens
                                      .filter((m) => m.categoria === categoria.value)
                                      .sort((a, b) => a.ordem - b.ordem);
                                    if (mensagensDaCategoria.length === 0) return null;
                                    return (
                                      <div key={categoria.value} className="space-y-2">
                                        <div className="flex items-center gap-2 px-2 py-1">
                                          <Badge variant="outline" className="text-sm">
                                            {categoria.label}
                                          </Badge>
                                          <span className="text-xs text-muted-foreground">
                                            ({mensagensDaCategoria.length})
                                          </span>
                                        </div>
                                        <div className="space-y-2 ml-4">
                                          {mensagensDaCategoria.map((mensagem) => (
                                            <div
                                              key={mensagem.id}
                                              className="p-4 border rounded-lg bg-card hover:bg-accent/30 transition-colors"
                                            >
                                              <div className="flex items-start gap-3">
                                                <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                                                  <MessageSquare className="h-5 w-5 text-primary" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                  <div className="flex items-center gap-2 flex-wrap mb-2">
                                                    <Badge variant="outline" className="text-xs">
                                                      {CREDITO_ETAPA_LABEL[mensagem.etapa] || mensagem.etapa}
                                                    </Badge>
                                                    <Badge variant="secondary" className="text-xs">
                                                      {TIPOS_MENSAGEM.find((t) => t.value === mensagem.tipo)?.label || mensagem.tipo}
                                                    </Badge>
                                                    <Badge variant={mensagem.ativo ? "default" : "destructive"} className="text-xs">
                                                      {mensagem.ativo ? "Ativo" : "Inativo"}
                                                    </Badge>
                                                    <span className="text-xs text-muted-foreground">Ordem: {mensagem.ordem}</span>
                                                  </div>
                                                  <h4 className="font-medium text-base mb-1">{mensagem.titulo}</h4>
                                                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">{mensagem.conteudo}</p>
                                                </div>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </>
                              )}
                            </div>
                          </CollapsibleContent>
                        </Collapsible>
                      </Card>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}