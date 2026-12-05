"use client";

import { useEffect, useMemo } from "react";
import { usePlannerStore } from "@/store/usePlannerStore";
import { cmToMeters } from "@/domain/geometry/units";
import {
  FLOOR_MATERIAL_SPECS,
  computeFloorSpec,
  computeOpening3DSpecs,
  computeWallSpecs,
} from "@/domain/geometry/room";
import {
  createFloorTextureSet,
  createWallTextureSet,
} from "./textures/proceduralTextures";

const HIDDEN_WALL_HEIGHT_CM = 12;

export function RoomMesh() {
  const room = usePlannerStore((state) => state.project.room);
  const openings = usePlannerStore((state) => state.project.openings);
  const showWalls = usePlannerStore((state) => state.showWalls);

  const floorSpec = useMemo(() => computeFloorSpec(room), [room]);
  const wallSpecs = useMemo(
    () =>
      computeWallSpecs(
        room,
        openings,
        showWalls ? undefined : HIDDEN_WALL_HEIGHT_CM
      ),
    [room, openings, showWalls]
  );
  const openingSpecs = useMemo(
    () => computeOpening3DSpecs(room, openings),
    [room, openings]
  );

  const widthM = cmToMeters(room.width);
  const lengthM = cmToMeters(room.length);

  const floorTextures = useMemo(
    () =>
      createFloorTextureSet(room.floorType, room.floorColor, widthM, lengthM),
    [room.floorType, room.floorColor, widthM, lengthM]
  );

  const wallTextures = useMemo(
    () => createWallTextureSet(room.wallColor),
    [room.wallColor]
  );

  useEffect(() => {
    return () => {
      floorTextures?.map.dispose();
      floorTextures?.bumpMap.dispose();
    };
  }, [floorTextures]);

  useEffect(() => {
    return () => {
      wallTextures?.map.dispose();
      wallTextures?.bumpMap.dispose();
    };
  }, [wallTextures]);

  const floorMaterial = FLOOR_MATERIAL_SPECS[room.floorType];

  return (
    <group name="room-structure">
      {/* Piso principal com textura procedural em escala real */}
      <mesh position={floorSpec.position} receiveShadow>
        <boxGeometry args={floorSpec.size} />
        <meshStandardMaterial
          color="#ffffff"
          map={floorTextures?.map ?? null}
          bumpMap={floorTextures?.bumpMap ?? null}
          bumpScale={floorTextures?.bumpScale ?? 0}
          roughness={floorMaterial.roughness}
          metalness={floorMaterial.metalness}
        />
      </mesh>

      {/* Paredes segmentadas com aberturas reais e textura de pintura/reboco */}
      {wallSpecs.map((wall) => (
        <mesh
          key={wall.id}
          name={wall.id}
          position={wall.position}
          castShadow={showWalls}
          receiveShadow
        >
          <boxGeometry args={wall.size} />
          <meshStandardMaterial
            color="#ffffff"
            map={wallTextures?.map ?? null}
            bumpMap={wallTextures?.bumpMap ?? null}
            bumpScale={wallTextures?.bumpScale ?? 0}
            roughness={0.86}
            metalness={0.02}
            transparent={!showWalls}
            opacity={showWalls ? 1 : 0.45}
          />
        </mesh>
      ))}

      {/* Molduras, folhas de portas e vidros de janelas em 3D */}
      {showWalls &&
        openingSpecs.map((op) => {
          const frameThick = 0.04;
          const depth = op.thicknessM + 0.02;

          if (op.type === "door") {
            const leafW = Math.max(0.2, op.widthM - frameThick * 2);
            const leafH = Math.max(0.4, op.heightM - frameThick);
            const hingeX =
              op.hingeSide === "right"
                ? op.widthM / 2 - frameThick
                : -op.widthM / 2 + frameThick;
            const swingAngle =
              (op.swingDirection === "inward" ? 1 : -1) *
              (op.hingeSide === "right" ? -1 : 1) *
              (Math.PI / 6);

            return (
              <group
                key={op.id}
                position={op.position}
                rotation={[0, op.rotationY, 0]}
              >
                <mesh
                  position={[-op.widthM / 2 + frameThick / 2, 0, 0]}
                  castShadow
                >
                  <boxGeometry args={[frameThick, op.heightM, depth]} />
                  <meshStandardMaterial color="#785134" roughness={0.65} />
                </mesh>
                <mesh
                  position={[op.widthM / 2 - frameThick / 2, 0, 0]}
                  castShadow
                >
                  <boxGeometry args={[frameThick, op.heightM, depth]} />
                  <meshStandardMaterial color="#785134" roughness={0.65} />
                </mesh>
                <mesh
                  position={[0, op.heightM / 2 - frameThick / 2, 0]}
                  castShadow
                >
                  <boxGeometry args={[op.widthM, frameThick, depth]} />
                  <meshStandardMaterial color="#785134" roughness={0.65} />
                </mesh>

                <group
                  position={[hingeX, -frameThick / 2, 0]}
                  rotation={[0, swingAngle, 0]}
                >
                  <mesh
                    position={[
                      op.hingeSide === "right" ? -leafW / 2 : leafW / 2,
                      0,
                      0,
                    ]}
                    castShadow
                    receiveShadow
                  >
                    <boxGeometry args={[leafW, leafH, 0.04]} />
                    <meshStandardMaterial color="#a47148" roughness={0.6} />
                  </mesh>
                </group>
              </group>
            );
          }

          return (
            <group
              key={op.id}
              position={op.position}
              rotation={[0, op.rotationY, 0]}
            >
              <mesh position={[0, op.heightM / 2 - frameThick / 2, 0]}>
                <boxGeometry args={[op.widthM, frameThick, depth]} />
                <meshStandardMaterial color="#e4e4e7" roughness={0.5} />
              </mesh>
              <mesh position={[0, -op.heightM / 2 + frameThick / 2, 0]}>
                <boxGeometry args={[op.widthM, frameThick, depth]} />
                <meshStandardMaterial color="#e4e4e7" roughness={0.5} />
              </mesh>
              <mesh position={[-op.widthM / 2 + frameThick / 2, 0, 0]}>
                <boxGeometry args={[frameThick, op.heightM, depth]} />
                <meshStandardMaterial color="#e4e4e7" roughness={0.5} />
              </mesh>
              <mesh position={[op.widthM / 2 - frameThick / 2, 0, 0]}>
                <boxGeometry args={[frameThick, op.heightM, depth]} />
                <meshStandardMaterial color="#e4e4e7" roughness={0.5} />
              </mesh>
              <mesh>
                <boxGeometry
                  args={[
                    Math.max(0.1, op.widthM - frameThick * 2),
                    Math.max(0.1, op.heightM - frameThick * 2),
                    0.015,
                  ]}
                />
                <meshStandardMaterial
                  color="#bae6fd"
                  transparent
                  opacity={0.45}
                  roughness={0.15}
                  metalness={0.1}
                />
              </mesh>
            </group>
          );
        })}
    </group>
  );
}
