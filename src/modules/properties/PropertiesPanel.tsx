"use client";

import { useMemo } from "react";
import {
  AlertTriangle,
  AlignCenterHorizontal,
  BookmarkPlus,
  Copy,
  Plus,
  RotateCcw,
  RotateCw,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlannerStore } from "@/store/usePlannerStore";
import { clamp, formatDimension } from "@/domain/geometry/units";
import { saveFurnitureToPersonalLibrary } from "@/services/storage/customCatalogStorage";
import {
  analyzeFurnitureConflicts,
  computeWallDistances,
  findNearestFurniture,
  hasAnyConflict,
} from "@/domain/geometry/collision";
import type {
  ProceduralPart,
  ProceduralShape,
} from "@/domain/types/planner";

export function PropertiesPanel() {
  const room = usePlannerStore((state) => state.project.room);
  const furniture = usePlannerStore((state) => state.project.furniture);
  const openings = usePlannerStore((state) => state.project.openings);
  const selectedObjectId = usePlannerStore((state) => state.selectedObjectId);

  const updateFurniture = usePlannerStore((state) => state.updateFurniture);
  const moveFurniture = usePlannerStore((state) => state.moveFurniture);
  const setFurnitureElevation = usePlannerStore(
    (state) => state.setFurnitureElevation
  );
  const rotateFurniture = usePlannerStore((state) => state.rotateFurniture);
  const duplicateFurniture = usePlannerStore(
    (state) => state.duplicateFurniture
  );
  const centerFurniture = usePlannerStore((state) => state.centerFurniture);
  const removeFurniture = usePlannerStore((state) => state.removeFurniture);
  const showToast = usePlannerStore((state) => state.showToast);

  const selectedItem = furniture.find((item) => item.id === selectedObjectId);

  const conflicts = useMemo(
    () => analyzeFurnitureConflicts(furniture, openings, room),
    [furniture, openings, room]
  );

  const selectedConflict = selectedItem ? conflicts[selectedItem.id] : undefined;
  const wallDistances = useMemo(
    () => (selectedItem ? computeWallDistances(selectedItem, room) : null),
    [selectedItem, room]
  );
  const nearestFurniture = useMemo(
    () => (selectedItem ? findNearestFurniture(selectedItem, furniture) : null),
    [selectedItem, furniture]
  );

  if (!selectedItem) {
    return (
      <div className="space-y-3">
        <p className="text-muted-foreground">
          Nenhum objeto selecionado. Clique em um móvel na planta 2D ou na cena
          3D para mover, rotacionar ou editar suas propriedades.
        </p>
        <div className="space-y-1.5 rounded-lg border border-border bg-muted/30 p-3">
          <p className="font-medium text-foreground">Resumo do Ambiente</p>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Área útil</span>
            <span className="font-mono">
              {((room.width * room.length) / 10000).toFixed(2)} m²
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Móveis</span>
            <span className="font-mono">{furniture.length}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Aberturas</span>
            <span className="font-mono">{openings.length}</span>
          </div>
        </div>
      </div>
    );
  }

  const maxElevationY = Math.max(
    0,
    room.height - selectedItem.dimensions.height
  );
  const currentElevationY = selectedItem.elevationY ?? 0;

  const getAxisReferenceCm = (axis: 0 | 1 | 2): number => {
    if (axis === 0) return Math.max(1, selectedItem.dimensions.width);
    if (axis === 1) return Math.max(1, selectedItem.dimensions.height);
    return Math.max(1, selectedItem.dimensions.depth);
  };

  const handleDimensionChange = (
    axis: "width" | "depth" | "height",
    rawValue: string
  ) => {
    const parsed = Number(rawValue);
    if (Number.isNaN(parsed)) return;
    updateFurniture(selectedItem.id, {
      dimensions: {
        ...selectedItem.dimensions,
        [axis]: clamp(parsed, 2, 500),
      },
    });
  };

  const handlePositionChange = (axis: "x" | "z", rawValue: string) => {
    const parsed = Number(rawValue);
    if (Number.isNaN(parsed)) return;
    moveFurniture(
      selectedItem.id,
      axis === "x" ? parsed : selectedItem.position.x,
      axis === "z" ? parsed : selectedItem.position.z
    );
  };

  const handleSaveToLibrary = () => {
    saveFurnitureToPersonalLibrary(selectedItem);
    showToast(`"${selectedItem.name}" salvo na Biblioteca Pessoal`);
  };

  const handleUpdateProceduralPart = (
    partIndex: number,
    updater: (part: ProceduralPart) => ProceduralPart
  ) => {
    if (selectedItem.model.type !== "ai-procedural") return;
    const nextParts = selectedItem.model.parts.map((part, idx) =>
      idx === partIndex ? updater(part) : part
    );
    updateFurniture(selectedItem.id, {
      model: {
        ...selectedItem.model,
        parts: nextParts,
      },
    });
  };

  const handleAddProceduralPart = () => {
    if (selectedItem.model.type !== "ai-procedural") return;
    const newPart: ProceduralPart = {
      shape: "box",
      position: [0, 0.5, 0],
      size: [0.4, 0.2, 0.4],
      color: selectedItem.color,
      roughness: 0.65,
      metalness: 0.1,
    };
    updateFurniture(selectedItem.id, {
      model: {
        ...selectedItem.model,
        parts: [...selectedItem.model.parts, newPart],
      },
    });
  };

  const handleDuplicateProceduralPart = (partIndex: number) => {
    if (selectedItem.model.type !== "ai-procedural") return;
    const source = selectedItem.model.parts[partIndex];
    if (!source) return;
    const copy: ProceduralPart = {
      ...source,
      position: [
        source.position[0],
        Math.min(1, source.position[1] + 0.08),
        source.position[2],
      ],
      size: [...source.size] as [number, number, number],
      ...(source.rotation
        ? { rotation: [...source.rotation] as [number, number, number] }
        : {}),
    };
    const nextParts = [...selectedItem.model.parts];
    nextParts.splice(partIndex + 1, 0, copy);
    updateFurniture(selectedItem.id, {
      model: {
        ...selectedItem.model,
        parts: nextParts,
      },
    });
  };

  const handleRemoveProceduralPart = (partIndex: number) => {
    if (selectedItem.model.type !== "ai-procedural") return;
    if (selectedItem.model.parts.length <= 1) return;
    updateFurniture(selectedItem.id, {
      model: {
        ...selectedItem.model,
        parts: selectedItem.model.parts.filter((_, idx) => idx !== partIndex),
      },
    });
  };

  const modelSourceLabel =
    selectedItem.model.type === "parametric"
      ? "Paramétrico"
      : selectedItem.model.type === "ai-procedural"
        ? "Procedural / IA"
        : selectedItem.model.type === "gltf"
          ? "GLB / GLTF"
          : "Externo";

  return (
    <div className="space-y-4">
      {hasAnyConflict(selectedConflict) && (
        <div className="space-y-1 rounded-md border border-destructive/40 bg-destructive/10 p-2.5 text-[11px] text-destructive">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="size-3.5 shrink-0" />
            Posicionamento inválido
          </div>
          {selectedConflict && selectedConflict.overlappingIds.length > 0 && (
            <p>• Sobreposição detectada com outro móvel.</p>
          )}
          {selectedConflict && selectedConflict.blockingDoorIds.length > 0 && (
            <p>• Invade a área de abertura de uma porta.</p>
          )}
          {selectedConflict?.outOfBounds && (
            <p>• Ultrapassa os limites internos do cômodo.</p>
          )}
        </div>
      )}

      {/* Cabeçalho e ações rápidas */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-muted-foreground">Origem 3D</span>
          <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-medium">
            {modelSourceLabel}
          </span>
        </div>

        <label className="block space-y-1">
          <span className="text-[11px] text-muted-foreground">Nome</span>
          <input
            type="text"
            value={selectedItem.name}
            onChange={(e) =>
              updateFurniture(selectedItem.id, { name: e.target.value })
            }
            className="h-8 w-full rounded-md border border-input bg-background px-2.5 text-xs font-medium outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        </label>

        <div className="grid grid-cols-3 gap-1.5">
          <Button
            size="xs"
            variant="outline"
            title="Centralizar no cômodo"
            onClick={() => centerFurniture(selectedItem.id)}
          >
            <AlignCenterHorizontal className="size-3.5" />
            Centro
          </Button>
          <Button
            size="xs"
            variant="outline"
            title="Duplicar móvel"
            onClick={() => duplicateFurniture(selectedItem.id)}
          >
            <Copy className="size-3.5" />
            Duplicar
          </Button>
          <Button
            size="xs"
            variant="destructive"
            title="Excluir móvel"
            onClick={() => removeFurniture(selectedItem.id)}
          >
            <Trash2 className="size-3.5" />
            Excluir
          </Button>
        </div>

        <Button
          size="xs"
          variant="secondary"
          className="w-full"
          onClick={handleSaveToLibrary}
        >
          <BookmarkPlus className="size-3.5" />
          Salvar na Biblioteca Pessoal
        </Button>
      </div>

      {/* Dimensões */}
      <div className="space-y-2 border-t border-border pt-3">
        <p className="font-medium text-foreground">Dimensões (cm)</p>
        <div className="grid grid-cols-3 gap-2">
          <label className="space-y-1">
            <span className="text-[11px] text-muted-foreground">Largura</span>
            <input
              type="number"
              min={2}
              max={500}
              step={5}
              value={selectedItem.dimensions.width}
              onChange={(e) => handleDimensionChange("width", e.target.value)}
              className="h-8 w-full rounded-md border border-input bg-background px-2 font-mono text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-muted-foreground">Profund.</span>
            <input
              type="number"
              min={2}
              max={500}
              step={5}
              value={selectedItem.dimensions.depth}
              onChange={(e) => handleDimensionChange("depth", e.target.value)}
              className="h-8 w-full rounded-md border border-input bg-background px-2 font-mono text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-muted-foreground">Altura</span>
            <input
              type="number"
              min={2}
              max={500}
              step={5}
              value={selectedItem.dimensions.height}
              onChange={(e) => handleDimensionChange("height", e.target.value)}
              className="h-8 w-full rounded-md border border-input bg-background px-2 font-mono text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
            />
          </label>
        </div>
      </div>

      {/* Posição X, Z e Eixo Y (Altura do piso) */}
      <div className="space-y-2.5 border-t border-border pt-3">
        <p className="font-medium text-foreground">Posição (cm)</p>
        <div className="grid grid-cols-3 gap-2">
          <label className="space-y-1">
            <span className="text-[11px] text-muted-foreground">Eixo X</span>
            <input
              type="number"
              step={5}
              value={selectedItem.position.x}
              onChange={(e) => handlePositionChange("x", e.target.value)}
              className="h-8 w-full rounded-md border border-input bg-background px-2 font-mono text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-muted-foreground">Eixo Z</span>
            <input
              type="number"
              step={5}
              value={selectedItem.position.z}
              onChange={(e) => handlePositionChange("z", e.target.value)}
              className="h-8 w-full rounded-md border border-input bg-background px-2 font-mono text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-muted-foreground">Eixo Y</span>
            <input
              type="number"
              min={0}
              max={maxElevationY}
              step={5}
              value={currentElevationY}
              onChange={(e) => {
                const parsed = Number(e.target.value);
                if (!Number.isNaN(parsed)) {
                  setFurnitureElevation(selectedItem.id, parsed);
                }
              }}
              className="h-8 w-full rounded-md border border-input bg-background px-2 font-mono text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
            />
          </label>
        </div>

        {/* Slider e presets de altura do piso (Eixo Y) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Altura do piso (Y)</span>
            <span className="font-mono">
              {formatDimension(currentElevationY, room.displayUnit)}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={maxElevationY}
            step={2}
            value={currentElevationY}
            onChange={(e) =>
              setFurnitureElevation(selectedItem.id, Number(e.target.value))
            }
            className="w-full accent-primary"
          />
          <div className="grid grid-cols-4 gap-1">
            {[
              { label: "Piso", val: 0 },
              { label: "100cm", val: 100 },
              { label: "130cm", val: 130 },
              { label: "160cm", val: 160 },
            ].map((preset) => (
              <Button
                key={preset.label}
                size="xs"
                variant={currentElevationY === preset.val ? "default" : "outline"}
                onClick={() =>
                  setFurnitureElevation(selectedItem.id, preset.val)
                }
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Distâncias livres */}
      {wallDistances && (
        <div className="space-y-1.5 border-t border-border pt-3">
          <p className="font-medium text-foreground">Distâncias livres</p>
          <div className="grid grid-cols-2 gap-1.5 rounded-md border border-border bg-muted/30 p-2 text-[11px]">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Norte:</span>
              <span className="font-mono">
                {formatDimension(wallDistances.north, room.displayUnit)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Sul:</span>
              <span className="font-mono">
                {formatDimension(wallDistances.south, room.displayUnit)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Oeste:</span>
              <span className="font-mono">
                {formatDimension(wallDistances.west, room.displayUnit)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Leste:</span>
              <span className="font-mono">
                {formatDimension(wallDistances.east, room.displayUnit)}
              </span>
            </div>
          </div>
          {nearestFurniture && (
            <p className="text-[11px] text-muted-foreground">
              Mais próximo:{" "}
              <span className="font-medium text-foreground">
                {nearestFurniture.itemName}
              </span>{" "}
              (
              <span className="font-mono">
                {formatDimension(nearestFurniture.distanceCm, room.displayUnit)}
              </span>
              )
            </p>
          )}
        </div>
      )}

      {/* Rotação */}
      <div className="space-y-2 border-t border-border pt-3">
        <div className="flex items-center justify-between">
          <p className="font-medium text-foreground">Rotação</p>
          <span className="font-mono text-[11px] text-muted-foreground">
            {selectedItem.rotationY}°
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={359}
          step={1}
          value={selectedItem.rotationY}
          onChange={(e) =>
            rotateFurniture(selectedItem.id, Number(e.target.value))
          }
          className="w-full accent-primary"
        />

        <div className="grid grid-cols-4 gap-1">
          <Button
            size="xs"
            variant="outline"
            onClick={() =>
              rotateFurniture(selectedItem.id, selectedItem.rotationY - 90)
            }
          >
            <RotateCcw className="size-3" />
            90°
          </Button>
          <Button
            size="xs"
            variant="outline"
            onClick={() =>
              rotateFurniture(selectedItem.id, selectedItem.rotationY - 15)
            }
          >
            -15°
          </Button>
          <Button
            size="xs"
            variant="outline"
            onClick={() =>
              rotateFurniture(selectedItem.id, selectedItem.rotationY + 15)
            }
          >
            +15°
          </Button>
          <Button
            size="xs"
            variant="outline"
            onClick={() =>
              rotateFurniture(selectedItem.id, selectedItem.rotationY + 90)
            }
          >
            <RotateCw className="size-3" />
            90°
          </Button>
        </div>
      </div>

      {/* Aparência */}
      <div className="space-y-2.5 border-t border-border pt-3">
        <label className="block space-y-1">
          <span className="text-[11px] text-muted-foreground">
            Cor principal
          </span>
          <div className="flex h-8 items-center gap-2 rounded-md border border-input bg-background px-2">
            <input
              type="color"
              value={selectedItem.color}
              onChange={(e) =>
                updateFurniture(selectedItem.id, { color: e.target.value })
              }
              className="size-5 cursor-pointer border-0 bg-transparent p-0"
            />
            <span className="font-mono text-[11px] uppercase text-muted-foreground">
              {selectedItem.color}
            </span>
          </div>
        </label>

        <label className="block space-y-1">
          <span className="text-[11px] text-muted-foreground">Material</span>
          <input
            type="text"
            value={selectedItem.material}
            onChange={(e) =>
              updateFurniture(selectedItem.id, { material: e.target.value })
            }
            className="h-8 w-full rounded-md border border-input bg-background px-2.5 text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        </label>
      </div>

      {/* Editor de peças individuais (dimensões e posição em cm) */}
      {selectedItem.model.type === "ai-procedural" && (
        <div className="space-y-2 border-t border-border pt-3">
          <div className="flex items-center justify-between">
            <p className="font-medium text-foreground">
              Peças 3D ({selectedItem.model.parts.length})
            </p>
            <Button
              size="xs"
              variant="outline"
              onClick={handleAddProceduralPart}
            >
              <Plus className="size-3" />
              Peça
            </Button>
          </div>

          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {selectedItem.model.parts.map((part, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-md border border-border bg-muted/25 p-2 text-[11px]"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-semibold">Peça #{idx + 1}</span>
                  <div className="flex items-center gap-1">
                    <select
                      value={part.shape}
                      onChange={(e) =>
                        handleUpdateProceduralPart(idx, (p) => ({
                          ...p,
                          shape: e.target.value as ProceduralShape,
                        }))
                      }
                      className="h-6 rounded border border-input bg-background px-1 text-[10px]"
                    >
                      <option value="box">Caixa</option>
                      <option value="cylinder">Cilindro</option>
                      <option value="sphere">Esfera</option>
                    </select>
                    <input
                      type="color"
                      value={part.color}
                      onChange={(e) =>
                        handleUpdateProceduralPart(idx, (p) => ({
                          ...p,
                          color: e.target.value,
                        }))
                      }
                      className="size-5 cursor-pointer border-0 bg-transparent p-0"
                    />
                    <Button
                      size="icon-xs"
                      variant="ghost"
                      title="Duplicar peça"
                      onClick={() => handleDuplicateProceduralPart(idx)}
                    >
                      <Copy className="size-3" />
                    </Button>
                    {selectedItem.model.type === "ai-procedural" &&
                      selectedItem.model.parts.length > 1 && (
                        <Button
                          size="icon-xs"
                          variant="ghost"
                          title="Remover peça"
                          onClick={() => handleRemoveProceduralPart(idx)}
                        >
                          <Trash2 className="size-3 text-destructive" />
                        </Button>
                      )}
                  </div>
                </div>

                {/* Dimensões individuais da peça em cm */}
                <div className="space-y-1">
                  <span className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
                    Dimensões da peça (cm)
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { label: "Larg. X", axis: 0 as const },
                        { label: "Alt. Y", axis: 1 as const },
                        { label: "Prof. Z", axis: 2 as const },
                      ]
                    ).map(({ label, axis }) => {
                      const refCm = getAxisReferenceCm(axis);
                      const currentCm = Math.max(
                        1,
                        Math.round(part.size[axis] * refCm)
                      );
                      return (
                        <label key={label} className="space-y-0.5">
                          <span className="text-[9px] text-muted-foreground">
                            {label}
                          </span>
                          <input
                            type="number"
                            step={1}
                            min={1}
                            max={500}
                            value={currentCm}
                            onChange={(e) => {
                              const valCm = Number(e.target.value);
                              if (Number.isNaN(valCm)) return;
                              handleUpdateProceduralPart(idx, (p) => {
                                const nextSize = [...p.size] as [
                                  number,
                                  number,
                                  number,
                                ];
                                nextSize[axis] = clamp(valCm, 1, 500) / refCm;
                                return { ...p, size: nextSize };
                              });
                            }}
                            className="h-6 w-full rounded border border-input bg-background px-1 font-mono text-[10px]"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Posição individual da peça em cm */}
                <div className="space-y-1">
                  <span className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
                    Posição da peça (cm)
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { label: "Pos X", axis: 0 as const },
                        { label: "Pos Y", axis: 1 as const },
                        { label: "Pos Z", axis: 2 as const },
                      ]
                    ).map(({ label, axis }) => {
                      const refCm = getAxisReferenceCm(axis);
                      const currentCm = Math.round(part.position[axis] * refCm);
                      return (
                        <label key={label} className="space-y-0.5">
                          <span className="text-[9px] text-muted-foreground">
                            {label}
                          </span>
                          <input
                            type="number"
                            step={1}
                            value={currentCm}
                            onChange={(e) => {
                              const valCm = Number(e.target.value);
                              if (Number.isNaN(valCm)) return;
                              handleUpdateProceduralPart(idx, (p) => {
                                const nextPos = [...p.position] as [
                                  number,
                                  number,
                                  number,
                                ];
                                nextPos[axis] = valCm / refCm;
                                return { ...p, position: nextPos };
                              });
                            }}
                            className="h-6 w-full rounded border border-input bg-background px-1 font-mono text-[10px]"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
