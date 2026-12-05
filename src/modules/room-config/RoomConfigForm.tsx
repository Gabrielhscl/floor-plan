"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_ROOM_CONFIG,
  usePlannerStore,
} from "@/store/usePlannerStore";
import { clamp } from "@/domain/geometry/units";
import type { FloorType, UnitSystem } from "@/domain/types/planner";

const FLOOR_TYPES: { value: FloorType; label: string; defaultColor: string }[] =
  [
    { value: "wood", label: "Madeira", defaultColor: "#d6c3a5" },
    { value: "ceramic", label: "Cerâmica", defaultColor: "#e5e5e5" },
    { value: "concrete", label: "Cimento Queimado", defaultColor: "#a1a1aa" },
    { value: "carpet", label: "Carpete", defaultColor: "#cbd5e1" },
    { value: "vinyl", label: "Vinílico", defaultColor: "#c8b6a6" },
  ];

const ROOM_PRESETS = [
  { label: "Quarto Solteiro", width: 280, length: 320, height: 270 },
  { label: "Quarto Casal", width: 350, length: 420, height: 270 },
  { label: "Escritório", width: 250, length: 300, height: 260 },
  { label: "Sala Estar", width: 420, length: 520, height: 280 },
];

export function RoomConfigForm() {
  const room = usePlannerStore((state) => state.project.room);
  const updateRoom = usePlannerStore((state) => state.updateRoom);

  const handleNumericChange = (
    field: "width" | "length" | "height" | "wallThickness",
    rawValue: string,
    min: number,
    max: number
  ) => {
    const parsed = Number(rawValue);
    if (Number.isNaN(parsed)) return;
    updateRoom({ [field]: clamp(parsed, min, max) });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Configuração do Ambiente
          </h2>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Medidas internas reais em centímetros.
          </p>
        </div>
        <Button
          size="icon-xs"
          variant="ghost"
          title="Restaurar medidas padrão"
          onClick={() => updateRoom({ ...DEFAULT_ROOM_CONFIG })}
        >
          <RotateCcw className="size-3.5" />
        </Button>
      </div>

      {/* Dimensões principais */}
      <div className="grid grid-cols-2 gap-2.5">
        <label className="space-y-1 text-xs">
          <span className="text-muted-foreground">Largura X (cm)</span>
          <input
            type="number"
            min={120}
            max={1500}
            step={10}
            value={room.width}
            onChange={(e) =>
              handleNumericChange("width", e.target.value, 120, 1500)
            }
            className="h-8 w-full rounded-md border border-input bg-background px-2.5 font-mono text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="text-muted-foreground">Comprimento Z (cm)</span>
          <input
            type="number"
            min={120}
            max={1500}
            step={10}
            value={room.length}
            onChange={(e) =>
              handleNumericChange("length", e.target.value, 120, 1500)
            }
            className="h-8 w-full rounded-md border border-input bg-background px-2.5 font-mono text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="text-muted-foreground">Altura Y (cm)</span>
          <input
            type="number"
            min={200}
            max={600}
            step={5}
            value={room.height}
            onChange={(e) =>
              handleNumericChange("height", e.target.value, 200, 600)
            }
            className="h-8 w-full rounded-md border border-input bg-background px-2.5 font-mono text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="text-muted-foreground">Parede (cm)</span>
          <input
            type="number"
            min={8}
            max={40}
            step={1}
            value={room.wallThickness}
            onChange={(e) =>
              handleNumericChange("wallThickness", e.target.value, 8, 40)
            }
            className="h-8 w-full rounded-md border border-input bg-background px-2.5 font-mono text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        </label>
      </div>

      {/* Unidade de exibição */}
      <div className="space-y-1.5">
        <span className="text-xs text-muted-foreground">
          Unidade de exibição
        </span>
        <div className="grid grid-cols-2 gap-1 rounded-md border border-border bg-muted/40 p-0.5">
          {(["cm", "m"] as UnitSystem[]).map((unit) => (
            <Button
              key={unit}
              size="xs"
              variant={room.displayUnit === unit ? "default" : "ghost"}
              onClick={() => updateRoom({ displayUnit: unit })}
            >
              {unit === "cm" ? "Centímetros (cm)" : "Metros (m)"}
            </Button>
          ))}
        </div>
      </div>

      {/* Acabamento e cores */}
      <div className="space-y-2.5 border-t border-border pt-3">
        <label className="block space-y-1 text-xs">
          <span className="text-muted-foreground">Tipo de piso</span>
          <select
            value={room.floorType}
            onChange={(e) => {
              const nextType = e.target.value as FloorType;
              const match = FLOOR_TYPES.find((f) => f.value === nextType);
              updateRoom({
                floorType: nextType,
                ...(match ? { floorColor: match.defaultColor } : {}),
              });
            }}
            className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            {FLOOR_TYPES.map((floor) => (
              <option key={floor.value} value={floor.value}>
                {floor.label}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="space-y-1 text-xs">
            <span className="text-muted-foreground">Cor das paredes</span>
            <div className="flex h-8 items-center gap-2 rounded-md border border-input bg-background px-2">
              <input
                type="color"
                value={room.wallColor}
                onChange={(e) => updateRoom({ wallColor: e.target.value })}
                className="size-5 cursor-pointer border-0 bg-transparent p-0"
              />
              <span className="font-mono text-[11px] uppercase text-muted-foreground">
                {room.wallColor}
              </span>
            </div>
          </label>

          <label className="space-y-1 text-xs">
            <span className="text-muted-foreground">Cor do piso</span>
            <div className="flex h-8 items-center gap-2 rounded-md border border-input bg-background px-2">
              <input
                type="color"
                value={room.floorColor}
                onChange={(e) => updateRoom({ floorColor: e.target.value })}
                className="size-5 cursor-pointer border-0 bg-transparent p-0"
              />
              <span className="font-mono text-[11px] uppercase text-muted-foreground">
                {room.floorColor}
              </span>
            </div>
          </label>
        </div>
      </div>

      {/* Presets rápidos de cômodo */}
      <div className="space-y-1.5 border-t border-border pt-3">
        <span className="text-xs text-muted-foreground">
          Modelos rápidos
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {ROOM_PRESETS.map((preset) => (
            <Button
              key={preset.label}
              size="xs"
              variant="outline"
              className="h-auto flex-col items-start gap-0.5 py-1.5 text-left"
              onClick={() =>
                updateRoom({
                  width: preset.width,
                  length: preset.length,
                  height: preset.height,
                })
              }
            >
              <span className="text-[11px] font-medium">{preset.label}</span>
              <span className="font-mono text-[10px] text-muted-foreground">
                {preset.width}×{preset.length} cm
              </span>
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
