"use client";

import { useMemo, useRef, useState } from "react";
import { AlertTriangle, Maximize2, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlannerStore } from "@/store/usePlannerStore";
import { computeWallRects2D } from "@/domain/geometry/floorplan2d";
import {
  analyzeFurnitureConflicts,
  computeWallDistances,
  getFurnitureAABB,
  hasAnyConflict,
} from "@/domain/geometry/collision";
import { clamp, formatDimension } from "@/domain/geometry/units";
import { FloorPlanOpenings } from "./FloorPlanOpenings";
import { FloorPlanDimensions } from "./FloorPlanDimensions";

const MIN_ZOOM = 0.4;
const MAX_ZOOM = 4;

interface DragItem2D {
  id: string;
  offsetX: number;
  offsetZ: number;
}

export function Viewport2D() {
  const room = usePlannerStore((state) => state.project.room);
  const openings = usePlannerStore((state) => state.project.openings);
  const furniture = usePlannerStore((state) => state.project.furniture);
  const selectedObjectId = usePlannerStore((state) => state.selectedObjectId);
  const showGrid = usePlannerStore((state) => state.showGrid);
  const selectObject = usePlannerStore((state) => state.selectObject);
  const moveFurniture = usePlannerStore((state) => state.moveFurniture);
  const pushHistorySnapshot = usePlannerStore(
    (state) => state.pushHistorySnapshot
  );

  const svgRef = useRef<SVGSVGElement | null>(null);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [draggingItem, setDraggingItem] = useState<DragItem2D | null>(null);
  const [cursorWorld, setCursorWorld] = useState<{
    x: number;
    z: number;
  } | null>(null);

  const panStartRef = useRef<{
    clientX: number;
    clientY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const wallRects = useMemo(() => computeWallRects2D(room), [room]);
  const conflicts = useMemo(
    () => analyzeFurnitureConflicts(furniture, openings, room),
    [furniture, openings, room]
  );

  const totalConflicts = useMemo(
    () => Object.values(conflicts).filter((c) => hasAnyConflict(c)).length,
    [conflicts]
  );

  const selectedItem = useMemo(
    () => furniture.find((f) => f.id === selectedObjectId) ?? null,
    [furniture, selectedObjectId]
  );

  const selectedAABB = useMemo(
    () => (selectedItem ? getFurnitureAABB(selectedItem) : null),
    [selectedItem]
  );

  const selectedWallDistances = useMemo(
    () => (selectedItem ? computeWallDistances(selectedItem, room) : null),
    [selectedItem, room]
  );

  const basePadding = 90 + room.wallThickness;
  const baseWidth = room.width + basePadding * 2;
  const baseHeight = room.length + basePadding * 2;

  const viewWidth = baseWidth / zoom;
  const viewHeight = baseHeight / zoom;
  const viewX = room.width / 2 - viewWidth / 2 - pan.x;
  const viewY = room.length / 2 - viewHeight / 2 - pan.y;

  const clientToWorld = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;

    const scale = Math.min(rect.width / viewWidth, rect.height / viewHeight);
    const renderedW = viewWidth * scale;
    const renderedH = viewHeight * scale;
    const offsetX = (rect.width - renderedW) / 2;
    const offsetY = (rect.height - renderedH) / 2;

    const worldX = viewX + (clientX - rect.left - offsetX) / scale;
    const worldZ = viewY + (clientY - rect.top - offsetY) / scale;
    return { x: worldX, z: worldZ };
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    setZoom((prev) =>
      clamp(Number((prev * factor).toFixed(3)), MIN_ZOOM, MAX_ZOOM)
    );
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.button !== 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsPanning(true);
    panStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
  };

  const handleItemPointerDown = (
    e: React.PointerEvent<SVGGElement>,
    id: string,
    posX: number,
    posZ: number
  ) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    selectObject(id);

    const world = clientToWorld(e.clientX, e.clientY);
    if (!world) return;

    pushHistorySnapshot();
    svgRef.current?.setPointerCapture(e.pointerId);
    setDraggingItem({
      id,
      offsetX: posX - world.x,
      offsetZ: posZ - world.z,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const world = clientToWorld(e.clientX, e.clientY);
    if (world) {
      setCursorWorld(world);
    }

    if (draggingItem && world) {
      moveFurniture(
        draggingItem.id,
        world.x + draggingItem.offsetX,
        world.z + draggingItem.offsetZ
      );
      return;
    }

    if (!isPanning || !panStartRef.current || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const scale = Math.min(rect.width / viewWidth, rect.height / viewHeight);
    const dx = (e.clientX - panStartRef.current.clientX) / scale;
    const dy = (e.clientY - panStartRef.current.clientY) / scale;

    setPan({
      x: panStartRef.current.originX + dx,
      y: panStartRef.current.originY + dy,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingItem) {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      setDraggingItem(null);
      return;
    }

    if (isPanning) {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      setIsPanning(false);
      panStartRef.current = null;
    }
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-zinc-50 dark:bg-zinc-900">
      <svg
        ref={svgRef}
        data-floorplan-svg="true"
        viewBox={`${viewX} ${viewY} ${viewWidth} ${viewHeight}`}
        onWheel={handleWheel}
        onPointerDown={handleSvgPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => setCursorWorld(null)}
        onClick={() => selectObject(null)}
        className={`h-full w-full select-none ${
          draggingItem
            ? "cursor-move"
            : isPanning
              ? "cursor-grabbing"
              : "cursor-grab"
        }`}
        role="img"
        aria-label="Planta baixa 2D em escala real"
      >
        <defs>
          <pattern
            id="fp-grid-50"
            width="50"
            height="50"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 50 0 L 0 0 0 50"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.7"
              className="text-zinc-200 dark:text-zinc-800"
            />
          </pattern>
          <pattern
            id="fp-grid-100"
            width="100"
            height="100"
            patternUnits="userSpaceOnUse"
          >
            <rect width="100" height="100" fill="url(#fp-grid-50)" />
            <path
              d="M 100 0 L 0 0 0 100"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              className="text-zinc-300 dark:text-zinc-700"
            />
          </pattern>
        </defs>

        {showGrid && (
          <rect
            x={viewX - 1000}
            y={viewY - 1000}
            width={viewWidth + 2000}
            height={viewHeight + 2000}
            fill="url(#fp-grid-100)"
          />
        )}

        <rect
          x={0}
          y={0}
          width={room.width}
          height={room.length}
          fill={room.floorColor}
          fillOpacity={0.32}
        />

        <g name="floorplan-walls">
          {wallRects.map((wall) => (
            <rect
              key={wall.id}
              x={wall.x}
              y={wall.y}
              width={wall.width}
              height={wall.height}
              className="fill-zinc-800 stroke-zinc-900 dark:fill-zinc-300 dark:stroke-zinc-100"
              strokeWidth={0.8}
            />
          ))}
        </g>

        <FloorPlanOpenings openings={openings} room={room} />

        {selectedItem && selectedAABB && selectedWallDistances && (
          <g className="pointer-events-none">
            {selectedWallDistances.north > 2 && (
              <>
                <line
                  x1={selectedItem.position.x}
                  y1={0}
                  x2={selectedItem.position.x}
                  y2={selectedAABB.minZ}
                  stroke="#0ea5e9"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
                <text
                  x={selectedItem.position.x + 5}
                  y={selectedAABB.minZ / 2}
                  className="fill-sky-600 text-[9px] font-semibold"
                >
                  {formatDimension(selectedWallDistances.north, room.displayUnit)}
                </text>
              </>
            )}
            {selectedWallDistances.south > 2 && (
              <>
                <line
                  x1={selectedItem.position.x}
                  y1={selectedAABB.maxZ}
                  x2={selectedItem.position.x}
                  y2={room.length}
                  stroke="#0ea5e9"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
                <text
                  x={selectedItem.position.x + 5}
                  y={(selectedAABB.maxZ + room.length) / 2}
                  className="fill-sky-600 text-[9px] font-semibold"
                >
                  {formatDimension(selectedWallDistances.south, room.displayUnit)}
                </text>
              </>
            )}
            {selectedWallDistances.west > 2 && (
              <>
                <line
                  x1={0}
                  y1={selectedItem.position.z}
                  x2={selectedAABB.minX}
                  y2={selectedItem.position.z}
                  stroke="#0ea5e9"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
                <text
                  x={selectedAABB.minX / 2}
                  y={selectedItem.position.z - 4}
                  textAnchor="middle"
                  className="fill-sky-600 text-[9px] font-semibold"
                >
                  {formatDimension(selectedWallDistances.west, room.displayUnit)}
                </text>
              </>
            )}
            {selectedWallDistances.east > 2 && (
              <>
                <line
                  x1={selectedAABB.maxX}
                  y1={selectedItem.position.z}
                  x2={room.width}
                  y2={selectedItem.position.z}
                  stroke="#0ea5e9"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
                <text
                  x={(selectedAABB.maxX + room.width) / 2}
                  y={selectedItem.position.z - 4}
                  textAnchor="middle"
                  className="fill-sky-600 text-[9px] font-semibold"
                >
                  {formatDimension(selectedWallDistances.east, room.displayUnit)}
                </text>
              </>
            )}
          </g>
        )}

        <g name="floorplan-furniture">
          {furniture.map((item) => {
            const isSelected = item.id === selectedObjectId;
            const itemConflict = hasAnyConflict(conflicts[item.id]);
            const halfW = item.dimensions.width / 2;
            const halfD = item.dimensions.depth / 2;
            const isProcedural =
              item.model.type === "ai-procedural" &&
              item.model.parts.length > 0;

            const sortedParts = isProcedural && item.model.type === "ai-procedural"
              ? [...item.model.parts].sort(
                  (a, b) => a.position[1] - b.position[1]
                )
              : [];

            return (
              <g
                key={item.id}
                transform={`translate(${item.position.x}, ${item.position.z}) rotate(${item.rotationY})`}
                onPointerDown={(e) =>
                  handleItemPointerDown(
                    e,
                    item.id,
                    item.position.x,
                    item.position.z
                  )
                }
                onClick={(e) => {
                  e.stopPropagation();
                  selectObject(item.id);
                }}
                className="cursor-move"
              >
                {isProcedural ? (
                  <>
                    {/* Peças reais do móvel procedural/IA em escala */}
                    {sortedParts.map((part, idx) => {
                      const partW = Math.max(
                        1,
                        part.size[0] * item.dimensions.width
                      );
                      const partD = Math.max(
                        1,
                        part.size[2] * item.dimensions.depth
                      );
                      const cx = part.position[0] * item.dimensions.width;
                      const cz = part.position[2] * item.dimensions.depth;
                      const fill = itemConflict ? "#fecaca" : part.color;
                      const stroke = itemConflict
                        ? "#dc2626"
                        : isSelected
                          ? "#2563eb"
                          : "#27272a";

                      if (
                        part.shape === "cylinder" ||
                        part.shape === "sphere"
                      ) {
                        return (
                          <ellipse
                            key={idx}
                            cx={cx}
                            cy={cz}
                            rx={partW / 2}
                            ry={partD / 2}
                            fill={fill}
                            fillOpacity={0.86}
                            stroke={stroke}
                            strokeWidth={isSelected || itemConflict ? 1.4 : 0.9}
                          />
                        );
                      }

                      return (
                        <rect
                          key={idx}
                          x={cx - partW / 2}
                          y={cz - partD / 2}
                          width={partW}
                          height={partD}
                          fill={fill}
                          fillOpacity={0.86}
                          stroke={stroke}
                          strokeWidth={isSelected || itemConflict ? 1.4 : 0.9}
                          rx={1}
                        />
                      );
                    })}

                    {/* Contorno externo discreto quando selecionado */}
                    {isSelected && (
                      <rect
                        x={-halfW}
                        y={-halfD}
                        width={item.dimensions.width}
                        height={item.dimensions.depth}
                        fill="none"
                        stroke={itemConflict ? "#dc2626" : "#2563eb"}
                        strokeWidth={1.2}
                        strokeDasharray="4 3"
                      />
                    )}
                  </>
                ) : (
                  <rect
                    x={-halfW}
                    y={-halfD}
                    width={item.dimensions.width}
                    height={item.dimensions.depth}
                    fill={itemConflict ? "#fecaca" : item.color}
                    fillOpacity={isSelected || itemConflict ? 0.88 : 0.72}
                    stroke={
                      itemConflict
                        ? "#dc2626"
                        : isSelected
                          ? "#2563eb"
                          : "#27272a"
                    }
                    strokeWidth={isSelected || itemConflict ? 2.5 : 1.2}
                    rx={2}
                  />
                )}

                <line
                  x1={-Math.min(halfW * 0.4, 16)}
                  y1={halfD - 3}
                  x2={Math.min(halfW * 0.4, 16)}
                  y2={halfD - 3}
                  stroke={
                    itemConflict
                      ? "#b91c1c"
                      : isSelected
                        ? "#1d4ed8"
                        : "#27272a"
                  }
                  strokeWidth={2}
                  strokeLinecap="round"
                />

                <text
                  x={0}
                  y={0}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="pointer-events-none fill-zinc-900 text-[10px] font-medium"
                >
                  {item.name}
                </text>

                {isSelected && (
                  <>
                    <text
                      x={0}
                      y={-halfD - 6}
                      textAnchor="middle"
                      className="pointer-events-none fill-blue-600 text-[10px] font-semibold"
                    >
                      {formatDimension(item.dimensions.width, room.displayUnit)}
                    </text>
                    <text
                      x={halfW + 8}
                      y={0}
                      textAnchor="start"
                      dominantBaseline="middle"
                      className="pointer-events-none fill-blue-600 text-[10px] font-semibold"
                    >
                      {formatDimension(item.dimensions.depth, room.displayUnit)}
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </g>

        <FloorPlanDimensions room={room} />
      </svg>

      {totalConflicts > 0 && (
        <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5 rounded-md border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive backdrop-blur-xs">
          <AlertTriangle className="size-3.5" />
          {totalConflicts} objeto(s) com colisão ou bloqueio de porta
        </div>
      )}

      <div className="absolute top-3 right-3 flex items-center gap-1 rounded-lg border border-border bg-background/90 p-1 shadow-xs backdrop-blur-xs">
        <Button
          size="icon-xs"
          variant="ghost"
          title="Afastar"
          onClick={() =>
            setZoom((z) =>
              clamp(Number((z * 0.85).toFixed(3)), MIN_ZOOM, MAX_ZOOM)
            )
          }
        >
          <Minus className="size-3.5" />
        </Button>
        <span className="min-w-11 text-center font-mono text-[11px] text-muted-foreground">
          {Math.round(zoom * 100)}%
        </span>
        <Button
          size="icon-xs"
          variant="ghost"
          title="Aproximar"
          onClick={() =>
            setZoom((z) =>
              clamp(Number((z * 1.15).toFixed(3)), MIN_ZOOM, MAX_ZOOM)
            )
          }
        >
          <Plus className="size-3.5" />
        </Button>
        <Button
          size="icon-xs"
          variant="ghost"
          title="Enquadrar cômodo"
          onClick={handleResetView}
        >
          <Maximize2 className="size-3.5" />
        </Button>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-3 rounded-md border border-border bg-background/90 px-2.5 py-1 text-xs text-muted-foreground shadow-xs backdrop-blur-xs">
        <span>
          Planta 2D • {formatDimension(room.width, room.displayUnit)} ×{" "}
          {formatDimension(room.length, room.displayUnit)}
        </span>
        {cursorWorld && (
          <span className="border-l border-border pl-3 font-mono text-[11px]">
            X: {formatDimension(cursorWorld.x, room.displayUnit)} • Z:{" "}
            {formatDimension(cursorWorld.z, room.displayUnit)}
          </span>
        )}
      </div>
    </div>
  );
}
