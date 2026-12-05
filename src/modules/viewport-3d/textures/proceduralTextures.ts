import * as THREE from "three";
import type { FloorType } from "@/domain/types/planner";

export interface ProceduralTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  bumpScale: number;
}

function seededNoise(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [214, 195, 165];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbStr(r: number, g: number, b: number, delta = 0): string {
  const cr = Math.min(255, Math.max(0, Math.round(r + delta)));
  const cg = Math.min(255, Math.max(0, Math.round(g + delta)));
  const cb = Math.min(255, Math.max(0, Math.round(b + delta)));
  return `rgb(${cr}, ${cg}, ${cb})`;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColorMap: boolean
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(Math.max(0.5, repeatX), Math.max(0.5, repeatY));
  texture.anisotropy = 8;
  if (isColorMap) {
    texture.colorSpace = THREE.SRGBColorSpace;
  }
  texture.needsUpdate = true;
  return texture;
}

/**
 * Gera texturas procedurais realistas para o piso com repetição em escala real (metros).
 */
export function createFloorTextureSet(
  floorType: FloorType,
  baseHexColor: string,
  widthMeters: number,
  lengthMeters: number
): ProceduralTextureSet | null {
  if (typeof document === "undefined") return null;

  const size = 512;
  const colorCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  colorCanvas.width = bumpCanvas.width = size;
  colorCanvas.height = bumpCanvas.height = size;

  const ctx = colorCanvas.getContext("2d");
  const bctx = bumpCanvas.getContext("2d");
  if (!ctx || !bctx) return null;

  const [r, g, b] = hexToRgb(baseHexColor);
  const rand = seededNoise(floorType.length * 997 + r * 31 + g * 17 + b);

  // Base padrão
  ctx.fillStyle = rgbStr(r, g, b);
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = "rgb(140,140,140)";
  bctx.fillRect(0, 0, size, size);

  let tileMetersX = 1.2;
  let tileMetersY = 1.2;
  let bumpScale = 0.012;

  if (floorType === "wood" || floorType === "vinyl") {
    const plankRows = floorType === "wood" ? 6 : 4;
    const plankH = size / plankRows;
    tileMetersX = floorType === "wood" ? 1.4 : 1.6;
    tileMetersY = floorType === "wood" ? 1.2 : 1.4;
    bumpScale = floorType === "wood" ? 0.014 : 0.008;

    for (let row = 0; row < plankRows; row++) {
      const y = row * plankH;
      const offset = (row % 2) * (size * 0.45);
      const toneShift = (rand() - 0.5) * (floorType === "wood" ? 26 : 16);

      ctx.fillStyle = rgbStr(r, g, b, toneShift);
      ctx.fillRect(0, y, size, plankH);

      // Veios longitudinais da madeira
      const grainCount = floorType === "wood" ? 32 : 18;
      for (let i = 0; i < grainCount; i++) {
        const gy = y + rand() * plankH;
        const alpha = floorType === "wood" ? 0.08 + rand() * 0.1 : 0.04 + rand() * 0.05;
        ctx.strokeStyle =
          rand() > 0.5
            ? `rgba(45, 25, 10, ${alpha})`
            : `rgba(255, 245, 230, ${alpha * 0.6})`;
        ctx.lineWidth = 1 + rand() * 1.8;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(
          size * 0.33,
          gy + (rand() - 0.5) * 6,
          size * 0.66,
          gy + (rand() - 0.5) * 6,
          size,
          gy
        );
        ctx.stroke();
      }

      // Juntas horizontais e verticais entre tábuas
      ctx.fillStyle = "rgba(30, 20, 12, 0.35)";
      ctx.fillRect(0, y, size, 2);
      ctx.fillRect(offset % size, y, 2, plankH);

      bctx.fillStyle = "rgb(45,45,45)";
      bctx.fillRect(0, y, size, 2);
      bctx.fillRect(offset % size, y, 2, plankH);
    }
  } else if (floorType === "ceramic") {
    const grid = 2; // 2x2 peças de 60cm = 1.2m
    const cell = size / grid;
    tileMetersX = 1.2;
    tileMetersY = 1.2;
    bumpScale = 0.016;

    for (let gx = 0; gx < grid; gx++) {
      for (let gy = 0; gy < grid; gy++) {
        const delta = (rand() - 0.5) * 10;
        ctx.fillStyle = rgbStr(r, g, b, delta);
        ctx.fillRect(gx * cell, gy * cell, cell, cell);

        // Textura suave de porcelanato/cerâmica
        for (let k = 0; k < 220; k++) {
          const px = gx * cell + rand() * cell;
          const py = gy * cell + rand() * cell;
          ctx.fillStyle = `rgba(255,255,255,${rand() * 0.05})`;
          ctx.fillRect(px, py, 3, 3);
        }
      }
    }

    // Rejunte
    ctx.strokeStyle = "rgba(80, 80, 86, 0.55)";
    ctx.lineWidth = 4;
    bctx.strokeStyle = "rgb(35,35,35)";
    bctx.lineWidth = 5;

    for (let i = 0; i <= grid; i++) {
      const pos = i * cell;
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, size);
      ctx.moveTo(0, pos);
      ctx.lineTo(size, pos);
      ctx.stroke();

      bctx.beginPath();
      bctx.moveTo(pos, 0);
      bctx.lineTo(pos, size);
      bctx.moveTo(0, pos);
      bctx.lineTo(size, pos);
      bctx.stroke();
    }
  } else if (floorType === "concrete") {
    tileMetersX = 2.0;
    tileMetersY = 2.0;
    bumpScale = 0.018;

    // Manchas orgânicas de cimento queimado
    for (let i = 0; i < 420; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const rad = 12 + rand() * 52;
      const shade = (rand() - 0.5) * 30;
      const grad = ctx.createRadialGradient(x, y, 1, x, y, rad);
      grad.addColorStop(0, `rgba(${Math.max(0, r + shade)}, ${Math.max(0, g + shade)}, ${Math.max(0, b + shade)}, 0.14)`);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);

      const bVal = Math.round(128 + shade * 1.4);
      bctx.fillStyle = `rgba(${bVal},${bVal},${bVal},0.16)`;
      bctx.beginPath();
      bctx.arc(x, y, rad * 0.5, 0, Math.PI * 2);
      bctx.fill();
    }
  } else if (floorType === "carpet") {
    tileMetersX = 0.8;
    tileMetersY = 0.8;
    bumpScale = 0.022;

    // Trama fibrosa fina
    for (let i = 0; i < 9000; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const delta = (rand() - 0.5) * 28;
      ctx.fillStyle = rgbStr(r, g, b, delta);
      ctx.fillRect(x, y, 2, 2);

      const bv = Math.round(110 + rand() * 70);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x, y, 2, 2);
    }
  }

  return {
    map: configureTexture(
      colorCanvas,
      widthMeters / tileMetersX,
      lengthMeters / tileMetersY,
      true
    ),
    bumpMap: configureTexture(
      bumpCanvas,
      widthMeters / tileMetersX,
      lengthMeters / tileMetersY,
      false
    ),
    bumpScale,
  };
}

/**
 * Gera uma textura sutil de reboco/pintura fosca para as paredes.
 */
export function createWallTextureSet(
  baseHexColor: string
): ProceduralTextureSet | null {
  if (typeof document === "undefined") return null;

  const size = 256;
  const colorCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  colorCanvas.width = bumpCanvas.width = size;
  colorCanvas.height = bumpCanvas.height = size;

  const ctx = colorCanvas.getContext("2d");
  const bctx = bumpCanvas.getContext("2d");
  if (!ctx || !bctx) return null;

  const [r, g, b] = hexToRgb(baseHexColor);
  const rand = seededNoise(r * 53 + g * 29 + b * 11);

  ctx.fillStyle = rgbStr(r, g, b);
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = "rgb(128,128,128)";
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 3200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const delta = (rand() - 0.5) * 9;
    ctx.fillStyle = rgbStr(r, g, b, delta);
    ctx.fillRect(x, y, 2, 2);

    const bv = Math.round(120 + rand() * 18);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, 2, 2);
  }

  return {
    map: configureTexture(colorCanvas, 2, 2, true),
    bumpMap: configureTexture(bumpCanvas, 2, 2, false),
    bumpScale: 0.004,
  };
}
