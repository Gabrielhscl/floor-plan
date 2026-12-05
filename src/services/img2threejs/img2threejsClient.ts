const ENDPOINT_STORAGE_KEY = "floorplan-3d:img2threejs-endpoint:v1";
const DEFAULT_ENDPOINT = "http://localhost:8000/generate";

export interface Img2ThreeResult {
  assetUrl: string;
  sourceImageUrl: string;
  generatedAt: string;
}

export function getSavedImg2ThreeEndpoint(): string {
  if (typeof window === "undefined") return DEFAULT_ENDPOINT;
  try {
    return window.localStorage.getItem(ENDPOINT_STORAGE_KEY) || DEFAULT_ENDPOINT;
  } catch {
    return DEFAULT_ENDPOINT;
  }
}

export function saveImg2ThreeEndpoint(endpoint: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ENDPOINT_STORAGE_KEY, endpoint.trim());
  } catch {
    // Ignora erro de escrita no storage
  }
}

function extractModelUrl(payload: unknown): string | null {
  if (typeof payload !== "object" || payload === null) return null;
  const record = payload as Record<string, unknown>;
  const candidates = [
    record.assetUrl,
    record.modelUrl,
    record.glbUrl,
    record.url,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim().length > 0) {
      return candidate.trim();
    }
  }
  return null;
}

/**
 * Envia uma imagem para o serviço img2threejs configurado.
 * Aceita resposta binária (.glb) ou JSON contendo a URL do modelo gerado.
 */
export async function generateModelWithImg2ThreeJs(
  imageFile: File,
  endpoint: string
): Promise<Img2ThreeResult> {
  const cleanEndpoint = endpoint.trim();
  if (!cleanEndpoint) {
    throw new Error("Informe a URL do endpoint do img2threejs.");
  }

  const formData = new FormData();
  formData.append("image", imageFile);
  formData.append("file", imageFile);

  const response = await fetch(cleanEndpoint, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error(
      `Falha ao gerar modelo no img2threejs (HTTP ${response.status}).`
    );
  }

  const contentType = response.headers.get("content-type") ?? "";
  const sourceImageUrl = URL.createObjectURL(imageFile);
  const generatedAt = new Date().toISOString();

  if (contentType.includes("application/json")) {
    const json: unknown = await response.json();
    const modelUrl = extractModelUrl(json);
    if (!modelUrl) {
      throw new Error(
        "Resposta JSON do img2threejs não contém assetUrl, modelUrl, glbUrl ou url."
      );
    }
    return {
      assetUrl: modelUrl,
      sourceImageUrl,
      generatedAt,
    };
  }

  const blob = await response.blob();
  if (blob.size === 0) {
    throw new Error("O serviço img2threejs retornou um arquivo vazio.");
  }

  const assetUrl = URL.createObjectURL(blob);
  return {
    assetUrl,
    sourceImageUrl,
    generatedAt,
  };
}
