"use client";

import { useMemo } from "react";
import type { Opening, RoomConfig } from "@/domain/types/planner";
import { computeOpeningsRender2D } from "@/domain/geometry/floorplan2d";

interface FloorPlanOpeningsProps {
  openings: Opening[];
  room: RoomConfig;
}

export function FloorPlanOpenings({ openings, room }: FloorPlanOpeningsProps) {
  const rendered = useMemo(
    () => computeOpeningsRender2D(openings, room),
    [openings, room]
  );

  if (rendered.length === 0) return null;

  return (
    <g name="floorplan-openings">
      {rendered.map((item) => {
        if (item.type === "door") {
          return (
            <g key={item.id}>
              {/* Recorte na parede */}
              <rect
                x={item.gapRect.x}
                y={item.gapRect.y}
                width={item.gapRect.width}
                height={item.gapRect.height}
                className="fill-zinc-50 dark:fill-zinc-900"
              />
              {/* Arco de abertura */}
              <path
                d={item.swingArcPath}
                fill="none"
                stroke="#3b82f6"
                strokeWidth={1.4}
                strokeDasharray="4 3"
              />
              {/* Folha da porta */}
              <line
                x1={item.leafLine.x1}
                y1={item.leafLine.y1}
                x2={item.leafLine.x2}
                y2={item.leafLine.y2}
                stroke="#1d4ed8"
                strokeWidth={3}
                strokeLinecap="round"
              />
            </g>
          );
        }

        return (
          <g key={item.id}>
            {/* Recorte na parede */}
            <rect
              x={item.gapRect.x}
              y={item.gapRect.y}
              width={item.gapRect.width}
              height={item.gapRect.height}
              fill="#e0f2fe"
              stroke="#0284c7"
              strokeWidth={1.2}
            />
            {/* Linha do vidro */}
            <line
              x1={item.glassLine.x1}
              y1={item.glassLine.y1}
              x2={item.glassLine.x2}
              y2={item.glassLine.y2}
              stroke="#0284c7"
              strokeWidth={2}
            />
          </g>
        );
      })}
    </g>
  );
}
