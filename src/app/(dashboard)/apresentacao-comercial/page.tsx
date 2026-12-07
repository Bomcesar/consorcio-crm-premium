"use client";

export const dynamic = "force-dynamic";

import * as React from "react";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectItem,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/components/ui/toast";
import {
  Loader2,
  Plus,
  Copy,
  Trash2,
  Edit,
  Eye,
  Presentation,
  LayoutDashboard,
  ChevronLeft,
  ChevronRight,
  Building2,
  User,
  Calculator,
  ArrowRight,
  Menu,
  X,
  Save,
  Zap,
  Star,
  Award,
  AlertTriangle,
  Lightbulb,
  Phone,
  Mail,
  QrCode,
  Image,
  FileText,
  Settings,
  Palette,
  Layers,
  Users,
  Play,
  CheckCircle2,
  Link2,
  RotateCcw,
  RotateCw,
  Eraser,
  RefreshCw,
  PenTool,
  Highlighter,
} from "lucide-react";

import {
  getApresentacoes,
  getApresentacaoAtiva,
  criarApresentacao,
  atualizarApresentacao,
  excluirApresentacao,
  duplicarApresentacao,
  definirComoAtiva,
  getIndicadoresInstitucionais,
  getApresentacaoById,
  criarReuniaoComercial,
  atualizarReuniaoComercial,
  finalizarReuniaoComercial,
  vincularSimulacaoReuniao,
} from "@/repositories/client/apresentacao-comercial/apresentacao-comercial.repository";

import type {
  ApresentacaoComercial,
  ApresentacaoSlide,
  ApresentacaoMarca,
  ApresentacaoSlideTipo,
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
  ReuniaoComercial,
  ReuniaoObjecao,
  ReuniaoDecisao,
  ReuniaoProximoPasso,
} from "@/lib/apresentacao-comercial/types";

import {
  ReuniaoEtapa,
  SLIDES_POR_ETAPA,
  getMarcaParaEtapa,
  MARCA_CORES,
  SLIDE_ICONES,
  SLIDE_TIPOS_LABEL,
  REUNIAO_ETAPA_LABEL,
  PontoDesenho,
  TracoDesenho,
  ModoExibicaoCliente,
  MensagemSincronizacao,
} from "@/lib/apresentacao-comercial/types";

type ModoVisualizacao = "apresentacao" | "editor" | "reuniao";

const SLIDE_TIPOS: { value: ApresentacaoSlideTipo; label: string; icone: string }[] = [
  { value: "capa", label: "Capa", icone: "presentation" },
  { value: "institucional", label: "Institucional", icone: "building-2" },
  { value: "problema", label: "Problema", icone: "alert-triangle" },
  { value: "solucao", label: "Solução", icone: "lightbulb" },
  { value: "simulador", label: "Simulador", icone: "calculator" },
  { value: "cases", label: "Cases", icone: "star" },
  { value: "diferenciais", label: "Diferenciais", icone: "award" },
  { value: "proximo_passo", label: "Próximo Passo", icone: "arrow-right-circle" },
  { value: "contato", label: "Contato", icone: "phone" },
  { value: "personalizado", label: "Personalizado", icone: "edit" },
];

const ICONES_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  presentation: Presentation,
  "building-2": Building2,
  "alert-triangle": AlertTriangle,
  lightbulb: Lightbulb,
  calculator: Calculator,
  star: Star,
  award: Award,
  "arrow-right-circle": ArrowRight,
  phone: Phone,
  edit: Edit,
  user: User,
  mail: Mail,
  qrcode: QrCode,
  image: Image,
  "file-text": FileText,
  zap: Zap,
  settings: Settings,
  palette: Palette,
  layers: Layers,
};

function getIconeComponent(nome: string) {
  return ICONES_MAP[nome] || Presentation;
}

function IconeDinamico({ nome, className, style }: { nome: string; className?: string; style?: React.CSSProperties }) {
  const Icon = getIconeComponent(nome);
  return <span style={style}><Icon className={className} /></span>;
}

// ============================================
// COMPONENTES DE EDIÇÃO DE SLIDES
// ============================================

function EditorSlide({
  slide,
  index,
  total,
  marca,
  onUpdate,
  onAddSlide,
}: {
  slide: ApresentacaoSlide;
  index: number;
  total: number;
  marca: ApresentacaoMarca;
  onUpdate: (updates: Partial<ApresentacaoSlide>) => void;
  onAddSlide: (tipo: ApresentacaoSlideTipo) => void;
}) {
  const corMarca = MARCA_CORES[marca];

  const renderConteudo = () => {
    switch (slide.tipo) {
      case "capa":
        return <EditorSlideCapa slide={slide as ApresentacaoSlideCapa} onUpdate={onUpdate} />;
      case "institucional":
        return <EditorSlideInstitucional slide={slide as ApresentacaoSlideInstitucional} onUpdate={onUpdate} />;
      case "problema":
        return <EditorSlideProblema slide={slide as ApresentacaoSlideProblema} onUpdate={onUpdate} />;
      case "solucao":
        return <EditorSlideSolucao slide={slide as ApresentacaoSlideSolucao} onUpdate={onUpdate} />;
      case "simulador":
        return <EditorSlideSimulador slide={slide as ApresentacaoSlideSimulador} onUpdate={onUpdate} />;
      case "cases":
        return <EditorSlideCases slide={slide as ApresentacaoSlideCases} onUpdate={onUpdate} />;
      case "diferenciais":
        return <EditorSlideDiferenciais slide={slide as ApresentacaoSlideDiferenciais} onUpdate={onUpdate} />;
      case "proximo_passo":
        return <EditorSlideProximoPasso slide={slide as ApresentacaoSlideProximoPasso} onUpdate={onUpdate} />;
      case "contato":
        return <EditorSlideContato slide={slide as ApresentacaoSlideContato} onUpdate={onUpdate} />;
      case "personalizado":
        return <EditorSlidePersonalizado slide={slide as ApresentacaoSlidePersonalizado} onUpdate={onUpdate} />;
      default:
        return <div className="text-center text-muted-foreground">Tipo de slide não suportado</div>;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header do Slide */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg text-white" style={{ backgroundColor: corMarca.primaria }}>
            <IconeDinamico nome={SLIDE_ICONES[slide.tipo]} className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">{slide.titulo || SLIDE_TIPOS_LABEL[slide.tipo]}</h2>
            <p className="text-sm text-muted-foreground">Slide {index + 1} de {total} • {SLIDE_TIPOS_LABEL[slide.tipo]}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Select value={slide.tipo} onValueChange={(v) => onUpdate({ tipo: v as ApresentacaoSlideTipo })} className="w-48">
            <option value="" disabled>Tipo</option>
            {SLIDE_TIPOS.map((t) => (
              <SelectItem key={t.value} value={t.value}>
                {t.label}
              </SelectItem>
            ))}
          </Select>
          <Button variant="outline" size="sm" onClick={() => onUpdate({ ativo: !slide.ativo })}>
            {slide.ativo ? `Ativo` : `Inativo`}
          </Button>
        </div>
      </div>

      {/* Conteúdo do Slide */}
      <Card className="overflow-hidden" style={{ borderColor: corMarca.secundaria }}>
        <CardContent className="p-6">{renderConteudo()}</CardContent>
      </Card>

      {/* Navegação */}
      <div className="flex items-center justify-between">
        <Button variant="outline" size="sm" onClick={() => onAddSlide("personalizado")}>
          <Plus className="mr-2 h-4 w-4" />
          Adicionar Slide
        </Button>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          {index > 0 && <span>← Slide anterior</span>}
          {index < total - 1 && <span>Próximo slide →</span>}
        </div>
      </div>
    </div>
  );
}

function EditorSlideCapa({ slide, onUpdate }: { slide: ApresentacaoSlideCapa; onUpdate: (u: Partial<ApresentacaoSlide>) => void }) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Título</Label>
        <Input value={slide.titulo} onChange={(e) => onUpdate({ titulo: e.target.value })} placeholder="Título da apresentação" />
      </div>
      <div className="space-y-2">
        <Label>Subtítulo</Label>
        <Input value={slide.subtitulo} onChange={(e) => onUpdate({ subtitulo: e.target.value })} placeholder="Subtítulo ou slogan" />
      </div>
      <div className="space-y-2">
        <Label>URL do Logo (opcional)</Label>
        <Input value={slide.logoUrl || ""} onChange={(e) => onUpdate({ logoUrl: e.target.value })} placeholder="https://..." />
      </div>
      <div className="space-y-2">
        <Label>Imagem de Fundo (opcional)</Label>
        <Input value={slide.imagemFundo || ""} onChange={(e) => onUpdate({ imagemFundo: e.target.value })} placeholder="https://..." />
      </div>
    </div>
  );
}

function EditorSlideInstitucional({ slide, onUpdate }: { slide: ApresentacaoSlideInstitucional; onUpdate: (u: Partial<ApresentacaoSlide>) => void }) {
  const [metricas, setMetricas] = React.useState(slide.conteudo.metricas || []);

  const atualizarMetricas = (novas: typeof metricas) => {
    setMetricas(novas);
    onUpdate({ conteudo: { ...slide.conteudo, metricas: novas } });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Título</Label>
        <Input value={slide.conteudo.titulo} onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, titulo: e.target.value } })} />
      </div>
      <div className="space-y-2">
        <Label>Descrição</Label>
        <textarea
          className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm"
          value={slide.conteudo.descricao}
          onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, descricao: e.target.value } })}
        />
      </div>
      <div className="space-y-2">
        <Label>Métricas</Label>
        <div className="space-y-2">
          {metricas.map((m, i) => (
            <div key={i} className="flex gap-2">
              <Input placeholder="Label" value={m.label} onChange={(e) => atualizarMetricas(metricas.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
              <Input placeholder="Valor" value={m.valor} onChange={(e) => atualizarMetricas(metricas.map((x, j) => (j === i ? { ...x, valor: e.target.value } : x)))} />
              <Button variant="ghost" size="icon" onClick={() => atualizarMetricas(metricas.filter((_, j) => j !== i))}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => atualizarMetricas([...metricas, { label: "", valor: "" }])}>
            <Plus className="mr-2 h-4 w-4" /> Adicionar Métrica
          </Button>
        </div>
      </div>
    </div>
  );
}

function EditorSlideProblema({ slide, onUpdate }: { slide: ApresentacaoSlideProblema; onUpdate: (u: Partial<ApresentacaoSlide>) => void }) {
  const [itens, setItens] = React.useState<Array<{ icone: string; titulo: string; descricao: string }>>(slide.conteudo.itens || []);

  const atualizarItens = (novos: typeof itens) => {
    setItens(novos);
    onUpdate({ conteudo: { ...slide.conteudo, itens: novos } });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Título</Label>
        <Input value={slide.conteudo.titulo} onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, titulo: e.target.value } })} />
      </div>
      <div className="space-y-2">
        <Label>Itens do Problema</Label>
        <div className="space-y-2">
          {itens.map((item, i) => (
            <div key={i} className="flex gap-2">
              <Input
                placeholder="Ícone (ex: alert-triangle)"
                value={item.icone}
                onChange={(e) => atualizarItens(itens.map((x, j) => (j === i ? { ...x, icone: e.target.value } : x)))}
                className="w-24"
              />
              <Input
                placeholder="Título do problema"
                value={item.titulo}
                onChange={(e) => atualizarItens(itens.map((x, j) => (j === i ? { ...x, titulo: e.target.value } : x)))}
                className="flex-1"
              />
              <Input
                placeholder="Descrição"
                value={item.descricao}
                onChange={(e) => atualizarItens(itens.map((x, j) => (j === i ? { ...x, descricao: e.target.value } : x)))}
                className="flex-1"
              />
              <Button variant="ghost" size="icon" onClick={() => atualizarItens(itens.filter((_, j) => j !== i))}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => atualizarItens([...itens, { icone: "alert-triangle", titulo: "", descricao: "" }])} >
            <Plus className="mr-2 h-4 w-4" /> Adicionar Item
          </Button>
        </div>
      </div>
      <div className="space-y-2">
        <Label>Conteúdo HTML (opcional)</Label>
        <textarea
          className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm"
          value={slide.conteudo.html || ""}
          onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, html: e.target.value } })}
          placeholder="HTML personalizado para este slide..."
        />
      </div>
    </div>
  );
}

function EditorSlideSolucao({ slide, onUpdate }: { slide: ApresentacaoSlideSolucao; onUpdate: (u: Partial<ApresentacaoSlide>) => void }) {
  const [beneficios, setBeneficios] = React.useState<Array<{ icone: string; titulo: string; descricao: string }>>(slide.conteudo.beneficios || []);

  const atualizarBeneficios = (novos: typeof beneficios) => {
    setBeneficios(novos);
    onUpdate({ conteudo: { ...slide.conteudo, beneficios: novos } });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Título</Label>
        <Input value={slide.conteudo.titulo} onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, titulo: e.target.value } })} />
      </div>
      <div className="space-y-2">
        <Label>Descrição</Label>
        <textarea
          className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm"
          value={slide.conteudo.descricao}
          onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, descricao: e.target.value } })}
        />
      </div>
      <div className="space-y-2">
        <Label>Benefícios</Label>
        <div className="space-y-2">
          {beneficios.map((b, i) => (
            <div key={i} className="flex gap-2">
              <Input
                placeholder="Ícone (ex: check-circle)"
                value={b.icone}
                onChange={(e) => atualizarBeneficios(beneficios.map((x, j) => (j === i ? { ...x, icone: e.target.value } : x)))}
                className="w-24"
              />
              <Input
                placeholder="Título do benefício"
                value={b.titulo}
                onChange={(e) => atualizarBeneficios(beneficios.map((x, j) => (j === i ? { ...x, titulo: e.target.value } : x)))}
                className="flex-1"
              />
              <Input
                placeholder="Descrição"
                value={b.descricao}
                onChange={(e) => atualizarBeneficios(beneficios.map((x, j) => (j === i ? { ...x, descricao: e.target.value } : x)))}
                className="flex-1"
              />
              <Button variant="ghost" size="icon" onClick={() => atualizarBeneficios(beneficios.filter((_, j) => j !== i))}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => atualizarBeneficios([...beneficios, { icone: "check-circle", titulo: "", descricao: "" }])} >
            <Plus className="mr-2 h-4 w-4" /> Adicionar Benefício
          </Button>
        </div>
      </div>
    </div>
  );
}

function EditorSlideSimulador({ slide, onUpdate }: { slide: ApresentacaoSlideSimulador; onUpdate: (u: Partial<ApresentacaoSlide>) => void }) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Título</Label>
        <Input value={slide.conteudo.titulo} onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, titulo: e.target.value } })} />
      </div>
      <div className="space-y-2">
        <Label>Descrição</Label>
        <textarea
          className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm"
          value={slide.conteudo.descricao}
          onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, descricao: e.target.value } })}
        />
      </div>
      <div className="space-y-2">
        <Label>Texto do Botão (CTA)</Label>
        <Input value={slide.conteudo.ctaTexto} onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, ctaTexto: e.target.value } })} />
      </div>
      <div className="space-y-2">
        <Label>Link do Botão (CTA)</Label>
        <Input value={slide.conteudo.ctaLink} onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, ctaLink: e.target.value } })} placeholder="/credito-investimento/simulador" />
      </div>
    </div>
  );
}

function EditorSlideCases({ slide, onUpdate }: { slide: ApresentacaoSlideCases; onUpdate: (u: Partial<ApresentacaoSlide>) => void }) {
  const [cases, setCases] = React.useState(slide.conteudo.cases || []);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Título</Label>
        <Input value={slide.conteudo.titulo} onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, titulo: e.target.value } })} />
      </div>
      <div className="space-y-2">
        <Label>Cases de Sucesso</Label>
        <div className="space-y-4">
          {cases.map((c, i) => (
            <div key={i} className="space-y-2 p-4 border rounded-lg">
              <div className="flex gap-2">
                <Input placeholder="Nome do Cliente" value={c.nome} onChange={(e) => setCases(cases.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)))} className="flex-1" />
                <Input placeholder="Segmento" value={c.segmento} onChange={(e) => setCases(cases.map((x, j) => (j === i ? { ...x, segmento: e.target.value } : x)))} className="flex-1" />
                <Button variant="ghost" size="icon" onClick={() => setCases(cases.filter((_, j) => j !== i))}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
              <div className="space-y-2">
                <textarea
                  placeholder="Resultado obtido"
                  value={c.resultado}
                  onChange={(e) => setCases(cases.map((x, j) => (j === i ? { ...x, resultado: e.target.value } : x)))}
                  className="w-full min-h-[60px] rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
                <textarea
                  placeholder="Depoimento (opcional)"
                  value={c.depoimento || ""}
                  onChange={(e) => setCases(cases.map((x, j) => (j === i ? { ...x, depoimento: e.target.value } : x)))}
                  className="w-full min-h-[60px] rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => setCases([...cases, { nome: "", segmento: "", resultado: "" }])}>
            <Plus className="mr-2 h-4 w-4" /> Adicionar Case
          </Button>
        </div>
      </div>
    </div>
  );
}

function EditorSlideDiferenciais({ slide, onUpdate }: { slide: ApresentacaoSlideDiferenciais; onUpdate: (u: Partial<ApresentacaoSlide>) => void }) {
  const [diferenciais, setDiferenciais] = React.useState(slide.conteudo.diferenciais || []);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Título</Label>
        <Input value={slide.conteudo.titulo} onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, titulo: e.target.value } })} />
      </div>
      <div className="space-y-2">
        <Label>Diferenciais</Label>
        <div className="space-y-2">
          {diferenciais.map((d, i) => (
            <div key={i} className="space-y-2 p-4 border rounded-lg">
              <div className="flex gap-2">
                <Input placeholder="Ícone" value={d.icone} onChange={(e) => setDiferenciais(diferenciais.map((x, j) => (j === i ? { ...x, icone: e.target.value } : x)))} className="w-40" />
                <Input placeholder="Título" value={d.titulo} onChange={(e) => setDiferenciais(diferenciais.map((x, j) => (j === i ? { ...x, titulo: e.target.value } : x)))} className="flex-1" />
                <Button variant="ghost" size="icon" onClick={() => setDiferenciais(diferenciais.filter((_, j) => j !== i))}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
              <textarea
                placeholder="Descrição"
                value={d.descricao}
                onChange={(e) => setDiferenciais(diferenciais.map((x, j) => (j === i ? { ...x, descricao: e.target.value } : x)))}
                className="w-full min-h-[60px] rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => setDiferenciais([...diferenciais, { icone: "shield", titulo: "", descricao: "" }])}>
            <Plus className="mr-2 h-4 w-4" /> Adicionar Diferencial
          </Button>
        </div>
      </div>
    </div>
  );
}

function EditorSlideProximoPasso({ slide, onUpdate }: { slide: ApresentacaoSlideProximoPasso; onUpdate: (u: Partial<ApresentacaoSlide>) => void }) {
  const [passos, setPassos] = React.useState(slide.conteudo.passos || []);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Título</Label>
        <Input value={slide.conteudo.titulo} onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, titulo: e.target.value } })} />
      </div>
      <div className="space-y-2">
        <Label>Descrição</Label>
        <textarea
          className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm"
          value={slide.conteudo.descricao}
          onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, descricao: e.target.value } })}
        />
      </div>
      <div className="space-y-2">
        <Label>Passos</Label>
        <div className="space-y-2">
          {passos.map((p, i) => (
            <div key={i} className="space-y-2 p-4 border rounded-lg">
              <div className="flex gap-2">
                <Input placeholder="Número" value={p.numero} onChange={(e) => setPassos(passos.map((x, j) => (j === i ? { ...x, numero: parseInt(e.target.value) || 0 } : x)))} className="w-24" />
                <Input placeholder="Título" value={p.titulo} onChange={(e) => setPassos(passos.map((x, j) => (j === i ? { ...x, titulo: e.target.value } : x)))} className="flex-1" />
                <Button variant="ghost" size="icon" onClick={() => setPassos(passos.filter((_, j) => j !== i))}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
              <textarea
                placeholder="Descrição"
                value={p.descricao}
                onChange={(e) => setPassos(passos.map((x, j) => (j === i ? { ...x, descricao: e.target.value } : x)))}
                className="w-full min-h-[60px] rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => setPassos([...passos, { numero: passos.length + 1, titulo: "", descricao: "" }])}>
            <Plus className="mr-2 h-4 w-4" /> Adicionar Passo
          </Button>
        </div>
      </div>
      <div className="space-y-2">
        <Label>Texto do Botão (CTA)</Label>
        <Input value={slide.conteudo.ctaTexto} onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, ctaTexto: e.target.value } })} />
      </div>
      <div className="space-y-2">
        <Label>Link do Botão (CTA)</Label>
        <Input value={slide.conteudo.ctaLink} onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, ctaLink: e.target.value } })} placeholder="/agenda" />
      </div>
    </div>
  );
}

function EditorSlideContato({ slide, onUpdate }: { slide: ApresentacaoSlideContato; onUpdate: (u: Partial<ApresentacaoSlide>) => void }) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Título</Label>
        <Input value={slide.conteudo.titulo} onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, titulo: e.target.value } })} />
      </div>
      <div className="space-y-2">
        <Label>Descrição</Label>
        <textarea
          className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm"
          value={slide.conteudo.descricao}
          onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, descricao: e.target.value } })}
        />
      </div>
      <div className="space-y-2">
        <Label>Nome do Consultor</Label>
        <Input value={slide.conteudo.consultorNome} onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, consultorNome: e.target.value } })} />
      </div>
      <div className="space-y-2">
        <Label>Telefone/WhatsApp</Label>
        <Input value={slide.conteudo.consultorTelefone} onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, consultorTelefone: e.target.value } })} />
      </div>
      <div className="space-y-2">
        <Label>E-mail</Label>
        <Input value={slide.conteudo.consultorEmail} onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, consultorEmail: e.target.value } })} type="email" />
      </div>
      <div className="space-y-2">
        <Label>URL da Foto (opcional)</Label>
        <Input value={slide.conteudo.consultorFoto || ""} onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, consultorFoto: e.target.value } })} placeholder="https://..." />
      </div>
      <div className="space-y-2">
        <Label>URL do QR Code (opcional)</Label>
        <Input value={slide.conteudo.qrCodeUrl || ""} onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, qrCodeUrl: e.target.value } })} placeholder="https://..." />
      </div>
    </div>
  );
}

function EditorSlidePersonalizado({ slide, onUpdate }: { slide: ApresentacaoSlidePersonalizado; onUpdate: (u: Partial<ApresentacaoSlide>) => void }) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Título</Label>
        <Input value={slide.conteudo.titulo} onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, titulo: e.target.value } })} />
      </div>
      <div className="space-y-2">
        <Label>Conteúdo HTML</Label>
        <textarea
          className="w-full min-h-[200px] rounded-md border border-input bg-background px-3 py-2 text-sm font-mono"
          value={slide.conteudo.html}
          onChange={(e) => onUpdate({ conteudo: { ...slide.conteudo, html: e.target.value } })}
          placeholder="<div>Seu HTML aqui...</div>"
        />
      </div>
    </div>
  );
}

// ============================================
// COMPONENTES DE APRESENTAÇÃO (PLAYER)
// ============================================

function PlayerSlideCapa({ slide, marca }: { slide: ApresentacaoSlideCapa; marca: ApresentacaoMarca }) {
  const corMarca = MARCA_CORES[marca];
  return (
    <div className="flex h-[60vh] min-h-[400px] flex-col items-center justify-center p-12 text-center relative overflow-hidden" style={{ backgroundColor: corMarca.primaria, color: "white" }}>
      {slide.imagemFundo && (
        <div className="absolute inset-0 -z-10 bg-cover bg-center opacity-20" style={{ backgroundImage: `url(${slide.imagemFundo})` }} />
      )}
      {slide.logoUrl && <img src={slide.logoUrl} alt="Logo" className="h-20 w-auto mb-6" />}
      <h1 className="text-4xl md:text-6xl font-bold mb-4">{slide.titulo}</h1>
      <p className="text-xl md:text-2xl opacity-90 max-w-2xl">{slide.subtitulo}</p>
      <div className="mt-8 flex items-center justify-center gap-4 text-sm opacity-70">
        <span>{marca === "ademicon" ? `Apresentação Institucional Ademicon` : `Apresentação do Consultor`}</span>
      </div>
    </div>
  );
}

function PlayerSlideInstitucional({ slide, marca }: { slide: ApresentacaoSlideInstitucional; marca: ApresentacaoMarca }) {
  const corMarca = MARCA_CORES[marca];
  return (
    <div className="p-8 md:p-12 space-y-8" style={{ backgroundColor: corMarca.clara }}>
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4" style={{ backgroundColor: corMarca.primaria, color: "white" }}>
          <Building2 className="h-8 w-8" />
        </div>
        <h2 className="text-3xl md:text-4xl font-bold mb-4" style={{ color: corMarca.primaria }}>{slide.conteudo.titulo}</h2>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">{slide.conteudo.descricao}</p>
      </div>
      {slide.conteudo.metricas && slide.conteudo.metricas.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {slide.conteudo.metricas.map((m, i) => (
            <Card key={i} className="text-center" style={{ borderColor: corMarca.secundaria }}>
              <CardContent className="py-6">
                <div className="text-3xl md:text-4xl font-bold" style={{ color: corMarca.primaria }}>{m.valor}</div>
                <div className="text-sm text-muted-foreground">{m.label}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function PlayerSlideProblema({ slide, marca }: { slide: ApresentacaoSlideProblema; marca: ApresentacaoMarca }) {
  const corMarca = MARCA_CORES[marca];
  return (
    <div className="p-8 md:p-12 space-y-8" style={{ backgroundColor: corMarca.clara }}>
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4" style={{ backgroundColor: corMarca.primaria, color: "white" }}>
          <AlertTriangle className="h-8 w-8" />
        </div>
        <h2 className="text-3xl md:text-4xl font-bold mb-4" style={{ color: corMarca.primaria }}>{slide.conteudo.titulo}</h2>
      </div>
      <div className="space-y-4 max-w-3xl mx-auto">
        {slide.conteudo.itens?.map((item, i) => (
          <div key={i} className="flex gap-4 p-4 rounded-xl" style={{ backgroundColor: "white", border: `1px solid ${corMarca.secundaria}` }}>
            <div className="flex shrink-0 items-center justify-center w-10 h-10 rounded-full text-white" style={{ backgroundColor: corMarca.primaria }}>
              {i + 1}
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-lg">{item.titulo}</h3>
              <p className="text-muted-foreground mt-1">{item.descricao}</p>
            </div>
          </div>
        ))}
      </div>
      {slide.conteudo.html && (
        <div className="mt-8" style={{ backgroundColor: "white", border: `1px solid ${corMarca.secundaria}` }}>
          <div dangerouslySetInnerHTML={{ __html: slide.conteudo.html }} />
        </div>
      )}
    </div>
  );
}

function PlayerSlideSolucao({ slide, marca }: { slide: ApresentacaoSlideSolucao; marca: ApresentacaoMarca }) {
  const corMarca = MARCA_CORES[marca];
  return (
    <div className="p-8 md:p-12 space-y-8" style={{ backgroundColor: corMarca.clara }}>
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4" style={{ backgroundColor: corMarca.primaria, color: "white" }}>
          <Lightbulb className="h-8 w-8" />
        </div>
        <h2 className="text-3xl md:text-4xl font-bold mb-4" style={{ color: corMarca.primaria }}>{slide.conteudo.titulo}</h2>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">{slide.conteudo.descricao}</p>
      </div>
      {slide.conteudo.beneficios && slide.conteudo.beneficios.length > 0 && (
        <div className="space-y-4 max-w-3xl mx-auto">
          {slide.conteudo.beneficios.map((beneficio, i) => (
            <div key={i} className="flex gap-4 p-4 rounded-xl" style={{ backgroundColor: "white", border: `1px solid ${corMarca.secundaria}` }}>
              <div className="flex shrink-0 items-center justify-center w-10 h-10 rounded-full text-white" style={{ backgroundColor: corMarca.primaria }}>
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg">{beneficio.titulo}</h3>
                <p className="text-muted-foreground mt-1">{beneficio.descricao}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PlayerSlideSimulador({ slide, marca }: { slide: ApresentacaoSlideSimulador; marca: ApresentacaoMarca }) {
  const corMarca = MARCA_CORES[marca];
  return (
    <div className="p-8 md:p-12 space-y-8 text-center" style={{ backgroundColor: corMarca.clara }}>
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4" style={{ backgroundColor: corMarca.primaria, color: "white" }}>
        <Calculator className="h-8 w-8" />
      </div>
      <h2 className="text-3xl md:text-4xl font-bold mb-4" style={{ color: corMarca.primaria }}>{slide.conteudo.titulo}</h2>
      <p className="text-lg text-muted-foreground max-w-2xl mx-auto">{slide.conteudo.descricao}</p>
      <Button size="lg" style={{ backgroundColor: corMarca.primaria }} onClick={() => window.open(slide.conteudo.ctaLink, "_blank")}>
        <ArrowRight className="mr-2 h-5 w-5" />
        {slide.conteudo.ctaTexto}
      </Button>
    </div>
  );
}

function PlayerSlideCases({ slide, marca }: { slide: ApresentacaoSlideCases; marca: ApresentacaoMarca }) {
  const corMarca = MARCA_CORES[marca];
  return (
    <div className="p-8 md:p-12 space-y-8" style={{ backgroundColor: corMarca.clara }}>
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4" style={{ backgroundColor: corMarca.primaria, color: "white" }}>
          <Star className="h-8 w-8" />
        </div>
        <h2 className="text-3xl md:text-4xl font-bold mb-4" style={{ color: corMarca.primaria }}>{slide.conteudo.titulo}</h2>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {slide.conteudo.cases?.map((c, i) => (
          <Card key={i} className="h-full" style={{ borderColor: corMarca.secundaria }}>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-2" style={{ color: corMarca.primaria }}>{c.nome}</h3>
              <p className="text-sm text-muted-foreground mb-3">{c.segmento}</p>
              <p className="text-sm mb-3">{c.resultado}</p>
              {c.depoimento && (
                <blockquote className="border-l-2 italic text-sm" style={{ borderColor: corMarca.primaria, paddingLeft: "1rem" }}>
                  {`"${c.depoimento}"`}
                </blockquote>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function PlayerSlideDiferenciais({ slide, marca }: { slide: ApresentacaoSlideDiferenciais; marca: ApresentacaoMarca }) {
  const corMarca = MARCA_CORES[marca];
  return (
    <div className="p-8 md:p-12 space-y-8" style={{ backgroundColor: corMarca.clara }}>
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4" style={{ backgroundColor: corMarca.primaria, color: "white" }}>
          <Award className="h-8 w-8" />
        </div>
        <h2 className="text-3xl md:text-4xl font-bold mb-4" style={{ color: corMarca.primaria }}>{slide.conteudo.titulo}</h2>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {slide.conteudo.diferenciais?.map((d, i) => (
          <div key={i} className="p-6 rounded-xl text-center" style={{ backgroundColor: "white", border: `1px solid ${corMarca.secundaria}` }}>
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full mb-4 mx-auto" style={{ backgroundColor: corMarca.primaria, color: "white" }}>
              <IconeDinamico nome={d.icone} className="h-7 w-7" />
            </div>
            <h3 className="text-lg font-semibold mb-2" style={{ color: corMarca.primaria }}>{d.titulo}</h3>
            <p className="text-sm text-muted-foreground">{d.descricao}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function PlayerSlideProximoPasso({ slide, marca }: { slide: ApresentacaoSlideProximoPasso; marca: ApresentacaoMarca }) {
  const corMarca = MARCA_CORES[marca];
  return (
    <div className="p-8 md:p-12 space-y-8" style={{ backgroundColor: corMarca.clara }}>
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4" style={{ backgroundColor: corMarca.primaria, color: "white" }}>
          <ArrowRight className="h-8 w-8" />
        </div>
        <h2 className="text-3xl md:text-4xl font-bold mb-4" style={{ color: corMarca.primaria }}>{slide.conteudo.titulo}</h2>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">{slide.conteudo.descricao}</p>
      </div>
      <div className="space-y-6">
        {slide.conteudo.passos?.map((p, i) => (
          <div key={i} className="flex gap-6 p-6 rounded-xl" style={{ backgroundColor: "white", border: `1px solid ${corMarca.secundaria}` }}>
            <div className="flex shrink-0 items-center justify-center w-16 h-16 rounded-full text-white font-bold text-2xl" style={{ backgroundColor: corMarca.primaria }}>
              {p.numero}
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-semibold" style={{ color: corMarca.primaria }}>{p.titulo}</h3>
              <p className="text-muted-foreground mt-1">{p.descricao}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="text-center pt-4">
        <Button size="lg" style={{ backgroundColor: corMarca.primaria }} onClick={() => window.open(slide.conteudo.ctaLink, "_blank")}>
          <ArrowRight className="mr-2 h-5 w-5" />
          {slide.conteudo.ctaTexto}
        </Button>
      </div>
    </div>
  );
}

function PlayerSlideContato({ slide, marca }: { slide: ApresentacaoSlideContato; marca: ApresentacaoMarca }) {
  const corMarca = MARCA_CORES[marca];
  return (
    <div className="p-8 md:p-12 space-y-8" style={{ backgroundColor: corMarca.clara }}>
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4" style={{ backgroundColor: corMarca.primaria, color: "white" }}>
          <Phone className="h-8 w-8" />
        </div>
        <h2 className="text-3xl md:text-4xl font-bold mb-4" style={{ color: corMarca.primaria }}>{slide.conteudo.titulo}</h2>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">{slide.conteudo.descricao}</p>
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        <Card className="text-center" style={{ borderColor: corMarca.secundaria }}>
          <CardContent className="p-6">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full mb-4 mx-auto" style={{ backgroundColor: corMarca.primaria, color: "white" }}>
              {slide.conteudo.consultorFoto ? (
                <img src={slide.conteudo.consultorFoto} alt={slide.conteudo.consultorNome} className="w-12 h-12 rounded-full" />
              ) : (
                <User className="h-6 w-6" />
              )}
            </div>
            <h3 className="font-semibold">{slide.conteudo.consultorNome}</h3>
            <p className="text-sm text-muted-foreground">Seu Consultor</p>
          </CardContent>
        </Card>
        <Card className="text-center" style={{ borderColor: corMarca.secundaria }}>
          <CardContent className="p-6">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full mb-4 mx-auto" style={{ backgroundColor: corMarca.primaria, color: "white" }}>
              <Phone className="h-6 w-6" />
            </div>
            <p className="font-semibold">{slide.conteudo.consultorTelefone}</p>
            <p className="text-sm text-muted-foreground">WhatsApp / Telefone</p>
          </CardContent>
        </Card>
        <Card className="text-center" style={{ borderColor: corMarca.secundaria }}>
          <CardContent className="p-6">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full mb-4 mx-auto" style={{ backgroundColor: corMarca.primaria, color: "white" }}>
              <Mail className="h-6 w-6" />
            </div>
            <p className="font-semibold truncate">{slide.conteudo.consultorEmail}</p>
            <p className="text-sm text-muted-foreground">E-mail</p>
          </CardContent>
        </Card>
      </div>
      {slide.conteudo.qrCodeUrl && (
        <div className="text-center">
          <img src={slide.conteudo.qrCodeUrl} alt="QR Code" className="mx-auto w-48 h-48" />
          <p className="mt-2 text-sm text-muted-foreground">Escaneie para salvar o contato</p>
        </div>
      )}
    </div>
  );
}

function PlayerSlidePersonalizado({ slide }: { slide: ApresentacaoSlidePersonalizado }) {
  return (
    <div className="p-8" style={{ backgroundColor: "white" }}>
      <div dangerouslySetInnerHTML={{ __html: slide.conteudo.html }} />
    </div>
  );
}

// ============================================
// REUNIÃO MODE COMPONENT
// ============================================

interface ReuniaoModeProps {
  reuniao: ReuniaoComercial | null;
  apresentacao: ApresentacaoComercial | null;
  etapaAtual: ReuniaoEtapa;
  onEtapaChange: (etapa: ReuniaoEtapa) => void;
  slideIndex: number;
  onSlideChange: (index: number) => void;
  slides: ApresentacaoSlide[];
  marcaAtual: ApresentacaoMarca;
  objeoes: ReuniaoObjecao[];
  onAdicionarObjecao: (etapa: ReuniaoEtapa, descricao: string) => void;
  onAtualizarObjecao: (index: number, resposta: string) => void;
  onRemoverObjecao: (index: number) => void;
  decisoes: ReuniaoDecisao[];
  onAdicionarDecisao: (etapa: ReuniaoEtapa, descricao: string, responsavel?: string, prazo?: string) => void;
  onAtualizarDecisao: (index: number, campo: "responsavel" | "prazo", valor: string) => void;
  onRemoverDecisao: (index: number) => void;
  proximosPassos: ReuniaoProximoPasso[];
  onAdicionarProximoPasso: (descricao: string, responsavel: string, prazo: string) => void;
  onToggleProximoPasso: (index: number) => void;
  onRemoverProximoPasso: (index: number) => void;
  observacoesGerais: string;
  onObservacoesGeraisChange: (value: string) => void;
  simulacaoVinculada: string | null;
  onVincularSimulacao: (simulacaoId: string) => void;
  simulacoes: { id: string; nome: string; tipo: string }[];
  onAbrirSimulador: () => void;
  onAvancarEtapa: () => Promise<void>;
  onVoltarEtapa: () => void;
  onFinalizarReuniao: () => Promise<void>;
  onSalvarReuniao: () => Promise<void>;
  salvando: boolean;
  clientes: { id: string; nome: string }[];
  leads: { id: string; nome: string }[];
  onIniciarReuniao: (params: { apresentacao_id: string; cliente_id?: string; lead_id?: string }) => Promise<void>;
  // Sincronização tela do cliente
  telaClienteConectada: boolean;
  onAbrirTelaCliente: () => void;
  // Desenho
  modoDesenho: boolean;
  ferramentaDesenho: "caneta" | "marca-texto" | "borracha";
  setFerramentaDesenho: (valor: "caneta" | "marca-texto" | "borracha") => void;
  corDesenho: string;
  espessuraDesenho: number;
  tracos: TracoDesenho[];
  // Quadro branco
  quadroBrancoAtivo: boolean;
  onToggleModoDesenho: (ativo: boolean) => void;
  onToggleQuadroBranco: (ativo: boolean) => void;
  onLimparDesenhos: () => void;
  onAdicionarTraco: (traco: TracoDesenho) => void;
  // Quadro branco - histórico e ações
  desfazerDesenho: () => void;
  refazerDesenho: () => void;
  limparDesenhos: () => void;
  desenhoHistoricoIndex: number;
  desenhoHistorico: TracoDesenho[][];
  confirmandoLimpar: boolean;
  setConfirmandoLimpar: (value: boolean) => void;
  setCorDesenho: (value: string) => void;
  setEspessuraDesenho: (value: number) => void;
}

function ReuniaoMode({
  reuniao,
  apresentacao,
  etapaAtual,
  onEtapaChange,
  slideIndex,
  onSlideChange,
  slides,
  marcaAtual,
  objeoes,
  onAdicionarObjecao,
  onAtualizarObjecao,
  onRemoverObjecao,
  decisoes,
  onAdicionarDecisao,
  onAtualizarDecisao,
  onRemoverDecisao,
  proximosPassos,
  onAdicionarProximoPasso,
  onToggleProximoPasso,
  onRemoverProximoPasso,
  observacoesGerais,
  onObservacoesGeraisChange,
  simulacaoVinculada,
  onVincularSimulacao,
  simulacoes,
  onAbrirSimulador,
  onAvancarEtapa,
  onVoltarEtapa,
  onFinalizarReuniao,
  onSalvarReuniao,
  salvando,
  clientes,
  leads,
  onIniciarReuniao,
  // Sincronização tela do cliente
  telaClienteConectada,
  onAbrirTelaCliente,
  // Desenho
  modoDesenho,
  ferramentaDesenho,
  setFerramentaDesenho,
  corDesenho,
  espessuraDesenho,
  tracos,
  // Quadro branco
  quadroBrancoAtivo,
  onToggleModoDesenho,
  onToggleQuadroBranco,
  onLimparDesenhos,
  onAdicionarTraco,
  // Quadro branco - histórico e ações
  desfazerDesenho,
  refazerDesenho,
  limparDesenhos,
  desenhoHistoricoIndex,
  desenhoHistorico,
  confirmandoLimpar,
  setConfirmandoLimpar,
  setCorDesenho,
  setEspessuraDesenho,
}: ReuniaoModeProps) {
  const corMarca = MARCA_CORES[marcaAtual];
  const [clienteSelecionado, setClienteSelecionado] = React.useState<string>("");
  const [leadSelecionado, setLeadSelecionado] = React.useState<string>("");
  const slideAtual = slides[slideIndex];
  const isUltimaEtapa = etapaAtual === 5;
  const isPrimeiraEtapa = etapaAtual === 1;
  const objecoesEtapa = objeoes.filter((o) => o.etapa === etapaAtual);
  const decisoesEtapa = decisoes.filter((d) => d.etapa === etapaAtual);

  // Navegação por teclado (setas esquerda/direita)
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignorar se estiver digitando em input/textarea
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable) return;
      
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (slideIndex > 0) {
          onSlideChange(slideIndex - 1);
        }
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (slideIndex < slides.length - 1) {
          onSlideChange(slideIndex + 1);
        }
      }
    };
    
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [slideIndex, slides.length, onSlideChange]);

  // Meeting setup screen (before meeting starts)
  if (!reuniao && apresentacao) {
    return (
      <div className="h-[calc(100vh-4rem)] flex items-center justify-center p-8">
        <Card className="w-full max-w-2xl">
          <CardHeader className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 mx-auto" style={{ backgroundColor: corMarca.primaria, color: "white" }}>
              <Users className="h-8 w-8" />
            </div>
            <CardTitle className="text-2xl">Iniciar Nova Reunião</CardTitle>
            <CardDescription>Configure os participantes e inicie a reunião comercial</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>Apresentação</Label>
              <Input value={apresentacao.nome} disabled />
            </div>
            <div className="space-y-2">
              <Label>Cliente (opcional)</Label>
              <Select value={clienteSelecionado} onValueChange={setClienteSelecionado}>
                <option value="" disabled>Selecionar cliente</option>
                <SelectItem value="">Nenhum</SelectItem>
                {clientes.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Lead (opcional)</Label>
              <Select value={leadSelecionado} onValueChange={setLeadSelecionado}>
                <option value="" disabled>Selecionar lead</option>
                <SelectItem value="">Nenhum</SelectItem>
                {leads.map((l) => (
                  <SelectItem key={l.id} value={l.id}>{l.nome}</SelectItem>
                ))}
              </Select>
            </div>
            <div className="flex gap-4 pt-4">
              <Button className="flex-1" size="lg" onClick={() => onIniciarReuniao({ apresentacao_id: apresentacao.id, cliente_id: clienteSelecionado || undefined, lead_id: leadSelecionado || undefined })}>
                <Play className="mr-2 h-4 w-4" />
                Iniciar Reunião
              </Button>
              <Button variant="outline" onClick={onAbrirSimulador}>
                <Calculator className="mr-2 h-4 w-4" />
                Simulador
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!reuniao || !apresentacao) {
    return (
      <div className="h-[calc(100vh-4rem)] flex items-center justify-center text-center text-muted-foreground">
        <p>Selecione uma apresentação para iniciar a reunião</p>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col" style={{ backgroundColor: corMarca.clara }}>
      {/* Top Bar - Stage Navigation */}
      <div className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur">
        <div className="flex items-center justify-between px-4 py-3 gap-4">
          {/* Stage Indicator */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              {[
                { num: 1, label: "Abertura", tipo: 1 as ReuniaoEtapa },
                { num: 2, label: "Diagnóstico", tipo: 2 as ReuniaoEtapa },
                { num: 3, label: "Solução", tipo: 3 as ReuniaoEtapa },
                { num: 4, label: "Negociação", tipo: 4 as ReuniaoEtapa },
                { num: 5, label: "Fechamento", tipo: 5 as ReuniaoEtapa },
              ].map((etapa) => (
                <button
                  key={etapa.tipo}
                  onClick={() => onEtapaChange(etapa.tipo)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    etapa.tipo === etapaAtual
                      ? "text-white shadow-lg"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  style={{
                    backgroundColor: etapa.tipo === etapaAtual ? corMarca.primaria : "transparent",
                  }}
                  disabled={salvando}
                >
                  <span className="w-5 h-5 flex items-center justify-center rounded-full text-xs font-bold">
                    {etapa.num}
                  </span>
                  <span className="hidden sm:inline">{etapa.label}</span>
                </button>
              ))}
            </div>
            {/* Brand Badge - Ademicon only in stage 1 */}
            {(etapaAtual === 1 || marcaAtual === "ademicon") && (
              <Badge className="ml-2 px-2 py-1 text-xs" style={{ backgroundColor: corMarca.primaria, color: "white" }}>
                {marcaAtual === "ademicon" ? `Ademicon` : `Consultor`}
              </Badge>
            )}
          </div>

          {/* Title & Actions */}
          <div className="flex-1 flex items-center justify-between">
            <h1 className="text-lg font-semibold truncate max-w-md" style={{ color: corMarca.primaria }}>
              {apresentacao.nome}
            </h1>
            <div className="flex items-center gap-2">
              {simulacaoVinculada && (
                <Badge variant="secondary" className="gap-1" style={{ borderColor: corMarca.secundaria }}>
                  <Link2 className="h-3 w-3" />
                  Simulação vinculada
                  <Button variant="ghost" size="icon" className="h-5 w-5 p-0" onClick={() => onVincularSimulacao("")} title="Desvincular">
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              )}
              <Button variant="outline" size="sm" onClick={onAbrirSimulador}>
                <Calculator className="mr-1.5 h-3.5 w-3.5" />
                Simulador
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={onAbrirTelaCliente}
                className="flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white border border-blue-500"
              >
                <Link2 className="mr-1 h-3.5 w-3.5" />
                <span className="text-xs font-semibold">Tela do Cliente</span>
                <span className={`text-xs ${
                  telaClienteConectada ? "text-green-400" : "text-yellow-400"
                }`}>
                  {telaClienteConectada ? "● Conectado" : "○ Aguardando"}
                </span>
              </Button>
              <Button
                variant={quadroBrancoAtivo ? "default" : "outline"}
                size="sm"
                onClick={() => onToggleQuadroBranco(!quadroBrancoAtivo)}
                className={`flex items-center gap-1 ${quadroBrancoAtivo ? "bg-purple-600 hover:bg-purple-700 text-white border border-purple-500" : ""}`}
              >
                <Layers className="mr-1 h-3.5 w-3.5" />
                <span className="text-xs font-semibold">Quadro Branco</span>
              </Button>
              <Button variant="outline" size="sm" onClick={onSalvarReuniao} disabled={salvando}>
                <Save className="mr-1 h-3.5 w-3.5" />
                <span className="text-xs font-semibold">Salvar Anotações</span>
              </Button>
            </div>
          </div>

          {/* Slide Navigation */}
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => onSlideChange(Math.max(0, slideIndex - 1))} disabled={slideIndex === 0 || slides.length === 0}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-3 text-sm font-medium text-muted-foreground">
              {slides.length === 0 ? "-- / --" : `${slideIndex + 1} / ${slides.length}`}
            </span>
            <Button variant="ghost" size="icon" onClick={() => onSlideChange(Math.min(slides.length - 1, slideIndex + 1))} disabled={slideIndex >= slides.length - 1 || slides.length === 0}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          {/* Controles de desenho */}
          {modoDesenho && (
            <div className="flex items-center gap-2 bg-muted p-2 rounded-lg border border-muted">
              <Button variant="ghost" size="icon" onClick={() => onToggleModoDesenho(false)} className="text-destructive">
                <X className="h-4 w-4" /> Desativar Desenho
              </Button>
              <div className="h-6 w-px bg-muted" />
              <Button variant="outline" size="icon" onClick={() => setFerramentaDesenho("caneta")} className={`${ferramentaDesenho === "caneta" ? "bg-muted" : ""}`}>
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: corDesenho }} />
              </Button>
              <Button variant="outline" size="icon" onClick={() => setFerramentaDesenho("marca-texto")} className={`${ferramentaDesenho === "marca-texto" ? "bg-muted" : ""}`}>
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: corDesenho, opacity: 0.5 }} />
              </Button>
              <Button variant="outline" size="icon" onClick={onLimparDesenhos}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 overflow-auto p-4 md:p-6">
        <div className="grid gap-4 lg:grid-cols-[1fr_380px] w-full max-w-none min-w-0">
          {/* Slide Viewer */}
          <div className="space-y-4">
            {slideAtual ? (
              <>
                {quadroBrancoAtivo ? (
                  <div className="flex flex-col w-full flex-1 min-h-[500px] bg-white rounded-xl border-2" style={{ borderColor: corMarca.secundaria }}>
                    {/* Quadro Branco Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-muted/30 border-b" style={{ borderColor: corMarca.secundaria }}>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-muted-foreground">Quadro Branco</span>
                        <div className="h-6 w-px bg-muted" />
                        <Button
                          variant={ferramentaDesenho === "caneta" ? "default" : "outline"}
                          size="sm"
                          onClick={() => setFerramentaDesenho("caneta")}
                          title="Caneta (P)"
                        >
                          <PenTool className="h-4 w-4" />
                        </Button>
                        <Button
                          variant={ferramentaDesenho === "marca-texto" ? "default" : "outline"}
                          size="sm"
                          onClick={() => setFerramentaDesenho("marca-texto")}
                          title="Marca-texto (H)"
                        >
                          <Highlighter className="h-4 w-4" />
                        </Button>
                        <Button
                          variant={ferramentaDesenho === "borracha" ? "default" : "outline"}
                          size="sm"
                          onClick={() => setFerramentaDesenho("borracha")}
                          title="Borracha (E)"
                        >
                          <Eraser className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-px bg-muted" />
                        <span className="text-xs text-muted-foreground">Cor:</span>
                        {["#000000", "#3B82F6", "#EF4444", "#22C55E"].map((c) => (
                          <button
                            key={c}
                            onClick={() => setCorDesenho(c)}
                            className={`w-6 h-6 rounded border-2 ${corDesenho === c ? "border-primary scale-110" : "border-transparent hover:border-muted"}`}
                            style={{ backgroundColor: c }}
                            title={c === "#000000" ? "Preto" : c === "#3B82F6" ? "Azul" : c === "#EF4444" ? "Vermelho" : "Verde"}
                          />
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-px bg-muted" />
                        <span className="text-xs text-muted-foreground">Espessura:</span>
                        <select
                          value={String(espessuraDesenho)}
                          onChange={(e) => setEspessuraDesenho(Number(e.target.value))}
                          className="w-24 h-8 text-xs rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 appearance-none pr-10"
                        >
                          <option value="2">Fina (2)</option>
                          <option value="4">Média (4)</option>
                          <option value="6">Grossa (6)</option>
                          <option value="8">Muito Grossa (8)</option>
                        </select>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-px bg-muted" />
                        <Button variant="outline" size="sm" onClick={desfazerDesenho} disabled={desenhoHistoricoIndex <= 0} title="Desfazer (Ctrl+Z)">
                          <RotateCcw className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={refazerDesenho} disabled={desenhoHistoricoIndex >= desenhoHistorico.length - 1} title="Refazer (Ctrl+Y)">
                          <RotateCw className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-px bg-muted" />
                        <Button variant="outline" size="sm" onClick={() => setConfirmandoLimpar(true)} title="Limpar quadro">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={onSalvarReuniao} disabled={salvando} title="Salvar anotações">
                          <Save className="h-4 w-4" />
                        </Button>
                        <Button variant="default" size="sm" onClick={() => onToggleQuadroBranco(false)} title="Voltar à apresentação">
                          <RefreshCw className="h-4 w-4" />
                          <span className="ml-1">Apresentação</span>
                        </Button>
                      </div>
                    </div>

                    {/* Canvas Area */}
                    <div className="flex-1 relative overflow-hidden">
                      <DesenhoCanvas
                        tracos={tracos}
                        modoDesenho={true}
                        ferramenta={ferramentaDesenho}
                        cor={corDesenho}
                        espessura={espessuraDesenho}
                        onAdicionarTraco={onAdicionarTraco}
                      />
                    </div>

                    {/* Confirmar Limpar Modal */}
                    {confirmandoLimpar && (
                      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
                        <Card className="w-full max-w-md mx-4">
                          <CardHeader className="text-center">
                            <CardTitle className="text-lg">Confirmar limpeza</CardTitle>
                            <CardDescription>Todos os traços serão removidos. Esta ação não pode ser desfeita.</CardDescription>
                          </CardHeader>
                          <CardContent className="flex justify-center gap-3">
                            <Button variant="outline" onClick={() => setConfirmandoLimpar(false)}>Cancelar</Button>
                            <Button variant="destructive" onClick={limparDesenhos}>Limpar Tudo</Button>
                          </CardContent>
                        </Card>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3 p-3 rounded-lg border" style={{ backgroundColor: "white", borderColor: corMarca.secundaria }}>
                      <IconeDinamico nome={SLIDE_ICONES[slideAtual.tipo]} className="h-6 w-6" style={{ color: corMarca.primaria }} />
                      <div>
                        <h3 className="font-semibold" style={{ color: corMarca.primaria }}>{slideAtual.titulo || SLIDE_TIPOS_LABEL[slideAtual.tipo]}</h3>
                        <p className="text-sm text-muted-foreground">{SLIDE_TIPOS_LABEL[slideAtual.tipo]} • Etapa {etapaAtual}</p>
                      </div>
                    </div>
                    <div className="rounded-xl overflow-hidden relative" style={{ backgroundColor: "white", border: `1px solid ${corMarca.secundaria}` }}>
                      {slideAtual.tipo === "capa" && <PlayerSlideCapa slide={slideAtual as ApresentacaoSlideCapa} marca={marcaAtual} />}
                      {slideAtual.tipo === "institucional" && <PlayerSlideInstitucional slide={slideAtual as ApresentacaoSlideInstitucional} marca={marcaAtual} />}
                      {slideAtual.tipo === "problema" && <PlayerSlideProblema slide={slideAtual as ApresentacaoSlideProblema} marca={marcaAtual} />}
                      {slideAtual.tipo === "solucao" && <PlayerSlideSolucao slide={slideAtual as ApresentacaoSlideSolucao} marca={marcaAtual} />}
                      {slideAtual.tipo === "simulador" && <PlayerSlideSimulador slide={slideAtual as ApresentacaoSlideSimulador} marca={marcaAtual} />}
                      {slideAtual.tipo === "cases" && <PlayerSlideCases slide={slideAtual as ApresentacaoSlideCases} marca={marcaAtual} />}
                      {slideAtual.tipo === "diferenciais" && <PlayerSlideDiferenciais slide={slideAtual as ApresentacaoSlideDiferenciais} marca={marcaAtual} />}
                      {slideAtual.tipo === "proximo_passo" && <PlayerSlideProximoPasso slide={slideAtual as ApresentacaoSlideProximoPasso} marca={marcaAtual} />}
                      {slideAtual.tipo === "contato" && <PlayerSlideContato slide={slideAtual as ApresentacaoSlideContato} marca={marcaAtual} />}
                      {slideAtual.tipo === "personalizado" && <PlayerSlidePersonalizado slide={slideAtual as ApresentacaoSlidePersonalizado} />}
                      {modoDesenho && (
                        <div className="absolute inset-0" style={{ touchAction: "none" }}>
                          <DesenhoCanvas
                            tracos={tracos}
                            modoDesenho={modoDesenho}
                            ferramenta={ferramentaDesenho}
                            cor={corDesenho}
                            espessura={espessuraDesenho}
                            onAdicionarTraco={onAdicionarTraco}
                          />
                        </div>
                      )}
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center min-h-[400px] rounded-xl border-2 border-dashed p-8 text-center" style={{ borderColor: corMarca.secundaria, backgroundColor: "white" }}>
                <AlertTriangle className="h-12 w-12 text-muted-foreground mb-4" style={{ color: corMarca.primaria }} />
                <h3 className="text-lg font-semibold text-muted-foreground mb-2">Nenhum slide para esta etapa</h3>
                <p className="text-sm text-muted-foreground mb-4 max-w-md">
                  A etapa <strong>{REUNIAO_ETAPA_LABEL[etapaAtual]}</strong> não possui slides configurados na apresentação.
                  Você pode continuar a reunião registrando objeções, decisões e próximos passos nos painéis laterais.
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => onAbrirSimulador}>
                    <Calculator className="mr-1.5 h-3.5 w-3.5" />
                    Abrir Simulador
                  </Button>
                  <Button variant="ghost" size="sm" onClick={onVoltarEtapa} disabled={etapaAtual <= 1}>
                    <ChevronLeft className="mr-1.5 h-3.5 w-3.5" />
                    Voltar
                  </Button>
                  <Button variant="ghost" size="sm" onClick={onAvancarEtapa} disabled={etapaAtual >= 5}>
                    Avançar
                    <ChevronRight className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Side Panel - Meeting Controls */}
          <div className="space-y-4 overflow-y-auto max-h-[calc(100vh-14rem)]">
            {/* Objeções */}
            <Card style={{ borderColor: corMarca.secundaria }}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-base">
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" style={{ color: corMarca.primaria }} />
                    Objeções ({objecoesEtapa.length})
                  </span>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => {
                    const desc = prompt("Nova objeção:");
                    if (desc) onAdicionarObjecao(etapaAtual, desc);
                  }}>
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                {objecoesEtapa.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">Nenhuma objeção registrada</p>
                ) : (
                  <div className="space-y-2">
                    {objecoesEtapa.map((o, i) => (
                      <div key={i} className="space-y-1 p-3 rounded-lg border" style={{ borderColor: corMarca.secundaria }}>
                        <div className="flex items-start gap-2">
                          <span className="text-xs font-medium" style={{ color: corMarca.primaria }}>Objeção:</span>
                          <span className="flex-1 text-sm">{o.descricao}</span>
                          <Button variant="ghost" size="icon" className="h-5 w-5 p-0" onClick={() => onRemoverObjecao(objeoes.indexOf(o))}>
                            <Trash2 className="h-3 w-3 text-destructive" />
                          </Button>
                        </div>
                        <div className="space-y-2 pl-6">
                          <textarea
                            placeholder="Resposta / Tratamento..."
                            value={o.resposta}
                            onChange={(e) => onAtualizarObjecao(objeoes.indexOf(o), e.target.value)}
                            className="w-full min-h-[60px] rounded-md border border-input bg-background px-2 py-1.5 text-sm"
                            rows={2}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Decisões */}
            <Card style={{ borderColor: corMarca.secundaria }}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-base">
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" style={{ color: corMarca.primaria }} />
                    Decisões ({decisoesEtapa.length})
                  </span>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => {
                    const desc = prompt("Descrição da decisão:");
                    if (desc) onAdicionarDecisao(etapaAtual, desc);
                  }}>
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                {decisoesEtapa.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">Nenhuma decisão registrada</p>
                ) : (
                  <div className="space-y-2">
                    {decisoesEtapa.map((d, i) => (
                      <div key={i} className="space-y-1 p-3 rounded-lg border" style={{ borderColor: corMarca.secundaria }}>
                        <div className="flex items-start gap-2">
                          <span className="text-xs font-medium" style={{ color: corMarca.primaria }}>Decisão:</span>
                          <span className="flex-1 text-sm">{d.descricao}</span>
                          <Button variant="ghost" size="icon" className="h-5 w-5 p-0" onClick={() => onRemoverDecisao(decisoes.indexOf(d))}>
                            <Trash2 className="h-3 w-3 text-destructive" />
                          </Button>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-3 pl-6">
                          <Input placeholder="Responsável" value={d.responsavel || ""} onChange={(e) => onAtualizarDecisao(decisoes.indexOf(d), "responsavel", e.target.value)} className="text-sm" />
                          <Input placeholder="Prazo" value={d.prazo || ""} onChange={(e) => onAtualizarDecisao(decisoes.indexOf(d), "prazo", e.target.value)} className="text-sm" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Próximos Passos */}
            <Card style={{ borderColor: corMarca.secundaria }}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-base">
                  <span className="flex items-center gap-2">
                    <ArrowRight className="h-4 w-4" style={{ color: corMarca.primaria }} />
                    Próximos Passos ({proximosPassos.filter((p) => !p.concluida).length} pendentes)
                  </span>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => {
                    const desc = prompt("Descrição:");
                    const resp = prompt("Responsável:");
                    const prazo = prompt("Prazo (YYYY-MM-DD):");
                    if (desc && resp && prazo) onAdicionarProximoPasso(desc, resp, prazo);
                  }}>
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                {proximosPassos.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">Nenhum próximo passo</p>
                ) : (
                  <div className="space-y-2">
                    {proximosPassos.map((p, i) => (
                      <div key={i} className="flex items-center gap-2 p-2 rounded-lg border" style={{ borderColor: p.concluida ? "green" : corMarca.secundaria }}>
                        <Checkbox
                          checked={p.concluida}
                          onCheckedChange={() => onToggleProximoPasso(i)}
                        />
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm ${p.concluida ? "line-through text-muted-foreground" : ""}`}>{p.descricao}</p>
                          <p className="text-xs text-muted-foreground">{p.responsavel} • {p.prazo}</p>
                        </div>
                        <Button variant="ghost" size="icon" className="h-5 w-5 p-0" onClick={() => onRemoverProximoPasso(i)}>
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Observações Gerais */}
            <Card style={{ borderColor: corMarca.secundaria }}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileText className="h-4 w-4" style={{ color: corMarca.primaria }} />
                  Observações Gerais
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <textarea
                  value={observacoesGerais}
                  onChange={(e) => onObservacoesGeraisChange(e.target.value)}
                  placeholder="Anote pontos importantes da reunião..."
                  className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm"
                  rows={4}
                />
              </CardContent>
            </Card>

            {/* Simulação Vinculada */}
            <Card style={{ borderColor: corMarca.secundaria }}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Calculator className="h-4 w-4" style={{ color: corMarca.primaria }} />
                  Simulação Vinculada
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 space-y-2">
                {simulacaoVinculada ? (
                  <div className="flex items-center justify-between p-3 rounded-lg border" style={{ borderColor: corMarca.secundaria }}>
                    <span className="text-sm">{simulacoes.find((s) => s.id === simulacaoVinculada)?.nome || simulacaoVinculada}</span>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => onVincularSimulacao("")}>
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Nenhuma simulação vinculada</p>
                )}
                {simulacoes.length > 0 && (
                  <Select onValueChange={onVincularSimulacao}>
                    <option value="" disabled>Selecionar simulação</option>
                    {simulacoes.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.nome} ({s.tipo})</SelectItem>
                    ))}
                  </Select>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Bottom Bar - Stage Actions */}
      <div className="sticky bottom-0 z-30 border-t bg-card/95 backdrop-blur px-4 py-3">
        <div className="flex items-center justify-between max-w-7xl mx-auto gap-4">
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onVoltarEtapa} disabled={isPrimeiraEtapa || salvando}>
              <ChevronLeft className="mr-2 h-4 w-4" />
              Voltar
            </Button>
            <Button variant="outline" onClick={onSalvarReuniao} disabled={salvando}>
              <Save className="mr-2 h-4 w-4" />
              Salvar Progresso
            </Button>
          </div>
          <div className="flex items-center gap-2">
            {isUltimaEtapa ? (
              <Button size="lg" onClick={onFinalizarReuniao} disabled={salvando} style={{ backgroundColor: corMarca.primaria }}>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Finalizar Reunião
              </Button>
            ) : (
              <Button size="lg" onClick={onAvancarEtapa} disabled={salvando} style={{ backgroundColor: corMarca.primaria }}>
                Avançar
                <ChevronRight className="ml-2 h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================
// COMPONENTE DE CANVAS DE DESENHO
// ============================================

function DesenhoCanvas({
  tracos,
  modoDesenho,
  ferramenta,
  cor,
  espessura,
  onAdicionarTraco,
}: {
  tracos: TracoDesenho[];
  modoDesenho: boolean;
  ferramenta: "caneta" | "marca-texto" | "borracha";
  cor: string;
  espessura: number;
  onAdicionarTraco: (traco: TracoDesenho) => void;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [desenhando, setDesenhando] = React.useState(false);
  const [pontosAtuais, setPontosAtuais] = React.useState<PontoDesenho[]>([]);

  const obterPosicao = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const redimensionarCanvas = React.useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.scale(dpr, dpr);
    }
  }, []);

  React.useEffect(() => {
    redimensionarCanvas();
    const handleResize = () => redimensionarCanvas();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [redimensionarCanvas]);

  const desenharTracoNoCanvas = (ctx: CanvasRenderingContext2D, traco: TracoDesenho) => {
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
  };

  const redesenharTodosTracos = React.useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    tracos.forEach((traco) => desenharTracoNoCanvas(ctx, traco));
    if (pontosAtuais.length > 0) {
      const tracoTemporario: TracoDesenho = {
        id: "temp",
        pontos: pontosAtuais,
        tipo: ferramenta,
        cor,
        espessura,
        criado_em: Date.now(),
      };
      desenharTracoNoCanvas(ctx, tracoTemporario);
    }
  }, [tracos, pontosAtuais, ferramenta, cor, espessura, desenharTracoNoCanvas]);

  React.useEffect(() => {
    redesenharTodosTracos();
  }, [redesenharTodosTracos]);

  const iniciarDesenho = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!modoDesenho) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDesenhando(true);
    const pos = obterPosicao(e);
    setPontosAtuais([{ id: crypto.randomUUID(), x: pos.x, y: pos.y, tipo: ferramenta, cor, espessura, timestamp: Date.now() }]);
  };

  const moverDesenho = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!desenhando || !modoDesenho) return;
    const pos = obterPosicao(e);
    setPontosAtuais((prev) => [...prev, { id: crypto.randomUUID(), x: pos.x, y: pos.y, tipo: ferramenta, cor, espessura, timestamp: Date.now() }]);
  };

  const finalizarDesenho = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!desenhando) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    setDesenhando(false);
    const traco: TracoDesenho = {
      id: crypto.randomUUID(),
      pontos: pontosAtuais,
      tipo: ferramenta,
      cor,
      espessura,
      criado_em: Date.now(),
    };
    onAdicionarTraco(traco);
    setPontosAtuais([]);
  };

  const cursorStyle = modoDesenho
    ? ferramenta === "borracha"
      ? "url('data:image/svg+xml;utf8,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\"><path fill=\"black\" d=\"M20 6.77L17.23 4 12 9.23 6.77 4 4 6.77 9.23 12 4 17.23 6.77 20 12 14.77 17.23 20 20 17.23 14.77 12 20 6.77z\"/></svg>') 12 12, auto"
      : ferramenta === "marca-texto"
        ? "crosshair"
        : "crosshair"
    : "default";

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      style={{ touchAction: modoDesenho ? "none" : "auto", cursor: cursorStyle }}
      onPointerDown={iniciarDesenho}
      onPointerMove={moverDesenho}
      onPointerUp={finalizarDesenho}
      onPointerLeave={finalizarDesenho}
      onPointerCancel={finalizarDesenho}
    />
  );
}

// ============================================
// MAIN PAGE COMPONENT
// ============================================

function ApresentacaoComercialPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const viewId = searchParams.get("view");
  const reuniaoId = searchParams.get("reuniao");

  const [apresentacoes, setApresentacoes] = React.useState<ApresentacaoComercial[]>([]);
  const [carregando, setCarregando] = React.useState(true);
  const [salvando, setSalvando] = React.useState(false);
  const [modo, setModo] = React.useState<ModoVisualizacao>("editor");
  const [marcaAtual, setMarcaAtual] = React.useState<ApresentacaoMarca>("ademicon");
  const [slideAtualIndex, setSlideAtualIndex] = React.useState(0);
  const [apresentacaoEditando, setApresentacaoEditando] = React.useState<ApresentacaoComercial | null>(null);
  const [mostrarSidebar, setMostrarSidebar] = React.useState(true);
  const [apresentacaoVisualizando, setApresentacaoVisualizando] = React.useState<ApresentacaoComercial | null>(null);

  // Meeting mode state
  const [reuniaoAtiva, setReuniaoAtiva] = React.useState<ReuniaoComercial | null>(null);
  const [etapaAtual, setEtapaAtual] = React.useState<ReuniaoEtapa>(1);
  const [objeoes, setObjeoes] = React.useState<ReuniaoObjecao[]>([]);
  const [decisoes, setDecisoes] = React.useState<ReuniaoDecisao[]>([]);
  const [proximosPassos, setProximosPassos] = React.useState<ReuniaoProximoPasso[]>([]);
  const [observacoesGerais, setObservacoesGerais] = React.useState("");
  const [simulacaoVinculada, setSimulacaoVinculada] = React.useState<string | null>(null);
  const [salvandoReuniao, setSalvandoReuniao] = React.useState(false);
  const [clientes, setClientes] = React.useState<Array<{ id: string; nome: string }>>([]);
  const [leads, setLeads] = React.useState<Array<{ id: string; nome: string }>>([]);
  const [simulacoes, setSimulacoes] = React.useState<Array<{ id: string; nome: string; tipo: string }>>([]);
  const [clienteSelecionado, setClienteSelecionado] = React.useState<string>("");
  const [leadSelecionado, setLeadSelecionado] = React.useState<string>("");

  // Sincronização tela do cliente
  const [telaClienteConectada, setTelaClienteConectada] = React.useState(false);
  const [canalSync, setCanalSync] = React.useState<BroadcastChannel | null>(null);

  // Desenho sobre slides
  const [tracosReuniao, setTracosReuniao] = React.useState<TracoDesenho[]>([]);
  const [modoDesenho, setModoDesenho] = React.useState<boolean>(false);
  const [ferramentaDesenho, setFerramentaDesenho] = React.useState<"caneta" | "marca-texto" | "borracha">("caneta");
  const [corDesenho, setCorDesenho] = React.useState<string>("#000000");
  const [espessuraDesenho, setEspessuraDesenho] = React.useState<number>(3);

  // Quadro branco
  const [quadroBrancoAtivo, setQuadroBrancoAtivo] = React.useState(false);
  const [desenhoHistorico, setDesenhoHistorico] = React.useState<TracoDesenho[][]>([[]]);
  const [desenhoHistoricoIndex, setDesenhoHistoricoIndex] = React.useState(0);
  const [confirmandoLimpar, setConfirmandoLimpar] = React.useState(false);

  const carregarApresentacoes = async () => {
    const data = await getApresentacoes();
    setApresentacoes(data);
  };

  const carregarApresentacaoAtiva = async () => {
    const data = await getApresentacaoAtiva();
    if (data) {
      setApresentacaoVisualizando(data);
      setMarcaAtual(data.marca);
    }
  };

  const carregarIndicadores = React.useCallback(async () => {
    await getIndicadoresInstitucionais();
  }, []);

  const carregarClientes = React.useCallback(async () => {
    const { getClientes } = await import("@/repositories/client/clientes.repository");
    const data = await getClientes();
    setClientes(data.map((c) => ({ id: c.id, nome: c.nome })));
  }, []);

  const carregarLeads = React.useCallback(async () => {
    const { getLeads } = await import("@/repositories/client/leads.repository");
    const data = await getLeads();
    setLeads(data.map((l) => ({ id: l.id, nome: l.nome })));
  }, []);

  const carregarSimulacoes = React.useCallback(async () => {
    const { getSimulacoes } = await import("@/repositories/client/credito-investimento/credito-investimento.repository");
    const data = await getSimulacoes();
    setSimulacoes(data.map((s) => ({ id: s.id, nome: s.nome_simulacao, tipo: "consorcio" })));
  }, []);

  const carregarReuniao = React.useCallback(async (id: string) => {
    // Validar UUID antes de consultar - ignorar "new" e IDs inválidos
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
      console.warn("[carregarReuniao] ID inválido ignorado:", id);
      return;
    }
    
    const { getReuniaoComercialById } = await import("@/repositories/client/apresentacao-comercial/apresentacao-comercial.repository");
    const reuniao = await getReuniaoComercialById(id);
    if (reuniao) {
      setReuniaoAtiva(reuniao);
      setEtapaAtual(reuniao.etapa_atual);
      setObjeoes(reuniao.objeoes || []);
      setDecisoes(reuniao.decisoes || []);
      setProximosPassos(reuniao.proximos_passos || []);
      setObservacoesGerais(reuniao.observacoes_gerais || "");
      setSimulacaoVinculada(reuniao.simulacao_id);
      setTracosReuniao(reuniao.anotacoes || []);

      if (reuniao.apresentacao_id) {
        const ap = await getApresentacaoById(reuniao.apresentacao_id);
        if (ap) {
          setApresentacaoVisualizando(ap);
          setMarcaAtual(getMarcaParaEtapa(reuniao.etapa_atual, ap.marca));
        }
      }
      setModo("reuniao");
      setSlideAtualIndex(0);
      await carregarClientes();
      await carregarLeads();
      await carregarSimulacoes();
    }
  }, [carregarClientes, carregarLeads, carregarSimulacoes]);

  React.useEffect(() => {
    carregarApresentacoes();
    carregarApresentacaoAtiva();
    carregarIndicadores();
    setCarregando(false);
  }, [carregarIndicadores]);

  React.useEffect(() => {
    if (reuniaoId) {
      carregarReuniao(reuniaoId);
    }
  }, [reuniaoId, carregarReuniao]);

  // Configurar canal de sincronização com tela do cliente
  React.useEffect(() => {
    if (!reuniaoAtiva?.id) return;

    const canal = new BroadcastChannel(`apresentacao-comercial:${reuniaoAtiva.id}`);
    setCanalSync(canal);

    canal.onmessage = (event: MessageEvent<MensagemSincronizacao>) => {
      if (event.data.tipo === "solicitar-estado") {
        canal.postMessage({
          tipo: "enviar-estado",
          estado: {
            reuniaoId: reuniaoAtiva.id,
            slideIndex: slideAtualIndex,
            etapaAtual,
            modoExibicao: quadroBrancoAtivo ? "quadro-branco" : "slides",
            tracos: tracosReuniao,
            timestamp: Date.now(),
          },
        });
        setTelaClienteConectada(true);
      }
    };

    canal.addEventListener("open", () => setTelaClienteConectada(true));
    canal.addEventListener("error", () => setTelaClienteConectada(false));

    return () => {
      canal.close();
      setCanalSync(null);
      setTelaClienteConectada(false);
    };
  }, [reuniaoAtiva?.id]);

  React.useEffect(() => {
    if (editId) {
      const ap = apresentacoes.find((a) => a.id === editId);
      if (ap) {
        setApresentacaoEditando(ap);
        setMarcaAtual(ap.marca);
        setModo("editor");
        setSlideAtualIndex(0);
      }
    } else if (viewId) {
      const ap = apresentacoes.find((a) => a.id === viewId);
      if (ap) {
        setApresentacaoVisualizando(ap);
        setMarcaAtual(ap.marca);
        setModo("apresentacao");
        setSlideAtualIndex(0);
      }
    }
  }, [editId, viewId, apresentacoes]);

  const slides = React.useMemo(
    () => apresentacaoEditando?.slides ?? apresentacaoVisualizando?.slides ?? [],
    [apresentacaoEditando?.slides, apresentacaoVisualizando?.slides]
  );

  // Filter slides for meeting mode based on current stage
  const slidesParaEtapa = React.useMemo(() => {
    if (modo === "reuniao" && reuniaoAtiva) {
      const tiposPermitidos = SLIDES_POR_ETAPA[etapaAtual] || [];
      return slides.filter((s) => tiposPermitidos.includes(s.tipo) && s.ativo);
    }
    return slides.filter((s) => s.ativo);
  }, [slides, modo, reuniaoAtiva, etapaAtual]);

  const slideAtual = slidesParaEtapa[slideAtualIndex];

  const handleSalvar = async () => {
    if (!apresentacaoEditando) return;
    setSalvando(true);
    try {
      if (apresentacaoEditando.id.startsWith("temp-")) {
        const nova = await criarApresentacao({
          nome: apresentacaoEditando.nome,
          descricao: apresentacaoEditando.descricao,
          marca: apresentacaoEditando.marca,
          slides: apresentacaoEditando.slides,
        });
        toast.success("Apresentação criada com sucesso.");
        router.push(`/apresentacao-comercial?edit=${nova.id}`);
      } else {
        await atualizarApresentacao(apresentacaoEditando.id, {
          nome: apresentacaoEditando.nome,
          descricao: apresentacaoEditando.descricao,
          marca: apresentacaoEditando.marca,
          slides: apresentacaoEditando.slides,
        });
        toast.success("Apresentação salva com sucesso.");
      }
      await carregarApresentacoes();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao salvar apresentação.";
      toast.error(message);
    } finally {
      setSalvando(false);
    }
  };

  const handleNovaApresentacao = () => {
    const nova: ApresentacaoComercial = {
      id: `temp-${Date.now()}`,
      usuario_id: "",
      nome: "Nova Apresentação",
      descricao: "",
      marca: "ademicon",
      slides: [criarSlidePadrao("capa", 0)],
      ativo: true,
      criado_em: new Date().toISOString(),
      atualizado_em: new Date().toISOString(),
    };
    setApresentacaoEditando(nova);
    setMarcaAtual("ademicon");
    setModo("editor");
    setSlideAtualIndex(0);
    router.replace("/apresentacao-comercial");
  };

  const handleDuplicar = async () => {
    if (!apresentacaoEditando?.id || apresentacaoEditando.id.startsWith("temp-")) return;
    try {
      const nova = await duplicarApresentacao(apresentacaoEditando.id);
      toast.success("Apresentação duplicada.");
      router.push(`/apresentacao-comercial?edit=${nova.id}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao duplicar apresentação.";
      toast.error(message);
    }
  };

  const handleExcluir = async () => {
    if (!apresentacaoEditando?.id || apresentacaoEditando.id.startsWith("temp-") || !confirm("Tem certeza que deseja excluir?")) return;
    try {
      await excluirApresentacao(apresentacaoEditando.id);
      toast.success("Apresentação excluída.");
      router.push("/apresentacao-comercial");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao excluir apresentação.";
      toast.error(message);
    }
  };

  const handleDefinirAtiva = async () => {
    if (!apresentacaoEditando?.id || apresentacaoEditando.id.startsWith("temp-")) return;
    try {
      await definirComoAtiva(apresentacaoEditando.id);
      setApresentacaoEditando({ ...apresentacaoEditando, ativo: true });
      toast.success("Definida como apresentação ativa.");
      await carregarApresentacoes();
      await carregarApresentacaoAtiva();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao definir como ativa.";
      toast.error(message);
    }
  };

  const handleVisualizar = () => {
    if (!apresentacaoEditando?.id || apresentacaoEditando.id.startsWith("temp-")) {
      toast.error("Salve a apresentação antes de visualizar.");
      return;
    }
    setApresentacaoVisualizando({ ...apresentacaoEditando });
    setMarcaAtual(apresentacaoEditando.marca);
    setModo("apresentacao");
    setSlideAtualIndex(0);
    router.replace(`/apresentacao-comercial?view=${apresentacaoEditando.id}`);
  };

  const handleVoltarEditor = () => {
    if (apresentacaoEditando) {
      setModo("editor");
      router.replace(`/apresentacao-comercial?edit=${apresentacaoEditando.id}`);
    } else {
      setModo("editor");
      router.replace("/apresentacao-comercial");
    }
  };

  const adicionarSlide = (tipo: ApresentacaoSlideTipo) => {
    if (!apresentacaoEditando) return;
    const novoSlide = criarSlidePadrao(tipo, apresentacaoEditando.slides.length);
    setApresentacaoEditando({
      ...apresentacaoEditando,
      slides: [...apresentacaoEditando.slides, novoSlide],
    });
  };

  function criarSlidePadrao(tipo: ApresentacaoSlideTipo, ordem: number): ApresentacaoSlide {
    const base = {
      id: crypto.randomUUID(),
      tipo,
      ordem,
      titulo: SLIDE_TIPOS_LABEL[tipo],
      ativo: true,
    };

    switch (tipo) {
      case "capa":
        return {
          ...base,
          subtitulo: "",
          logoUrl: "",
          imagemFundo: "",
        } as ApresentacaoSlideCapa;
      case "institucional":
        return {
          ...base,
          conteudo: {
            titulo: "",
            descricao: "",
            metricas: [],
            logoUrl: "",
          },
        } as ApresentacaoSlideInstitucional;
      case "problema":
        return {
          ...base,
          conteudo: {
            titulo: "",
            itens: [],
          },
        } as ApresentacaoSlideProblema;
      case "solucao":
        return {
          ...base,
          conteudo: {
            titulo: "",
            descricao: "",
            beneficios: [],
          },
        } as ApresentacaoSlideSolucao;
      case "simulador":
        return {
          ...base,
          conteudo: {
            titulo: "",
            descricao: "",
            ctaTexto: "Acessar Simulador",
            ctaLink: "/credito-investimento/simulador",
          },
        } as ApresentacaoSlideSimulador;
      case "cases":
        return {
          ...base,
          conteudo: {
            titulo: "",
            cases: [],
          },
        } as ApresentacaoSlideCases;
      case "diferenciais":
        return {
          ...base,
          conteudo: {
            titulo: "",
            diferenciais: [],
          },
        } as ApresentacaoSlideDiferenciais;
      case "proximo_passo":
        return {
          ...base,
          conteudo: {
            titulo: "",
            descricao: "",
            passos: [],
            ctaTexto: "",
            ctaLink: "",
          },
        } as ApresentacaoSlideProximoPasso;
      case "contato":
        return {
          ...base,
          conteudo: {
            titulo: "",
            descricao: "",
            consultorNome: "",
            consultorTelefone: "",
            consultorEmail: "",
            consultorFoto: "",
            qrCodeUrl: "",
          },
        } as ApresentacaoSlideContato;
      case "personalizado":
        return {
          ...base,
          conteudo: {
            titulo: "",
            html: "",
          },
        } as ApresentacaoSlidePersonalizado;
      default:
        return base as ApresentacaoSlide;
    }
  }

  const removerSlide = (index: number) => {
    if (!apresentacaoEditando || apresentacaoEditando.slides.length <= 1) return;
    setApresentacaoEditando({
      ...apresentacaoEditando,
      slides: apresentacaoEditando.slides.filter((_, i) => i !== index),
    });
    if (slideAtualIndex >= apresentacaoEditando.slides.length - 1) {
      setSlideAtualIndex(apresentacaoEditando.slides.length - 2);
    }
  };

  const duplicarSlide = (index: number) => {
    if (!apresentacaoEditando) return;
    const slide = { ...apresentacaoEditando.slides[index], id: crypto.randomUUID(), ordem: apresentacaoEditando.slides.length };
    setApresentacaoEditando({
      ...apresentacaoEditando,
      slides: [...apresentacaoEditando.slides, slide],
    });
  };

  const atualizarSlide = (index: number, atualizacoes: Partial<ApresentacaoSlide>) => {
    if (!apresentacaoEditando) return;
    setApresentacaoEditando({
      ...apresentacaoEditando,
      slides: apresentacaoEditando.slides.map((s, i) => (i === index ? { ...s, ...atualizacoes } as ApresentacaoSlide : s)),
    });
  };

  const corMarca = MARCA_CORES[marcaAtual];

  // ===== MEETING MODE FUNCTIONS =====

  const handleIniciarReuniao = async (params: { apresentacao_id: string; cliente_id?: string; lead_id?: string }) => {
    console.log("[handleIniciarReuniao] Called with:", params);
    console.log("[handleIniciarReuniao] Current user state - apresentacaoVisualizando:", apresentacaoVisualizando?.id);
    setSalvandoReuniao(true);
    try {
      const reuniao = await criarReuniaoComercial(params);
      console.log("[handleIniciarReuniao] Meeting created:", reuniao);
      toast.success("Reunião iniciada.");
      router.push(`/apresentacao-comercial?reuniao=${reuniao.id}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao iniciar reunião.";
      console.error("[handleIniciarReuniao] Error:", err);
      toast.error(message);
    } finally {
      setSalvandoReuniao(false);
    }
  };

  const handleSalvarReuniao = async () => {
    if (!reuniaoAtiva) return;
    setSalvandoReuniao(true);
    try {
      await atualizarReuniaoComercial(reuniaoAtiva.id, {
        etapa_atual: etapaAtual,
        respostas: {},
        objeoes,
        decisoes,
        proximos_passos: proximosPassos,
        observacoes_gerais: observacoesGerais,
        simulacao_id: simulacaoVinculada,
        anotacoes: tracosReuniao,
      });
      toast.success("Progresso salvo.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao salvar progresso.";
      toast.error(message);
    } finally {
      setSalvandoReuniao(false);
    }
  };

  const handleAvancarEtapa = async () => {
    if (!reuniaoAtiva || etapaAtual >= 5) return;
    await handleSalvarReuniao();
    const novaEtapa = (etapaAtual + 1) as ReuniaoEtapa;
    setEtapaAtual(novaEtapa);
    await atualizarReuniaoComercial(reuniaoAtiva.id, { etapa_atual: novaEtapa });
    setSlideAtualIndex(0);
    if (apresentacaoVisualizando) {
      setMarcaAtual(getMarcaParaEtapa(novaEtapa, apresentacaoVisualizando.marca));
    }
    enviarSincronizacao("etapa-mudou", { etapaAtual: novaEtapa });
  };

  const handleVoltarEtapa = () => {
    if (etapaAtual <= 1) return;
    const novaEtapa = (etapaAtual - 1) as ReuniaoEtapa;
    setEtapaAtual(novaEtapa);
    setSlideAtualIndex(0);
    if (apresentacaoVisualizando) {
      setMarcaAtual(getMarcaParaEtapa(novaEtapa, apresentacaoVisualizando.marca));
    }
    enviarSincronizacao("etapa-mudou", { etapaAtual: novaEtapa });
  };

  // ===== SINCRONIZAÇÃO COM TELA DO CLIENTE =====

  function enviarSincronizacao(tipo: MensagemSincronizacao["tipo"], dados: Record<string, unknown>) {
    if (!canalSync || !reuniaoAtiva) return;
    try {
      canalSync.postMessage({
        tipo,
        reuniaoId: reuniaoAtiva.id,
        ...dados,
        timestamp: Date.now(),
      } as MensagemSincronizacao);
    } catch (err) {
      console.error("[enviarSincronizacao] Erro:", err);
    }
  }

  function enviarSlideMudou(novoIndex: number) {
    enviarSincronizacao("slide-mudou", { slideIndex: novoIndex, etapaAtual });
  }

  function enviarModoMudou(modo: ModoExibicaoCliente) {
    enviarSincronizacao("modo-mudou", { modoExibicao: modo });
  }

  function enviarDesenhoAdicionado(traco: TracoDesenho) {
    enviarSincronizacao("desenho-adicionado", { traco });
  }

  function enviarDesenhoLimpo() {
    enviarSincronizacao("desenho-limpo", {});
  }

  // ===== DESENHO =====

  function limparDesenhos() {
    setTracosReuniao([]);
    setDesenhoHistorico([[]]);
    setDesenhoHistoricoIndex(0);
    enviarDesenhoLimpo();
    setConfirmandoLimpar(false);
  }

  function adicionarTraco(traco: TracoDesenho) {
    setTracosReuniao((prev) => [...prev, traco]);
    enviarDesenhoAdicionado(traco);
    salvarEstadoDesenho();
  }

  function salvarEstadoDesenho() {
    setDesenhoHistorico((prev) => {
      const novoHistorico = prev.slice(0, desenhoHistoricoIndex + 1);
      novoHistorico.push(tracosReuniao);
      return novoHistorico;
    });
    setDesenhoHistoricoIndex((prev) => prev + 1);
  }

  function desfazerDesenho() {
    if (desenhoHistoricoIndex <= 0) return;
    const novoIndex = desenhoHistoricoIndex - 1;
    setDesenhoHistoricoIndex(novoIndex);
    setTracosReuniao(desenhoHistorico[novoIndex]);
    enviarDesenhoAdicionado({ id: "undo", pontos: [], tipo: "caneta", cor: corDesenho, espessura: espessuraDesenho, criado_em: Date.now() } as TracoDesenho);
  }

  function refazerDesenho() {
    if (desenhoHistoricoIndex >= desenhoHistorico.length - 1) return;
    const novoIndex = desenhoHistoricoIndex + 1;
    setDesenhoHistoricoIndex(novoIndex);
    setTracosReuniao(desenhoHistorico[novoIndex]);
    enviarDesenhoAdicionado({ id: "redo", pontos: [], tipo: "caneta", cor: corDesenho, espessura: espessuraDesenho, criado_em: Date.now() } as TracoDesenho);
  }

  const handleAbrirTelaCliente = () => {
    if (!reuniaoAtiva?.id) return;
    const url = `${window.location.origin}/apresentacao-comercial/exibicao?reuniao=${reuniaoAtiva.id}`;
    const aberta = window.open(url, "_blank");
    if (!aberta) {
      toast.warning("O navegador bloqueou a nova aba. Copie e cole este link:");
      navigator.clipboard.writeText(url);
    }
  };

  const handleFinalizarReuniao = async () => {
    if (!reuniaoAtiva) return;
    await handleSalvarReuniao();
    try {
      await finalizarReuniaoComercial(reuniaoAtiva.id);
      toast.success("Reunião finalizada com sucesso.");
      router.push("/apresentacao-comercial");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao finalizar reunião.";
      toast.error(message);
    }
  };

  const handleAdicionarObjecao = (etapa: ReuniaoEtapa, descricao: string) => {
    setObjeoes((prev) => [...prev, { etapa, descricao, resposta: "", criada_em: new Date().toISOString() }]);
  };

  const handleAtualizarObjecao = (index: number, resposta: string) => {
    setObjeoes((prev) => prev.map((o, i) => (i === index ? { ...o, resposta } : o)));
  };

  const handleRemoverObjecao = (index: number) => {
    setObjeoes((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAdicionarDecisao = (etapa: ReuniaoEtapa, descricao: string, responsavel?: string, prazo?: string) => {
    setDecisoes((prev) => [...prev, { etapa, descricao, responsavel, prazo, criada_em: new Date().toISOString() }]);
  };

  const handleAtualizarDecisao = (index: number, campo: "responsavel" | "prazo", valor: string) => {
    setDecisoes((prev) => prev.map((d, i) => (i === index ? { ...d, [campo]: valor } : d)));
  };

  const handleRemoverDecisao = (index: number) => {
    setDecisoes((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAdicionarProximoPasso = (descricao: string, responsavel: string, prazo: string) => {
    setProximosPassos((prev) => [...prev, { descricao, responsavel, prazo, concluida: false, criada_em: new Date().toISOString() }]);
  };

  const handleToggleProximoPasso = (index: number) => {
    setProximosPassos((prev) => prev.map((p, i) => (i === index ? { ...p, concluida: !p.concluida } : p)));
  };

  const handleRemoverProximoPasso = (index: number) => {
    setProximosPassos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleVincularSimulacao = async (simulacaoId: string) => {
    if (!reuniaoAtiva) return;
    try {
      await vincularSimulacaoReuniao(reuniaoAtiva.id, simulacaoId);
      setSimulacaoVinculada(simulacaoId);
      toast.success("Simulação vinculada.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao vincular simulação.";
      toast.error(message);
    }
  };

  const handleAbrirSimulador = () => {
    window.open("/credito-investimento/simulador", "_blank");
  };

  const slidesSidebar = slides.length === 0 ? (
    <div className="flex h-32 items-center justify-center text-center text-muted-foreground">
      <p className="text-sm">Nenhum slide. Adicione slides ao lado.</p>
    </div>
  ) : (
    <div className="flex-1 overflow-y-auto p-3 space-y-2">
      {slides.map((slide, index) => (
        <div
          key={slide.id}
          className={`relative group flex items-center gap-3 rounded-lg border p-2 transition-colors ${
            index === slideAtualIndex ? "bg-primary/10 border-primary" : "hover:bg-accent"
          }`}
          onClick={() => setSlideAtualIndex(index)}
        >
          <span className="flex shrink-0 items-center justify-center w-6 h-6 text-xs font-medium text-muted-foreground">
            {index + 1}
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <IconeDinamico nome={SLIDE_ICONES[slide.tipo]} className="h-4 w-4 text-muted-foreground" />
              <span className="truncate text-sm font-medium">{slide.titulo || SLIDE_TIPOS_LABEL[slide.tipo]}</span>
            </div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Badge variant="outline" className="h-4 px-1.5 text-[10px]">
                {SLIDE_TIPOS_LABEL[slide.tipo]}
              </Badge>
              {!slide.ativo && <span className="text-red-500">● Inativo</span>}
            </div>
          </div>
          {modo === "editor" && (
            <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); duplicarSlide(index); }} title="Duplicar">
                <Copy className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); removerSlide(index); }} title="Remover" disabled={slides.length <= 1}>
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );

  if (carregando) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card sticky top-0 z-40">
        <div className="flex h-16 items-center justify-between px-4 gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Button variant="ghost" size="icon" onClick={() => setMostrarSidebar(!mostrarSidebar)} className="md:hidden">
              <Menu className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => router.push("/")}>
              <LayoutDashboard className="mr-2 h-4 w-4" />
              Dashboard
            </Button>
            <span className="hidden sm:block text-muted-foreground">/</span>
            <span className="font-medium truncate">Apresentação Comercial</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Brand Selector */}
            <div className="flex items-center gap-1 rounded-lg bg-muted p-1">
              {(["ademicon", "consultor"] as ApresentacaoMarca[]).map((marca) => (
                <Button
                  key={marca}
                  variant={marcaAtual === marca ? "default" : "ghost"}
                  size="sm"
                  className="h-8 px-3"
                  onClick={() => setMarcaAtual(marca)}
                  style={{ backgroundColor: marcaAtual === marca ? MARCA_CORES[marca].primaria : undefined }}
                >
                  <IconeDinamico nome={marca === "ademicon" ? "building-2" : "user"} className="mr-1.5 h-3.5 w-3.5" />
                  {marca === "ademicon" ? `Ademicon` : `Consultor`}
                </Button>
              ))}
            </div>

            {/* Mode Selector */}
            <div className="flex items-center gap-1 rounded-lg bg-muted p-1 ml-2">
              {[
                { value: "editor" as ModoVisualizacao, label: "Editor", icon: Edit },
                { value: "apresentacao" as ModoVisualizacao, label: "Apresentação", icon: Presentation },
                { value: "reuniao" as ModoVisualizacao, label: "Reunião", icon: Users },
              ].map((m) => (
                <Button
                  key={m.value}
                  variant={modo === m.value ? "default" : "ghost"}
                  size="sm"
                  className="h-8 px-3"
                  onClick={() => {
                    if (m.value === "apresentacao" && (!apresentacaoEditando?.id || apresentacaoEditando.id.startsWith("temp-"))) {
                      toast.error("Salve a apresentação antes de visualizar.");
                      return;
                    }
                    if (m.value === "reuniao" && (!apresentacaoEditando?.id || apresentacaoEditando.id.startsWith("temp-"))) {
                      if (apresentacaoVisualizando) {
                        setModo("reuniao");
                        // Não navegar com ID "new" - a reunião será criada ao clicar em "Iniciar Reunião"
                      } else {
                        toast.error("Salve a apresentação antes de iniciar uma reunião.");
                      }
                      return;
                    }
                    setModo(m.value);
                    if (m.value === "editor" && apresentacaoEditando?.id && !apresentacaoEditando.id.startsWith("temp-")) {
                      router.replace(`/apresentacao-comercial?edit=${apresentacaoEditando.id}`);
                    } else if (m.value === "apresentacao" && apresentacaoVisualizando?.id) {
                      router.replace(`/apresentacao-comercial?view=${apresentacaoVisualizando.id}`);
                    }
                  }}
                >
                  <m.icon className="mr-1.5 h-3.5 w-3.5" />
                  {m.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <div className="flex h-[calc(100vh-4rem)]">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-72 border-r bg-card transition-transform duration-300 lg:relative lg:translate-x-0 ${mostrarSidebar ? "translate-x-0" : "-translate-x-full"}`}
          style={{ backgroundColor: corMarca.clara }}
        >
          {/* Slide Types Palette */}
          {modo === "editor" && (
            <div className="p-3 border-b">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Tipos de Slide</h3>
              <div className="grid gap-1">
                {SLIDE_TIPOS.map((tipo) => (
                  <Button
                    key={tipo.value}
                    variant="outline"
                    size="sm"
                    className="h-auto py-2 gap-1 justify-start text-xs"
                    onClick={() => adicionarSlide(tipo.value)}
                  >
                    <IconeDinamico nome={tipo.icone} className="h-3.5 w-3.5" />
                    {tipo.label}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Slides List / Meeting Setup */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {modo === "reuniao" && !reuniaoAtiva && apresentacaoVisualizando ? (
              <div className="space-y-4">
                <Card>
                  <CardHeader className="text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 mx-auto" style={{ backgroundColor: corMarca.primaria, color: "white" }}>
                      <Users className="h-8 w-8" />
                    </div>
                    <CardTitle className="text-xl">Iniciar Reunião</CardTitle>
                    <CardDescription>Configure os participantes</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Apresentação</Label>
                      <Input value={apresentacaoVisualizando.nome} disabled />
                    </div>
                    <div className="space-y-2">
                      <Label>Cliente (opcional)</Label>
                      <Select value={clienteSelecionado} onValueChange={setClienteSelecionado}>
                        <option value="" disabled>Selecionar cliente</option>
                        <SelectItem value="">Nenhum</SelectItem>
                        {clientes.map((c) => (
                          <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                        ))}
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Lead (opcional)</Label>
                      <Select value={leadSelecionado} onValueChange={setLeadSelecionado}>
                        <option value="" disabled>Selecionar lead</option>
                        <SelectItem value="">Nenhum</SelectItem>
                        {leads.map((l) => (
                          <SelectItem key={l.id} value={l.id}>{l.nome}</SelectItem>
                        ))}
                      </Select>
                    </div>
                    <div className="flex gap-2">
                      <Button className="flex-1" size="lg" onClick={() => handleIniciarReuniao({ apresentacao_id: apresentacaoVisualizando!.id, cliente_id: clienteSelecionado || undefined, lead_id: leadSelecionado || undefined })}>
                        <Play className="mr-2 h-4 w-4" />
                        Iniciar
                      </Button>
                      <Button variant="outline" onClick={handleAbrirSimulador}>
                        <Calculator className="mr-2 h-4 w-4" />
                        Simulador
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              slidesSidebar
            )}
          </div>

          {modo === "editor" && apresentacaoEditando && (
            <div className="border-t p-3 space-y-2">
              <Input
                placeholder="Nome da apresentação"
                value={apresentacaoEditando.nome}
                onChange={(e) => setApresentacaoEditando({ ...apresentacaoEditando!, nome: e.target.value })}
              />
              <Input
                placeholder="Descrição (opcional)"
                value={apresentacaoEditando.descricao || ""}
                onChange={(e) => setApresentacaoEditando({ ...apresentacaoEditando!, descricao: e.target.value })}
              />
              <div className="flex flex-col gap-2 pt-2">
                <Button onClick={handleSalvar} disabled={salvando}>
                  <Save className="mr-2 h-4 w-4" />
                  {apresentacaoEditando.id.startsWith("temp-") ? "Criar" : "Salvar"}
                </Button>
                <Button variant="outline" onClick={handleDuplicar} disabled={apresentacaoEditando.id.startsWith("temp-")}>
                  <Copy className="mr-2 h-4 w-4" />
                  Duplicar
                </Button>
                <Button variant="outline" onClick={handleExcluir} disabled={apresentacaoEditando.id.startsWith("temp-")} className="text-destructive">
                  <Trash2 className="mr-2 h-4 w-4" />
                  Excluir
                </Button>
                <Button variant="outline" onClick={handleDefinirAtiva} disabled={apresentacaoEditando.id.startsWith("temp-") || apresentacaoEditando.ativo}>
                  <Award className="mr-2 h-4 w-4" />
                  Definir como Ativa
                </Button>
                <Button variant="outline" onClick={handleVisualizar} disabled={apresentacaoEditando.id.startsWith("temp-")}>
                  <Eye className="mr-2 h-4 w-4" />
                  Visualizar
                </Button>
              </div>
            </div>
          )}

          {modo === "reuniao" && reuniaoAtiva && (
            <div className="border-t p-3 space-y-2">
              <div className="text-xs text-muted-foreground">Reunião ativa: {reuniaoAtiva.id.slice(0, 8)}...</div>
              <div className="text-xs text-muted-foreground">Etapa: {etapaAtual}</div>
            </div>
          )}

          {/* Overlay para mobile */}
        </aside>
        {mostrarSidebar && window.innerWidth < 1024 && (
          <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setMostrarSidebar(false)} />
        )}

        {/* Área Principal - Visualização do Slide */}
        <main className="flex-1 min-w-0 lg:ml-0">
          {modo === "editor" && !apresentacaoEditando && (
            <div className="flex h-full items-center justify-center p-8">
              <Card className="w-full max-w-2xl">
                <CardContent className="py-12 text-center">
                  <Presentation className="mx-auto h-16 w-16 text-muted-foreground" />
                  <h3 className="mt-4 text-xl font-semibold">Nenhuma apresentação selecionada</h3>
                  <p className="mt-2 text-muted-foreground">Crie uma nova apresentação ou selecione uma existente para começar a editar.</p>
                  <Button className="mt-6" onClick={handleNovaApresentacao}>
                    <Plus className="mr-2 h-4 w-4" />
                    Nova Apresentação
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}

          {modo === "editor" && apresentacaoEditando && slideAtual && (
            <div className="h-full p-8 overflow-auto">
              <EditorSlide
                slide={slideAtual}
                index={slideAtualIndex}
                total={slides.length}
                marca={marcaAtual}
                onUpdate={(updates) => atualizarSlide(slideAtualIndex, updates)}
                onAddSlide={adicionarSlide}
              />
            </div>
          )}

          {modo === "apresentacao" && (
            <div className="h-full flex flex-col">
              {/* Top Bar */}
              <div className="flex items-center justify-between border-b px-4 py-3 bg-card/50 backdrop-blur">
                <div className="flex items-center gap-4 min-w-0">
                  <h1 className="text-lg font-semibold truncate">{apresentacaoVisualizando?.nome}</h1>
                  <div className="flex items-center gap-1 rounded-lg bg-muted p-1">
                    {(["ademicon", "consultor"] as ApresentacaoMarca[]).map((m) => (
                      <Button
                        key={m}
                        variant={marcaAtual === m ? "default" : "ghost"}
                        size="sm"
                        className="h-8 px-3"
                        onClick={() => setMarcaAtual(m)}
                        style={{ backgroundColor: marcaAtual === m ? MARCA_CORES[m].primaria : undefined }}
                      >
                        <IconeDinamico nome={m === "ademicon" ? "building-2" : "user"} className="mr-1.5 h-3.5 w-3.5" />
                        {m === "ademicon" ? `Ademicon` : `Consultor`}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon" onClick={() => { const idx = Math.max(0, slideAtualIndex - 1); setSlideAtualIndex(idx); enviarSlideMudou(idx); }} disabled={slideAtualIndex === 0}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="px-3 text-sm font-medium text-muted-foreground">
                    {slideAtualIndex + 1} / {slides.length}
                  </span>
                  <Button variant="ghost" size="icon" onClick={() => { const idx = Math.min(slides.length - 1, slideAtualIndex + 1); setSlideAtualIndex(idx); enviarSlideMudou(idx); }} disabled={slideAtualIndex >= slides.length - 1}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={handleVoltarEditor} className="ml-2">
                    <Edit className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              {/* Slide Content */}
              <div className="flex-1 relative overflow-hidden">
                {slides.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-muted-foreground">
                    <p>Nenhum slide na apresentação</p>
                  </div>
                ) : (
                  <>
                    {slides.map((slide, index) => (
                      <div
                        key={slide.id}
                        className={`absolute inset-0 transition-opacity ${index === slideAtualIndex ? "opacity-100" : "opacity-0 pointer-events-none"}`}
                      >
                        {slide.tipo === "capa" && <PlayerSlideCapa slide={slide as ApresentacaoSlideCapa} marca={marcaAtual} />}
                        {slide.tipo === "institucional" && <PlayerSlideInstitucional slide={slide as ApresentacaoSlideInstitucional} marca={marcaAtual} />}
                        {slide.tipo === "problema" && <PlayerSlideProblema slide={slide as ApresentacaoSlideProblema} marca={marcaAtual} />}
                        {slide.tipo === "solucao" && <PlayerSlideSolucao slide={slide as ApresentacaoSlideSolucao} marca={marcaAtual} />}
                        {slide.tipo === "simulador" && <PlayerSlideSimulador slide={slide as ApresentacaoSlideSimulador} marca={marcaAtual} />}
                        {slide.tipo === "cases" && <PlayerSlideCases slide={slide as ApresentacaoSlideCases} marca={marcaAtual} />}
                        {slide.tipo === "diferenciais" && <PlayerSlideDiferenciais slide={slide as ApresentacaoSlideDiferenciais} marca={marcaAtual} />}
                        {slide.tipo === "proximo_passo" && <PlayerSlideProximoPasso slide={slide as ApresentacaoSlideProximoPasso} marca={marcaAtual} />}
                        {slide.tipo === "contato" && <PlayerSlideContato slide={slide as ApresentacaoSlideContato} marca={marcaAtual} />}
                        {slide.tipo === "personalizado" && <PlayerSlidePersonalizado slide={slide as ApresentacaoSlidePersonalizado} />}
                      </div>
                    ))}
                    {/* Slide Indicators */}
                    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2 z-10">
                      {slides.map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setSlideAtualIndex(i)}
                          className={`w-2 h-2 rounded-full transition-colors ${i === slideAtualIndex ? "w-6" : ""}`}
                          style={{ backgroundColor: i === slideAtualIndex ? corMarca.primaria : corMarca.clara }}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {modo === "reuniao" && (
            <div className="h-full overflow-auto">
              <ReuniaoMode
                reuniao={reuniaoAtiva}
                apresentacao={apresentacaoVisualizando}
                etapaAtual={etapaAtual}
                onEtapaChange={setEtapaAtual}
                slideIndex={slideAtualIndex}
                onSlideChange={(index) => {
                  setSlideAtualIndex(index);
                  enviarSlideMudou(index);
                }}
                slides={slidesParaEtapa}
                marcaAtual={marcaAtual}
                objeoes={objeoes}
                onAdicionarObjecao={handleAdicionarObjecao}
                onAtualizarObjecao={handleAtualizarObjecao}
                onRemoverObjecao={handleRemoverObjecao}
                decisoes={decisoes}
                onAdicionarDecisao={handleAdicionarDecisao}
                onAtualizarDecisao={handleAtualizarDecisao}
                onRemoverDecisao={handleRemoverDecisao}
                proximosPassos={proximosPassos}
                onAdicionarProximoPasso={handleAdicionarProximoPasso}
                onToggleProximoPasso={handleToggleProximoPasso}
                onRemoverProximoPasso={handleRemoverProximoPasso}
                observacoesGerais={observacoesGerais}
                onObservacoesGeraisChange={setObservacoesGerais}
                simulacaoVinculada={simulacaoVinculada}
                onVincularSimulacao={handleVincularSimulacao}
                simulacoes={simulacoes}
                onAbrirSimulador={handleAbrirSimulador}
                onAvancarEtapa={handleAvancarEtapa}
                onVoltarEtapa={handleVoltarEtapa}
                onFinalizarReuniao={handleFinalizarReuniao}
                onSalvarReuniao={handleSalvarReuniao}
                salvando={salvandoReuniao}
                clientes={clientes}
                leads={leads}
                onIniciarReuniao={handleIniciarReuniao}
                telaClienteConectada={telaClienteConectada}
                onAbrirTelaCliente={handleAbrirTelaCliente}
                modoDesenho={modoDesenho}
                ferramentaDesenho={ferramentaDesenho}
                setFerramentaDesenho={setFerramentaDesenho}
                corDesenho={corDesenho}
                espessuraDesenho={espessuraDesenho}
                tracos={tracosReuniao}
                quadroBrancoAtivo={quadroBrancoAtivo}
                onToggleModoDesenho={(ativo) => {
                  setModoDesenho(ativo);
                  if (!ativo && quadroBrancoAtivo) {
                    setQuadroBrancoAtivo(false);
                    enviarModoMudou("slides");
                  }
                }}
                onToggleQuadroBranco={(ativo) => {
                  setQuadroBrancoAtivo(ativo);
                  enviarModoMudou(ativo ? "quadro-branco" : "slides");
                }}
                onLimparDesenhos={limparDesenhos}
                onAdicionarTraco={adicionarTraco}
                desfazerDesenho={desfazerDesenho}
                refazerDesenho={refazerDesenho}
                limparDesenhos={limparDesenhos}
                desenhoHistoricoIndex={desenhoHistoricoIndex}
                desenhoHistorico={desenhoHistorico}
                confirmandoLimpar={confirmandoLimpar}
                setConfirmandoLimpar={setConfirmandoLimpar}
                setCorDesenho={setCorDesenho}
                setEspessuraDesenho={setEspessuraDesenho}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function ApresentacaoComercialPage() {
  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center">Carregando...</div>}>
      <ApresentacaoComercialPageInner />
    </Suspense>
  );
}

export default ApresentacaoComercialPage;