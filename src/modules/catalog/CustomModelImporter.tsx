"use client";

import { useRef, useState } from "react";
import {
  Box,
  Hammer,
  ImagePlus,
  Link2,
  Loader2,
  Plus,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlannerStore } from "@/store/usePlannerStore";
import { clamp } from "@/domain/geometry/units";
import { saveFurnitureToPersonalLibrary } from "@/services/storage/customCatalogStorage";
import type {
  FurnitureItem,
  ModelSource,
  ProceduralPart,
  ProceduralShape,
} from "@/domain/types/planner";

function createCustomId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

interface AiApiResponse {
  name: string;
  material: string;
  primaryColor: string;
  suggestedDimensions: {
    width: number;
    depth: number;
    height: number;
  };
  parts: ProceduralPart[];
  error?: string;
}

export function CustomModelImporter() {
  const room = usePlannerStore((state) => state.project.room);
  const addFurniture = usePlannerStore((state) => state.addFurniture);

  const glbInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  // Estado do Criador Manual
  const [manualName, setManualName] = useState("TV de Parede");
  const [manualShape, setManualShape] = useState<ProceduralShape>("box");
  const [manualWidth, setManualWidth] = useState(125);
  const [manualDepth, setManualDepth] = useState(8);
  const [manualHeight, setManualHeight] = useState(72);
  const [manualElevationY, setManualElevationY] = useState(120);
  const [manualColor, setManualColor] = useState("#18181b");

  // Estado do Gerador com Gemini
  const [prompt, setPrompt] = useState("");
  const [referenceImage, setReferenceImage] = useState<File | null>(null);
  const [referenceImageUrl, setReferenceImageUrl] = useState("");
  const [useAiDimensions, setUseAiDimensions] = useState(true);
  const [autoSaveLibrary, setAutoSaveLibrary] = useState(true);
  const [apiKeyOverride, setApiKeyOverride] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const [width, setWidth] = useState(120);
  const [depth, setDepth] = useState(60);
  const [height, setHeight] = useState(80);
  const [glbUrl, setGlbUrl] = useState("");

  const [status, setStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const insertExternalModel = (
    model: ModelSource,
    itemName: string,
    materialLabel: string,
    color = "#94a3b8",
    dims?: { width: number; depth: number; height: number },
    elevationY = 0
  ): FurnitureItem => {
    const finalDims = dims ?? {
      width: clamp(width, 5, 500),
      depth: clamp(depth, 5, 500),
      height: clamp(height, 5, 500),
    };

    const item: FurnitureItem = {
      id: createCustomId(),
      catalogId:
        model.type === "ai-procedural" ? "custom-procedural" : "custom-gltf",
      name: itemName,
      category: "others",
      dimensions: finalDims,
      position: {
        x: Math.round(room.width / 2),
        z: Math.round(room.length / 2),
      },
      elevationY,
      rotationY: 0,
      color,
      material: materialLabel,
      model,
    };
    addFurniture(item);
    return item;
  };

  const handleCreateManual = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = manualName.trim() || "Móvel Personalizado";
    const initialPart: ProceduralPart = {
      shape: manualShape,
      position: [0, 0.5, 0],
      size: [1, 1, 1],
      color: manualColor,
      roughness: 0.6,
      metalness: 0.1,
    };

    const created = insertExternalModel(
      {
        type: "ai-procedural",
        prompt: `Criado manualmente: ${cleanName}`,
        parts: [initialPart],
        generatedAt: new Date().toISOString(),
      },
      cleanName,
      "Personalizado",
      manualColor,
      {
        width: clamp(manualWidth, 5, 500),
        depth: clamp(manualDepth, 2, 500),
        height: clamp(manualHeight, 5, 500),
      },
      Math.max(0, manualElevationY)
    );

    if (autoSaveLibrary) {
      saveFurnitureToPersonalLibrary(created);
    }

    setStatus({
      type: "success",
      text: `"${cleanName}" criado! Use o painel direito para editar peças e altura Y.`,
    });
  };

  const handleGenerateWithGemini = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanImageUrl = referenceImageUrl.trim();
    if (!prompt.trim() && !referenceImage && !cleanImageUrl) {
      setStatus({
        type: "error",
        text: "Descreva o móvel, anexe uma foto ou cole o link de uma imagem.",
      });
      return;
    }

    setIsGenerating(true);
    setStatus(null);

    try {
      const formData = new FormData();
      formData.append("prompt", prompt.trim());
      if (referenceImage) {
        formData.append("image", referenceImage);
      } else if (cleanImageUrl) {
        formData.append("imageUrl", cleanImageUrl);
      }
      if (apiKeyOverride.trim()) {
        formData.append("apiKey", apiKeyOverride.trim());
      }

      const response = await fetch("/api/ai-furniture", {
        method: "POST",
        body: formData,
      });

      const data = (await response.json()) as AiApiResponse;
      if (!response.ok) {
        throw new Error(data.error || "Falha ao gerar o móvel com Gemini.");
      }

      const dims = useAiDimensions
        ? data.suggestedDimensions
        : {
            width: clamp(width, 15, 500),
            depth: clamp(depth, 15, 500),
            height: clamp(height, 15, 500),
          };

      const created = insertExternalModel(
        {
          type: "ai-procedural",
          prompt:
            prompt.trim() ||
            referenceImage?.name ||
            cleanImageUrl ||
            data.name,
          parts: data.parts,
          generatedAt: new Date().toISOString(),
        },
        data.name,
        data.material,
        data.primaryColor,
        dims
      );

      if (autoSaveLibrary) {
        saveFurnitureToPersonalLibrary(created);
      }

      setPrompt("");
      setReferenceImage(null);
      setReferenceImageUrl("");
      setStatus({
        type: "success",
        text: autoSaveLibrary
          ? `"${data.name}" criado (${data.parts.length} peças) e salvo na Biblioteca!`
          : `"${data.name}" criado em 3D (${data.parts.length} peças)!`,
      });
    } catch (err) {
      setStatus({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Erro inesperado ao chamar a API do Gemini.",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLocalGlbUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    const cleanFileName = file.name.replace(/\.(glb|gltf)$/i, "");
    insertExternalModel(
      { type: "gltf", url: objectUrl },
      cleanFileName,
      "Modelo GLB/GLTF"
    );
    setStatus({
      type: "success",
      text: `Modelo "${file.name}" inserido no ambiente.`,
    });
    e.target.value = "";
  };

  const handleGlbUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = glbUrl.trim();
    if (!cleanUrl) return;
    insertExternalModel(
      { type: "gltf", url: cleanUrl },
      "Modelo Externo",
      "Modelo GLB/GLTF"
    );
    setGlbUrl("");
    setStatus({
      type: "success",
      text: "Modelo GLB/GLTF via URL adicionado ao ambiente.",
    });
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Seção 1: Criar móvel manualmente */}
      <form
        onSubmit={handleCreateManual}
        className="space-y-2 rounded-lg border border-border bg-muted/25 p-2.5"
      >
        <div className="flex items-center gap-1.5 font-semibold text-foreground">
          <Hammer className="size-3.5 text-primary" />
          Criar Móvel do Zero
        </div>

        <label className="block space-y-1">
          <span className="text-[10px] text-muted-foreground">Nome</span>
          <input
            type="text"
            value={manualName}
            onChange={(e) => setManualName(e.target.value)}
            placeholder="Ex.: TV de Parede, Nicho, Painel..."
            className="h-7 w-full rounded-md border border-input bg-background px-2 text-xs outline-none focus-visible:border-ring"
          />
        </label>

        <div className="grid grid-cols-3 gap-1.5">
          <label className="space-y-1">
            <span className="text-[10px] text-muted-foreground">Larg. (cm)</span>
            <input
              type="number"
              min={5}
              max={500}
              value={manualWidth}
              onChange={(e) => setManualWidth(Number(e.target.value) || 5)}
              className="h-7 w-full rounded-md border border-input bg-background px-1.5 font-mono text-xs outline-none"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[10px] text-muted-foreground">Prof. (cm)</span>
            <input
              type="number"
              min={2}
              max={500}
              value={manualDepth}
              onChange={(e) => setManualDepth(Number(e.target.value) || 2)}
              className="h-7 w-full rounded-md border border-input bg-background px-1.5 font-mono text-xs outline-none"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[10px] text-muted-foreground">Alt. (cm)</span>
            <input
              type="number"
              min={5}
              max={500}
              value={manualHeight}
              onChange={(e) => setManualHeight(Number(e.target.value) || 5)}
              className="h-7 w-full rounded-md border border-input bg-background px-1.5 font-mono text-xs outline-none"
            />
          </label>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <label className="space-y-1">
            <span className="text-[10px] text-muted-foreground">Eixo Y (cm)</span>
            <input
              type="number"
              min={0}
              max={room.height}
              value={manualElevationY}
              onChange={(e) => setManualElevationY(Number(e.target.value) || 0)}
              className="h-7 w-full rounded-md border border-input bg-background px-1.5 font-mono text-xs outline-none"
            />
          </label>

          <label className="space-y-1">
            <span className="text-[10px] text-muted-foreground">Forma</span>
            <select
              value={manualShape}
              onChange={(e) =>
                setManualShape(e.target.value as ProceduralShape)
              }
              className="h-7 w-full rounded-md border border-input bg-background px-1 text-[11px] outline-none"
            >
              <option value="box">Caixa</option>
              <option value="cylinder">Cilindro</option>
              <option value="sphere">Esfera</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-[10px] text-muted-foreground">Cor</span>
            <div className="flex h-7 items-center justify-center rounded-md border border-input bg-background px-1">
              <input
                type="color"
                value={manualColor}
                onChange={(e) => setManualColor(e.target.value)}
                className="size-5 cursor-pointer border-0 bg-transparent p-0"
              />
            </div>
          </label>
        </div>

        <Button type="submit" size="xs" variant="secondary" className="w-full">
          <Plus className="size-3.5" />
          Criar e Adicionar ao Cômodo
        </Button>
      </form>

      {/* Seção 2: Criar móvel com Gemini (Texto + Foto ou Link) */}
      <form
        onSubmit={handleGenerateWithGemini}
        className="space-y-2.5 border-t border-border pt-3"
      >
        <div className="flex items-center gap-1.5 font-semibold text-foreground">
          <Sparkles className="size-3.5 text-primary" />
          Criar Móvel com IA (Gemini)
        </div>
        <p className="text-[11px] text-muted-foreground">
          Descreva o móvel, envie uma foto ou cole o link de uma imagem.
        </p>

        <textarea
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ex.: TV 65 polegadas com painel ripado de madeira e rack baixo preto..."
          className="w-full resize-none rounded-md border border-input bg-background p-2 text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
        />

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="xs"
            variant="outline"
            className="flex-1"
            onClick={() => imageInputRef.current?.click()}
          >
            <ImagePlus className="size-3.5" />
            {referenceImage ? "Trocar foto local" : "Anexar foto (opcional)"}
          </Button>
          {referenceImage && (
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              title="Remover foto"
              onClick={() => setReferenceImage(null)}
            >
              <X className="size-3.5" />
            </Button>
          )}
          <input
            ref={imageInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              setReferenceImage(file);
              if (file) setReferenceImageUrl("");
              e.target.value = "";
            }}
            className="hidden"
          />
        </div>

        {referenceImage && (
          <p className="truncate rounded-md border border-border bg-muted/40 px-2 py-1 text-[11px] text-muted-foreground">
            Foto: <span className="text-foreground">{referenceImage.name}</span>
          </p>
        )}

        <label className="block space-y-1">
          <span className="text-[10px] text-muted-foreground">
            Ou cole o link (URL) da imagem de referência
          </span>
          <input
            type="url"
            value={referenceImageUrl}
            disabled={Boolean(referenceImage)}
            onChange={(e) => setReferenceImageUrl(e.target.value)}
            placeholder="https://exemplo.com/movel.jpg"
            className="h-7 w-full rounded-md border border-input bg-background px-2 text-xs outline-none disabled:opacity-50 focus-visible:border-ring"
          />
        </label>

        <div className="space-y-1.5">
          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-muted-foreground">
            <input
              type="checkbox"
              checked={useAiDimensions}
              onChange={(e) => setUseAiDimensions(e.target.checked)}
              className="accent-primary"
            />
            Usar medidas sugeridas pela IA (editáveis depois)
          </label>

          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-muted-foreground">
            <input
              type="checkbox"
              checked={autoSaveLibrary}
              onChange={(e) => setAutoSaveLibrary(e.target.checked)}
              className="accent-primary"
            />
            Salvar automaticamente na Biblioteca Pessoal
          </label>
        </div>

        {!useAiDimensions && (
          <div className="grid grid-cols-3 gap-1.5 rounded-md border border-border bg-muted/30 p-2">
            <label className="space-y-1">
              <span className="text-[10px] text-muted-foreground">Largura</span>
              <input
                type="number"
                min={15}
                max={500}
                value={width}
                onChange={(e) => setWidth(Number(e.target.value) || 15)}
                className="h-7 w-full rounded-md border border-input bg-background px-2 font-mono text-xs outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-muted-foreground">Profund.</span>
              <input
                type="number"
                min={15}
                max={500}
                value={depth}
                onChange={(e) => setDepth(Number(e.target.value) || 15)}
                className="h-7 w-full rounded-md border border-input bg-background px-2 font-mono text-xs outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-muted-foreground">Altura</span>
              <input
                type="number"
                min={15}
                max={500}
                value={height}
                onChange={(e) => setHeight(Number(e.target.value) || 15)}
                className="h-7 w-full rounded-md border border-input bg-background px-2 font-mono text-xs outline-none"
              />
            </label>
          </div>
        )}

        <label className="block space-y-1">
          <span className="text-[10px] text-muted-foreground">
            Chave Gemini (opcional se já estiver no .env.local)
          </span>
          <input
            type="password"
            value={apiKeyOverride}
            onChange={(e) => setApiKeyOverride(e.target.value)}
            placeholder="AIza..."
            className="h-7 w-full rounded-md border border-input bg-background px-2 font-mono text-[11px] outline-none focus-visible:border-ring"
          />
        </label>

        <Button
          type="submit"
          size="xs"
          variant="default"
          className="w-full"
          disabled={isGenerating}
        >
          {isGenerating ? (
            <>
              <Loader2 className="size-3.5 animate-spin" />
              Gerando móvel 3D...
            </>
          ) : (
            <>
              <Sparkles className="size-3.5" />
              Gerar móvel com Gemini
            </>
          )}
        </Button>
      </form>

      {status && (
        <p
          className={`rounded-md border px-2.5 py-1.5 text-[11px] ${
            status.type === "error"
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          }`}
        >
          {status.text}
        </p>
      )}

      {/* Seção 3: Importar GLB / GLTF */}
      <div className="space-y-2 border-t border-border pt-3">
        <div className="flex items-center gap-1.5 font-semibold text-foreground">
          <Box className="size-3.5" />
          Importar GLB / GLTF
        </div>

        <Button
          size="xs"
          variant="outline"
          className="w-full"
          onClick={() => glbInputRef.current?.click()}
        >
          <Upload className="size-3.5" />
          Selecionar arquivo .glb / .gltf
        </Button>
        <input
          ref={glbInputRef}
          type="file"
          accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
          onChange={handleLocalGlbUpload}
          className="hidden"
        />

        <form onSubmit={handleGlbUrlSubmit} className="flex gap-1.5">
          <input
            type="url"
            value={glbUrl}
            onChange={(e) => setGlbUrl(e.target.value)}
            placeholder="https://.../modelo.glb"
            className="h-7 min-w-0 flex-1 rounded-md border border-input bg-background px-2 text-xs outline-none focus-visible:border-ring"
          />
          <Button size="xs" type="submit" variant="secondary" title="Inserir URL">
            <Link2 className="size-3.5" />
          </Button>
        </form>
      </div>
    </div>
  );
}
