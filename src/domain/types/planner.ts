/**
 * Convenção global de unidades e coordenadas:
 * - Todas as medidas persistidas e calculadas no domínio estão em CENTÍMETROS (cm).
 * - A conversão para metros ocorre exclusivamente na camada de renderização 3D.
 * - Eixo X: largura do cômodo.
 * - Eixo Y: altura (piso em Y = 0).
 * - Eixo Z: profundidade/comprimento do cômodo.
 * - Origem (0, 0, 0): canto interno de referência do cômodo.
 * - Posição de móveis (x, z): centro da base em centímetros.
 */

export type UnitSystem = "cm" | "m";

export type FloorType = "wood" | "ceramic" | "concrete" | "carpet" | "vinyl";

export type WallSide = "north" | "south" | "east" | "west";

export type ViewMode = "3d" | "2d" | "split";

export type CameraPreset = "perspective" | "top" | "isometric";

export type LeftPanelTab = "catalog" | "room" | "openings" | "projects";

export type FurnitureCategory =
  | "beds"
  | "wardrobes"
  | "desks"
  | "tables"
  | "chairs"
  | "sofas"
  | "armchairs"
  | "bookcases"
  | "shelves"
  | "dressers"
  | "nightstands"
  | "tvs"
  | "others";

export type ParametricModelId =
  | "bed"
  | "wardrobe"
  | "desk"
  | "chair"
  | "table"
  | "dresser"
  | "nightstand"
  | "sofa"
  | "armchair"
  | "bookcase"
  | "shelf"
  | "tv"
  | "box";

export type ProceduralShape = "box" | "cylinder" | "sphere";

/**
 * Peça geométrica normalizada para modelos 3D procedurais (manuais ou gerados por IA).
 * Coordenadas normalizadas dentro do volume do móvel:
 * - X: [-0.5, 0.5]
 * - Y: [0, 1] (base no piso em 0)
 * - Z: [-0.5, 0.5] (+Z é a frente do móvel)
 */
export interface ProceduralPart {
  shape: ProceduralShape;
  position: [number, number, number];
  size: [number, number, number];
  rotation?: [number, number, number];
  color: string;
  roughness?: number;
  metalness?: number;
}

export type ModelSource =
  | {
      type: "parametric";
      modelId: ParametricModelId;
    }
  | {
      type: "ai-procedural";
      prompt: string;
      parts: ProceduralPart[];
      generatedAt: string;
    }
  | {
      type: "gltf";
      url: string;
    }
  | {
      type: "img2threejs";
      assetUrl: string;
      sourceImageUrl?: string;
      generatedAt: string;
    };

export interface Dimensions3D {
  /** Largura no eixo local X (cm) */
  width: number;
  /** Profundidade no eixo local Z (cm) */
  depth: number;
  /** Altura no eixo Y (cm) */
  height: number;
}

export interface Position2D {
  /** Coordenada X do centro da base (cm) */
  x: number;
  /** Coordenada Z do centro da base (cm) */
  z: number;
}

export interface RoomConfig {
  /** Largura do cômodo no eixo X (cm) */
  width: number;
  /** Comprimento/profundidade do cômodo no eixo Z (cm) */
  length: number;
  /** Altura do pé-direito no eixo Y (cm) */
  height: number;
  /** Espessura das paredes (cm) */
  wallThickness: number;
  /** Cor das paredes em hexadecimal */
  wallColor: string;
  /** Cor base do piso em hexadecimal */
  floorColor: string;
  /** Tipo de acabamento do piso */
  floorType: FloorType;
  /** Unidade de exibição preferida na interface */
  displayUnit: UnitSystem;
}

export interface FurnitureItem {
  id: string;
  catalogId: string;
  name: string;
  category: FurnitureCategory;
  dimensions: Dimensions3D;
  position: Position2D;
  /** Altura da base do móvel em relação ao piso no eixo Y (cm). Padrão: 0 */
  elevationY?: number;
  /** Rotação em graus no eixo Y (0 a 360) */
  rotationY: number;
  color: string;
  material: string;
  model: ModelSource;
}

export interface DoorOpening {
  id: string;
  type: "door";
  wall: WallSide;
  /** Distância do início da parede até o centro da abertura (cm) */
  offset: number;
  /** Largura da folha da porta (cm) */
  width: number;
  /** Altura da porta (cm) */
  height: number;
  /** Direção de abertura */
  swingDirection: "inward" | "outward";
  /** Lado das dobradiças */
  hingeSide: "left" | "right";
}

export interface WindowOpening {
  id: string;
  type: "window";
  wall: WallSide;
  /** Distância do início da parede até o centro da abertura (cm) */
  offset: number;
  /** Largura da janela (cm) */
  width: number;
  /** Altura da janela (cm) */
  height: number;
  /** Altura do peitoril em relação ao piso (cm) */
  sillHeight: number;
}

export type Opening = DoorOpening | WindowOpening;

export interface ProjectData {
  schemaVersion: number;
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  room: RoomConfig;
  furniture: FurnitureItem[];
  openings: Opening[];
}
