import type {
  DoorOpening,
  FurnitureItem,
  Opening,
  RoomConfig,
  WallSide,
} from "@/domain/types/planner";
import {
  clampFurnitureToRoom,
  getDoorClearancePolygon,
  getFurnitureOBBCorners,
  getRotatedHalfExtents,
  polygonsOverlap,
  type Vec2,
} from "./collision";

interface PlacementCandidate {
  x: number;
  z: number;
  rotationY: number;
  score: number;
}

const WALL_ORDERS: WallSide[][] = [
  ["north", "west", "east", "south"],
  ["west", "north", "south", "east"],
  ["east", "south", "north", "west"],
  ["south", "east", "west", "north"],
];

function getWallRotation(wall: WallSide): number {
  switch (wall) {
    case "north":
      return 0;
    case "south":
      return 180;
    case "west":
      return 270;
    case "east":
      return 90;
  }
}

function generateCandidatesForItem(
  item: FurnitureItem,
  room: RoomConfig,
  wallOrder: WallSide[]
): PlacementCandidate[] {
  const candidates: PlacementCandidate[] = [];
  const margin = 4;
  const step = 20;

  // 1. Candidatos encostados nas 4 paredes com a traseira voltada para a parede
  wallOrder.forEach((wall, wallPriority) => {
    const rotationY = getWallRotation(wall);
    const { halfX, halfZ } = getRotatedHalfExtents(
      item.dimensions.width,
      item.dimensions.depth,
      rotationY
    );
    const priorityBonus = (4 - wallPriority) * 15;

    if (wall === "north" || wall === "south") {
      const z = wall === "north" ? halfZ + margin : room.length - halfZ - margin;
      for (let x = halfX + margin; x <= room.width - halfX - margin; x += step) {
        const distToCenter = Math.hypot(x - room.width / 2, z - room.length / 2);
        candidates.push({
          x: Math.round(x),
          z: Math.round(z),
          rotationY,
          score: 100 + priorityBonus + distToCenter * 0.1,
        });
      }
    } else {
      const x = wall === "west" ? halfX + margin : room.width - halfX - margin;
      for (let z = halfZ + margin; z <= room.length - halfZ - margin; z += step) {
        const distToCenter = Math.hypot(x - room.width / 2, z - room.length / 2);
        candidates.push({
          x: Math.round(x),
          z: Math.round(z),
          rotationY,
          score: 100 + priorityBonus + distToCenter * 0.1,
        });
      }
    }
  });

  // 2. Fallback em grade interna caso as paredes estejam ocupadas
  const fallbackRotations = [0, 90];
  for (const rotationY of fallbackRotations) {
    const { halfX, halfZ } = getRotatedHalfExtents(
      item.dimensions.width,
      item.dimensions.depth,
      rotationY
    );
    for (let x = halfX + 25; x <= room.width - halfX - 25; x += 35) {
      for (let z = halfZ + 25; z <= room.length - halfZ - 25; z += 35) {
        candidates.push({
          x: Math.round(x),
          z: Math.round(z),
          rotationY,
          score: 30,
        });
      }
    }
  }

  return candidates.sort((a, b) => b.score - a.score);
}

/**
 * Gera uma disposição otimizada dos móveis respeitando limites do cômodo,
 * colisões entre móveis e áreas de abertura de portas.
 */
export function optimizeRoomLayout(
  room: RoomConfig,
  furniture: FurnitureItem[],
  openings: Opening[],
  variantIndex = 0
): FurnitureItem[] {
  if (furniture.length === 0) return [];

  const wallOrder = WALL_ORDERS[Math.abs(variantIndex) % WALL_ORDERS.length];

  const doorZones: Vec2[][] = openings
    .filter((op): op is DoorOpening => op.type === "door")
    .map((door) => getDoorClearancePolygon(door, room))
    .filter((zone): zone is Vec2[] => zone !== null);

  // Posiciona primeiro os móveis maiores (maior área ocupada)
  const sorted = [...furniture].sort(
    (a, b) =>
      b.dimensions.width * b.dimensions.depth -
      a.dimensions.width * a.dimensions.depth
  );

  const placedPolygons: Vec2[][] = [];
  const placedMap = new Map<string, FurnitureItem>();

  for (const item of sorted) {
    const candidates = generateCandidatesForItem(item, room, wallOrder);
    let chosen: FurnitureItem | null = null;

    for (const candidate of candidates) {
      const trial: FurnitureItem = {
        ...item,
        rotationY: candidate.rotationY,
        position: clampFurnitureToRoom(
          { ...item, rotationY: candidate.rotationY },
          room,
          { x: candidate.x, z: candidate.z }
        ),
      };

      const poly = getFurnitureOBBCorners(trial);
      const hitsFurniture = placedPolygons.some((other) =>
        polygonsOverlap(poly, other, 2)
      );
      if (hitsFurniture) continue;

      const hitsDoor = doorZones.some((zone) => polygonsOverlap(poly, zone, 2));
      if (hitsDoor) continue;

      chosen = trial;
      placedPolygons.push(poly);
      break;
    }

    if (!chosen) {
      const fallback: FurnitureItem = {
        ...item,
        position: clampFurnitureToRoom(item, room),
      };
      chosen = fallback;
      placedPolygons.push(getFurnitureOBBCorners(fallback));
    }

    placedMap.set(item.id, chosen);
  }

  return furniture.map((item) => placedMap.get(item.id) ?? item);
}
