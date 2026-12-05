import type {
  FloorType,
  FurnitureItem,
  Opening,
  ProjectData,
  RoomConfig,
  UnitSystem,
} from "@/domain/types/planner";

export const CURRENT_SCHEMA_VERSION = 1;

const PROJECTS_STORAGE_KEY = "floorplan-3d:projects:v1";
const ACTIVE_PROJECT_ID_KEY = "floorplan-3d:active-project-id:v1";

export interface ProjectRepository {
  list: () => ProjectData[];
  saveAll: (projects: ProjectData[]) => void;
  getActiveId: () => string | null;
  setActiveId: (id: string | null) => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidFloorType(value: unknown): value is FloorType {
  return (
    value === "wood" ||
    value === "ceramic" ||
    value === "concrete" ||
    value === "carpet" ||
    value === "vinyl"
  );
}

function isValidUnitSystem(value: unknown): value is UnitSystem {
  return value === "cm" || value === "m";
}

function isValidRoomConfig(value: unknown): value is RoomConfig {
  if (!isRecord(value)) return false;
  return (
    typeof value.width === "number" &&
    typeof value.length === "number" &&
    typeof value.height === "number" &&
    typeof value.wallThickness === "number" &&
    typeof value.wallColor === "string" &&
    typeof value.floorColor === "string" &&
    isValidFloorType(value.floorType) &&
    isValidUnitSystem(value.displayUnit)
  );
}

function isValidProjectData(value: unknown): value is ProjectData {
  if (!isRecord(value)) return false;
  return (
    typeof value.schemaVersion === "number" &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.createdAt === "string" &&
    typeof value.updatedAt === "string" &&
    isValidRoomConfig(value.room) &&
    Array.isArray(value.furniture) &&
    Array.isArray(value.openings)
  );
}

/**
 * Garante compatibilidade futura de versões do schema.
 */
export function migrateProjectSchema(raw: ProjectData): ProjectData {
  return {
    ...raw,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    room: { ...raw.room },
    furniture: raw.furniture.map((item: FurnitureItem) => ({
      ...item,
      dimensions: { ...item.dimensions },
      position: { ...item.position },
      model: { ...item.model },
    })),
    openings: raw.openings.map((op: Opening) => ({ ...op })),
  };
}

export const localProjectRepository: ProjectRepository = {
  list(): ProjectData[] {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(PROJECTS_STORAGE_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isValidProjectData).map(migrateProjectSchema);
    } catch {
      return [];
    }
  },

  saveAll(projects: ProjectData[]): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        PROJECTS_STORAGE_KEY,
        JSON.stringify(projects)
      );
    } catch {
      // Silencia erro de cota cheia no navegador
    }
  },

  getActiveId(): string | null {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem(ACTIVE_PROJECT_ID_KEY);
    } catch {
      return null;
    }
  },

  setActiveId(id: string | null): void {
    if (typeof window === "undefined") return;
    try {
      if (id) {
        window.localStorage.setItem(ACTIVE_PROJECT_ID_KEY, id);
      } else {
        window.localStorage.removeItem(ACTIVE_PROJECT_ID_KEY);
      }
    } catch {
      // Ignora erro de escrita no storage
    }
  },
};

export function parseProjectJson(
  jsonText: string
): { ok: true; project: ProjectData } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    if (!isValidProjectData(parsed)) {
      return {
        ok: false,
        error: "Arquivo JSON inválido ou incompatível com o formato do planejador.",
      };
    }
    return { ok: true, project: migrateProjectSchema(parsed) };
  } catch {
    return {
      ok: false,
      error: "Não foi possível ler o arquivo JSON. Verifique a sintaxe.",
    };
  }
}

export function downloadProjectJson(project: ProjectData): void {
  if (typeof window === "undefined") return;
  const safeName =
    project.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/gi, "-")
      .replace(/^-+|-+$/g, "") || "projeto-ambiente";

  const blob = new Blob([JSON.stringify(project, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeName}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
