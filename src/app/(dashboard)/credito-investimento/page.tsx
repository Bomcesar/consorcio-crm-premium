'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui/toast';
import { Loader2, Plus } from 'lucide-react';

import { getCreditos, criarCredito } from '@/repositories/client/credito-investimento/credito-investimento.repository';
import { searchClientes } from '@/repositories/client/clientes.repository';
import { getCreditoLinks, criarCreditoLink, removerCreditoLink, type CreditoLink } from '@/repositories/client/credito-links.repository';
import { CREDITO_ETAPA_LABEL, type CreditoInvestimento, type CreditoEtapa } from '@/lib/credito-investimento/types';

const ETAPAS: CreditoEtapa[] = ['novo_lead','primeiro_contato','em_conversa','qualificado','reuniao_agendada','apresentacao_realizada','proposta_enviada','em_negociacao','venda_realizada','pos_venda','perdido','sem_interesse'];
const COR: Record<string, string> = { novo_lead: 'bg-slate-100', primeiro_contato: 'bg-blue-50', em_conversa: 'bg-cyan-50', qualificado: 'bg-green-50', reuniao_agendada: 'bg-yellow-50', apresentacao_realizada: 'bg-orange-50', proposta_enviada: 'bg-purple-50', em_negociacao: 'bg-pink-50', venda_realizada: 'bg-emerald-50', pos_venda: 'bg-teal-50', perdido: 'bg-red-50', sem_interesse: 'bg-gray-50' };

export default function CreditoInvestimentoPage() {
  const [creditos, setCreditos] = React.useState<CreditoInvestimento[]>([]);
  const [carregando, setCarregando] = React.useState(true);
  const [modalAberto, setModalAberto] = React.useState(false);
  const [linksModalAberto, setLinksModalAberto] = React.useState(false);
  const [creditoSelecionado, setCreditoSelecionado] = React.useState<CreditoInvestimento | null>(null);
  const [links, setLinks] = React.useState<CreditoLink[]>([]);
  const [novoLink, setNovoLink] = React.useState({ url: '', descricao: '' });
  const [buscaContato, setBuscaContato] = React.useState('');
  const [resultadosBusca, setResultadosBusca] = React.useState<Array<{ id: string; nome: string; telefone?: string; email?: string }>>([]);
  const [buscando, setBuscando] = React.useState(false);
  const [form, setForm] = React.useState({ nome: '', telefone: '', email: '', valor_desejado: '', parcela_cheia: '', parcela_reduzida: '', objetivo: '', modalidade: '', estrategia: '', descricao: '', origem_lead: '', urgencia_aquisicao: '' });
  const [salvando, setSalvando] = React.useState(false);

  const abrirLinks = async (credito: CreditoInvestimento) => {
    setCreditoSelecionado(credito);
    setLinksModalAberto(true);
    try { setLinks(await getCreditoLinks(credito.id)); } catch { toast.error('Erro ao carregar links.'); }
  };

  const handleAdicionarLink = async () => {
    if (!creditoSelecionado || !novoLink.url.trim()) return;
    try {
      const criado = await criarCreditoLink({ credito_id: creditoSelecionado.id, url: novoLink.url.trim(), descricao: novoLink.descricao.trim() || undefined });
      setLinks(prev => [...prev, criado]);
      setNovoLink({ url: '', descricao: '' });
      toast.success('Link adicionado.');
    } catch { toast.error('Erro ao adicionar link.'); }
  };

  const carregar = React.useCallback(async () => {
    try { setCreditos(await getCreditos()); } catch { toast.error('Nao foi possível carregar os creditos.'); }
  }, []);
  React.useEffect(() => { setCarregando(true); void carregar().finally(() => setCarregando(false)); }, [carregar]);

  const handleRemoverLink = async (id: string) => {
    try {
      await removerCreditoLink(id);
      setLinks(prev => prev.filter(l => l.id !== id));
      toast.success('Link removido.');
    } catch { toast.error('Erro ao remover link.'); }
  };

  const handleBuscarContato = async () => {
    if (!buscaContato.trim()) return;
    setBuscando(true);
    try {
      const resultados = await searchClientes(buscaContato.trim());
      setResultadosBusca(resultados);
    } catch { toast.error('Erro ao buscar contatos.'); }
    finally { setBuscando(false); }
  };

  const handleCriarDeContato = async (cliente: { id: string; nome: string; telefone?: string; email?: string }) => {
    setSalvando(true);
    try {
      const criado = await criarCredito({ nome: cliente.nome, telefone: cliente.telefone || '', email: cliente.email || null, valor_desejado: 0, capacidade_mensal: 0, parcela_cheia: 0, parcela_reduzida: 0, objetivo: null, descricao: null, modelo_veiculo: null, modalidade: null, estrategia: null, origem_lead: 'Contato existente', urgencia_aquisicao: null, etapa: 'novo_lead', probabilidade: 10, usuario_id: '', lead_id: null, cliente_id: cliente.id, disponibilidade_lance: false, canal_comunicacao_pref: null, objecoes_identificadas: null, proxima_acao: null, data_retorno: null, observacoes: null });
      setCreditos(prev => [criado, ...prev]);
      setResultadosBusca([]);
      setBuscaContato('');
      toast.success('Jornada de Crédito Investimento criada.');
    } catch { toast.error('Nao foi possível criar a jornada.'); }
    finally { setSalvando(false); }
  };

  const handleCriar = async (e: React.FormEvent) => {
    e.preventDefault(); setSalvando(true);
    try {
      const criado = await criarCredito({ nome: form.nome, telefone: form.telefone, email: form.email || null, valor_desejado: Number(form.valor_desejado) || 0, capacidade_mensal: 0, parcela_cheia: Number(form.parcela_cheia) || 0, parcela_reduzida: Number(form.parcela_reduzida) || 0, objetivo: form.objetivo || null, descricao: form.descricao || null, modelo_veiculo: null, modalidade: form.modalidade || null, estrategia: form.estrategia || null, origem_lead: form.origem_lead || null, urgencia_aquisicao: form.urgencia_aquisicao || null, etapa: 'novo_lead', probabilidade: 10, usuario_id: '', lead_id: null, cliente_id: null, disponibilidade_lance: false, canal_comunicacao_pref: null, objecoes_identificadas: null, proxima_acao: null, data_retorno: null, observacoes: null });
      setCreditos(prev => [criado, ...prev]); setModalAberto(false);
      setForm({ nome: '', telefone: '', email: '', valor_desejado: '', parcela_cheia: '', parcela_reduzida: '', objetivo: '', descricao: '', origem_lead: '', urgencia_aquisicao: '', modalidade: '', estrategia: '' });
      toast.success('Credito criado com sucesso.');
    } catch { toast.error('Nao foi possível criar o credito.'); } finally { setSalvando(false); }
  };

  if (carregando) return <div className='flex items-center justify-center py-20'><Loader2 className='h-8 w-8 animate-spin' /></div>;

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div><h1 className='text-2xl font-bold'>Credito Investimento</h1><p className='text-sm text-muted-foreground'>Pipeline comercial de veculos e creditos</p></div>
        <Button onClick={() => setModalAberto(true)}><Plus className='mr-2 h-4 w-4' /> Novo Lead</Button>
      </div>

      <Card>
        <CardHeader className='pb-2'><CardTitle className='text-sm'>Buscar contato existente</CardTitle></CardHeader>
        <CardContent>
          <div className='flex gap-2'>
            <Input placeholder='Nome, telefone ou e-mail' value={buscaContato} onChange={e => setBuscaContato(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') void handleBuscarContato(); }} />
            <Button onClick={() => void handleBuscarContato()} disabled={buscando}>{buscando ? <Loader2 className='h-4 w-4 animate-spin' /> : 'Buscar'}</Button>
          </div>
          {resultadosBusca.length > 0 && (
            <div className='mt-3 space-y-2'>
              {resultadosBusca.map((c) => (
                <div key={c.id} className='flex items-center justify-between rounded border p-2 text-sm'>
                  <div>
                    <p className='font-medium'>{c.nome}</p>
                    <p className='text-xs text-muted-foreground'>{c.telefone} {c.email ? `· ${c.email}` : ''}</p>
                  </div>
                  <Button size='sm' onClick={() => void handleCriarDeContato(c)} disabled={salvando}>Iniciar jornada</Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        <Card><CardHeader className='pb-2'><CardTitle className='text-sm text-muted-foreground'>Total</CardTitle></CardHeader><CardContent><div className='text-2xl font-bold'>{creditos.length}</div></CardContent></Card>
        <Card><CardHeader className='pb-2'><CardTitle className='text-sm text-muted-foreground'>Qualificados</CardTitle></CardHeader><CardContent><div className='text-2xl font-bold text-green-600'>{creditos.filter(c => c.etapa === 'qualificado').length}</div></CardContent></Card>
        <Card><CardHeader className='pb-2'><CardTitle className='text-sm text-muted-foreground'>Em Negociacao</CardTitle></CardHeader><CardContent><div className='text-2xl font-bold text-pink-600'>{creditos.filter(c => c.etapa === 'em_negociacao').length}</div></CardContent></Card>
        <Card><CardHeader className='pb-2'><CardTitle className='text-sm text-muted-foreground'>Vendidos</CardTitle></CardHeader><CardContent><div className='text-2xl font-bold text-emerald-600'>{creditos.filter(c => c.etapa === 'venda_realizada').length}</div></CardContent></Card>
      </div>

      <div className='overflow-x-auto'>
        <div className='flex gap-3 pb-4' style={{ minWidth: 'max-content' }}>
          {ETAPAS.map(etapa => (
            <div key={etapa} className='flex w-64 flex-shrink-0 flex-col'>
              <div className={`rounded-t-lg px-3 py-2 text-xs font-semibold ${COR[etapa]}`}>
                {CREDITO_ETAPA_LABEL[etapa]}
              </div>
              <div className='flex-1 space-y-2 rounded-b-lg border border-t-0 bg-background p-2'>
                {(creditos.filter(c => c.etapa === etapa) ?? []).map(credito => (
                  <div key={credito.id} className='cursor-pointer rounded border bg-card p-2 text-xs hover:shadow'>
                    <p className='font-medium'>{credito.nome}</p>
                    <p className='text-muted-foreground'>R$ {credito.valor_desejado.toLocaleString('pt-BR')}</p>
                    {credito.parcela_cheia && <p className='text-muted-foreground'>Parcela Cheia: R$ {Number(credito.parcela_cheia).toLocaleString('pt-BR')}</p>}
                    {credito.parcela_reduzida && <p className='text-muted-foreground'>Parcela Reduzida: R$ {Number(credito.parcela_reduzida).toLocaleString('pt-BR')}</p>}
                    {credito.objetivo && <p className='text-muted-foreground'>Objetivo: {credito.objetivo}</p>}
                    {credito.modalidade && <p className='text-muted-foreground'>Modalidade: {credito.modalidade}</p>}
                    {credito.estrategia && <p className='text-muted-foreground'>Estratégia: {credito.estrategia}</p>}
                    {credito.descricao && <p className='text-muted-foreground truncate'>{credito.descricao}</p>}
                    <Button size='sm' variant='ghost' className='mt-1 h-6 px-2 text-xs' onClick={(e) => { e.stopPropagation(); void abrirLinks(credito); }}>Links</Button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <Dialog open={modalAberto} onOpenChange={setModalAberto}>
        <DialogContent className='max-w-2xl'>
          <DialogHeader><DialogTitle>Novo Lead</DialogTitle></DialogHeader>
          <form onSubmit={handleCriar} className='space-y-4'>
            <div className='space-y-2'><Label htmlFor='nome'>Nome</Label><Input id='nome' value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} required /></div>
            <div className='grid grid-cols-2 gap-4'>
              <div className='space-y-2'><Label htmlFor='telefone'>Telefone</Label><Input id='telefone' value={form.telefone} onChange={e => setForm(f => ({ ...f, telefone: e.target.value }))} required /></div>
              <div className='space-y-2'><Label htmlFor='email'>E-mail</Label><Input id='email' type='email' value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
            </div>
            <div className='grid grid-cols-3 gap-4'>
              <div className='space-y-2'><Label htmlFor='valor_desejado'>Valor do Crédito</Label><Input id='valor_desejado' type='number' step='0.01' value={form.valor_desejado} onChange={e => setForm(f => ({ ...f, valor_desejado: e.target.value }))} /></div>
              <div className='space-y-2'><Label htmlFor='parcela_cheia'>Parcela Cheia</Label><Input id='parcela_cheia' type='number' step='0.01' value={form.parcela_cheia} onChange={e => setForm(f => ({ ...f, parcela_cheia: e.target.value }))} /></div>
              <div className='space-y-2'><Label htmlFor='parcela_reduzida'>Parcela Reduzida</Label><Input id='parcela_reduzida' type='number' step='0.01' value={form.parcela_reduzida} onChange={e => setForm(f => ({ ...f, parcela_reduzida: e.target.value }))} /></div>
            </div>
            <div className='space-y-2'><Label htmlFor='objetivo'>Objetivo</Label>
              <select id='objetivo' className='flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm' value={form.objetivo} onChange={e => setForm(f => ({ ...f, objetivo: e.target.value }))}>
                <option value=''>Selecione</option>
                <option value='Investimento'>Investimento</option>
                <option value='Veículo'>Veículo</option>
                <option value='Veículo Pesado'>Veículo Pesado</option>
                <option value='Imóvel'>Imóvel</option>
                <option value='Serviços'>Serviços</option>
                <option value='Outros Bens Móveis'>Outros Bens Móveis</option>
              </select>
            </div>
            <div className='grid grid-cols-2 gap-4'>
              <div className='space-y-2'>
                <Label htmlFor='modalidade'>Modalidade</Label>
                <select id='modalidade' className='flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm' value={form.modalidade} onChange={e => setForm(f => ({ ...f, modalidade: e.target.value }))}>
                  <option value=''>Selecione</option>
                  <option value='Contemplação'>Contemplação</option>
                  <option value='Assunção'>Assunção</option>
                </select>
              </div>
              <div className='space-y-2'>
                <Label htmlFor='estrategia'>Estratégia</Label>
                <select id='estrategia' className='flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm' value={form.estrategia} onChange={e => setForm(f => ({ ...f, estrategia: e.target.value }))}>
                  <option value=''>Selecione</option>
                  <option value='Investimento'>Investimento</option>
                  <option value='Alavancagem Financeira'>Alavancagem Financeira</option>
                  <option value='Aposentadoria Imobiliária'>Aposentadoria Imobiliária</option>
                </select>
              </div>
            </div>
            <div className='space-y-2'><Label htmlFor='descricao'>Descrição</Label><textarea id='descricao' className='flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm' value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} placeholder='Informações sobre o interesse e necessidade do lead...' /></div>
            <div className='grid grid-cols-2 gap-4'>
              <div className='space-y-2'><Label htmlFor='origem_lead'>Origem do Lead</Label><Input id='origem_lead' value={form.origem_lead} onChange={e => setForm(f => ({ ...f, origem_lead: e.target.value }))} placeholder='Ex: Indicação, Site, Redes Sociais...' /></div>
              <div className='space-y-2'><Label htmlFor='urgencia_aquisicao'>Urgência</Label>
                <select id='urgencia_aquisicao' className='flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm' value={form.urgencia_aquisicao} onChange={e => setForm(f => ({ ...f, urgencia_aquisicao: e.target.value }))}>
                  <option value=''>Selecione</option>
                  <option value='Imediata'>Imediata</option>
                  <option value='Curto prazo'>Curto prazo</option>
                  <option value='Médio prazo'>Médio prazo</option>
                  <option value='Longo prazo'>Longo prazo</option>
                </select>
              </div>
            </div>
            <DialogFooter><Button type='button' variant='outline' onClick={() => setModalAberto(false)}>Cancelar</Button><Button type='submit' disabled={salvando}>{salvando ? <Loader2 className='mr-2 h-4 w-4 animate-spin' /> : 'Criar'}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={linksModalAberto} onOpenChange={setLinksModalAberto}>
        <DialogContent>
          <DialogHeader><DialogTitle>Links - {creditoSelecionado?.nome}</DialogTitle></DialogHeader>
          <div className='space-y-3'>
            {links.map(l => (
              <div key={l.id} className='flex items-center justify-between rounded border p-2 text-sm'>
                <div className='min-w-0 flex-1'>
                  <a href={l.url} target='_blank' rel='noopener noreferrer' className='text-blue-600 hover:underline truncate block'>{l.url}</a>
                  {l.descricao && <p className='text-xs text-muted-foreground'>{l.descricao}</p>}
                </div>
                <div className='flex gap-1 ml-2'>
                  <Button size='sm' variant='ghost' onClick={() => { navigator.clipboard.writeText(l.url); toast.success('Copiado!'); }}>Copiar</Button>
                  <Button size='sm' variant='destructive' onClick={() => void handleRemoverLink(l.id)}>Remover</Button>
                </div>
              </div>
            ))}
            {links.length === 0 && <p className='text-sm text-muted-foreground'>Nenhum link adicionado.</p>}
          </div>
          <div className='space-y-2 border-t pt-3'>
            <Input placeholder='URL' value={novoLink.url} onChange={e => setNovoLink(f => ({ ...f, url: e.target.value }))} />
            <Input placeholder='Descrição (opcional)' value={novoLink.descricao} onChange={e => setNovoLink(f => ({ ...f, descricao: e.target.value }))} />
            <Button size='sm' onClick={() => void handleAdicionarLink()} disabled={!novoLink.url.trim()}>+ Adicionar link</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
