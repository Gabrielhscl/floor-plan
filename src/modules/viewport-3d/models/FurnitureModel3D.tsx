"use client";

import type { ThreeEvent } from "@react-three/fiber";
import type { FurnitureItem } from "@/domain/types/planner";
import { cmToMeters, metersToCm } from "@/domain/geometry/units";
import { ParametricModel } from "./ParametricModels";
import { ExternalModel3D } from "./ExternalModel3D";
import { AiProceduralModel3D } from "./AiProceduralModel3D";

interface FurnitureModel3DProps {
  item: FurnitureItem;
  isSelected: boolean;
  hasConflict: boolean;
  onSelect: (id: string) => void;
  onStartDrag: (id: string, offsetX: number, offsetZ: number) => void;
}

export function FurnitureModel3D({
  item,
  isSelected,
  hasConflict,
  onSelect,
  onStartDrag,
}: FurnitureModel3DProps) {
  const widthM = cmToMeters(item.dimensions.width);
  const depthM = cmToMeters(item.dimensions.depth);
  const heightM = cmToMeters(item.dimensions.height);
  const posX = cmToMeters(item.position.x);
  const posY = cmToMeters(item.elevationY ?? 0);
  const posZ = cmToMeters(item.position.z);
  const rotYRad = -(item.rotationY * Math.PI) / 180;

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    onSelect(item.id);

    const hitX = metersToCm(e.point.x);
    const hitZ = metersToCm(e.point.z);
    onStartDrag(item.id, item.position.x - hitX, item.position.z - hitZ);
  };

  return (
    <group
      name={`furniture-${item.id}`}
      position={[posX, posY, posZ]}
      rotation={[0, rotYRad, 0]}
      onPointerDown={handlePointerDown}
    >
      {item.model.type === "parametric" ? (
        <ParametricModel
          modelId={item.model.modelId}
          widthM={widthM}
          depthM={depthM}
          heightM={heightM}
          color={item.color}
        />
      ) : item.model.type === "ai-procedural" ? (
        <AiProceduralModel3D
          parts={item.model.parts}
          widthM={widthM}
          depthM={depthM}
          heightM={heightM}
        />
      ) : (
        <ExternalModel3D
          url={
            item.model.type === "gltf" ? item.model.url : item.model.assetUrl
          }
          widthM={widthM}
          depthM={depthM}
          heightM={heightM}
          fallbackColor={item.color}
        />
      )}

      {(isSelected || hasConflict) && (
        <mesh position={[0, -posY + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[widthM + 0.08, depthM + 0.08]} />
          <meshBasicMaterial
            color={hasConflict ? "#ef4444" : "#2563eb"}
            transparent
            opacity={hasConflict ? 0.42 : 0.28}
          />
        </mesh>
      )}
    </group>
  );
}
