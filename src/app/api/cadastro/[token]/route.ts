import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';

const OBJETIVOS_VALIDOS = [
  'Casa própria',
  'Carro novo',
  'Investir no seu negócio',
  'Viajar mais',
  'Quitar dívidas',
  'Gerar renda',
  'Emprego',
  'Aposentadoria',
];

export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!token || token.length < 20) {
    return NextResponse.json({ error: 'Token inválido.' }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    const { data: link, error } = await admin
      .from('cadastro_links_publicos')
      .select('*')
      .eq('token', token)
      .single();

    if (error || !link) {
      return NextResponse.json({ error: 'Link não encontrado.' }, { status: 404 });
    }

    if (link.revogado) {
      return NextResponse.json({ error: 'Link revogado.' }, { status: 403 });
    }

    if (new Date(link.valido_ate).getTime() < Date.now()) {
      return NextResponse.json({ error: 'Link expirado.' }, { status: 403 });
    }

    return NextResponse.json({
      valido: true,
      rotulo: link.rotulo,
      valido_ate: link.valido_ate,
    });
  } catch {
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!token || token.length < 20) {
    return NextResponse.json({ error: 'Token inválido.' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const nome = (body?.nome ?? '').toString().trim().slice(0, 200);
    const telefone = (body?.telefone ?? '').toString().trim().slice(0, 30);
    const email = (body?.email ?? '').toString().trim().slice(0, 200);
    const objetivo = (body?.objetivo ?? '').toString().trim();

    if (!nome) return NextResponse.json({ error: 'Nome é obrigatório.' }, { status: 400 });
    if (!telefone) return NextResponse.json({ error: 'Telefone é obrigatório.' }, { status: 400 });
    if (!OBJETIVOS_VALIDOS.includes(objetivo)) {
      return NextResponse.json({ error: 'Objetivo inválido.' }, { status: 400 });
    }

    const admin = createAdminClient();

    // Validate link on server
    const { data: link, error: linkError } = await admin
      .from('cadastro_links_publicos')
      .select('*')
      .eq('token', token)
      .single();

    if (linkError || !link) {
      return NextResponse.json({ error: 'Link não encontrado.' }, { status: 404 });
    }
    if (link.revogado) {
      return NextResponse.json({ error: 'Link revogado.' }, { status: 403 });
    }
    if (new Date(link.valido_ate).getTime() < Date.now()) {
      return NextResponse.json({ error: 'Link expirado.' }, { status: 403 });
    }

    // Duplicate detection by phone and email
    let existente = null;
    const { data: porTelefone } = await admin
      .from('creditos_investimento')
      .select('id, nome, telefone, usuario_id')
      .eq('telefone', telefone)
      .limit(1)
      .maybeSingle();

    if (porTelefone) {
      existente = porTelefone;
    } else if (email) {
      const { data: porEmail } = await admin
        .from('creditos_investimento')
        .select('id, nome, telefone, usuario_id')
        .ilike('observacoes', `%${email}%`)
        .limit(1)
        .maybeSingle();
      if (porEmail) existente = porEmail;
    }

    // Increment access counter
    await admin
      .from('cadastro_links_publicos')
      .update({ acessos: (link.acessos || 0) + 1, ultimo_acesso_em: new Date().toISOString() })
      .eq('id', link.id);

    if (existente) {
      // Preserve identity - create a new independent opportunity, don't alter the existing one
      const { data: criado, error: insertError } = await admin
        .from('creditos_investimento')
        .insert({
          usuario_id: link.usuario_id,
          nome,
          telefone,
          objetivo,
          origem_lead: 'Link público',
          etapa: 'novo_lead',
          probabilidade: 10,
          valor_desejado: 0,
          capacidade_mensal: 0,
          disponibilidade_lance: false,
          observacoes: `E-mail: ${email || 'não informado'} | Link: ${token.slice(0, 8)} | Contato existente: ${existente.id}`,
        })
        .select()
        .single();

      if (insertError || !criado) {
        return NextResponse.json({ error: 'Não foi possível realizar o cadastro.' }, { status: 500 });
      }

      return NextResponse.json({ ok: true, duplicado: true, id: criado.id, mensagem: 'Contato existente. Nova oportunidade criada.' });
    }

    // Create new credit record associated with the link owner
    const { data: criado, error: insertError } = await admin
      .from('creditos_investimento')
      .insert({
        usuario_id: link.usuario_id,
        nome,
        telefone,
        objetivo,
        origem_lead: 'Link público',
        etapa: 'novo_lead',
        probabilidade: 10,
        valor_desejado: 0,
        capacidade_mensal: 0,
        disponibilidade_lance: false,
        observacoes: `E-mail: ${email || 'não informado'} | Link: ${token.slice(0, 8)}`,
      })
      .select()
      .single();

    if (insertError || !criado) {
      return NextResponse.json({ error: 'Não foi possível realizar o cadastro.' }, { status: 500 });
    }

    return NextResponse.json({ ok: true, duplicado: false, id: criado.id, mensagem: 'Cadastro realizado com sucesso.' });
  } catch {
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 });
  }
}
