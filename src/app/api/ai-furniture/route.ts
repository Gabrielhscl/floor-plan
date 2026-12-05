import { NextResponse } from "next/server";
import type { ProceduralPart, ProceduralShape } from "@/domain/types/planner";

const GEMINI_MODEL = "gemini-3.5-flash-lite";
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

interface GeminiFurnitureResponse {
  name: string;
  material: string;
  primaryColor: string;
  suggestedDimensions: {
    width: number;
    depth: number;
    height: number;
  };
  parts: ProceduralPart[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toFiniteNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function clampNum(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function toTuple3(
  value: unknown,
  fallback: [number, number, number]
): [number, number, number] {
  if (!Array.isArray(value) || value.length < 3) return fallback;
  return [
    toFiniteNumber(value[0], fallback[0]),
    toFiniteNumber(value[1], fallback[1]),
    toFiniteNumber(value[2], fallback[2]),
  ];
}

function sanitizeColor(value: unknown, fallback: string): string {
  if (typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value.trim())) {
    return value.trim();
  }
  return fallback;
}

function sanitizeShape(value: unknown): ProceduralShape {
  if (value === "cylinder" || value === "sphere") return value;
  return "box";
}

function sanitizeParts(rawParts: unknown): ProceduralPart[] {
  if (!Array.isArray(rawParts)) return [];
  const parts: ProceduralPart[] = [];

  for (const raw of rawParts.slice(0, 48)) {
    if (!isRecord(raw)) continue;
    const size = toTuple3(raw.size, [0.2, 0.2, 0.2]);
    const position = toTuple3(raw.position, [0, 0.5, 0]);
    const rotation = raw.rotation
      ? toTuple3(raw.rotation, [0, 0, 0])
      : undefined;

    parts.push({
      shape: sanitizeShape(raw.shape),
      position: [
        clampNum(position[0], -0.6, 0.6),
        clampNum(position[1], 0, 1.1),
        clampNum(position[2], -0.6, 0.6),
      ],
      size: [
        clampNum(Math.abs(size[0]), 0.01, 1.2),
        clampNum(Math.abs(size[1]), 0.01, 1.2),
        clampNum(Math.abs(size[2]), 0.01, 1.2),
      ],
      ...(rotation ? { rotation } : {}),
      color: sanitizeColor(raw.color, "#a1a1aa"),
      roughness: clampNum(toFiniteNumber(raw.roughness, 0.65), 0.05, 1),
      metalness: clampNum(toFiniteNumber(raw.metalness, 0.08), 0, 1),
    });
  }

  return parts;
}

async function fetchImageUrlAsBase64(
  rawUrl: string
): Promise<{ mimeType: string; data: string }> {
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    throw new Error("Link de imagem inválido. Informe uma URL completa (https://...).");
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new Error("A URL da imagem deve começar com http:// ou https://.");
  }

  const response = await fetch(parsedUrl.toString(), {
    signal: AbortSignal.timeout(12000),
    headers: {
      Accept: "image/*,*/*;q=0.8",
    },
  });

  if (!response.ok) {
    throw new Error(
      `Não foi possível baixar a imagem do link informado (HTTP ${response.status}).`
    );
  }

  const contentTypeHeader = (response.headers.get("content-type") ?? "").split(";")[0].trim();
  const mimeType = contentTypeHeader.startsWith("image/")
    ? contentTypeHeader
    : "image/jpeg";

  const arrayBuffer = await response.arrayBuffer();
  if (arrayBuffer.byteLength === 0) {
    throw new Error("O link informado retornou uma imagem vazia.");
  }
  if (arrayBuffer.byteLength > MAX_IMAGE_BYTES) {
    throw new Error("A imagem do link excede o limite de 10 MB.");
  }

  return {
    mimeType,
    data: Buffer.from(arrayBuffer).toString("base64"),
  };
}

const SYSTEM_INSTRUCTIONS = `Você é um designer 3D especialista em Three.js e modelagem procedural de móveis.
Sua tarefa é converter o pedido de texto e/ou a imagem enviada em uma estrutura JSON de peças geométricas primitivas ("box", "cylinder", "sphere") que representem o móvel com fidelidade visual, proporções realistas e detalhes (pés, estrutura, tampos, almofadas, puxadores, telas, nichos, etc.).

REGRAS OBRIGATÓRIAS DE COORDENADAS:
1. O móvel inteiro DEVE caber dentro de um volume normalizado:
   - Eixo X (largura): de -0.5 a +0.5 (centro em 0)
   - Eixo Y (altura): de 0.0 (piso) a 1.0 (topo)
   - Eixo Z (profundidade): de -0.5 (traseira) a +0.5 (frente)
2. Cada peça tem:
   - "shape": "box" | "cylinder" | "sphere"
   - "position": [x, y, z] do CENTRO da peça no espaço normalizado
   - "size": [sx, sy, sz] dimensões da peça no espaço normalizado (para "cylinder", sx e sz são o diâmetro e sy é a altura; para "sphere", sx/sy/sz são os diâmetros)
   - "rotation": [rx, ry, rz] opcional em radianos
   - "color": cor hexadecimal no formato "#RRGGBB"
   - "roughness": número entre 0.1 e 1.0
   - "metalness": número entre 0.0 e 1.0
3. Crie entre 8 e 35 peças bem organizadas para que o móvel seja facilmente reconhecível (nunca retorne apenas 1 cubo).
4. Responda EXCLUSIVAMENTE com um objeto JSON válido seguindo exatamente este formato:
{
  "name": "Nome curto do móvel em português",
  "material": "Descrição curta do material",
  "primaryColor": "#RRGGBB",
  "suggestedDimensions": { "width": 120, "depth": 60, "height": 80 },
  "parts": [ ... ]
}`;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const prompt = String(formData.get("prompt") ?? "").trim();
    const imageUrl = String(formData.get("imageUrl") ?? "").trim();
    const clientApiKey = String(formData.get("apiKey") ?? "").trim();
    const imageEntry = formData.get("image");
    const imageFile =
      imageEntry instanceof File && imageEntry.size > 0 ? imageEntry : null;

    if (!prompt && !imageFile && !imageUrl) {
      return NextResponse.json(
        { error: "Descreva o móvel, anexe uma foto ou informe o link de uma imagem." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY || clientApiKey;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "Chave da API do Gemini não configurada. Adicione GEMINI_API_KEY no arquivo .env.local ou informe no campo de chave.",
        },
        { status: 400 }
      );
    }

    const userParts: Array<Record<string, unknown>> = [
      {
        text: prompt
          ? `Crie o modelo 3D procedural para o seguinte móvel: "${prompt}".`
          : "Analise a imagem enviada e crie o modelo 3D procedural fiel ao móvel mostrado.",
      },
    ];

    if (imageFile) {
      const arrayBuffer = await imageFile.arrayBuffer();
      const base64 = Buffer.from(arrayBuffer).toString("base64");
      userParts.push({
        inline_data: {
          mime_type: imageFile.type || "image/jpeg",
          data: base64,
        },
      });
    } else if (imageUrl) {
      const downloaded = await fetchImageUrlAsBase64(imageUrl);
      userParts.push({
        inline_data: {
          mime_type: downloaded.mimeType,
          data: downloaded.data,
        },
      });
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const geminiRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: SYSTEM_INSTRUCTIONS }],
        },
        contents: [
          {
            role: "user",
            parts: userParts,
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.35,
        },
      }),
    });

    if (!geminiRes.ok) {
      const errorText = await geminiRes.text();
      return NextResponse.json(
        {
          error: `Erro na API do Gemini (HTTP ${geminiRes.status}): ${errorText.slice(0, 220)}`,
        },
        { status: 502 }
      );
    }

    const geminiJson: unknown = await geminiRes.json();
    const candidates = isRecord(geminiJson) ? geminiJson.candidates : null;
    const firstCandidate =
      Array.isArray(candidates) && isRecord(candidates[0])
        ? candidates[0]
        : null;
    const content =
      firstCandidate && isRecord(firstCandidate.content)
        ? firstCandidate.content
        : null;
    const contentParts =
      content && Array.isArray(content.parts) ? content.parts : null;
    const rawText =
      contentParts &&
      isRecord(contentParts[0]) &&
      typeof contentParts[0].text === "string"
        ? contentParts[0].text
        : "";

    if (!rawText) {
      return NextResponse.json(
        { error: "O Gemini não retornou uma estrutura válida para o móvel." },
        { status: 502 }
      );
    }

    const parsed: unknown = JSON.parse(rawText);
    if (!isRecord(parsed)) {
      return NextResponse.json(
        { error: "Formato JSON inesperado retornado pelo Gemini." },
        { status: 502 }
      );
    }

    const parts = sanitizeParts(parsed.parts);
    if (parts.length === 0) {
      return NextResponse.json(
        { error: "Nenhuma peça geométrica válida foi gerada pelo Gemini." },
        { status: 502 }
      );
    }

    const rawDims = isRecord(parsed.suggestedDimensions)
      ? parsed.suggestedDimensions
      : {};

    const payload: GeminiFurnitureResponse = {
      name:
        typeof parsed.name === "string" && parsed.name.trim().length > 0
          ? parsed.name.trim()
          : prompt || "Móvel IA",
      material:
        typeof parsed.material === "string" && parsed.material.trim().length > 0
          ? parsed.material.trim()
          : "Gerado por IA (Gemini)",
      primaryColor: sanitizeColor(parsed.primaryColor, parts[0].color),
      suggestedDimensions: {
        width: Math.round(clampNum(toFiniteNumber(rawDims.width, 100), 20, 400)),
        depth: Math.round(clampNum(toFiniteNumber(rawDims.depth, 60), 20, 400)),
        height: Math.round(
          clampNum(toFiniteNumber(rawDims.height, 80), 20, 300)
        ),
      },
      parts,
    };

    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erro interno ao gerar móvel com Gemini.",
      },
      { status: 500 }
    );
  }
}
