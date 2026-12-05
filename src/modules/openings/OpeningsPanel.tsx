"use client";

import { DoorOpen, Grid2X2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlannerStore } from "@/store/usePlannerStore";
import { clamp } from "@/domain/geometry/units";
import type {
  DoorOpening,
  WallSide,
  WindowOpening,
} from "@/domain/types/planner";

const WALL_OPTIONS: { value: WallSide; label: string }[] = [
  { value: "north", label: "Norte (Superior)" },
  { value: "south", label: "Sul (Inferior)" },
  { value: "west", label: "Oeste (Esquerda)" },
  { value: "east", label: "Leste (Direita)" },
];

function createOpeningId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function OpeningsPanel() {
  const room = usePlannerStore((state) => state.project.room);
  const openings = usePlannerStore((state) => state.project.openings);
  const addOpening = usePlannerStore((state) => state.addOpening);
  const updateOpening = usePlannerStore((state) => state.updateOpening);
  const removeOpening = usePlannerStore((state) => state.removeOpening);

  const getWallSpan = (wall: WallSide) =>
    wall === "north" || wall === "south" ? room.width : room.length;

  const handleAddDoor = () => {
    const wall: WallSide = "south";
    const span = getWallSpan(wall);
    const door: DoorOpening = {
      id: createOpeningId("door"),
      type: "door",
      wall,
      offset: Math.round(span / 2),
      width: 80,
      height: Math.min(210, room.height - 10),
      swingDirection: "inward",
      hingeSide: "left",
    };
    addOpening(door);
  };

  const handleAddWindow = () => {
    const wall: WallSide = "north";
    const span = getWallSpan(wall);
    const win: WindowOpening = {
      id: createOpeningId("window"),
      type: "window",
      wall,
      offset: Math.round(span / 2),
      width: 120,
      height: 110,
      sillHeight: 100,
    };
    addOpening(win);
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Portas e Janelas
        </h2>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          As aberturas criam recortes reais nas paredes 3D e planta 2D.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button size="xs" variant="outline" onClick={handleAddDoor}>
          <DoorOpen className="size-3.5" />
          + Porta
        </Button>
        <Button size="xs" variant="outline" onClick={handleAddWindow}>
          <Grid2X2 className="size-3.5" />
          + Janela
        </Button>
      </div>

      <div className="space-y-2.5">
        {openings.map((opening, index) => {
          const span = getWallSpan(opening.wall);
          const minOffset = Math.round(opening.width / 2);
          const maxOffset = Math.max(minOffset, Math.round(span - opening.width / 2));

          return (
            <div
              key={opening.id}
              className="space-y-2 rounded-lg border border-border bg-card p-2.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold">
                  {opening.type === "door"
                    ? `Porta #${index + 1}`
                    : `Janela #${index + 1}`}
                </span>
                <Button
                  size="icon-xs"
                  variant="destructive"
                  title="Remover abertura"
                  onClick={() => removeOpening(opening.id)}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>

              <label className="block space-y-1">
                <span className="text-[11px] text-muted-foreground">Parede</span>
                <select
                  value={opening.wall}
                  onChange={(e) => {
                    const nextWall = e.target.value as WallSide;
                    const nextSpan = getWallSpan(nextWall);
                    updateOpening(opening.id, {
                      wall: nextWall,
                      offset: clamp(
                        opening.offset,
                        opening.width / 2,
                        Math.max(opening.width / 2, nextSpan - opening.width / 2)
                      ),
                    });
                  }}
                  className="h-7 w-full rounded-md border border-input bg-background px-2 text-xs outline-none focus-visible:border-ring"
                >
                  {WALL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[11px] text-muted-foreground">
                    Posição (cm)
                  </span>
                  <input
                    type="number"
                    min={minOffset}
                    max={maxOffset}
                    step={5}
                    value={opening.offset}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isNaN(val)) return;
                      updateOpening(opening.id, {
                        offset: clamp(val, minOffset, maxOffset),
                      });
                    }}
                    className="h-7 w-full rounded-md border border-input bg-background px-2 font-mono text-xs outline-none focus-visible:border-ring"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] text-muted-foreground">
                    Largura (cm)
                  </span>
                  <input
                    type="number"
                    min={50}
                    max={Math.min(300, span - 10)}
                    step={5}
                    value={opening.width}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isNaN(val)) return;
                      updateOpening(opening.id, {
                        width: clamp(val, 50, Math.min(300, span - 10)),
                      });
                    }}
                    className="h-7 w-full rounded-md border border-input bg-background px-2 font-mono text-xs outline-none focus-visible:border-ring"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] text-muted-foreground">
                    Altura (cm)
                  </span>
                  <input
                    type="number"
                    min={40}
                    max={room.height - 5}
                    step={5}
                    value={opening.height}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isNaN(val)) return;
                      updateOpening(opening.id, {
                        height: clamp(val, 40, room.height - 5),
                      });
                    }}
                    className="h-7 w-full rounded-md border border-input bg-background px-2 font-mono text-xs outline-none focus-visible:border-ring"
                  />
                </label>

                {opening.type === "window" && (
                  <label className="space-y-1">
                    <span className="text-[11px] text-muted-foreground">
                      Peitoril (cm)
                    </span>
                    <input
                      type="number"
                      min={20}
                      max={Math.max(20, room.height - opening.height - 10)}
                      step={5}
                      value={opening.sillHeight}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isNaN(val)) return;
                        updateOpening(opening.id, {
                          sillHeight: clamp(
                            val,
                            20,
                            Math.max(20, room.height - opening.height - 10)
                          ),
                        });
                      }}
                      className="h-7 w-full rounded-md border border-input bg-background px-2 font-mono text-xs outline-none focus-visible:border-ring"
                    />
                  </label>
                )}
              </div>

              {opening.type === "door" && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <label className="space-y-1">
                    <span className="text-[11px] text-muted-foreground">
                      Abertura
                    </span>
                    <select
                      value={opening.swingDirection}
                      onChange={(e) =>
                        updateOpening(opening.id, {
                          swingDirection: e.target.value as
                            | "inward"
                            | "outward",
                        })
                      }
                      className="h-7 w-full rounded-md border border-input bg-background px-1.5 text-xs outline-none"
                    >
                      <option value="inward">Para dentro</option>
                      <option value="outward">Para fora</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] text-muted-foreground">
                      Dobradiça
                    </span>
                    <select
                      value={opening.hingeSide}
                      onChange={(e) =>
                        updateOpening(opening.id, {
                          hingeSide: e.target.value as "left" | "right",
                        })
                      }
                      className="h-7 w-full rounded-md border border-input bg-background px-1.5 text-xs outline-none"
                    >
                      <option value="left">Esquerda</option>
                      <option value="right">Direita</option>
                    </select>
                  </label>
                </div>
              )}
            </div>
          );
        })}

        {openings.length === 0 && (
          <p className="py-4 text-center text-xs text-muted-foreground">
            Nenhuma porta ou janela adicionada ainda.
          </p>
        )}
      </div>
    </div>
  );
}
