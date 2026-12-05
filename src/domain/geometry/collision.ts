import type {
  DoorOpening,
  FurnitureItem,
  Opening,
  Position2D,
  RoomConfig,
} from "@/domain/types/planner";
import { clamp } from "./units";

export interface Vec2 {
  x: number;
  z: number;
}

export interface AABB2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CollisionBox3D {
  corners: Vec2[];
  minY: number;
  maxY: number;
}

export interface WallDistances {
  north: number;
  south: number;
  west: number;
  east: number;
}

export interface NearestFurnitureInfo {
  itemId: string;
  itemName: string;
  distanceCm: number;
}

export interface FurnitureConflict {
  overlappingIds: string[];
  blockingDoorIds: string[];
  outOfBounds: boolean;
}

function transformLocalCornersToWorld(
  item: FurnitureItem,
  localCenterX: number,
  localCenterZ: number,
  width: number,
  depth: number
): Vec2[] {
  const rad = (item.rotationY * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const hw = width / 2;
  const hd = depth / 2;

  const localCorners: Vec2[] = [
    { x: localCenterX - hw, z: localCenterZ - hd },
    { x: localCenterX + hw, z: localCenterZ - hd },
    { x: localCenterX + hw, z: localCenterZ + hd },
    { x: localCenterX - hw, z: localCenterZ + hd },
  ];

  return localCorners.map((c) => ({
    x: item.position.x + c.x * cos - c.z * sin,
    z: item.position.z + c.x * sin + c.z * cos,
  }));
}

/**
 * Retorna os 4 vértices no plano XZ do retângulo orientado (OBB) externo do móvel.
 */
export function getFurnitureOBBCorners(item: FurnitureItem): Vec2[] {
  return transformLocalCornersToWorld(
    item,
    0,
    0,
    item.dimensions.width,
    item.dimensions.depth
  );
}

/**
 * Retorna as caixas de colisão 3D reais do móvel (considerando altura Y e peças individuais).
 */
export function getFurnitureCollisionBoxes3D(
  item: FurnitureItem
): CollisionBox3D[] {
  const baseElevationY = item.elevationY ?? 0;

  if (item.model.type === "ai-procedural" && item.model.parts.length > 0) {
    return item.model.parts.map((part) => {
      const partW = Math.max(1, part.size[0] * item.dimensions.width);
      const partH = Math.max(1, part.size[1] * item.dimensions.height);
      const partD = Math.max(1, part.size[2] * item.dimensions.depth);

      const localCx = part.position[0] * item.dimensions.width;
      const localCy = part.position[1] * item.dimensions.height;
      const localCz = part.position[2] * item.dimensions.depth;

      return {
        corners: transformLocalCornersToWorld(
          item,
          localCx,
          localCz,
          partW,
          partD
        ),
        minY: baseElevationY + localCy - partH / 2,
        maxY: baseElevationY + localCy + partH / 2,
      };
    });
  }

  return [
    {
      corners: getFurnitureOBBCorners(item),
      minY: baseElevationY,
      maxY: baseElevationY + item.dimensions.height,
    },
  ];
}

/**
 * Calcula a caixa envolvente alinhada aos eixos (AABB) considerando a rotação do móvel.
 */
export function getFurnitureAABB(item: FurnitureItem): AABB2D {
  const corners = getFurnitureOBBCorners(item);
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const c of corners) {
    if (c.x < minX) minX = c.x;
    if (c.x > maxX) maxX = c.x;
    if (c.z < minZ) minZ = c.z;
    if (c.z > maxZ) maxZ = c.z;
  }

  return { minX, maxX, minZ, maxZ };
}

/**
 * Calcula as meias-extensões projetadas nos eixos X e Z para uma dimensão e rotação.
 */
export function getRotatedHalfExtents(
  width: number,
  depth: number,
  rotationY: number
): { halfX: number; halfZ: number } {
  const rad = (rotationY * Math.PI) / 180;
  const absCos = Math.abs(Math.cos(rad));
  const absSin = Math.abs(Math.sin(rad));

  return {
    halfX: (width * absCos + depth * absSin) / 2,
    halfZ: (width * absSin + depth * absCos) / 2,
  };
}

/**
 * Restringe a posição de um móvel para que ele não ultrapasse os limites internos do cômodo.
 */
export function clampFurnitureToRoom(
  item: FurnitureItem,
  room: RoomConfig,
  nextPos?: Position2D
): Position2D {
  const target = nextPos ?? item.position;
  const { halfX, halfZ } = getRotatedHalfExtents(
    item.dimensions.width,
    item.dimensions.depth,
    item.rotationY
  );

  const minX = Math.min(halfX, room.width / 2);
  const maxX = Math.max(room.width - halfX, room.width / 2);
  const minZ = Math.min(halfZ, room.length / 2);
  const maxZ = Math.max(room.length - halfZ, room.length / 2);

  return {
    x: Math.round(clamp(target.x, minX, maxX)),
    z: Math.round(clamp(target.z, minZ, maxZ)),
  };
}

function projectPolygon(
  corners: Vec2[],
  axis: Vec2
): { min: number; max: number } {
  let min = Infinity;
  let max = -Infinity;
  for (const p of corners) {
    const proj = p.x * axis.x + p.z * axis.z;
    if (proj < min) min = proj;
    if (proj > max) max = proj;
  }
  return { min, max };
}

function getPolygonAxes(corners: Vec2[]): Vec2[] {
  const axes: Vec2[] = [];
  for (let i = 0; i < corners.length; i++) {
    const p1 = corners[i];
    const p2 = corners[(i + 1) % corners.length];
    const edgeX = p2.x - p1.x;
    const edgeZ = p2.z - p1.z;
    const len = Math.hypot(edgeX, edgeZ);
    if (len > 1e-6) {
      axes.push({ x: -edgeZ / len, z: edgeX / len });
    }
  }
  return axes;
}

/**
 * Verifica sobreposição entre dois polígonos convexos (OBB) usando SAT.
 */
export function polygonsOverlap(a: Vec2[], b: Vec2[], epsilon = 0.5): boolean {
  const axes = [...getPolygonAxes(a), ...getPolygonAxes(b)];
  for (const axis of axes) {
    const projA = projectPolygon(a, axis);
    const projB = projectPolygon(b, axis);
    if (projA.max <= projB.min + epsilon || projB.max <= projA.min + epsilon) {
      return false;
    }
  }
  return true;
}

function verticalRangesOverlap(
  aMinY: number,
  aMaxY: number,
  bMinY: number,
  bMaxY: number,
  epsilon = 0.5
): boolean {
  return aMinY < bMaxY - epsilon && bMinY < aMaxY - epsilon;
}

function boxes3DOverlap(
  a: CollisionBox3D,
  b: CollisionBox3D,
  epsilon = 0.5
): boolean {
  if (!verticalRangesOverlap(a.minY, a.maxY, b.minY, b.maxY, epsilon)) {
    return false;
  }
  return polygonsOverlap(a.corners, b.corners, epsilon);
}

/**
 * Retorna a zona retangular de varredura interna de uma porta que abre para dentro.
 */
export function getDoorClearancePolygon(
  door: DoorOpening,
  room: RoomConfig
): Vec2[] | null {
  if (door.swingDirection !== "inward") return null;

  const span =
    door.wall === "north" || door.wall === "south" ? room.width : room.length;
  const w = Math.min(door.width, span);
  const center = clamp(door.offset, w / 2, span - w / 2);
  const start = center - w / 2;
  const end = center + w / 2;

  if (door.wall === "north") {
    return [
      { x: start, z: 0 },
      { x: end, z: 0 },
      { x: end, z: w },
      { x: start, z: w },
    ];
  }
  if (door.wall === "south") {
    return [
      { x: start, z: room.length - w },
      { x: end, z: room.length - w },
      { x: end, z: room.length },
      { x: start, z: room.length },
    ];
  }
  if (door.wall === "west") {
    return [
      { x: 0, z: start },
      { x: w, z: start },
      { x: w, z: end },
      { x: 0, z: end },
    ];
  }
  return [
    { x: room.width - w, z: start },
    { x: room.width, z: start },
    { x: room.width, z: end },
    { x: room.width - w, z: end },
  ];
}

/**
 * Analisa colisões reais em 3D (X, Y e Z) entre móveis, bloqueio de portas e limites do cômodo.
 */
export function analyzeFurnitureConflicts(
  furniture: FurnitureItem[],
  openings: Opening[],
  room: RoomConfig
): Record<string, FurnitureConflict> {
  const result: Record<string, FurnitureConflict> = {};
  const boxesByItem = new Map<string, CollisionBox3D[]>();

  for (const item of furniture) {
    boxesByItem.set(item.id, getFurnitureCollisionBoxes3D(item));
    const aabb = getFurnitureAABB(item);
    const elevationY = item.elevationY ?? 0;
    const outOfBounds =
      aabb.minX < -0.5 ||
      aabb.minZ < -0.5 ||
      aabb.maxX > room.width + 0.5 ||
      aabb.maxZ > room.length + 0.5 ||
      elevationY < -0.5 ||
      elevationY + item.dimensions.height > room.height + 0.5;

    result[item.id] = {
      overlappingIds: [],
      blockingDoorIds: [],
      outOfBounds,
    };
  }

  for (let i = 0; i < furniture.length; i++) {
    for (let j = i + 1; j < furniture.length; j++) {
      const a = furniture[i];
      const b = furniture[j];
      const boxesA = boxesByItem.get(a.id) ?? [];
      const boxesB = boxesByItem.get(b.id) ?? [];

      const collides = boxesA.some((boxA) =>
        boxesB.some((boxB) => boxes3DOverlap(boxA, boxB))
      );

      if (collides) {
        result[a.id].overlappingIds.push(b.id);
        result[b.id].overlappingIds.push(a.id);
      }
    }
  }

  const doors = openings.filter(
    (opening): opening is DoorOpening => opening.type === "door"
  );

  for (const door of doors) {
    const zone = getDoorClearancePolygon(door, room);
    if (!zone) continue;

    const doorBox: CollisionBox3D = {
      corners: zone,
      minY: 0,
      maxY: door.height,
    };

    for (const item of furniture) {
      const boxes = boxesByItem.get(item.id) ?? [];
      if (boxes.some((box) => boxes3DOverlap(box, doorBox))) {
        result[item.id].blockingDoorIds.push(door.id);
      }
    }
  }

  return result;
}

export function hasAnyConflict(conflict?: FurnitureConflict): boolean {
  if (!conflict) return false;
  return (
    conflict.outOfBounds ||
    conflict.overlappingIds.length > 0 ||
    conflict.blockingDoorIds.length > 0
  );
}

/**
 * Calcula a distância livre da caixa envolvente do móvel até cada uma das 4 paredes (cm).
 */
export function computeWallDistances(
  item: FurnitureItem,
  room: RoomConfig
): WallDistances {
  const aabb = getFurnitureAABB(item);
  return {
    north: Math.max(0, Math.round(aabb.minZ)),
    south: Math.max(0, Math.round(room.length - aabb.maxZ)),
    west: Math.max(0, Math.round(aabb.minX)),
    east: Math.max(0, Math.round(room.width - aabb.maxX)),
  };
}

/**
 * Calcula a menor distância aproximada (AABB) entre o móvel selecionado e o vizinho mais próximo.
 */
export function findNearestFurniture(
  target: FurnitureItem,
  furniture: FurnitureItem[]
): NearestFurnitureInfo | null {
  const a = getFurnitureAABB(target);
  let nearest: NearestFurnitureInfo | null = null;

  for (const other of furniture) {
    if (other.id === target.id) continue;
    const b = getFurnitureAABB(other);
    const dx = Math.max(0, b.minX - a.maxX, a.minX - b.maxX);
    const dz = Math.max(0, b.minZ - a.maxZ, a.minZ - b.maxZ);
    const dist = Math.round(Math.hypot(dx, dz));

    if (!nearest || dist < nearest.distanceCm) {
      nearest = {
        itemId: other.id,
        itemName: other.name,
        distanceCm: dist,
      };
    }
  }

  return nearest;
}
