'use client';

import * as React from 'react';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui/toast';
import { Loader2 } from 'lucide-react';
import { OBJETIVOS } from '@/repositories/client/cadastro-links.repository';

export default function CadastroPublicoPage() {
  const params = useParams();
  const token = params?.token as string;

  const [valido, setValido] = React.useState<boolean | null>(null);
  const [carregando, setCarregando] = React.useState(true);
  const [salvando, setSalvando] = React.useState(false);
  const [form, setForm] = React.useState({
    nome: '',
    telefone: '',
    email: '',
    objetivo: '',
  });

  React.useEffect(() => {
    const carregar = async () => {
      try {
        const res = await fetch(`/api/cadastro/${token}`);
        setValido(res.ok);
      } catch {
        setValido(false);
      } finally {
        setCarregando(false);
      }
    };
    void carregar();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.objetivo) { toast.error('Selecione um objetivo.'); return; }
    if (!form.nome.trim() || !form.telefone.trim()) { toast.error('Informe nome e telefone.'); return; }
    setSalvando(true);
    try {
      const res = await fetch(`/api/cadastro/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: form.nome.trim(),
          telefone: form.telefone.trim(),
          email: form.email.trim(),
          objetivo: form.objetivo,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error || 'Não foi possível realizar o cadastro.');
        return;
      }
      toast.success(data?.mensagem || 'Cadastro realizado com sucesso!');
      setForm({ nome: '', telefone: '', email: '', objetivo: '' });
    } catch {
      toast.error('Não foi possível realizar o cadastro.');
    } finally {
      setSalvando(false);
    }
  };

  if (carregando) return <div className='flex items-center justify-center py-20'><Loader2 className='h-8 w-8 animate-spin' /></div>;

  if (!valido) {
    return (
      <div className='flex items-center justify-center min-h-screen bg-gray-50'>
        <Card className='max-w-md'>
          <CardHeader><CardTitle>Link inválido ou expirado</CardTitle></CardHeader>
          <CardContent><p className='text-sm text-muted-foreground'>Este link não está mais disponível. Entre em contato com o consultor.</p></CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className='flex items-center justify-center min-h-screen bg-gray-50 p-4'>
      <Card className='w-full max-w-lg'>
        <CardHeader>
          <CardTitle>Interesse em Consórcio</CardTitle>
          <CardDescription className='whitespace-pre-line'>
            {'Oi, tudo bem?\n\nSou Paulo Cesar, eu ajudo pessoas a conquistar bens com segurança financeira e ajudo a criar uma renda passiva e recorrente.\n\nMe responde uma coisa 👇\n\nQual é o seu próximo objetivo?'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className='space-y-4'>
            <div className='space-y-2'><Label htmlFor='nome'>Nome</Label><Input id='nome' value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} required /></div>
            <div className='space-y-2'><Label htmlFor='telefone'>Telefone</Label><Input id='telefone' value={form.telefone} onChange={e => setForm(f => ({ ...f, telefone: e.target.value }))} required /></div>
            <div className='space-y-2'><Label htmlFor='email'>E-mail</Label><Input id='email' type='email' value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
            <div className='space-y-2'>
              <Label htmlFor='objetivo'>Objetivo</Label>
              <select id='objetivo' className='flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm' value={form.objetivo} onChange={e => setForm(f => ({ ...f, objetivo: e.target.value }))} required>
                <option value=''>Selecione</option>
                {OBJETIVOS.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <Button type='submit' className='w-full' disabled={salvando}>
              {salvando ? <><Loader2 className='mr-2 h-4 w-4 animate-spin' /> Enviando...</> : 'Enviar'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
