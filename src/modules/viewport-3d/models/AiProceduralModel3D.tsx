"use client";

import type { ProceduralPart } from "@/domain/types/planner";

interface AiProceduralModel3DProps {
  parts: ProceduralPart[];
  widthM: number;
  depthM: number;
  heightM: number;
}

export function AiProceduralModel3D({
  parts,
  widthM,
  depthM,
  heightM,
}: AiProceduralModel3DProps) {
  return (
    <group name="ai-procedural-model">
      {parts.map((part, idx) => {
        const px = part.position[0] * widthM;
        const py = part.position[1] * heightM;
        const pz = part.position[2] * depthM;

        const sx = Math.max(0.005, part.size[0] * widthM);
        const sy = Math.max(0.005, part.size[1] * heightM);
        const sz = Math.max(0.005, part.size[2] * depthM);

        const rotation: [number, number, number] = part.rotation ?? [0, 0, 0];
        const roughness = part.roughness ?? 0.65;
        const metalness = part.metalness ?? 0.08;

        if (part.shape === "cylinder") {
          const radius = Math.max(0.005, (sx + sz) / 4);
          return (
            <mesh
              key={idx}
              position={[px, py, pz]}
              rotation={rotation}
              castShadow
              receiveShadow
            >
              <cylinderGeometry args={[radius, radius, sy, 20]} />
              <meshStandardMaterial
                color={part.color}
                roughness={roughness}
                metalness={metalness}
              />
            </mesh>
          );
        }

        if (part.shape === "sphere") {
          return (
            <mesh
              key={idx}
              position={[px, py, pz]}
              rotation={rotation}
              scale={[sx / 2, sy / 2, sz / 2]}
              castShadow
              receiveShadow
            >
              <sphereGeometry args={[1, 20, 16]} />
              <meshStandardMaterial
                color={part.color}
                roughness={roughness}
                metalness={metalness}
              />
            </mesh>
          );
        }

        return (
          <mesh
            key={idx}
            position={[px, py, pz]}
            rotation={rotation}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[sx, sy, sz]} />
            <meshStandardMaterial
              color={part.color}
              roughness={roughness}
              metalness={metalness}
            />
          </mesh>
        );
      })}
    </group>
  );
}
