import type {
  Dimensions3D,
  FurnitureCategory,
  FurnitureItem,
  ModelSource,
  RoomConfig,
} from "@/domain/types/planner";

export interface CatalogCategoryInfo {
  id: FurnitureCategory;
  label: string;
}

export interface CatalogItem {
  id: string;
  name: string;
  category: FurnitureCategory;
  defaultDimensions: Dimensions3D;
  defaultColor: string;
  material: string;
  model: ModelSource;
}

export const FURNITURE_CATEGORIES: CatalogCategoryInfo[] = [
  { id: "beds", label: "Camas" },
  { id: "wardrobes", label: "Guarda-roupas" },
  { id: "desks", label: "Escrivaninhas" },
  { id: "tables", label: "Mesas" },
  { id: "chairs", label: "Cadeiras" },
  { id: "sofas", label: "Sofás" },
  { id: "armchairs", label: "Poltronas" },
  { id: "bookcases", label: "Estantes" },
  { id: "shelves", label: "Prateleiras" },
  { id: "dressers", label: "Cômodas" },
  { id: "nightstands", label: "Criados-mudos" },
  { id: "tvs", label: "Televisores" },
  { id: "others", label: "Outros" },
];

export const FURNITURE_CATALOG: CatalogItem[] = [
  {
    id: "bed-single",
    name: "Cama de Solteiro",
    category: "beds",
    defaultDimensions: { width: 98, depth: 198, height: 95 },
    defaultColor: "#b08968",
    material: "Madeira + Tecido",
    model: { type: "parametric", modelId: "bed" },
  },
  {
    id: "bed-double",
    name: "Cama de Casal",
    category: "beds",
    defaultDimensions: { width: 148, depth: 198, height: 105 },
    defaultColor: "#9c6644",
    material: "Madeira + Tecido",
    model: { type: "parametric", modelId: "bed" },
  },
  {
    id: "wardrobe-3doors",
    name: "Guarda-roupa 3 Portas",
    category: "wardrobes",
    defaultDimensions: { width: 160, depth: 58, height: 215 },
    defaultColor: "#d6ccc2",
    material: "MDF Fosco",
    model: { type: "parametric", modelId: "wardrobe" },
  },
  {
    id: "desk-standard",
    name: "Escrivaninha",
    category: "desks",
    defaultDimensions: { width: 120, depth: 60, height: 75 },
    defaultColor: "#c8a986",
    material: "Madeira + Metal",
    model: { type: "parametric", modelId: "desk" },
  },
  {
    id: "chair-standard",
    name: "Cadeira",
    category: "chairs",
    defaultDimensions: { width: 48, depth: 50, height: 85 },
    defaultColor: "#52525b",
    material: "Madeira + Estofado",
    model: { type: "parametric", modelId: "chair" },
  },
  {
    id: "table-dining",
    name: "Mesa Retangular",
    category: "tables",
    defaultDimensions: { width: 140, depth: 80, height: 76 },
    defaultColor: "#a47148",
    material: "Madeira Maciça",
    model: { type: "parametric", modelId: "table" },
  },
  {
    id: "sofa-3seats",
    name: "Sofá 3 Lugares",
    category: "sofas",
    defaultDimensions: { width: 210, depth: 90, height: 85 },
    defaultColor: "#64748b",
    material: "Linho Estofado",
    model: { type: "parametric", modelId: "sofa" },
  },
  {
    id: "armchair-lounge",
    name: "Poltrona",
    category: "armchairs",
    defaultDimensions: { width: 82, depth: 84, height: 86 },
    defaultColor: "#b45309",
    material: "Suede + Madeira",
    model: { type: "parametric", modelId: "armchair" },
  },
  {
    id: "bookcase-tall",
    name: "Estante de Livros",
    category: "bookcases",
    defaultDimensions: { width: 90, depth: 34, height: 190 },
    defaultColor: "#b08968",
    material: "Madeira + MDF",
    model: { type: "parametric", modelId: "bookcase" },
  },
  {
    id: "shelf-open",
    name: "Prateleira Aberta",
    category: "shelves",
    defaultDimensions: { width: 100, depth: 32, height: 145 },
    defaultColor: "#d4a373",
    material: "Metal Preto + Madeira",
    model: { type: "parametric", modelId: "shelf" },
  },
  {
    id: "dresser-4drawers",
    name: "Cômoda 4 Gavetas",
    category: "dressers",
    defaultDimensions: { width: 90, depth: 45, height: 95 },
    defaultColor: "#e3d5ca",
    material: "MDF Acetinado",
    model: { type: "parametric", modelId: "dresser" },
  },
  {
    id: "nightstand-standard",
    name: "Criado-mudo",
    category: "nightstands",
    defaultDimensions: { width: 45, depth: 40, height: 55 },
    defaultColor: "#d5bdaf",
    material: "MDF",
    model: { type: "parametric", modelId: "nightstand" },
  },
  {
    id: "tv-rack-55",
    name: "TV 55\" com Rack",
    category: "tvs",
    defaultDimensions: { width: 145, depth: 42, height: 118 },
    defaultColor: "#3f3f46",
    material: "MDF + Tela LED",
    model: { type: "parametric", modelId: "tv" },
  },
];

export function createFurnitureFromCatalog(
  catalogItem: CatalogItem,
  room: RoomConfig
): FurnitureItem {
  const uniqueId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `furn-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    id: uniqueId,
    catalogId: catalogItem.id,
    name: catalogItem.name,
    category: catalogItem.category,
    dimensions: { ...catalogItem.defaultDimensions },
    position: {
      x: Math.round(room.width / 2),
      z: Math.round(room.length / 2),
    },
    rotationY: 0,
    color: catalogItem.defaultColor,
    material: catalogItem.material,
    model: { ...catalogItem.model },
  };
}
