"use client";

export const dynamic = "force-dynamic";

import * as React from "react";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Presentation,
  Maximize2,
  Minimize2,
  AlertTriangle,
  Link2,
  Users,
  Lightbulb,
  Star,
  Mail,
  Phone,
} from "lucide-react";
import type {
  ApresentacaoComercial,
  ApresentacaoSlideCapa,
  ApresentacaoSlideInstitucional,
  ApresentacaoSlideProblema,
  ApresentacaoSlideSolucao,
  ApresentacaoSlideSimulador,
  ApresentacaoSlideCases,
  ApresentacaoSlideDiferenciais,
  ApresentacaoSlideProximoPasso,
  ApresentacaoSlideContato,
  ApresentacaoSlidePersonalizado,
  ApresentacaoMarca,
  ModoExibicaoCliente,
  TracoDesenho,
  MensagemSincronizacao,
  ReuniaoEtapa,
} from "@/lib/apresentacao-comercial/types";

import {
  REUNIAO_ETAPA_LABEL,
  MARCA_CORES,
} from "@/lib/apresentacao-comercial/types";

import {
  getApresentacaoById,
  getReuniaoComercialById,
} from "@/repositories/client/apresentacao-comercial/apresentacao-comercial.repository";

// Canal de broadcast isolado por reunião
function getCanal(reuniaoId: string): BroadcastChannel {
  return new BroadcastChannel(`apresentacao-comercial:${reuniaoId}`);
}

function TelaCliente() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reuniaoId = searchParams.get("reuniao");

  const [apresentacao, setApresentacao] = React.useState<ApresentacaoComercial | null>(null);
  const [carregando, setCarregando] = React.useState(true);
  const [erro, setErro] = React.useState<string | null>(null);
  const [conectado, setConectado] = React.useState(false);

  // Estado de sincronização (apenas leitura)
  const [slideIndex, setSlideIndex] = React.useState(0);
  const [etapaAtual, setEtapaAtual] = React.useState<ReuniaoEtapa>(1);
  const [modoExibicao, setModoExibicao] = React.useState<ModoExibicaoCliente>("slides");
  const [tracos, setTracos] = React.useState<TracoDesenho[]>([]);
  const [quadroBrancoAtivo, setQuadroBrancoAtivo] = React.useState(false);
  const [telaCheia, setTelaCheia] = React.useState(false);

  // Carregar dados da reunião e apresentação
  React.useEffect(() => {
    let cancelado = false;

    async function carregar() {
      if (!reuniaoId) {
        setErro("Reunião não identificada.");
        setCarregando(false);
        return;
      }

      try {
        const reuniao = await getReuniaoComercialById(reuniaoId);
        if (!reuniao || !reuniao.apresentacao_id) {
          setErro("Reunião ou apresentação não encontrada.");
          setCarregando(false);
          return;
        }

        const ap = await getApresentacaoById(reuniao.apresentacao_id);
        if (!ap) {
          setErro("Apresentação não encontrada.");
          setCarregando(false);
          return;
        }

        if (!cancelado) {
          setApresentacao(ap);
          setEtapaAtual(reuniao.etapa_atual);
          setCarregando(false);
        }
      } catch (err) {
        if (!cancelado) {
          setErro(err instanceof Error ? err.message : "Erro ao carregar reunião.");
          setCarregando(false);
        }
      }
    }

    carregar();
    return () => { cancelado = true; };
  }, [reuniaoId]);

  // BroadcastChannel para receber sincronização do consultor
  React.useEffect(() => {
    if (!reuniaoId) return;

    const canal = getCanal(reuniaoId);

    canal.onmessage = (event: MessageEvent<MensagemSincronizacao>) => {
      const { tipo } = event.data;

      switch (tipo) {
        case "slide-mudou":
          setSlideIndex(event.data.slideIndex);
          setEtapaAtual(event.data.etapaAtual);
          break;
        case "etapa-mudou":
          setEtapaAtual(event.data.etapaAtual);
          break;
        case "modo-mudou":
          setModoExibicao(event.data.modoExibicao);
          setQuadroBrancoAtivo(event.data.modoExibicao === "quadro-branco");
          break;
        case "desenho-adicionado": {
          const msg = event.data as Extract<MensagemSincronizacao, { tipo: "desenho-adicionado" }>;
          setTracos((prev) => [...prev, msg.traco]);
          break;
        }
        case "desenho-limpo":
          setTracos([]);
          break;
        case "enviar-estado": {
          const msg = event.data as Extract<MensagemSincronizacao, { tipo: "enviar-estado" }>;
          setSlideIndex(msg.estado.slideIndex);
          setEtapaAtual(msg.estado.etapaAtual);
          setModoExibicao(msg.estado.modoExibicao);
          setQuadroBrancoAtivo(msg.estado.quadroBrancoAtivo);
          setTracos(msg.estado.tracos);
          setConectado(true);
          break;
        }
      }
    };

    canal.addEventListener("open", () => setConectado(true));
    canal.addEventListener("error", () => setConectado(false));

    // Solicitar estado atual ao consultor
    canal.postMessage({ tipo: "solicitar-estado", timestamp: Date.now() });

    return () => {
      canal.close();
    };
  }, [reuniaoId]);

  // Toggle tela cheia
  function toggleTelaCheia() {
    const elem = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
      msRequestFullscreen?: () => Promise<void>;
    };
    const doc = document as Document & {
      webkitExitFullscreen?: () => Promise<void>;
      msExitFullscreen?: () => Promise<void>;
    };

    if (!telaCheia) {
      if (elem.requestFullscreen) {
        elem.requestFullscreen();
      } else if (elem.webkitRequestFullscreen) {
        elem.webkitRequestFullscreen();
      } else if (elem.msRequestFullscreen) {
        elem.msRequestFullscreen();
      }
      setTelaCheia(true);
    } else {
      if (doc.exitFullscreen) {
        doc.exitFullscreen();
      } else if (doc.webkitExitFullscreen) {
        doc.webkitExitFullscreen();
      } else if (doc.msExitFullscreen) {
        doc.msExitFullscreen();
      }
      setTelaCheia(false);
    }
  }

  if (carregando) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-muted">
        <Presentation className="mb-4 h-12 w-12 text-muted-foreground" />
        <h2 className="text-lg font-medium text-muted-foreground">Carregando apresentação...</h2>
      </div>
    );
  }

  if (erro || !apresentacao) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-muted text-center p-6">
        <Card>
          <CardHeader className="text-center">
            <AlertTriangle className="mb-4 h-8 w-8 text-muted-foreground" />
            <CardTitle>Erro ao carregar apresentação</CardTitle>
            <CardDescription>{erro || "Apresentação não encontrada."}</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Button onClick={() => router.back()}>
              <Users className="mr-2 h-4 w-4" />
              Voltar
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const slides = apresentacao.slides.filter((s) => s.ativo);
  const slideAtual = slides[slideIndex];
  const marca = apresentacao.marca;
  const corMarcaAtual = MARCA_CORES[marca];

  return (
    <div
      className="h-screen w-screen flex flex-col bg-[#0F172A] text-white selection:bg-cyan-500/30"
      style={{ backgroundColor: corMarcaAtual.escura }}
    >
      {/* Barra superior do cliente */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0F172A]/80 backdrop-blur px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: corMarcaAtual.primaria }} />
            <span className="text-sm font-semibold tracking-wide uppercase">{apresentacao.nome}</span>
          </div>
          <Badge variant="secondary" className="text-xs px-2 py-1">
            {REUNIAO_ETAPA_LABEL[etapaAtual]}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {conectado ? "Conectado ao consultor" : "Aguardando consultor..."}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={toggleTelaCheia}
            className="h-8 px-3 text-xs bg-white/10 border-white/20 hover:bg-white/20"
          >
            {telaCheia ? (
              <>
                <Minimize2 className="mr-2 h-3.5 w-3.5" />
                Sair Tela Cheia
              </>
            ) : (
              <>
                <Maximize2 className="mr-2 h-3.5 w-3.5" />
                Tela Cheia
              </>
            )}
          </Button>
        </div>
      </header>

      <main className="flex-1 overflow-hidden relative">
        {/* Área de apresentação */}
        <div className="absolute inset-0 flex items-center justify-center p-4 bg-[#0F172A]" style={{ backgroundColor: corMarcaAtual.escura }}>
          {quadroBrancoAtivo || modoExibicao === "quadro-branco" ? (
            <QuadroBrancoCliente
              tracos={tracos}
            />
          ) : slideAtual ? (
            <div className="max-w-4xl w-full max-h-[calc(100vh-14rem)] overflow-auto bg-white/5 backdrop-blur-sm rounded-2xl p-8 border border-white/10 shadow-2xl">
              <div className="flex items-center justify-between mb-6">
                <span className="text-xs text-muted-foreground uppercase tracking-wider">
                  Slide {slideIndex + 1} de {slides.length}
                </span>
                <span className="text-xs font-medium" style={{ color: corMarcaAtual.secundaria }}>
                  Etapa {etapaAtual} - {REUNIAO_ETAPA_LABEL[etapaAtual]}
                </span>
              </div>

              <div
                className="relative"
                style={{ aspectRatio: "16/9", width: "100%", maxHeight: "600px" }}
              >
                {slideAtual.tipo === "capa" && (
                  <PlayerSlideCapaCliente slide={slideAtual as ApresentacaoSlideCapa} marca={marca} />
                )}
                {slideAtual.tipo === "institucional" && (
                  <PlayerSlideInstitucionalCliente slide={slideAtual as ApresentacaoSlideInstitucional} marca={marca} />
                )}
                {slideAtual.tipo === "problema" && (
                  <PlayerSlideProblemaCliente slide={slideAtual as ApresentacaoSlideProblema} marca={marca} />
                )}
                {slideAtual.tipo === "solucao" && (
                  <PlayerSlideSolucaoCliente slide={slideAtual as ApresentacaoSlideSolucao} marca={marca} />
                )}
                {slideAtual.tipo === "simulador" && (
                  <PlayerSlideSimuladorCliente slide={slideAtual as ApresentacaoSlideSimulador} marca={marca} />
                )}
                {slideAtual.tipo === "cases" && (
                  <PlayerSlideCasesCliente slide={slideAtual as ApresentacaoSlideCases} marca={marca} />
                )}
                {slideAtual.tipo === "diferenciais" && (
                  <PlayerSlideDiferenciaisCliente slide={slideAtual as ApresentacaoSlideDiferenciais} marca={marca} />
                )}
                {slideAtual.tipo === "proximo_passo" && (
                  <PlayerSlideProximoPassoCliente slide={slideAtual as ApresentacaoSlideProximoPasso} marca={marca} />
                )}
                {slideAtual.tipo === "contato" && (
                  <PlayerSlideContatoCliente slide={slideAtual as ApresentacaoSlideContato} marca={marca} />
                )}
                {slideAtual.tipo === "personalizado" && (
                  <PlayerSlidePersonalizadoCliente slide={slideAtual as ApresentacaoSlidePersonalizado} />
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <Presentation className="mb-4 h-16 w-16 text-muted-foreground" />
              <h3 className="text-xl font-semibold text-muted-foreground mb-2">Nenhum slide disponível</h3>
              <p className="text-sm text-muted-foreground">
                Aguarde o consultor iniciar a apresentação.
              </p>
            </div>
          )}
        </div>

        {/* Overlay de desenhos do quadro branco */}
        {!quadroBrancoAtivo && tracos.length > 0 && slideAtual && (
          <DesenhosOverlay tracos={tracos} />
        )}
      </main>

      {/* Rodapé do cliente */}
      <footer className="border-t border-white/10 bg-[#0F172A]/80 backdrop-blur px-6 py-3 flex items-center justify-between text-xs text-muted-foreground">
        <span>
          <Link2 className="mr-1.5 h-3 w-3" /> {apresentacao.marca === "ademicon" ? "Ademicon" : "Consultor"}
        </span>
        <span>Sistema Operacional do Consultor</span>
      </footer>
    </div>
  );
}

// ============================================
// COMPONENTES DE SLIDE DO CLIENTE (apenas leitura)
// ============================================

function PlayerSlideCapaCliente({ slide, marca }: { slide: ApresentacaoSlideCapa; marca: ApresentacaoMarca }) {
  const cores = MARCA_CORES[marca];
  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-8" style={{ backgroundColor: cores.primaria, color: "white" }}>
      <div className="inline-flex items-center justify-center w-20 h-20 rounded-full mb-6 bg-white/20">
        <Presentation className="h-10 w-10" />
      </div>
      <h1 className="text-4xl md:text-6xl font-bold mb-4 leading-tight">{slide.titulo}</h1>
      {slide.subtitulo && <p className="text-xl md:text-2xl text-white/80 max-w-2xl">{slide.subtitulo}</p>}
      {slide.logoUrl && <img src={slide.logoUrl} alt="Logo" className="mt-8 h-24 object-contain" />}
    </div>
  );
}

function PlayerSlideInstitucionalCliente({ slide, marca }: { slide: ApresentacaoSlideInstitucional; marca: ApresentacaoMarca }) {
  const cores = MARCA_CORES[marca];
  return (
    <div className="flex flex-col h-full p-8" style={{ backgroundColor: "white", color: cores.primaria }}>
      <h2 className="text-3xl font-bold mb-6 border-b-4" style={{ borderColor: cores.primaria, paddingBottom: "0.5rem" }}>
        {slide.conteudo.titulo}
      </h2>
      <p className="text-lg mb-6 leading-relaxed">{slide.conteudo.descricao}</p>
      {slide.conteudo.metricas && slide.conteudo.metricas.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {slide.conteudo.metricas.map((m, i) => (
            <div key={i} className="p-4 rounded-lg border" style={{ borderColor: cores.secundaria, backgroundColor: cores.clara }}>
              <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">{m.label}</p>
              <p className="text-2xl font-bold">{m.valor}</p>
            </div>
          ))}
        </div>
      )}
      {slide.conteudo.logoUrl && (
        <div className="mt-auto pt-6">
          <img src={slide.conteudo.logoUrl} alt="Logo" className="h-16 object-contain opacity-60" />
        </div>
      )}
    </div>
  );
}

function PlayerSlideProblemaCliente({ slide, marca }: { slide: ApresentacaoSlideProblema; marca: ApresentacaoMarca }) {
  const cores = MARCA_CORES[marca];
  return (
    <div className="flex flex-col h-full p-8" style={{ backgroundColor: "white", color: cores.primaria }}>
      <h2 className="text-3xl font-bold mb-6" style={{ color: cores.primaria }}>{slide.conteudo.titulo}</h2>
      <div className="space-y-4">
        {slide.conteudo.itens.map((item, i) => (
          <div key={i} className="flex items-start gap-4 p-4 rounded-lg border" style={{ borderColor: cores.secundaria }}>
            <div className="flex-shrink-0 mt-1" style={{ color: cores.primaria }}>
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold">{item.titulo}</p>
              <p className="text-sm text-muted-foreground">{item.descricao}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PlayerSlideSolucaoCliente({ slide, marca }: { slide: ApresentacaoSlideSolucao; marca: ApresentacaoMarca }) {
  const cores = MARCA_CORES[marca];
  return (
    <div className="flex flex-col h-full p-8" style={{ backgroundColor: "white", color: cores.primaria }}>
      <h2 className="text-3xl font-bold mb-6" style={{ color: cores.primaria }}>{slide.conteudo.titulo}</h2>
      <p className="text-lg mb-8 leading-relaxed">{slide.conteudo.descricao}</p>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {slide.conteudo.beneficios.map((b, i) => (
          <div key={i} className="p-6 rounded-xl border" style={{ borderColor: cores.secundaria, backgroundColor: cores.clara }}>
            <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-4" style={{ backgroundColor: cores.primaria, color: "white" }}>
              <Lightbulb className="h-5 w-5" />
            </div>
            <h3 className="font-semibold mb-2">{b.titulo}</h3>
            <p className="text-sm text-muted-foreground">{b.descricao}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function PlayerSlideSimuladorCliente({ slide, marca }: { slide: ApresentacaoSlideSimulador; marca: ApresentacaoMarca }) {
  const cores = MARCA_CORES[marca];
  return (
    <div className="flex flex-col items-center justify-center h-full p-8" style={{ backgroundColor: "white", color: cores.primaria }}>
      <h2 className="text-3xl font-bold mb-6" style={{ color: cores.primaria }}>{slide.conteudo.titulo}</h2>
      <p className="text-lg mb-8 text-center leading-relaxed">{slide.conteudo.descricao}</p>
      <Button className="px-8 py-3 text-lg" style={{ backgroundColor: cores.primaria, color: "white" }}>
        {slide.conteudo.ctaTexto}
      </Button>
    </div>
  );
}

function PlayerSlideCasesCliente({ slide, marca }: { slide: ApresentacaoSlideCases; marca: ApresentacaoMarca }) {
  const cores = MARCA_CORES[marca];
  return (
    <div className="flex flex-col h-full p-8" style={{ backgroundColor: "white", color: cores.primaria }}>
      <h2 className="text-3xl font-bold mb-6" style={{ color: cores.primaria }}>{slide.conteudo.titulo}</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {slide.conteudo.cases.map((c, i) => (
          <div key={i} className="p-6 rounded-xl border" style={{ borderColor: cores.secundaria, backgroundColor: cores.clara }}>
            <h3 className="font-semibold mb-2">{c.nome}</h3>
            <p className="text-sm text-muted-foreground mb-2">{c.segmento}</p>
            <p className="text-sm font-medium mb-2">{c.resultado}</p>
                {c.depoimento && (
                  <blockquote className="text-sm italic text-muted-foreground border-l-2 pl-3" style={{ borderColor: cores.primaria }}>
                    &quot;{c.depoimento}&quot;
                  </blockquote>
                )}
          </div>
        ))}
      </div>
    </div>
  );
}

function PlayerSlideDiferenciaisCliente({ slide, marca }: { slide: ApresentacaoSlideDiferenciais; marca: ApresentacaoMarca }) {
  const cores = MARCA_CORES[marca];
  return (
    <div className="flex flex-col h-full p-8" style={{ backgroundColor: "white", color: cores.primaria }}>
      <h2 className="text-3xl font-bold mb-6" style={{ color: cores.primaria }}>{slide.conteudo.titulo}</h2>
      <div className="space-y-4">
        {slide.conteudo.diferenciais.map((d, i) => (
          <div key={i} className="flex items-start gap-4 p-4 rounded-lg border" style={{ borderColor: cores.secundaria }}>
            <div className="flex-shrink-0 mt-1" style={{ color: cores.primaria }}>
              <Star className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold">{d.titulo}</p>
              <p className="text-sm text-muted-foreground">{d.descricao}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PlayerSlideProximoPassoCliente({ slide, marca }: { slide: ApresentacaoSlideProximoPasso; marca: ApresentacaoMarca }) {
  const cores = MARCA_CORES[marca];
  return (
    <div className="flex flex-col h-full p-8" style={{ backgroundColor: "white", color: cores.primaria }}>
      <h2 className="text-3xl font-bold mb-6" style={{ color: cores.primaria }}>{slide.conteudo.titulo}</h2>
      <p className="text-lg mb-6 leading-relaxed">{slide.conteudo.descricao}</p>
      <div className="space-y-3">
        {slide.conteudo.passos.map((p, i) => (
          <div key={i} className="flex items-start gap-3 p-4 rounded-xl border" style={{ borderColor: cores.secundaria, backgroundColor: cores.clara }}>
            <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold" style={{ backgroundColor: cores.primaria, color: "white" }}>
              {p.numero}
            </div>
            <div>
              <p className="font-semibold">{p.titulo}</p>
              <p className="text-sm text-muted-foreground">{p.descricao}</p>
            </div>
          </div>
        ))}
      </div>
      {slide.conteudo.ctaTexto && (
        <div className="mt-8 pt-6 border-t" style={{ borderColor: cores.secundaria }}>
          <Button className="w-full" style={{ backgroundColor: cores.primaria, color: "white" }}>
            {slide.conteudo.ctaTexto}
          </Button>
        </div>
      )}
    </div>
  );
}

function PlayerSlideContatoCliente({ slide, marca }: { slide: ApresentacaoSlideContato; marca: ApresentacaoMarca }) {
  const cores = MARCA_CORES[marca];
  return (
    <div className="flex flex-col items-center justify-center h-full p-8 text-center" style={{ backgroundColor: "white", color: cores.primaria }}>
      <h2 className="text-3xl font-bold mb-6" style={{ color: cores.primaria }}>{slide.conteudo.titulo}</h2>
      <p className="text-lg mb-8 leading-relaxed">{slide.conteudo.descricao}</p>
      <div className="space-y-3 max-w-md mx-auto">
        <div className="flex items-center gap-3">
          <Phone className="h-5 w-5" style={{ color: cores.primaria }} />
          <p className="font-semibold">{slide.conteudo.consultorNome}</p>
        </div>
        <div className="flex items-center gap-3">
          <Phone className="h-5 w-5" style={{ color: cores.primaria }} />
          <p>{slide.conteudo.consultorTelefone}</p>
        </div>
        <div className="flex items-center gap-3">
          <Mail className="h-5 w-5" style={{ color: cores.primaria }} />
          <p>{slide.conteudo.consultorEmail}</p>
        </div>
      </div>
      {slide.conteudo.qrCodeUrl && (
        <div className="mt-8">
          <img src={slide.conteudo.qrCodeUrl} alt="QR Code" className="w-32 h-32 mx-auto" />
          <p className="mt-2 text-sm text-muted-foreground">Escaneie para salvar o contato</p>
        </div>
      )}
    </div>
  );
}

function PlayerSlidePersonalizadoCliente({ slide }: { slide: ApresentacaoSlidePersonalizado }) {
  return (
    <div className="p-8" style={{ backgroundColor: "white" }}>
      <div dangerouslySetInnerHTML={{ __html: slide.conteudo.html }} />
    </div>
  );
}

// ============================================
// QUADRO BRANCO DO CLIENTE
// ============================================

function QuadroBrancoCliente({ tracos }: { tracos: TracoDesenho[] }) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [dpr, setDpr] = React.useState(1);

  const redesenharCanvas = React.useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    setDpr(dpr);
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    tracos.forEach((traco) => {
      if (traco.pontos.length === 0) return;
      ctx.beginPath();
      ctx.moveTo(traco.pontos[0].x, traco.pontos[0].y);
      for (let i = 1; i < traco.pontos.length; i++) {
        ctx.lineTo(traco.pontos[i].x, traco.pontos[i].y);
      }
      
      if (traco.tipo === "borracha") {
        ctx.globalCompositeOperation = "destination-out";
        ctx.strokeStyle = "rgba(0,0,0,1)";
        ctx.lineWidth = traco.espessura * 2;
      } else {
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = traco.cor;
        ctx.lineWidth = traco.espessura;
        ctx.globalAlpha = traco.tipo === "marca-texto" ? 0.5 : 1;
      }
      
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    });
  }, [tracos]);

  React.useEffect(() => {
    redesenharCanvas();
    const handleResize = () => redesenharCanvas();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [redesenharCanvas]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full bg-white"
      style={{ touchAction: "none" }}
    />
  );
}

// ============================================
// OVERLAY DE DESENHOS (posicionamento absoluto sobre o conteúdo)
// ============================================

function DesenhosOverlay({ tracos }: { tracos: TracoDesenho[] }) {
  return (
    <div className="absolute inset-0 pointer-events-none">
      {tracos.map((traco) => (
        <svg
          key={traco.id}
          className="absolute inset-0 pointer-events-none"
          width="100%"
          height="100%"
        >
          <polyline
            points={traco.pontos.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke={traco.cor}
            strokeWidth={traco.espessura}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={traco.tipo === "marca-texto" ? 0.5 : 1}
          />
        </svg>
      ))}
    </div>
  );
}
 
function TelaClienteWrapper() {
  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center">Carregando...</div>}>
      <TelaCliente />
    </Suspense>
  );
}
 
export default TelaClienteWrapper;
