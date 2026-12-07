import { createClient } from "@/lib/supabase/client";
import { getAuthenticatedUser, isAdminOrGestor } from "@/lib/auth-user";
import type {
  ApresentacaoComercial,
  ApresentacaoSlide,
  IndicadorInstitucional,
  ReuniaoComercial,
  ReuniaoEtapa,
} from "@/lib/apresentacao-comercial/types";

type SupabaseError = { message?: string; details?: string; hint?: string; code?: string };

function logSupabaseError(context: string, error: SupabaseError | null) {
  console.error(`[Apresentação Comercial] ${context} error:`, {
    message: error?.message,
    details: error?.details,
    hint: error?.hint,
    code: error?.code,
  });
}

export async function getApresentacoes(): Promise<ApresentacaoComercial[]> {
  const supabase = createClient();
  const user = await getAuthenticatedUser();
  
  const { data, error } = await supabase
    .from("apresentacoes_comerciais")
    .select("*")
    .eq("usuario_id", user.id)
    .order("atualizado_em", { ascending: false });

  if (error) {
    logSupabaseError("getApresentacoes", error);
    return [];
  }
  return (data as ApresentacaoComercial[]) ?? [];
}

export async function getApresentacaoAtiva(): Promise<ApresentacaoComercial | null> {
  const supabase = createClient();
  const user = await getAuthenticatedUser();
  
  const { data, error } = await supabase
    .from("apresentacoes_comerciais")
    .select("*")
    .eq("usuario_id", user.id)
    .eq("ativo", true)
    .order("atualizado_em", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    logSupabaseError("getApresentacaoAtiva", error);
    return null;
  }
  return (data as ApresentacaoComercial) ?? null;
}

export async function getApresentacaoById(id: string): Promise<ApresentacaoComercial | null> {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from("apresentacoes_comerciais")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    logSupabaseError("getApresentacaoById", error);
    return null;
  }
  return (data as ApresentacaoComercial) ?? null;
}

export async function criarApresentacao(params: {
  nome: string;
  descricao?: string;
  marca: "ademicon" | "consultor";
  slides: ApresentacaoSlide[];
}): Promise<ApresentacaoComercial> {
  const supabase = createClient();
  const user = await getAuthenticatedUser();

  const { data, error } = await supabase
    .from("apresentacoes_comerciais")
    .insert({
      usuario_id: user.id,
      nome: params.nome,
      descricao: params.descricao,
      marca: params.marca,
      slides: params.slides,
      ativo: true,
    })
    .select()
    .single();

  if (error) {
    logSupabaseError("criarApresentacao", error);
    const msg = error.message || "Erro desconhecido";
    const detail = error.details ? ` (${error.details})` : "";
    const hint = error.hint ? ` - ${error.hint}` : "";
    throw new Error(`Falha ao criar apresentação: ${msg}${detail}${hint}`);
  }
  if (!data) {
    throw new Error("Apresentação criada mas nenhum dado retornado.");
  }
  return data as ApresentacaoComercial;
}

export async function atualizarApresentacao(
  id: string,
  payload: Partial<Pick<ApresentacaoComercial, "nome" | "descricao" | "marca" | "slides" | "ativo">>
): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("apresentacoes_comerciais")
    .update({ ...payload, atualizado_em: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    logSupabaseError("atualizarApresentacao", error);
    throw new Error("Não foi possível atualizar a apresentação.");
  }
}

export async function excluirApresentacao(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("apresentacoes_comerciais")
    .delete()
    .eq("id", id);

  if (error) {
    logSupabaseError("excluirApresentacao", error);
    throw new Error("Não foi possível excluir a apresentação.");
  }
}

export async function duplicarApresentacao(id: string): Promise<ApresentacaoComercial> {
  const original = await getApresentacaoById(id);
  if (!original) throw new Error("Apresentação não encontrada.");

  return criarApresentacao({
    nome: `${original.nome} (Cópia)`,
    descricao: original.descricao,
    marca: original.marca,
    slides: original.slides.map((s) => ({ ...s, id: crypto.randomUUID() })),
  });
}

export async function definirComoAtiva(id: string): Promise<void> {
  const supabase = createClient();
  const user = await getAuthenticatedUser();

  await supabase
    .from("apresentacoes_comerciais")
    .update({ ativo: false })
    .eq("usuario_id", user.id)
    .eq("ativo", true);

  await supabase
    .from("apresentacoes_comerciais")
    .update({ ativo: true, atualizado_em: new Date().toISOString() })
    .eq("id", id);
}

// ===== INDICADORES INSTITUCIONAIS =====

export async function getIndicadoresInstitucionais(): Promise<IndicadorInstitucional[]> {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from("indicadores_institucionais")
    .select("*")
    .eq("ativo", true)
    .order("ordem", { ascending: true });

  if (error) {
    logSupabaseError("getIndicadoresInstitucionais", error);
    return [];
  }
  return (data as IndicadorInstitucional[]) ?? [];
}

export async function getIndicadoresInstitucionaisAdmin(): Promise<IndicadorInstitucional[]> {
  const user = await getAuthenticatedUser();
  if (!isAdminOrGestor(user)) throw new Error("Acesso negado: apenas Administrador ou Gestor.");
  
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from("indicadores_institucionais")
    .select("*")
    .order("ordem", { ascending: true });

  if (error) {
    logSupabaseError("getIndicadoresInstitucionaisAdmin", error);
    return [];
  }
  return (data as IndicadorInstitucional[]) ?? [];
}

export async function criarIndicadorInstitucional(params: {
  label: string;
  valor: string;
  descricao?: string;
  ativo?: boolean;
  ordem?: number;
}): Promise<IndicadorInstitucional> {
  const user = await getAuthenticatedUser();
  if (!isAdminOrGestor(user)) throw new Error("Acesso negado: apenas Administrador ou Gestor.");
  
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from("indicadores_institucionais")
    .insert({
      label: params.label,
      valor: params.valor,
      descricao: params.descricao,
      ativo: params.ativo ?? true,
      ordem: params.ordem ?? 0,
    })
    .select()
    .single();

  if (error || !data) {
    logSupabaseError("criarIndicadorInstitucional", error);
    throw new Error("Não foi possível criar o indicador.");
  }
  return data as IndicadorInstitucional;
}

export async function atualizarIndicadorInstitucional(
  id: string,
  payload: Partial<Pick<IndicadorInstitucional, "label" | "valor" | "descricao" | "ativo" | "ordem">>
): Promise<void> {
  const user = await getAuthenticatedUser();
  if (!isAdminOrGestor(user)) throw new Error("Acesso negado: apenas Administrador ou Gestor.");
  
  const supabase = createClient();
  const { error } = await supabase
    .from("indicadores_institucionais")
    .update({ ...payload, atualizado_em: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    logSupabaseError("atualizarIndicadorInstitucional", error);
    throw new Error("Não foi possível atualizar o indicador.");
  }
}

export async function excluirIndicadorInstitucional(id: string): Promise<void> {
  const user = await getAuthenticatedUser();
  if (!isAdminOrGestor(user)) throw new Error("Acesso negado: apenas Administrador ou Gestor.");
  
  const supabase = createClient();
  const { error } = await supabase
    .from("indicadores_institucionais")
    .delete()
    .eq("id", id);

  if (error) {
    logSupabaseError("excluirIndicadorInstitucional", error);
    throw new Error("Não foi possível excluir o indicador.");
  }
}

export async function reordenarIndicadoresInstitucionais(indicadores: { id: string; ordem: number }[]): Promise<void> {
  const user = await getAuthenticatedUser();
  if (!isAdminOrGestor(user)) throw new Error("Acesso negado: apenas Administrador ou Gestor.");
  
  const supabase = createClient();
  for (const ind of indicadores) {
    const { error } = await supabase
      .from("indicadores_institucionais")
      .update({ ordem: ind.ordem })
      .eq("id", ind.id);
    if (error) {
      logSupabaseError("reordenarIndicadoresInstitucionais", error);
      throw new Error("Não foi possível reordenar os indicadores.");
    }
  }
}

// ===== REUNIÕES COMERCIAIS =====

export async function getReunioesComerciais(): Promise<ReuniaoComercial[]> {
  const supabase = createClient();
  const user = await getAuthenticatedUser();
  
  const { data, error } = await supabase
    .from("reunioes_comerciais")
    .select("*")
    .eq("usuario_id", user.id)
    .order("iniciada_em", { ascending: false });

  if (error) {
    logSupabaseError("getReunioesComerciais", error);
    return [];
  }
  return (data as ReuniaoComercial[]) ?? [];
}

export async function getReuniaoComercialById(id: string): Promise<ReuniaoComercial | null> {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from("reunioes_comerciais")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    logSupabaseError("getReuniaoComercialById", error);
    return null;
  }
  return (data as ReuniaoComercial) ?? null;
}

export async function criarReuniaoComercial(params: {
  apresentacao_id?: string;
  cliente_id?: string;
  lead_id?: string;
}): Promise<ReuniaoComercial> {
  const supabase = createClient();
  const user = await getAuthenticatedUser();

  console.log("[criarReuniaoComercial] User:", user?.id, user?.email, user?.perfil);
  console.log("[criarReuniaoComercial] Params:", params);

  const payload = {
    usuario_id: user.id,
    apresentacao_id: params.apresentacao_id ?? null,
    cliente_id: params.cliente_id ?? null,
    lead_id: params.lead_id ?? null,
    etapa_atual: 1,
    status: "em_andamento",
    respostas: {},
    objeoes: [],
    decisoes: [],
    proximos_passos: [],
    observacoes_gerais: null,
    simulacao_id: null,
  };
  
  console.log("[criarReuniaoComercial] Payload:", payload);

  const { data, error } = await supabase
    .from("reunioes_comerciais")
    .insert(payload)
    .select()
    .single();

  console.log("[criarReuniaoComercial] Response:", { data, error });

  if (error || !data) {
    logSupabaseError("criarReuniaoComercial", error);
    if (error) {
      const msg = error.message || "Erro desconhecido";
      const detail = error.details ? ` (${error.details})` : "";
      const hint = error.hint ? ` - ${error.hint}` : "";
      const code = error.code ? ` [code: ${error.code}]` : "";
      throw new Error(`Falha ao iniciar reunião:${code} ${msg}${detail}${hint}`);
    }
    throw new Error("Reunião criada mas nenhum dado retornado.");
  }
  return data as ReuniaoComercial;
}

export async function atualizarReuniaoComercial(
  id: string,
  payload: Partial<Pick<ReuniaoComercial, "etapa_atual" | "status" | "respostas" | "objeoes" | "decisoes" | "proximos_passos" | "observacoes_gerais" | "simulacao_id" | "anotacoes">>
): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("reunioes_comerciais")
    .update({ ...payload, atualizado_em: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    logSupabaseError("atualizarReuniaoComercial", error);
    throw new Error("Não foi possível atualizar a reunião.");
  }
}

export async function finalizarReuniaoComercial(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("reunioes_comerciais")
    .update({ 
      status: "finalizada", 
      finalizada_em: new Date().toISOString(),
      atualizado_em: new Date().toISOString() 
    })
    .eq("id", id);

  if (error) {
    logSupabaseError("finalizarReuniaoComercial", error);
    throw new Error("Não foi possível finalizar a reunião.");
  }
}

export async function vincularSimulacaoReuniao(reuniaoId: string, simulacaoId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("reunioes_comerciais")
    .update({ simulacao_id: simulacaoId, atualizado_em: new Date().toISOString() })
    .eq("id", reuniaoId);

  if (error) {
    logSupabaseError("vincularSimulacaoReuniao", error);
    throw new Error("Não foi possível vincular a simulação.");
  }
}