import type {
  DoorOpening,
  Opening,
  RoomConfig,
  WallSide,
  WindowOpening,
} from "@/domain/types/planner";
import { clamp } from "./units";

export interface Rect2D {
  id: string;
  side?: WallSide;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Line2D {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface DoorRender2D {
  id: string;
  type: "door";
  gapRect: Rect2D;
  leafLine: Line2D;
  swingArcPath: string;
}

export interface WindowRender2D {
  id: string;
  type: "window";
  gapRect: Rect2D;
  glassLine: Line2D;
}

export type OpeningRender2D = DoorRender2D | WindowRender2D;

/**
 * Calcula os retângulos das 4 paredes em centímetros (1 unidade SVG = 1 cm).
 * Segue a mesma convenção do motor 3D: paredes crescem para fora dos limites
 * internos [0, width] x [0, length].
 */
export function computeWallRects2D(room: RoomConfig): Rect2D[] {
  const { width, length, wallThickness: t } = room;

  return [
    {
      id: "wall-2d-north",
      side: "north",
      x: -t,
      y: -t,
      width: width + t * 2,
      height: t,
    },
    {
      id: "wall-2d-south",
      side: "south",
      x: -t,
      y: length,
      width: width + t * 2,
      height: t,
    },
    {
      id: "wall-2d-west",
      side: "west",
      x: -t,
      y: 0,
      width: t,
      height: length,
    },
    {
      id: "wall-2d-east",
      side: "east",
      x: width,
      y: 0,
      width: t,
      height: length,
    },
  ];
}

function getWallSpan(wall: WallSide, room: RoomConfig): number {
  return wall === "north" || wall === "south" ? room.width : room.length;
}

function computeDoorRender2D(
  door: DoorOpening,
  room: RoomConfig
): DoorRender2D {
  const t = room.wallThickness;
  const span = getWallSpan(door.wall, room);
  const w = Math.min(door.width, span);
  const halfW = w / 2;
  const center = clamp(door.offset, halfW, span - halfW);
  const start = center - halfW;
  const end = center + halfW;
  const inward = door.swingDirection === "inward";
  const hingeLeft = door.hingeSide === "left";

  if (door.wall === "north") {
    const yInner = 0;
    const yDir = inward ? 1 : -1;
    const hingeX = hingeLeft ? start : end;
    const freeX = hingeLeft ? end : start;
    const openY = yInner + yDir * w;
    const sweepFlag = (hingeLeft && inward) || (!hingeLeft && !inward) ? 0 : 1;

    return {
      id: door.id,
      type: "door",
      gapRect: { id: `${door.id}-gap`, x: start, y: -t, width: w, height: t },
      leafLine: { x1: hingeX, y1: yInner, x2: hingeX, y2: openY },
      swingArcPath: `M ${freeX} ${yInner} A ${w} ${w} 0 0 ${sweepFlag} ${hingeX} ${openY}`,
    };
  }

  if (door.wall === "south") {
    const yInner = room.length;
    const yDir = inward ? -1 : 1;
    const hingeX = hingeLeft ? start : end;
    const freeX = hingeLeft ? end : start;
    const openY = yInner + yDir * w;
    const sweepFlag = (hingeLeft && inward) || (!hingeLeft && !inward) ? 1 : 0;

    return {
      id: door.id,
      type: "door",
      gapRect: {
        id: `${door.id}-gap`,
        x: start,
        y: room.length,
        width: w,
        height: t,
      },
      leafLine: { x1: hingeX, y1: yInner, x2: hingeX, y2: openY },
      swingArcPath: `M ${freeX} ${yInner} A ${w} ${w} 0 0 ${sweepFlag} ${hingeX} ${openY}`,
    };
  }

  if (door.wall === "west") {
    const xInner = 0;
    const xDir = inward ? 1 : -1;
    const hingeY = hingeLeft ? start : end;
    const freeY = hingeLeft ? end : start;
    const openX = xInner + xDir * w;
    const sweepFlag = (hingeLeft && inward) || (!hingeLeft && !inward) ? 1 : 0;

    return {
      id: door.id,
      type: "door",
      gapRect: { id: `${door.id}-gap`, x: -t, y: start, width: t, height: w },
      leafLine: { x1: xInner, y1: hingeY, x2: openX, y2: hingeY },
      swingArcPath: `M ${xInner} ${freeY} A ${w} ${w} 0 0 ${sweepFlag} ${openX} ${hingeY}`,
    };
  }

  // east
  const xInner = room.width;
  const xDir = inward ? -1 : 1;
  const hingeY = hingeLeft ? start : end;
  const freeY = hingeLeft ? end : start;
  const openX = xInner + xDir * w;
  const sweepFlag = (hingeLeft && inward) || (!hingeLeft && !inward) ? 0 : 1;

  return {
    id: door.id,
    type: "door",
    gapRect: {
      id: `${door.id}-gap`,
      x: room.width,
      y: start,
      width: t,
      height: w,
    },
    leafLine: { x1: xInner, y1: hingeY, x2: openX, y2: hingeY },
    swingArcPath: `M ${xInner} ${freeY} A ${w} ${w} 0 0 ${sweepFlag} ${openX} ${hingeY}`,
  };
}

function computeWindowRender2D(
  win: WindowOpening,
  room: RoomConfig
): WindowRender2D {
  const t = room.wallThickness;
  const span = getWallSpan(win.wall, room);
  const w = Math.min(win.width, span);
  const halfW = w / 2;
  const center = clamp(win.offset, halfW, span - halfW);
  const start = center - halfW;

  if (win.wall === "north") {
    return {
      id: win.id,
      type: "window",
      gapRect: { id: `${win.id}-gap`, x: start, y: -t, width: w, height: t },
      glassLine: { x1: start, y1: -t / 2, x2: start + w, y2: -t / 2 },
    };
  }

  if (win.wall === "south") {
    return {
      id: win.id,
      type: "window",
      gapRect: {
        id: `${win.id}-gap`,
        x: start,
        y: room.length,
        width: w,
        height: t,
      },
      glassLine: {
        x1: start,
        y1: room.length + t / 2,
        x2: start + w,
        y2: room.length + t / 2,
      },
    };
  }

  if (win.wall === "west") {
    return {
      id: win.id,
      type: "window",
      gapRect: { id: `${win.id}-gap`, x: -t, y: start, width: t, height: w },
      glassLine: { x1: -t / 2, y1: start, x2: -t / 2, y2: start + w },
    };
  }

  return {
    id: win.id,
    type: "window",
    gapRect: {
      id: `${win.id}-gap`,
      x: room.width,
      y: start,
      width: t,
      height: w,
    },
    glassLine: {
      x1: room.width + t / 2,
      y1: start,
      x2: room.width + t / 2,
      y2: start + w,
    },
  };
}

export function computeOpeningsRender2D(
  openings: Opening[],
  room: RoomConfig
): OpeningRender2D[] {
  return openings.map((opening) =>
    opening.type === "door"
      ? computeDoorRender2D(opening, room)
      : computeWindowRender2D(opening, room)
  );
}
