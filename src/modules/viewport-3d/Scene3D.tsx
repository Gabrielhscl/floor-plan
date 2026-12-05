"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, Grid } from "@react-three/drei";
import { Compass, Eye, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlannerStore } from "@/store/usePlannerStore";
import {
  cmToMeters,
  formatDimension,
  metersToCm,
} from "@/domain/geometry/units";
import {
  analyzeFurnitureConflicts,
  hasAnyConflict,
} from "@/domain/geometry/collision";
import type { CameraPreset } from "@/domain/types/planner";
import { RoomMesh } from "./RoomMesh";
import { CameraRig } from "./CameraRig";
import { FurnitureModel3D } from "./models/FurnitureModel3D";

const CAMERA_PRESETS: {
  id: CameraPreset;
  label: string;
  icon: typeof Eye;
}[] = [
  { id: "perspective", label: "Perspectiva", icon: Eye },
  { id: "isometric", label: "Isométrica", icon: Compass },
  { id: "top", label: "Topo", icon: Square },
];

interface DragState3D {
  id: string;
  offsetX: number;
  offsetZ: number;
}

export default function Scene3D() {
  const room = usePlannerStore((state) => state.project.room);
  const furniture = usePlannerStore((state) => state.project.furniture);
  const openings = usePlannerStore((state) => state.project.openings);
  const selectedObjectId = usePlannerStore((state) => state.selectedObjectId);
  const showGrid = usePlannerStore((state) => state.showGrid);
  const cameraPreset = usePlannerStore((state) => state.cameraPreset);

  const setCameraPreset = usePlannerStore((state) => state.setCameraPreset);
  const selectObject = usePlannerStore((state) => state.selectObject);
  const moveFurniture = usePlannerStore((state) => state.moveFurniture);
  const setDragging3D = usePlannerStore((state) => state.setDragging3D);
  const pushHistorySnapshot = usePlannerStore(
    (state) => state.pushHistorySnapshot
  );

  const [dragState, setDragState] = useState<DragState3D | null>(null);

  const conflicts = useMemo(
    () => analyzeFurnitureConflicts(furniture, openings, room),
    [furniture, openings, room]
  );

  const endDrag = useCallback(() => {
    setDragState(null);
    setDragging3D(false);
  }, [setDragging3D]);

  useEffect(() => {
    if (!dragState) return;
    const handleWindowPointerUp = () => endDrag();
    window.addEventListener("pointerup", handleWindowPointerUp);
    return () => window.removeEventListener("pointerup", handleWindowPointerUp);
  }, [dragState, endDrag]);

  const handleStartDrag = useCallback(
    (id: string, offsetX: number, offsetZ: number) => {
      pushHistorySnapshot();
      setDragState({ id, offsetX, offsetZ });
      setDragging3D(true);
    },
    [pushHistorySnapshot, setDragging3D]
  );

  const handleDragPlaneMove = (e: ThreeEvent<PointerEvent>) => {
    if (!dragState) return;
    e.stopPropagation();
    const nextX = metersToCm(e.point.x) + dragState.offsetX;
    const nextZ = metersToCm(e.point.z) + dragState.offsetZ;
    moveFurniture(dragState.id, nextX, nextZ);
  };

  const widthM = cmToMeters(room.width);
  const lengthM = cmToMeters(room.length);
  const heightM = cmToMeters(room.height);
  const shadowExtent = Math.max(widthM, lengthM) * 1.2 + 2;

  return (
    <div
      data-scene3d-container="true"
      className="relative h-full w-full bg-zinc-100 dark:bg-zinc-950"
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ preserveDrawingBuffer: true }}
        onPointerMissed={() => {
          if (!dragState) selectObject(null);
        }}
        camera={{
          position: [widthM * 1.35, Math.max(heightM * 1.45, 4), lengthM * 1.65],
          fov: 45,
          near: 0.1,
          far: 120,
        }}
      >
        <color attach="background" args={["#f4f4f5"]} />

        <hemisphereLight args={["#ffffff", "#d4d4d8", 0.65]} />
        <directionalLight
          position={[widthM * 0.8 + 4, heightM + 6, lengthM * 0.6 + 4]}
          intensity={1.15}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-bias={-0.0004}
          shadow-camera-near={0.5}
          shadow-camera-far={40}
          shadow-camera-left={-shadowExtent}
          shadow-camera-right={shadowExtent}
          shadow-camera-top={shadowExtent}
          shadow-camera-bottom={-shadowExtent}
        />
        <directionalLight
          position={[-4, heightM + 3, -3]}
          intensity={0.35}
        />

        <RoomMesh />

        {dragState && (
          <mesh
            position={[widthM / 2, 0.001, lengthM / 2]}
            rotation={[-Math.PI / 2, 0, 0]}
            onPointerMove={handleDragPlaneMove}
            onPointerUp={(e) => {
              e.stopPropagation();
              endDrag();
            }}
          >
            <planeGeometry args={[80, 80]} />
            <meshBasicMaterial visible={false} />
          </mesh>
        )}

        <group name="scene-furniture">
          {furniture.map((item) => (
            <FurnitureModel3D
              key={item.id}
              item={item}
              isSelected={item.id === selectedObjectId}
              hasConflict={hasAnyConflict(conflicts[item.id])}
              onSelect={selectObject}
              onStartDrag={handleStartDrag}
            />
          ))}
        </group>

        <ContactShadows
          position={[widthM / 2, 0.002, lengthM / 2]}
          opacity={0.28}
          scale={Math.max(widthM, lengthM) * 1.6}
          blur={1.8}
          far={heightM + 1}
        />

        {showGrid && (
          <Grid
            position={[widthM / 2, -0.002, lengthM / 2]}
            args={[24, 24]}
            cellSize={0.5}
            cellThickness={0.5}
            cellColor="#d4d4d8"
            sectionSize={1}
            sectionThickness={1}
            sectionColor="#a1a1aa"
            fadeDistance={28}
            infiniteGrid
          />
        )}

        <CameraRig />
      </Canvas>

      <div className="absolute top-3 right-3 flex items-center gap-1 rounded-lg border border-border bg-background/90 p-1 shadow-xs backdrop-blur-xs">
        {CAMERA_PRESETS.map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            size="xs"
            variant={cameraPreset === id ? "default" : "ghost"}
            onClick={() => setCameraPreset(id)}
            className="gap-1.5"
          >
            <Icon className="size-3" />
            {label}
          </Button>
        ))}
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 rounded-md border border-border bg-background/90 px-2.5 py-1 text-xs text-muted-foreground shadow-xs backdrop-blur-xs">
        Ambiente 3D • {formatDimension(room.width, room.displayUnit)} ×{" "}
        {formatDimension(room.length, room.displayUnit)} ×{" "}
        {formatDimension(room.height, room.displayUnit)}
      </div>
    </div>
  );
}
