"use client";

import { useEffect, useRef, type ComponentRef } from "react";
import { useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { usePlannerStore } from "@/store/usePlannerStore";
import { cmToMeters } from "@/domain/geometry/units";

export function CameraRig() {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera } = useThree();

  const width = usePlannerStore((state) => state.project.room.width);
  const length = usePlannerStore((state) => state.project.room.length);
  const height = usePlannerStore((state) => state.project.room.height);
  const cameraPreset = usePlannerStore((state) => state.cameraPreset);
  const isDragging3D = usePlannerStore((state) => state.isDragging3D);

  const widthM = cmToMeters(width);
  const lengthM = cmToMeters(length);
  const heightM = cmToMeters(height);

  useEffect(() => {
    const centerX = widthM / 2;
    const centerZ = lengthM / 2;
    const maxSpan = Math.max(widthM, lengthM, 2.5);

    if (cameraPreset === "top") {
      camera.position.set(centerX, maxSpan * 1.9, centerZ + 0.01);
    } else if (cameraPreset === "isometric") {
      const dist = maxSpan * 1.35;
      camera.position.set(centerX + dist, dist * 1.05, centerZ + dist);
    } else {
      camera.position.set(
        centerX + widthM * 0.85,
        Math.max(heightM * 1.45, maxSpan * 0.95),
        centerZ + lengthM * 1.15
      );
    }

    if (controlsRef.current) {
      controlsRef.current.target.set(centerX, heightM * 0.2, centerZ);
      controlsRef.current.update();
    } else {
      camera.lookAt(centerX, heightM * 0.2, centerZ);
    }
  }, [camera, cameraPreset, widthM, lengthM, heightM]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!isDragging3D}
      enableDamping
      dampingFactor={0.08}
      minDistance={1.2}
      maxDistance={30}
      maxPolarAngle={Math.PI / 2 - 0.02}
    />
  );
}
