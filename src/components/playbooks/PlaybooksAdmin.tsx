"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2, Save, X, GripVertical, ChevronUp, ChevronDown, Eye, Loader2, AlertCircle, CheckCircle } from "lucide-react";
import { getPlaybooksAdmin, criarPlaybook, atualizarPlaybook, excluirPlaybook, getPlaybookMensagensByPlaybook, criarPlaybookMensagem, atualizarPlaybookMensagem, excluirPlaybookMensagem, reordenarPlaybookMensagens } from "@/repositories/client/credito-investimento/credito-investimento.repository";
import type { PlaybookAtendimento, PlaybookMensagem, PlaybookSegmento, CreditoEtapa, MsgWhatsappTipo, PlaybookCategoria } from "@/lib/credito-investimento/types";
import { CREDITO_ETAPAS, CREDITO_ETAPA_LABEL, PLAYBOOK_CATEGORIA_LABEL } from "@/lib/credito-investimento/types";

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

type PlaybookFormData = {
  nome: string;
  segmento: PlaybookSegmento;
  descricao: string;
  ativo: boolean;
};

type MensagemFormData = {
  playbook_id: string;
  etapa: CreditoEtapa;
  tipo: MsgWhatsappTipo;
  categoria: PlaybookCategoria;
  titulo: string;
  conteudo: string;
  ordem: number;
  ativo: boolean;
};

export function PlaybooksAdmin() {
  const { success, error } = useToast();
  const [playbooks, setPlaybooks] = useState<PlaybookAtendimento[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>("motors");
  const [isCreating, setIsCreating] = useState(false);
  const [editingPlaybook, setEditingPlaybook] = useState<PlaybookAtendimento | null>(null);
  const [playbookForm, setPlaybookForm] = useState<PlaybookFormData>({
    nome: "",
    segmento: "motors",
    descricao: "",
    ativo: true,
  });
  const [isSavingPlaybook, setIsSavingPlaybook] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [mensagens, setMensagens] = useState<PlaybookMensagem[]>([]);
  const [selectedPlaybookId, setSelectedPlaybookId] = useState<string | null>(null);
  const [isCreatingMensagem, setIsCreatingMensagem] = useState(false);
  const [editingMensagem, setEditingMensagem] = useState<PlaybookMensagem | null>(null);
  const [mensagemForm, setMensagemForm] = useState<MensagemFormData>({
    playbook_id: "",
    etapa: "novo_lead",
    tipo: "abertura",
    categoria: "mensagens_prontas",
    titulo: "",
    conteudo: "",
    ordem: 0,
    ativo: true,
  });
  const [isSavingMensagem, setIsSavingMensagem] = useState(false);
  const [confirmDeleteMensagemId, setConfirmDeleteMensagemId] = useState<string | null>(null);

  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const isAuthError = (err: unknown): boolean => {
    if (err instanceof Error) {
      const message = err.message.toLowerCase();
      return message.includes('acesso negado') || 
             message.includes('unauthorized') || 
             message.includes('401') || 
             message.includes('403') ||
             message.includes('invalid refresh token') ||
             message.includes('refresh token not found') ||
             message.includes('session') ||
             message.includes('auth');
    }
    return false;
  };

  const carregarPlaybooks = useCallback(async () => {
    try {
      const data = await getPlaybooksAdmin();
      if (isMountedRef.current) {
        setPlaybooks(data);
      }
    } catch (err) {
      if (isMountedRef.current && !isAuthError(err)) {
        error("Não foi possível carregar os playbooks.");
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [error]);

  useEffect(() => {
    carregarPlaybooks();
  }, [carregarPlaybooks]);

  const playbooksFiltrados = playbooks.filter(p => p.segmento === activeTab);

  const handlePlaybookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPlaybook(true);
    try {
      if (editingPlaybook) {
        await atualizarPlaybook(editingPlaybook.id, playbookForm);
        if (isMountedRef.current) success("Playbook atualizado com sucesso.");
      } else {
        await criarPlaybook(playbookForm);
        if (isMountedRef.current) success("Playbook criado com sucesso.");
      }
      setIsCreating(false);
      setEditingPlaybook(null);
      if (isMountedRef.current) {
        setPlaybookForm({ nome: "", segmento: activeTab as PlaybookSegmento, descricao: "", ativo: true });
      }
      await carregarPlaybooks();
    } catch (err) {
      if (isMountedRef.current) {
        error("Erro ao salvar playbook.");
      }
    } finally {
      if (isMountedRef.current) {
        setIsSavingPlaybook(false);
      }
    }
  };

  const handleDeletePlaybook = async () => {
    if (!confirmDeleteId) return;
    try {
      await excluirPlaybook(confirmDeleteId);
      if (isMountedRef.current) {
        success("Playbook excluído.");
      }
      await carregarPlaybooks();
    } catch (err) {
      if (isMountedRef.current) {
        error("Erro ao excluir playbook.");
      }
    } finally {
      if (isMountedRef.current) {
        setConfirmDeleteId(null);
      }
    }
  };

  const startCreatePlaybook = () => {
    setPlaybookForm({ nome: "", segmento: activeTab as PlaybookSegmento, descricao: "", ativo: true });
    setEditingPlaybook(null);
    setIsCreating(true);
  };

  const startEditPlaybook = (p: PlaybookAtendimento) => {
    setPlaybookForm({ nome: p.nome, segmento: p.segmento, descricao: p.descricao || "", ativo: p.ativo });
    setEditingPlaybook(p);
    setIsCreating(false);
  };

  const handleSelectPlaybook = async (playbook: PlaybookAtendimento) => {
    setSelectedPlaybookId(playbook.id);
    try {
      const msgs = await getPlaybookMensagensByPlaybook(playbook.id);
      if (isMountedRef.current) {
        setMensagens(msgs);
      }
    } catch (err) {
      if (isMountedRef.current && !isAuthError(err)) {
        error("Erro ao carregar mensagens.");
        setMensagens([]);
      }
    }
  };

  const handleMensagemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlaybookId) return;
    setIsSavingMensagem(true);
    try {
      const payload = { ...mensagemForm, playbook_id: selectedPlaybookId };
      if (editingMensagem) {
        await atualizarPlaybookMensagem(editingMensagem.id, payload);
        if (isMountedRef.current) success("Mensagem atualizada.");
      } else {
        await criarPlaybookMensagem(payload);
        if (isMountedRef.current) success("Mensagem criada.");
      }
      setIsCreatingMensagem(false);
      setEditingMensagem(null);
      if (isMountedRef.current) {
        setMensagemForm({ playbook_id: selectedPlaybookId, etapa: "novo_lead", tipo: "abertura", categoria: "mensagens_prontas", titulo: "", conteudo: "", ordem: 0, ativo: true });
      }
      const msgs = await getPlaybookMensagensByPlaybook(selectedPlaybookId);
      if (isMountedRef.current) {
        setMensagens(msgs);
      }
    } catch (err) {
      if (isMountedRef.current && !isAuthError(err)) {
        error("Erro ao salvar mensagem.");
      }
    } finally {
      if (isMountedRef.current) {
        setIsSavingMensagem(false);
      }
    }
  };

  const handleDeleteMensagem = async () => {
    if (!confirmDeleteMensagemId) return;
    try {
      await excluirPlaybookMensagem(confirmDeleteMensagemId);
      if (isMountedRef.current) {
        success("Mensagem excluída.");
      }
      if (selectedPlaybookId) {
        const msgs = await getPlaybookMensagensByPlaybook(selectedPlaybookId);
        if (isMountedRef.current) {
          setMensagens(msgs);
        }
      }
    } catch (err) {
      if (isMountedRef.current && !isAuthError(err)) {
        error("Erro ao excluir mensagem.");
      }
    } finally {
      if (isMountedRef.current) {
        setConfirmDeleteMensagemId(null);
      }
    }
  };

  const startCreateMensagem = () => {
    if (!selectedPlaybookId) return;
    setMensagemForm({ playbook_id: selectedPlaybookId, etapa: "novo_lead", tipo: "abertura", categoria: "mensagens_prontas", titulo: "", conteudo: "", ordem: mensagens.length, ativo: true });
    setEditingMensagem(null);
    setIsCreatingMensagem(true);
  };

  const startEditMensagem = (m: PlaybookMensagem) => {
    setMensagemForm({
      playbook_id: m.playbook_id,
      etapa: m.etapa,
      tipo: m.tipo,
      categoria: m.categoria,
      titulo: m.titulo,
      conteudo: m.conteudo,
      ordem: m.ordem,
      ativo: m.ativo,
    });
    setEditingMensagem(m);
    setIsCreatingMensagem(false);
  };

  const handleReorder = async (mensagensOrdenadas: PlaybookMensagem[]) => {
    try {
      await reordenarPlaybookMensagens(mensagensOrdenadas.map((m, i) => ({ id: m.id, ordem: i })));
      if (isMountedRef.current) {
        success("Ordem atualizada.");
        setMensagens(mensagensOrdenadas);
      }
    } catch (err) {
      if (isMountedRef.current && !isAuthError(err)) {
        error("Erro ao reordenar.");
      }
    }
  };

  const moveMensagem = (index: number, direction: "up" | "down") => {
    const newMensagens = [...mensagens];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newMensagens.length) return;
    [newMensagens[index], newMensagens[targetIndex]] = [newMensagens[targetIndex], newMensagens[index]];
    handleReorder(newMensagens);
  };

  if (isLoading) {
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
          <h1 className="text-2xl font-bold">Gestão de Playbooks</h1>
          <p className="text-sm text-muted-foreground">
            Administração de roteiros de atendimento por segmento comercial
          </p>
        </div>
      </div>

      <Tabs defaultValue="motors" value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          {SEGMENTOS.map(s => (
            <TabsTrigger key={s.value} value={s.value}>{s.label}</TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={activeTab}>
          <div className="flex gap-6">
            <div className="w-1/3 min-w-[350px]">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm">Playbooks - {SEGMENTOS.find(s => s.value === activeTab)?.label}</CardTitle>
                  <Button size="sm" variant="outline" onClick={startCreatePlaybook}>
                    <Plus className="mr-2 h-4 w-4" /> Novo
                  </Button>
                </CardHeader>
                <CardContent>
                  {playbooksFiltrados.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">Nenhum playbook cadastrado neste segmento.</p>
                  ) : (
                    <div className="space-y-2 max-h-[600px] overflow-y-auto">
                      {playbooksFiltrados.map(p => (
                        <Button
                          key={p.id}
                          variant={selectedPlaybookId === p.id ? "default" : "outline"}
                          className="w-full justify-start gap-2"
                          onClick={() => handleSelectPlaybook(p)}
                        >
                          <div className="flex-1 text-left">
                            <p className="font-medium truncate">{p.nome}</p>
                            <p className="text-xs text-muted-foreground">
                              {p.ativo ? <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">Ativo</Badge> : <Badge variant="destructive" className="h-4 px-1.5 text-[10px]">Inativo</Badge>}
                            </p>
                          </div>
                        </Button>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="flex-1 min-w-0">
              {selectedPlaybookId ? (
                <>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                      <CardTitle className="text-sm">
                        Mensagens do Playbook
                        {playbooks.find(p => p.id === selectedPlaybookId) && (
                          <span className="ml-2 text-base font-normal text-muted-foreground">
                            — {playbooks.find(p => p.id === selectedPlaybookId)!.nome}
                          </span>
                        )}
                      </CardTitle>
                      <Button size="sm" onClick={startCreateMensagem} disabled={!selectedPlaybookId}>
                        <Plus className="mr-2 h-4 w-4" /> Nova Mensagem
                      </Button>
                    </CardHeader>
                    <CardContent>
                      {mensagens.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-8">Nenhuma mensagem cadastrada.</p>
                      ) : (
                        <div className="space-y-2">
                          {mensagens.map((m, index) => (
                            <div key={m.id} className="flex items-center gap-2 p-2 border rounded-lg bg-card hover:bg-accent/50 transition-colors">
                              <Button variant="ghost" size="icon" onClick={() => moveMensagem(index, "up")} disabled={index === 0} className="h-8 w-8">
                                <ChevronUp className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => moveMensagem(index, "down")} disabled={index === mensagens.length - 1} className="h-8 w-8">
                                <ChevronDown className="h-4 w-4" />
                              </Button>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="text-xs">{CREDITO_ETAPA_LABEL[m.etapa] || m.etapa}</Badge>
                                  <Badge variant="secondary" className="text-xs">{TIPOS_MENSAGEM.find(t => t.value === m.tipo)?.label || m.tipo}</Badge>
                                  <Badge variant="default" className="text-xs">{PLAYBOOK_CATEGORIA_LABEL[m.categoria] || m.categoria}</Badge>
                                  {m.ativo ? <Badge variant="default" className="text-xs">Ativo</Badge> : <Badge variant="destructive" className="text-xs">Inativo</Badge>}
                                </div>
                                <p className="text-sm font-medium truncate mt-1">{m.titulo}</p>
                                <p className="text-xs text-muted-foreground truncate">{m.conteudo}</p>
                              </div>
                              <Button variant="ghost" size="icon" onClick={() => startEditMensagem(m)} className="h-8 w-8">
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => setConfirmDeleteMensagemId(m.id)} className="h-8 w-8 text-destructive">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </>
              ) : (
                <Card>
                  <CardContent className="py-12 text-center">
                    <p className="text-sm text-muted-foreground">Selecione um playbook para gerenciar suas mensagens.</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={isCreating || !!editingPlaybook} onOpenChange={open => { if (!open) { setIsCreating(false); setEditingPlaybook(null); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingPlaybook ? "Editar Playbook" : "Novo Playbook"}</DialogTitle>
            <DialogDescription>Preencha os dados do playbook.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePlaybookSubmit}>
            <DialogContent className="p-0 pt-4">
              <div className="grid gap-4 py-4">
                <div className="space-y-1.5">
                  <Label htmlFor="nome">Nome</Label>
                  <Input id="nome" value={playbookForm.nome} onChange={e => setPlaybookForm({ ...playbookForm, nome: e.target.value })} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="descricao">Descrição</Label>
                  <Textarea id="descricao" value={playbookForm.descricao} onChange={e => setPlaybookForm({ ...playbookForm, descricao: e.target.value })} rows={3} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="segmento">Segmento</Label>
                  <select
                    id="segmento"
                    value={playbookForm.segmento}
                    onChange={e => setPlaybookForm({ ...playbookForm, segmento: e.target.value as PlaybookSegmento })}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    {SEGMENTOS.map(s => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ativo">Status</Label>
                  <select
                    id="ativo"
                    value={playbookForm.ativo.toString()}
                    onChange={e => setPlaybookForm({ ...playbookForm, ativo: e.target.value === "true" })}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="true">Ativo</option>
                    <option value="false">Inativo</option>
                  </select>
                </div>
              </div>
            </DialogContent>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => { setIsCreating(false); setEditingPlaybook(null); }}>Cancelar</Button>
              <Button type="submit" disabled={isSavingPlaybook}>
                {isSavingPlaybook ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                {editingPlaybook ? "Atualizar" : "Criar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmDeleteId} onOpenChange={open => { if (!open) setConfirmDeleteId(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir Playbook</DialogTitle>
            <DialogDescription>Esta ação não pode ser desfeita. Todas as mensagens vinculadas também serão removidas.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleDeletePlaybook}>Excluir</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isCreatingMensagem || !!editingMensagem} onOpenChange={open => { if (!open) { setIsCreatingMensagem(false); setEditingMensagem(null); } }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingMensagem ? "Editar Mensagem" : "Nova Mensagem"}</DialogTitle>
            <DialogDescription>Configure a mensagem do playbook.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleMensagemSubmit}>
            <DialogContent className="p-0 pt-4">
              <div className="grid gap-4 py-4">
                <div className="space-y-1.5">
                  <Label htmlFor="etapa">Etapa</Label>
                  <select
                    id="etapa"
                    value={mensagemForm.etapa}
                    onChange={e => setMensagemForm({ ...mensagemForm, etapa: e.target.value as CreditoEtapa })}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    {CREDITO_ETAPAS.map(e => (
                      <option key={e} value={e}>{CREDITO_ETAPA_LABEL[e] || e}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tipo">Tipo</Label>
                  <select
                    id="tipo"
                    value={mensagemForm.tipo}
                    onChange={e => setMensagemForm({ ...mensagemForm, tipo: e.target.value as MsgWhatsappTipo })}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    {TIPOS_MENSAGEM.map(t => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="categoria">Categoria</Label>
                  <select
                    id="categoria"
                    value={mensagemForm.categoria}
                    onChange={e => setMensagemForm({ ...mensagemForm, categoria: e.target.value as PlaybookCategoria })}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    {CATEGORIAS.map(c => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="titulo">Título</Label>
                  <Input id="titulo" value={mensagemForm.titulo} onChange={e => setMensagemForm({ ...mensagemForm, titulo: e.target.value })} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="conteudo">Conteúdo</Label>
                  <Textarea id="conteudo" value={mensagemForm.conteudo} onChange={e => setMensagemForm({ ...mensagemForm, conteudo: e.target.value })} rows={6} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ordem">Ordem</Label>
                  <Input id="ordem" type="number" value={mensagemForm.ordem} onChange={e => setMensagemForm({ ...mensagemForm, ordem: parseInt(e.target.value) || 0 })} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ativo_msg">Status</Label>
                  <select
                    id="ativo_msg"
                    value={mensagemForm.ativo.toString()}
                    onChange={e => setMensagemForm({ ...mensagemForm, ativo: e.target.value === "true" })}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="true">Ativo</option>
                    <option value="false">Inativo</option>
                  </select>
                </div>
              </div>
            </DialogContent>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => { setIsCreatingMensagem(false); setEditingMensagem(null); }}>Cancelar</Button>
              <Button type="submit" disabled={isSavingMensagem}>
                {isSavingMensagem ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                {editingMensagem ? "Atualizar" : "Criar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmDeleteMensagemId} onOpenChange={open => { if (!open) setConfirmDeleteMensagemId(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir Mensagem</DialogTitle>
            <DialogDescription>Esta ação não pode ser desfeita.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDeleteMensagemId(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleDeleteMensagem}>Excluir</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}