import type {
  DoorOpening,
  FloorType,
  Opening,
  RoomConfig,
  WallSide,
  WindowOpening,
} from "@/domain/types/planner";
import { clamp, cmToMeters } from "./units";

export interface BoxGeometrySpec {
  id: string;
  position: [number, number, number];
  size: [number, number, number];
}

export interface WallGeometrySpec extends BoxGeometrySpec {
  side: WallSide;
}

export interface Opening3DSpec {
  id: string;
  type: "door" | "window";
  wall: WallSide;
  /** Centro da abertura no espaço 3D (metros) */
  position: [number, number, number];
  /** Rotação no eixo Y em radianos para alinhar com a parede */
  rotationY: number;
  widthM: number;
  heightM: number;
  thicknessM: number;
  swingDirection?: "inward" | "outward";
  hingeSide?: "left" | "right";
}

export interface FloorMaterialSpec {
  roughness: number;
  metalness: number;
}

export const FLOOR_MATERIAL_SPECS: Record<FloorType, FloorMaterialSpec> = {
  wood: { roughness: 0.65, metalness: 0.05 },
  ceramic: { roughness: 0.35, metalness: 0.08 },
  concrete: { roughness: 0.9, metalness: 0.02 },
  carpet: { roughness: 0.98, metalness: 0.0 },
  vinyl: { roughness: 0.5, metalness: 0.05 },
};

export function computeFloorSpec(room: RoomConfig): BoxGeometrySpec {
  const widthM = cmToMeters(room.width);
  const lengthM = cmToMeters(room.length);
  const slabThicknessM = 0.06;

  return {
    id: "room-floor",
    position: [widthM / 2, -slabThicknessM / 2, lengthM / 2],
    size: [widthM, slabThicknessM, lengthM],
  };
}

function getWallSpanCm(side: WallSide, room: RoomConfig): number {
  return side === "north" || side === "south" ? room.width : room.length;
}

function makeWallSegmentBox(
  id: string,
  side: WallSide,
  room: RoomConfig,
  uStartCm: number,
  uEndCm: number,
  yBottomCm: number,
  yTopCm: number
): WallGeometrySpec | null {
  const segLenCm = uEndCm - uStartCm;
  const segHeightCm = yTopCm - yBottomCm;
  if (segLenCm <= 0.5 || segHeightCm <= 0.5) return null;

  const uCenterM = cmToMeters((uStartCm + uEndCm) / 2);
  const segLenM = cmToMeters(segLenCm);
  const yCenterM = cmToMeters((yBottomCm + yTopCm) / 2);
  const segHeightM = cmToMeters(segHeightCm);
  const tM = cmToMeters(room.wallThickness);
  const widthM = cmToMeters(room.width);
  const lengthM = cmToMeters(room.length);

  if (side === "north") {
    return {
      id,
      side,
      position: [uCenterM, yCenterM, -tM / 2],
      size: [segLenM, segHeightM, tM],
    };
  }
  if (side === "south") {
    return {
      id,
      side,
      position: [uCenterM, yCenterM, lengthM + tM / 2],
      size: [segLenM, segHeightM, tM],
    };
  }
  if (side === "west") {
    return {
      id,
      side,
      position: [-tM / 2, yCenterM, uCenterM],
      size: [tM, segHeightM, segLenM],
    };
  }
  return {
    id,
    side,
    position: [widthM + tM / 2, yCenterM, uCenterM],
    size: [tM, segHeightM, segLenM],
  };
}

/**
 * Constrói as 4 paredes em metros com recortes reais para portas e janelas.
 * Cada parede é segmentada em trechos sólidos (laterais, verga superior e peitoril).
 */
export function computeWallSpecs(
  room: RoomConfig,
  openings: Opening[] = [],
  wallHeightOverrideCm?: number
): WallGeometrySpec[] {
  const totalHeightCm = wallHeightOverrideCm ?? room.height;
  const t = room.wallThickness;
  const sides: WallSide[] = ["north", "south", "west", "east"];
  const specs: WallGeometrySpec[] = [];

  for (const side of sides) {
    const spanCm = getWallSpanCm(side, room);
    const isHorizontal = side === "north" || side === "south";
    const wallStart = isHorizontal ? -t : 0;
    const wallEnd = isHorizontal ? spanCm + t : spanCm;

    // Quando paredes estão ocultas (guias baixas), renderiza faixa contínua
    const wallOpenings =
      wallHeightOverrideCm !== undefined
        ? []
        : openings
            .filter((o) => o.wall === side)
            .map((o) => {
              const w = Math.min(o.width, spanCm);
              const center = clamp(o.offset, w / 2, spanCm - w / 2);
              const start = center - w / 2;
              const end = center + w / 2;
              const bottom = o.type === "window" ? o.sillHeight : 0;
              const top = Math.min(totalHeightCm, bottom + o.height);
              return { id: o.id, start, end, bottom, top };
            })
            .sort((a, b) => a.start - b.start);

    if (wallOpenings.length === 0) {
      const full = makeWallSegmentBox(
        `wall-${side}-full`,
        side,
        room,
        wallStart,
        wallEnd,
        0,
        totalHeightCm
      );
      if (full) specs.push(full);
      continue;
    }

    let cursor = wallStart;

    wallOpenings.forEach((op, idx) => {
      const clampedStart = Math.max(cursor, op.start);
      const clampedEnd = Math.max(clampedStart, op.end);

      // Trecho sólido à esquerda da abertura
      const leftSeg = makeWallSegmentBox(
        `wall-${side}-left-${idx}`,
        side,
        room,
        cursor,
        clampedStart,
        0,
        totalHeightCm
      );
      if (leftSeg) specs.push(leftSeg);

      // Peitoril abaixo de janelas
      if (op.bottom > 0) {
        const sillSeg = makeWallSegmentBox(
          `wall-${side}-sill-${op.id}`,
          side,
          room,
          clampedStart,
          clampedEnd,
          0,
          op.bottom
        );
        if (sillSeg) specs.push(sillSeg);
      }

      // Verga acima da porta ou janela
      if (op.top < totalHeightCm) {
        const headerSeg = makeWallSegmentBox(
          `wall-${side}-header-${op.id}`,
          side,
          room,
          clampedStart,
          clampedEnd,
          op.top,
          totalHeightCm
        );
        if (headerSeg) specs.push(headerSeg);
      }

      cursor = Math.max(cursor, clampedEnd);
    });

    // Trecho sólido final após a última abertura
    const rightSeg = makeWallSegmentBox(
      `wall-${side}-end`,
      side,
      room,
      cursor,
      wallEnd,
      0,
      totalHeightCm
    );
    if (rightSeg) specs.push(rightSeg);
  }

  return specs;
}

/**
 * Calcula a posição e orientação 3D (em metros) de cada porta e janela para
 * renderização de batentes, folhas e vidros dentro dos recortes reais.
 */
export function computeOpening3DSpecs(
  room: RoomConfig,
  openings: Opening[]
): Opening3DSpec[] {
  const widthM = cmToMeters(room.width);
  const lengthM = cmToMeters(room.length);
  const tM = cmToMeters(room.wallThickness);

  return openings.map((opening) => {
    const spanCm = getWallSpanCm(opening.wall, room);
    const wCm = Math.min(opening.width, spanCm);
    const centerCm = clamp(opening.offset, wCm / 2, spanCm - wCm / 2);
    const bottomCm =
      opening.type === "window" ? (opening as WindowOpening).sillHeight : 0;
    const hCm = Math.min(opening.height, room.height - bottomCm);

    const centerM = cmToMeters(centerCm);
    const yCenterM = cmToMeters(bottomCm + hCm / 2);
    const widthOpeningM = cmToMeters(wCm);
    const heightOpeningM = cmToMeters(hCm);

    let position: [number, number, number];
    let rotationY = 0;

    if (opening.wall === "north") {
      position = [centerM, yCenterM, -tM / 2];
      rotationY = 0;
    } else if (opening.wall === "south") {
      position = [centerM, yCenterM, lengthM + tM / 2];
      rotationY = Math.PI;
    } else if (opening.wall === "west") {
      position = [-tM / 2, yCenterM, centerM];
      rotationY = Math.PI / 2;
    } else {
      position = [widthM + tM / 2, yCenterM, centerM];
      rotationY = -Math.PI / 2;
    }

    const base: Opening3DSpec = {
      id: opening.id,
      type: opening.type,
      wall: opening.wall,
      position,
      rotationY,
      widthM: widthOpeningM,
      heightM: heightOpeningM,
      thicknessM: tM,
    };

    if (opening.type === "door") {
      const door = opening as DoorOpening;
      base.swingDirection = door.swingDirection;
      base.hingeSide = door.hingeSide;
    }

    return base;
  });
}
