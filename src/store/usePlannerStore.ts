import { create } from "zustand";
import type {
  CameraPreset,
  FurnitureItem,
  LeftPanelTab,
  Opening,
  ProjectData,
  RoomConfig,
  ViewMode,
} from "@/domain/types/planner";
import { clamp } from "@/domain/geometry/units";
import { clampFurnitureToRoom } from "@/domain/geometry/collision";
import { optimizeRoomLayout } from "@/domain/geometry/layoutOptimizer";
import {
  CURRENT_SCHEMA_VERSION,
  localProjectRepository,
  migrateProjectSchema,
  parseProjectJson,
} from "@/services/storage/projectStorage";

export { CURRENT_SCHEMA_VERSION };

const MAX_HISTORY_LENGTH = 50;

export const DEFAULT_ROOM_CONFIG: RoomConfig = {
  width: 300,
  length: 400,
  height: 270,
  wallThickness: 15,
  wallColor: "#f4f4f5",
  floorColor: "#d6c3a5",
  floorType: "wood",
  displayUnit: "cm",
};

interface ProjectSnapshot {
  room: RoomConfig;
  furniture: FurnitureItem[];
  openings: Opening[];
}

function cloneSnapshot(project: ProjectData): ProjectSnapshot {
  return {
    room: { ...project.room },
    furniture: project.furniture.map((item) => ({
      ...item,
      dimensions: { ...item.dimensions },
      position: { ...item.position },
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
    })),
    openings: project.openings.map((op) => ({ ...op })),
  };
}

function pushPast(
  past: ProjectSnapshot[],
  project: ProjectData
): ProjectSnapshot[] {
  const next = [...past, cloneSnapshot(project)];
  if (next.length > MAX_HISTORY_LENGTH) {
    return next.slice(next.length - MAX_HISTORY_LENGTH);
  }
  return next;
}

function clampElevation(
  elevationY: number | undefined,
  itemHeightCm: number,
  roomHeightCm: number
): number {
  const maxY = Math.max(0, roomHeightCm - itemHeightCm);
  return Math.round(clamp(elevationY ?? 0, 0, maxY));
}

function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createNewProjectData(name = "Meu Ambiente"): ProjectData {
  const now = new Date().toISOString();
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    id: generateId("proj"),
    name,
    createdAt: now,
    updatedAt: now,
    room: { ...DEFAULT_ROOM_CONFIG },
    furniture: [],
    openings: [],
  };
}

function createInitialProject(): ProjectData {
  const now = new Date().toISOString();
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    id: "project-default",
    name: "Meu Ambiente",
    createdAt: now,
    updatedAt: now,
    room: { ...DEFAULT_ROOM_CONFIG },
    furniture: [],
    openings: [],
  };
}

function normalizeAngle(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function upsertProjectInList(
  list: ProjectData[],
  project: ProjectData
): ProjectData[] {
  const exists = list.some((p) => p.id === project.id);
  const next = exists
    ? list.map((p) => (p.id === project.id ? project : p))
    : [project, ...list];

  return [...next].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export interface PlannerState {
  project: ProjectData;
  savedProjects: ProjectData[];
  hydrated: boolean;
  isDirty: boolean;
  lastSavedAt: string | null;

  past: ProjectSnapshot[];
  future: ProjectSnapshot[];
  toastMessage: string | null;
  layoutVariantIndex: number;

  selectedObjectId: string | null;
  viewMode: ViewMode;
  activeTab: LeftPanelTab;
  cameraPreset: CameraPreset;
  showWalls: boolean;
  showGrid: boolean;
  isDragging3D: boolean;

  setViewMode: (mode: ViewMode) => void;
  setActiveTab: (tab: LeftPanelTab) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  toggleWalls: () => void;
  toggleGrid: () => void;
  setDragging3D: (dragging: boolean) => void;
  showToast: (message: string) => void;
  clearToast: () => void;

  pushHistorySnapshot: () => void;
  undo: () => void;
  redo: () => void;
  applyOptimizedLayout: () => void;

  setProjectName: (name: string) => void;
  updateRoom: (partial: Partial<RoomConfig>) => void;
  selectObject: (id: string | null) => void;
  addFurniture: (item: FurnitureItem) => void;
  updateFurniture: (id: string, partial: Partial<FurnitureItem>) => void;
  moveFurniture: (id: string, x: number, z: number) => void;
  setFurnitureElevation: (id: string, elevationY: number) => void;
  rotateFurniture: (id: string, rotationY: number) => void;
  duplicateFurniture: (id: string) => void;
  centerFurniture: (id: string) => void;
  removeFurniture: (id: string) => void;
  addOpening: (opening: Opening) => void;
  updateOpening: (id: string, partial: Partial<Opening>) => void;
  removeOpening: (id: string) => void;

  hydrateFromStorage: () => void;
  saveCurrentProject: (silent?: boolean) => void;
  createNewProject: (name?: string) => void;
  openProject: (id: string) => void;
  duplicateProject: (id: string, customName?: string) => void;
  deleteProject: (id: string) => void;
  importProjectFromJson: (
    jsonText: string
  ) => { ok: true; projectName: string } | { ok: false; error: string };
}

export const usePlannerStore = create<PlannerState>((set, get) => ({
  project: createInitialProject(),
  savedProjects: [],
  hydrated: false,
  isDirty: false,
  lastSavedAt: null,

  past: [],
  future: [],
  toastMessage: null,
  layoutVariantIndex: 0,

  selectedObjectId: null,
  viewMode: "3d",
  activeTab: "room",
  cameraPreset: "perspective",
  showWalls: true,
  showGrid: true,
  isDragging3D: false,

  setViewMode: (viewMode) => set({ viewMode }),
  setActiveTab: (activeTab) => set({ activeTab }),
  setCameraPreset: (cameraPreset) => set({ cameraPreset }),
  toggleWalls: () => set((state) => ({ showWalls: !state.showWalls })),
  toggleGrid: () => set((state) => ({ showGrid: !state.showGrid })),
  setDragging3D: (isDragging3D) => set({ isDragging3D }),
  showToast: (toastMessage) => set({ toastMessage }),
  clearToast: () => set({ toastMessage: null }),

  pushHistorySnapshot: () =>
    set((state) => ({
      past: pushPast(state.past, state.project),
      future: [],
    })),

  undo: () =>
    set((state) => {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      const nextPast = state.past.slice(0, -1);
      const currentSnapshot = cloneSnapshot(state.project);

      return {
        project: {
          ...state.project,
          room: { ...previous.room },
          furniture: previous.furniture,
          openings: previous.openings,
          updatedAt: new Date().toISOString(),
        },
        past: nextPast,
        future: [currentSnapshot, ...state.future].slice(0, MAX_HISTORY_LENGTH),
        selectedObjectId: previous.furniture.some(
          (f) => f.id === state.selectedObjectId
        )
          ? state.selectedObjectId
          : null,
        isDirty: true,
        toastMessage: "Ação desfeita",
      };
    }),

  redo: () =>
    set((state) => {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      const nextFuture = state.future.slice(1);
      const currentSnapshot = cloneSnapshot(state.project);

      return {
        project: {
          ...state.project,
          room: { ...next.room },
          furniture: next.furniture,
          openings: next.openings,
          updatedAt: new Date().toISOString(),
        },
        past: [...state.past, currentSnapshot].slice(-MAX_HISTORY_LENGTH),
        future: nextFuture,
        selectedObjectId: next.furniture.some(
          (f) => f.id === state.selectedObjectId
        )
          ? state.selectedObjectId
          : null,
        isDirty: true,
        toastMessage: "Ação refeita",
      };
    }),

  applyOptimizedLayout: () =>
    set((state) => {
      if (state.project.furniture.length === 0) {
        return { toastMessage: "Adicione móveis para otimizar o layout" };
      }

      const nextVariant = state.layoutVariantIndex;
      const optimized = optimizeRoomLayout(
        state.project.room,
        state.project.furniture,
        state.project.openings,
        nextVariant
      );

      return {
        past: pushPast(state.past, state.project),
        future: [],
        layoutVariantIndex: (nextVariant + 1) % 4,
        project: {
          ...state.project,
          furniture: optimized,
          updatedAt: new Date().toISOString(),
        },
        isDirty: true,
        toastMessage: `Layout otimizado (opção ${(nextVariant % 4) + 1}/4)`,
      };
    }),

  setProjectName: (name) =>
    set((state) => ({
      project: {
        ...state.project,
        name,
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
    })),

  updateRoom: (partial) =>
    set((state) => {
      const nextRoom: RoomConfig = { ...state.project.room, ...partial };
      return {
        past: pushPast(state.past, state.project),
        future: [],
        project: {
          ...state.project,
          room: nextRoom,
          furniture: state.project.furniture.map((item) => ({
            ...item,
            position: clampFurnitureToRoom(item, nextRoom),
            elevationY: clampElevation(
              item.elevationY,
              item.dimensions.height,
              nextRoom.height
            ),
          })),
          updatedAt: new Date().toISOString(),
        },
        isDirty: true,
      };
    }),

  selectObject: (selectedObjectId) => set({ selectedObjectId }),

  addFurniture: (item) =>
    set((state) => {
      const clampedItem: FurnitureItem = {
        ...item,
        position: clampFurnitureToRoom(item, state.project.room),
        elevationY: clampElevation(
          item.elevationY,
          item.dimensions.height,
          state.project.room.height
        ),
      };
      return {
        past: pushPast(state.past, state.project),
        future: [],
        project: {
          ...state.project,
          furniture: [...state.project.furniture, clampedItem],
          updatedAt: new Date().toISOString(),
        },
        selectedObjectId: clampedItem.id,
        isDirty: true,
        toastMessage: `${clampedItem.name} adicionado`,
      };
    }),

  updateFurniture: (id, partial) =>
    set((state) => ({
      past: pushPast(state.past, state.project),
      future: [],
      project: {
        ...state.project,
        furniture: state.project.furniture.map((item) => {
          if (item.id !== id) return item;
          const updated: FurnitureItem = { ...item, ...partial };
          return {
            ...updated,
            position: clampFurnitureToRoom(updated, state.project.room),
            elevationY: clampElevation(
              updated.elevationY,
              updated.dimensions.height,
              state.project.room.height
            ),
          };
        }),
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
    })),

  moveFurniture: (id, x, z) =>
    set((state) => ({
      project: {
        ...state.project,
        furniture: state.project.furniture.map((item) => {
          if (item.id !== id) return item;
          return {
            ...item,
            position: clampFurnitureToRoom(item, state.project.room, { x, z }),
          };
        }),
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
    })),

  setFurnitureElevation: (id, elevationY) =>
    set((state) => ({
      past: pushPast(state.past, state.project),
      future: [],
      project: {
        ...state.project,
        furniture: state.project.furniture.map((item) =>
          item.id === id
            ? {
                ...item,
                elevationY: clampElevation(
                  elevationY,
                  item.dimensions.height,
                  state.project.room.height
                ),
              }
            : item
        ),
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
    })),

  rotateFurniture: (id, rotationY) =>
    set((state) => ({
      past: pushPast(state.past, state.project),
      future: [],
      project: {
        ...state.project,
        furniture: state.project.furniture.map((item) => {
          if (item.id !== id) return item;
          const rotated: FurnitureItem = {
            ...item,
            rotationY: normalizeAngle(Math.round(rotationY)),
          };
          return {
            ...rotated,
            position: clampFurnitureToRoom(rotated, state.project.room),
          };
        }),
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
    })),

  duplicateFurniture: (id) =>
    set((state) => {
      const target = state.project.furniture.find((item) => item.id === id);
      if (!target) return state;

      const { room } = state.project;
      const candidate: FurnitureItem = {
        ...target,
        id: generateId("furn"),
        name: `${target.name} (cópia)`,
        dimensions: { ...target.dimensions },
        position: {
          x: target.position.x + 25,
          z: target.position.z + 25,
        },
        elevationY: target.elevationY ?? 0,
        model:
          target.model.type === "ai-procedural"
            ? {
                ...target.model,
                parts: target.model.parts.map((part) => ({
                  ...part,
                  position: [...part.position] as [number, number, number],
                  size: [...part.size] as [number, number, number],
                })),
              }
            : { ...target.model },
      };

      const copy: FurnitureItem = {
        ...candidate,
        position: clampFurnitureToRoom(candidate, room),
      };

      return {
        past: pushPast(state.past, state.project),
        future: [],
        project: {
          ...state.project,
          furniture: [...state.project.furniture, copy],
          updatedAt: new Date().toISOString(),
        },
        selectedObjectId: copy.id,
        isDirty: true,
        toastMessage: `${target.name} duplicado`,
      };
    }),

  centerFurniture: (id) =>
    set((state) => {
      const { room } = state.project;
      return {
        past: pushPast(state.past, state.project),
        future: [],
        project: {
          ...state.project,
          furniture: state.project.furniture.map((item) =>
            item.id === id
              ? {
                  ...item,
                  position: clampFurnitureToRoom(item, room, {
                    x: Math.round(room.width / 2),
                    z: Math.round(room.length / 2),
                  }),
                }
              : item
          ),
          updatedAt: new Date().toISOString(),
        },
        isDirty: true,
      };
    }),

  removeFurniture: (id) =>
    set((state) => {
      const target = state.project.furniture.find((item) => item.id === id);
      return {
        past: pushPast(state.past, state.project),
        future: [],
        project: {
          ...state.project,
          furniture: state.project.furniture.filter((item) => item.id !== id),
          updatedAt: new Date().toISOString(),
        },
        selectedObjectId:
          state.selectedObjectId === id ? null : state.selectedObjectId,
        isDirty: true,
        toastMessage: target ? `${target.name} removido` : "Móvel removido",
      };
    }),

  addOpening: (opening) =>
    set((state) => ({
      past: pushPast(state.past, state.project),
      future: [],
      project: {
        ...state.project,
        openings: [...state.project.openings, opening],
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
      toastMessage:
        opening.type === "door" ? "Porta adicionada" : "Janela adicionada",
    })),

  updateOpening: (id, partial) =>
    set((state) => ({
      past: pushPast(state.past, state.project),
      future: [],
      project: {
        ...state.project,
        openings: state.project.openings.map((item) =>
          item.id === id ? ({ ...item, ...partial } as Opening) : item
        ),
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
    })),

  removeOpening: (id) =>
    set((state) => ({
      past: pushPast(state.past, state.project),
      future: [],
      project: {
        ...state.project,
        openings: state.project.openings.filter((item) => item.id !== id),
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
      toastMessage: "Abertura removida",
    })),

  hydrateFromStorage: () => {
    if (get().hydrated) return;
    const stored = localProjectRepository.list();
    const activeId = localProjectRepository.getActiveId();

    if (stored.length === 0) {
      const initial = get().project;
      const list = [initial];
      localProjectRepository.saveAll(list);
      localProjectRepository.setActiveId(initial.id);
      set({
        savedProjects: list,
        hydrated: true,
        isDirty: false,
        lastSavedAt: initial.updatedAt,
      });
      return;
    }

    const active = stored.find((p) => p.id === activeId) ?? stored[0];
    localProjectRepository.setActiveId(active.id);
    set({
      project: migrateProjectSchema(active),
      savedProjects: stored,
      past: [],
      future: [],
      selectedObjectId: null,
      hydrated: true,
      isDirty: false,
      lastSavedAt: active.updatedAt,
    });
  },

  saveCurrentProject: (silent = false) => {
    const state = get();
    const now = new Date().toISOString();
    const updatedProject: ProjectData = {
      ...state.project,
      updatedAt: now,
    };
    const nextList = upsertProjectInList(state.savedProjects, updatedProject);
    localProjectRepository.saveAll(nextList);
    localProjectRepository.setActiveId(updatedProject.id);

    set({
      project: updatedProject,
      savedProjects: nextList,
      isDirty: false,
      lastSavedAt: now,
      ...(silent ? {} : { toastMessage: "Projeto salvo" }),
    });
  },

  createNewProject: (name) => {
    const state = get();
    const cleanName =
      name && name.trim().length > 0
        ? name.trim()
        : `Ambiente ${state.savedProjects.length + 1}`;
    const created = createNewProjectData(cleanName);
    const nextList = upsertProjectInList(state.savedProjects, created);
    localProjectRepository.saveAll(nextList);
    localProjectRepository.setActiveId(created.id);

    set({
      project: created,
      savedProjects: nextList,
      past: [],
      future: [],
      selectedObjectId: null,
      isDirty: false,
      lastSavedAt: created.updatedAt,
      toastMessage: `Projeto "${created.name}" criado`,
    });
  },

  openProject: (id) => {
    const state = get();
    const target = state.savedProjects.find((p) => p.id === id);
    if (!target) return;
    localProjectRepository.setActiveId(target.id);
    set({
      project: migrateProjectSchema(target),
      past: [],
      future: [],
      selectedObjectId: null,
      isDirty: false,
      lastSavedAt: target.updatedAt,
      toastMessage: `Projeto "${target.name}" aberto`,
    });
  },

  duplicateProject: (id, customName) => {
    const state = get();
    const source =
      state.project.id === id
        ? state.project
        : state.savedProjects.find((p) => p.id === id);
    if (!source) return;

    const now = new Date().toISOString();
    const cloned = migrateProjectSchema(source);
    const copy: ProjectData = {
      ...cloned,
      id: generateId("proj"),
      name: customName?.trim() || `${source.name} (versão)`,
      createdAt: now,
      updatedAt: now,
    };

    const nextList = upsertProjectInList(state.savedProjects, copy);
    localProjectRepository.saveAll(nextList);
    localProjectRepository.setActiveId(copy.id);

    set({
      project: copy,
      savedProjects: nextList,
      past: [],
      future: [],
      selectedObjectId: null,
      isDirty: false,
      lastSavedAt: now,
      toastMessage: `Versão "${copy.name}" criada`,
    });
  },

  deleteProject: (id) => {
    const state = get();
    const remaining = state.savedProjects.filter((p) => p.id !== id);

    if (remaining.length === 0) {
      const fresh = createNewProjectData("Meu Ambiente");
      localProjectRepository.saveAll([fresh]);
      localProjectRepository.setActiveId(fresh.id);
      set({
        project: fresh,
        savedProjects: [fresh],
        past: [],
        future: [],
        selectedObjectId: null,
        isDirty: false,
        lastSavedAt: fresh.updatedAt,
        toastMessage: "Projeto excluído",
      });
      return;
    }

    const nextActive =
      state.project.id === id ? migrateProjectSchema(remaining[0]) : state.project;
    localProjectRepository.saveAll(remaining);
    localProjectRepository.setActiveId(nextActive.id);

    set({
      project: nextActive,
      savedProjects: remaining,
      past: state.project.id === id ? [] : state.past,
      future: state.project.id === id ? [] : state.future,
      selectedObjectId:
        state.project.id === id ? null : state.selectedObjectId,
      isDirty: false,
      lastSavedAt: nextActive.updatedAt,
      toastMessage: "Projeto excluído",
    });
  },

  importProjectFromJson: (jsonText) => {
    const result = parseProjectJson(jsonText);
    if (!result.ok) return result;

    const state = get();
    const now = new Date().toISOString();
    const imported: ProjectData = {
      ...result.project,
      id: generateId("proj"),
      updatedAt: now,
    };

    const nextList = upsertProjectInList(state.savedProjects, imported);
    localProjectRepository.saveAll(nextList);
    localProjectRepository.setActiveId(imported.id);

    set({
      project: imported,
      savedProjects: nextList,
      past: [],
      future: [],
      selectedObjectId: null,
      isDirty: false,
      lastSavedAt: now,
      toastMessage: `Projeto "${imported.name}" importado`,
    });

    return { ok: true, projectName: imported.name };
  },
}));
