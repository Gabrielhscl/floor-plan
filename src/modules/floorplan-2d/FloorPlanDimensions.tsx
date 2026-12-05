"use client";

import type { RoomConfig } from "@/domain/types/planner";
import { formatDimension } from "@/domain/geometry/units";

interface FloorPlanDimensionsProps {
  room: RoomConfig;
}

export function FloorPlanDimensions({ room }: FloorPlanDimensionsProps) {
  const { width, length, wallThickness: t, displayUnit } = room;
  const offset = t + 26;
  const tick = 5;
  const areaM2 = ((width * length) / 10000).toFixed(2);

  return (
    <g
      name="floorplan-dimensions"
      className="pointer-events-none select-none"
    >
      {/* Cota Superior — Largura (X) */}
      <g className="stroke-zinc-500 dark:stroke-zinc-400">
        <line x1={0} y1={-t - 6} x2={0} y2={-offset - tick} strokeWidth={1} />
        <line
          x1={width}
          y1={-t - 6}
          x2={width}
          y2={-offset - tick}
          strokeWidth={1}
        />
        <line x1={0} y1={-offset} x2={width} y2={-offset} strokeWidth={1.2} />
        <line
          x1={-3}
          y1={-offset + 3}
          x2={3}
          y2={-offset - 3}
          strokeWidth={1.5}
        />
        <line
          x1={width - 3}
          y1={-offset + 3}
          x2={width + 3}
          y2={-offset - 3}
          strokeWidth={1.5}
        />
      </g>
      <text
        x={width / 2}
        y={-offset - 8}
        textAnchor="middle"
        className="fill-zinc-700 text-[13px] font-semibold dark:fill-zinc-200"
      >
        {formatDimension(width, displayUnit)}
      </text>

      {/* Cota Esquerda — Comprimento (Z) */}
      <g className="stroke-zinc-500 dark:stroke-zinc-400">
        <line x1={-t - 6} y1={0} x2={-offset - tick} y2={0} strokeWidth={1} />
        <line
          x1={-t - 6}
          y1={length}
          x2={-offset - tick}
          y2={length}
          strokeWidth={1}
        />
        <line
          x1={-offset}
          y1={0}
          x2={-offset}
          y2={length}
          strokeWidth={1.2}
        />
        <line
          x1={-offset - 3}
          y1={3}
          x2={-offset + 3}
          y2={-3}
          strokeWidth={1.5}
        />
        <line
          x1={-offset - 3}
          y1={length + 3}
          x2={-offset + 3}
          y2={length - 3}
          strokeWidth={1.5}
        />
      </g>
      <text
        x={-offset - 10}
        y={length / 2}
        textAnchor="middle"
        transform={`rotate(-90, ${-offset - 10}, ${length / 2})`}
        className="fill-zinc-700 text-[13px] font-semibold dark:fill-zinc-200"
      >
        {formatDimension(length, displayUnit)}
      </text>

      {/* Indicação discreta de área útil no centro do cômodo */}
      <text
        x={width / 2}
        y={length / 2}
        textAnchor="middle"
        dominantBaseline="middle"
        className="fill-zinc-600/70 text-[14px] font-medium dark:fill-zinc-300/60"
      >
        {areaM2} m²
      </text>
    </g>
  );
}
