'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from '@/components/ui/toast';
import { Loader2, Plus, Copy, Ban } from 'lucide-react';
import { getCadastroLinks, gerarCadastroLink, revogarCadastroLink, generateCadastroLink, linkValido, type CadastroLinkPublico } from '@/repositories/client/cadastro-links.repository';

export default function CadastroLinksPage() {
  const [links, setLinks] = React.useState<CadastroLinkPublico[]>([]);
  const [carregando, setCarregando] = React.useState(true);
  const [modalAberto, setModalAberto] = React.useState(false);
  const [form, setForm] = React.useState({ rotulo: '', validadeDias: '7' });
  const [salvando, setSalvando] = React.useState(false);

  const carregar = React.useCallback(async () => {
    try { setLinks(await getCadastroLinks()); } catch { toast.error('Não foi possível carregar os links.'); }
  }, []);

  React.useEffect(() => { setCarregando(true); void carregar().finally(() => setCarregando(false)); }, [carregar]);

  const handleGerar = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    try {
      await gerarCadastroLink(Number(form.validadeDias) || 7, form.rotulo || undefined);
      setLinks(await getCadastroLinks());
      setModalAberto(false);
      setForm({ rotulo: '', validadeDias: '7' });
      toast.success('Link gerado com sucesso.');
    } catch { toast.error('Não foi possível gerar o link.'); }
    finally { setSalvando(false); }
  };

  const handleRevogar = async (id: string) => {
    try {
      await revogarCadastroLink(id);
      setLinks(prev => prev.map(l => l.id === id ? { ...l, revogado: true } : l));
      toast.success('Link revogado.');
    } catch { toast.error('Não foi possível revogar o link.'); }
  };

  const handleCopiar = (link: CadastroLinkPublico) => {
    const url = generateCadastroLink(link);
    navigator.clipboard.writeText(url).then(() => toast.success('Link copiado!')).catch(() => toast.error('Não foi possível copiar.'));
  };

  if (carregando) return <div className='flex items-center justify-center py-20'><Loader2 className='h-8 w-8 animate-spin' /></div>;

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div><h1 className='text-2xl font-bold'>Links de Cadastro Público</h1><p className='text-sm text-muted-foreground'>Gerencie links para interessados se cadastrarem</p></div>
        <Button onClick={() => setModalAberto(true)}><Plus className='mr-2 h-4 w-4' /> Gerar Link</Button>
      </div>

      <div className='space-y-3'>
        {links.length === 0 && <p className='text-sm text-muted-foreground'>Nenhum link gerado ainda.</p>}
        {links.map(link => (
          <Card key={link.id}>
            <CardContent className='flex items-center justify-between py-4'>
              <div className='space-y-1'>
                <p className='font-medium'>{link.rotulo || 'Sem rótulo'}</p>
                <p className='text-xs text-muted-foreground'>Válido até: {new Date(link.valido_ate).toLocaleDateString('pt-BR')} · Acessos: {link.acessos}</p>
                <p className='text-xs text-muted-foreground'>Status: {linkValido(link) ? 'Ativo' : link.revogado ? 'Revogado' : 'Expirado'}</p>
              </div>
              <div className='flex gap-2'>
                <Button size='sm' variant='outline' onClick={() => handleCopiar(link)} disabled={!linkValido(link)}><Copy className='h-4 w-4' /></Button>
                <Button size='sm' variant='destructive' onClick={() => handleRevogar(link.id)} disabled={link.revogado}><Ban className='h-4 w-4' /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={modalAberto} onOpenChange={setModalAberto}>
        <DialogContent>
          <DialogHeader><DialogTitle>Gerar Link de Cadastro</DialogTitle></DialogHeader>
          <form onSubmit={handleGerar} className='space-y-4'>
            <div className='space-y-2'><Label htmlFor='rotulo'>Rótulo (opcional)</Label><Input id='rotulo' value={form.rotulo} onChange={e => setForm(f => ({ ...f, rotulo: e.target.value }))} /></div>
            <div className='space-y-2'><Label htmlFor='validadeDias'>Validade (dias)</Label><Input id='validadeDias' type='number' min='1' value={form.validadeDias} onChange={e => setForm(f => ({ ...f, validadeDias: e.target.value }))} /></div>
            <DialogFooter><Button type='button' variant='outline' onClick={() => setModalAberto(false)}>Cancel</Button><Button type='submit' disabled={salvando}>{salvando ? <><Loader2 className='mr-2 h-4 w-4 animate-spin' /> Gerando...</> : 'Gerar'}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
