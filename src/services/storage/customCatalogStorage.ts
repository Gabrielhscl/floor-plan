import type { CatalogItem } from "@/domain/catalog/furnitureCatalog";
import type { FurnitureItem } from "@/domain/types/planner";

const CUSTOM_CATALOG_KEY = "floorplan-3d:custom-catalog:v1";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidCatalogItem(value: unknown): value is CatalogItem {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.category === "string" &&
    typeof value.defaultColor === "string" &&
    typeof value.material === "string" &&
    isRecord(value.defaultDimensions) &&
    isRecord(value.model)
  );
}

export function listCustomCatalogItems(): CatalogItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_CATALOG_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidCatalogItem);
  } catch {
    return [];
  }
}

function writeCustomCatalogItems(items: CatalogItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CUSTOM_CATALOG_KEY, JSON.stringify(items));
  } catch {
    // Ignora erro de cota cheia no navegador
  }
}

export function saveFurnitureToPersonalLibrary(
  item: FurnitureItem
): CatalogItem {
  const uniqueId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? `lib-${crypto.randomUUID()}`
      : `lib-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const entry: CatalogItem = {
    id: uniqueId,
    name: item.name,
    category: item.category,
    defaultDimensions: { ...item.dimensions },
    defaultColor: item.color,
    material: item.material,
    model:
      item.model.type === "ai-procedural"
        ? {
            ...item.model,
            parts: item.model.parts.map((part) => ({
              ...part,
              position: [...part.position] as [number, number, number],
              size: [...part.size] as [number, number, number],
              ...(part.rotation
                ? {
                    rotation: [...part.rotation] as [number, number, number],
                  }
                : {}),
            })),
          }
        : { ...item.model },
  };

  const current = listCustomCatalogItems();
  writeCustomCatalogItems([entry, ...current]);
  return entry;
}

export function removeCustomCatalogItem(id: string): CatalogItem[] {
  const next = listCustomCatalogItems().filter((item) => item.id !== id);
  writeCustomCatalogItems(next);
  return next;
}
