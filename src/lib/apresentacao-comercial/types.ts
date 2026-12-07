export type ApresentacaoMarca = "ademicon" | "consultor";

export type ReuniaoEtapa = 1 | 2 | 3 | 4 | 5;

export const REUNIAO_ETAPA_LABEL: Record<ReuniaoEtapa, string> = {
  1: "Abertura e Rapport",
  2: "Descoberta e Diagnóstico",
  3: "Apresentação da Solução",
  4: "Tratamento de Objeções",
  5: "Fechamento e Próximos Passos",
};

export const REUNIAO_ETAPA_DESCRICAO: Record<ReuniaoEtapa, string> = {
  1: "Quebra de gelo, apresentação pessoal, agenda da reunião",
  2: "Entender necessidades, dores, objetivos e perfil do cliente",
  3: "Apresentar solução personalizada, benefícios e diferenciais",
  4: "Escutar, validar e tratar objeções com argumentos preparados",
  5: "Definir próximos passos, compromissos e cronograma",
};

export type ApresentacaoSlideTipo =
  | "capa"
  | "institucional"
  | "problema"
  | "solucao"
  | "simulador"
  | "cases"
  | "diferenciais"
  | "proximo_passo"
  | "contato"
  | "personalizado";

export interface ApresentacaoSlideBase {
  id: string;
  tipo: ApresentacaoSlideTipo;
  ordem: number;
  titulo: string;
  ativo: boolean;
}

export interface ApresentacaoSlideCapa extends ApresentacaoSlideBase {
  tipo: "capa";
  subtitulo: string;
  logoUrl?: string;
  imagemFundo?: string;
}

export interface ApresentacaoSlideInstitucional extends ApresentacaoSlideBase {
  tipo: "institucional";
  conteudo: {
    titulo: string;
    descricao: string;
    metricas?: Array<{ label: string; valor: string }>;
    logoUrl?: string;
  };
}

export interface ApresentacaoSlideProblema extends ApresentacaoSlideBase {
  tipo: "problema";
  conteudo: {
    titulo: string;
    itens: Array<{ icone: string; titulo: string; descricao: string }>;
    html?: string;
  };
}

export interface ApresentacaoSlideSolucao extends ApresentacaoSlideBase {
  tipo: "solucao";
  conteudo: {
    titulo: string;
    descricao: string;
    beneficios: Array<{ icone: string; titulo: string; descricao: string }>;
  };
}

export interface ApresentacaoSlideSimulador extends ApresentacaoSlideBase {
  tipo: "simulador";
  conteudo: {
    titulo: string;
    descricao: string;
    ctaTexto: string;
    ctaLink: string;
  };
}

export interface ApresentacaoSlideCases extends ApresentacaoSlideBase {
  tipo: "cases";
  conteudo: {
    titulo: string;
    cases: Array<{
      nome: string;
      segmento: string;
      resultado: string;
      depoimento?: string;
      avatar?: string;
    }>;
  };
}

export interface ApresentacaoSlideDiferenciais extends ApresentacaoSlideBase {
  tipo: "diferenciais";
  conteudo: {
    titulo: string;
    diferenciais: Array<{ icone: string; titulo: string; descricao: string }>;
  };
}

export interface ApresentacaoSlideProximoPasso extends ApresentacaoSlideBase {
  tipo: "proximo_passo";
  conteudo: {
    titulo: string;
    descricao: string;
    passos: Array<{ numero: number; titulo: string; descricao: string }>;
    ctaTexto: string;
    ctaLink: string;
  };
}

export interface ApresentacaoSlideContato extends ApresentacaoSlideBase {
  tipo: "contato";
  conteudo: {
    titulo: string;
    descricao: string;
    consultorNome: string;
    consultorTelefone: string;
    consultorEmail: string;
    consultorFoto?: string;
    qrCodeUrl?: string;
  };
}

export interface ApresentacaoSlidePersonalizado extends ApresentacaoSlideBase {
  tipo: "personalizado";
  conteudo: {
    titulo: string;
    html: string;
  };
}

export type ApresentacaoSlide =
  | ApresentacaoSlideCapa
  | ApresentacaoSlideInstitucional
  | ApresentacaoSlideProblema
  | ApresentacaoSlideSolucao
  | ApresentacaoSlideSimulador
  | ApresentacaoSlideCases
  | ApresentacaoSlideDiferenciais
  | ApresentacaoSlideProximoPasso
  | ApresentacaoSlideContato
  | ApresentacaoSlidePersonalizado;

export interface ApresentacaoComercial {
  id: string;
  usuario_id: string;
  nome: string;
  descricao?: string;
  marca: ApresentacaoMarca;
  slides: ApresentacaoSlide[];
  ativo: boolean;
  criado_em: string;
  atualizado_em: string;
}

export interface ApresentacaoComercialConfig {
  marca: ApresentacaoMarca;
  consultorNome: string;
  consultorTelefone: string;
  consultorEmail: string;
  consultorFoto?: string;
  logoAdemiconUrl?: string;
  logoConsultorUrl?: string;
  coresPrimarias?: {
    ademicon: string;
    consultor: string;
  };
}

export const SLIDE_TIPOS_LABEL: Record<ApresentacaoSlideTipo, string> = {
  capa: "Capa",
  institucional: "Institucional",
  problema: "Problema",
  solucao: "Solução",
  simulador: "Simulador",
  cases: "Cases",
  diferenciais: "Diferenciais",
  proximo_passo: "Próximo Passo",
  contato: "Contato",
  personalizado: "Personalizado",
};

export const SLIDE_ICONES: Record<ApresentacaoSlideTipo, string> = {
  capa: "presentation",
  institucional: "building-2",
  problema: "alert-triangle",
  solucao: "lightbulb",
  simulador: "calculator",
  cases: "star",
  diferenciais: "award",
  proximo_passo: "arrow-right-circle",
  contato: "phone",
  personalizado: "edit",
};

export const MARCA_CORES = {
  ademicon: {
    primaria: "#003366",
    secundaria: "#0055A5",
    clara: "#E8F0FA",
    escura: "#002244",
  },
  consultor: {
    primaria: "#1A1A2E",
    secundaria: "#16213E",
    clara: "#F0F0F5",
    escura: "#0F0F1A",
  },
};

// Indicadores Institucionais
export interface IndicadorInstitucional {
  id: string;
  label: string;
  valor: string;
  descricao?: string;
  ativo: boolean;
  ordem: number;
  criado_em: string;
  atualizado_em: string;
}

// Reuniões Comerciais
export interface ReuniaoComercial {
  id: string;
  usuario_id: string;
  apresentacao_id: string | null;
  cliente_id: string | null;
  lead_id: string | null;
  etapa_atual: ReuniaoEtapa;
  status: "em_andamento" | "finalizada" | "cancelada";
  respostas: Record<string, unknown>;
  objeoes: Array<{ etapa: ReuniaoEtapa; descricao: string; resposta?: string; criada_em: string }>;
  decisoes: Array<{ etapa: ReuniaoEtapa; descricao: string; responsavel?: string; prazo?: string; criada_em: string }>;
  proximos_passos: Array<{ descricao: string; responsavel: string; prazo: string; concluida: boolean; criada_em: string }>;
  observacoes_gerais: string | null;
  simulacao_id: string | null;
  anotacoes: TracoDesenho[];
  iniciada_em: string;
  finalizada_em: string | null;
  criado_em: string;
  atualizado_em: string;
}

// Mapeamento de slides por etapa da reunião
export const SLIDES_POR_ETAPA: Record<ReuniaoEtapa, ApresentacaoSlideTipo[]> = {
  1: ["capa", "institucional"],
  2: ["problema"],
  3: ["solucao", "simulador", "cases", "diferenciais"],
  4: ["solucao", "cases"],
  5: ["proximo_passo", "contato"],
};

// Determinar marca baseada na etapa (Ademicon apenas na etapa 1 - institucional)
export function getMarcaParaEtapa(etapa: ReuniaoEtapa, marcaBase: ApresentacaoMarca): ApresentacaoMarca {
  if (etapa === 1 && marcaBase === "ademicon") return "ademicon";
  return "consultor";
}

// Tipos para reuniões (extraídos para uso independente)
export interface ReuniaoObjecao {
  etapa: ReuniaoEtapa;
  descricao: string;
  resposta?: string;
  criada_em: string;
}

export interface ReuniaoDecisao {
  etapa: ReuniaoEtapa;
  descricao: string;
  responsavel?: string;
  prazo?: string;
  criada_em: string;
}

export interface ReuniaoProximoPasso {
  descricao: string;
  responsavel: string;
  prazo: string;
  concluida: boolean;
  criada_em: string;
}

// ============================================
// TIPOS DE SINCRONIZAÇÃO (Tela do Cliente)
// ============================================

export type ModoExibicaoCliente = "slides" | "quadro-branco" | "simulador";

export interface PontoDesenho {
  id: string;
  x: number;
  y: number;
  tipo: "caneta" | "marca-texto" | "borracha";
  cor: string;
  espessura: number;
  timestamp: number;
}

export interface TracoDesenho {
  id: string;
  pontos: PontoDesenho[];
  tipo: "caneta" | "marca-texto" | "borracha";
  cor: string;
  espessura: number;
  criado_em: number;
}

export interface EstadoSincronizacao {
  reuniaoId: string;
  slideIndex: number;
  etapaAtual: ReuniaoEtapa;
  modoExibicao: ModoExibicaoCliente;
  tracos: TracoDesenho[];
  quadroBrancoAtivo: boolean;
  timestamp: number;
}

export type MensagemSincronizacao =
  | { tipo: "slide-mudou"; slideIndex: number; etapaAtual: ReuniaoEtapa; timestamp: number }
  | { tipo: "etapa-mudou"; etapaAtual: ReuniaoEtapa; timestamp: number }
  | { tipo: "modo-mudou"; modoExibicao: ModoExibicaoCliente; timestamp: number }
  | { tipo: "desenho-adicionado"; traco: TracoDesenho; timestamp: number }
  | { tipo: "desenho-limpo"; timestamp: number }
  | { tipo: "solicitar-estado"; timestamp: number }
  | { tipo: "enviar-estado"; estado: EstadoSincronizacao; timestamp: number };