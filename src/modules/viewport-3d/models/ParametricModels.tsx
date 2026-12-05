"use client";

import type { ParametricModelId } from "@/domain/types/planner";

export interface ParametricModelProps {
  widthM: number;
  depthM: number;
  heightM: number;
  color: string;
}

function BedModel({ widthM, depthM, heightM, color }: ParametricModelProps) {
  const baseH = Math.min(heightM * 0.24, 0.26);
  const mattressH = Math.min(heightM * 0.24, 0.24);
  const headboardThick = Math.min(depthM * 0.05, 0.08);
  const pillowCount = widthM >= 1.25 ? 2 : 1;
  const pillowW = pillowCount === 2 ? widthM * 0.38 : widthM * 0.56;
  const pillowD = Math.min(depthM * 0.18, 0.36);
  const pillowH = 0.1;

  return (
    <group>
      <mesh position={[0, baseH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[widthM, baseH, depthM]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>

      <mesh
        position={[0, heightM / 2, -depthM / 2 + headboardThick / 2]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[widthM, heightM, headboardThick]} />
        <meshStandardMaterial color={color} roughness={0.65} />
      </mesh>

      <mesh
        position={[0, baseH + mattressH / 2, headboardThick * 0.4]}
        castShadow
        receiveShadow
      >
        <boxGeometry
          args={[widthM * 0.94, mattressH, depthM - headboardThick - 0.04]}
        />
        <meshStandardMaterial color="#f8fafc" roughness={0.9} />
      </mesh>

      <mesh
        position={[0, baseH + mattressH + 0.015, depthM * 0.18]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[widthM * 0.95, 0.03, depthM * 0.52]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.92} />
      </mesh>

      {pillowCount === 1 ? (
        <mesh
          position={[
            0,
            baseH + mattressH + pillowH / 2,
            -depthM / 2 + headboardThick + pillowD / 2 + 0.06,
          ]}
          castShadow
        >
          <boxGeometry args={[pillowW, pillowH, pillowD]} />
          <meshStandardMaterial color="#ffffff" roughness={0.95} />
        </mesh>
      ) : (
        [-1, 1].map((side) => (
          <mesh
            key={side}
            position={[
              side * (widthM * 0.22),
              baseH + mattressH + pillowH / 2,
              -depthM / 2 + headboardThick + pillowD / 2 + 0.06,
            ]}
            castShadow
          >
            <boxGeometry args={[pillowW, pillowH, pillowD]} />
            <meshStandardMaterial color="#ffffff" roughness={0.95} />
          </mesh>
        ))
      )}
    </group>
  );
}

function WardrobeModel({
  widthM,
  depthM,
  heightM,
  color,
}: ParametricModelProps) {
  const plinthH = 0.08;
  const bodyH = heightM - plinthH;
  const doorCount = widthM >= 1.8 ? 4 : widthM >= 1.2 ? 3 : 2;
  const gap = 0.008;
  const doorW = (widthM - gap * (doorCount + 1)) / doorCount;
  const doorThick = 0.02;

  return (
    <group>
      <mesh position={[0, plinthH / 2, -0.015]} castShadow receiveShadow>
        <boxGeometry args={[widthM - 0.02, plinthH, depthM - 0.03]} />
        <meshStandardMaterial color="#52525b" roughness={0.8} />
      </mesh>

      <mesh
        position={[0, plinthH + bodyH / 2, -doorThick / 2]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[widthM, bodyH, depthM - doorThick]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>

      {Array.from({ length: doorCount }).map((_, idx) => {
        const x = -widthM / 2 + gap + doorW / 2 + idx * (doorW + gap);
        const handleOffsetX = idx % 2 === 0 ? doorW * 0.35 : -doorW * 0.35;
        return (
          <group key={idx}>
            <mesh
              position={[x, plinthH + bodyH / 2, depthM / 2 - doorThick / 2]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[doorW, bodyH - 0.015, doorThick]} />
              <meshStandardMaterial color={color} roughness={0.55} />
            </mesh>
            <mesh
              position={[
                x + handleOffsetX,
                plinthH + bodyH * 0.48,
                depthM / 2 + 0.012,
              ]}
              castShadow
            >
              <boxGeometry args={[0.016, 0.22, 0.02]} />
              <meshStandardMaterial
                color="#3f3f46"
                metalness={0.5}
                roughness={0.35}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function DeskModel({ widthM, depthM, heightM, color }: ParametricModelProps) {
  const topThick = 0.035;
  const legThick = 0.04;
  const legH = heightM - topThick;
  const drawerUnitW = Math.min(widthM * 0.3, 0.4);
  const drawerUnitH = legH * 0.65;

  return (
    <group>
      <mesh position={[0, heightM - topThick / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[widthM, topThick, depthM]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>

      <mesh
        position={[-widthM / 2 + legThick / 2, legH / 2, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[legThick, legH, depthM - 0.04]} />
        <meshStandardMaterial color="#3f3f46" roughness={0.6} metalness={0.2} />
      </mesh>

      <mesh
        position={[widthM / 2 - legThick / 2, legH / 2, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[legThick, legH, depthM - 0.04]} />
        <meshStandardMaterial color="#3f3f46" roughness={0.6} metalness={0.2} />
      </mesh>

      <mesh
        position={[0, heightM - topThick - legH * 0.25, -depthM / 2 + 0.04]}
        castShadow
      >
        <boxGeometry args={[widthM - legThick * 2, legH * 0.45, 0.02]} />
        <meshStandardMaterial color={color} roughness={0.65} />
      </mesh>

      <mesh
        position={[
          widthM / 2 - legThick - drawerUnitW / 2 - 0.01,
          heightM - topThick - drawerUnitH / 2,
          0,
        ]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[drawerUnitW, drawerUnitH, depthM - 0.08]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
    </group>
  );
}

function ChairModel({ widthM, depthM, heightM, color }: ParametricModelProps) {
  const seatH = Math.min(heightM * 0.52, 0.46);
  const seatThick = 0.045;
  const legSize = 0.038;
  const legH = seatH - seatThick;
  const backH = heightM - seatH;
  const legOffsetX = widthM / 2 - legSize / 2 - 0.02;
  const legOffsetZ = depthM / 2 - legSize / 2 - 0.02;

  const legPositions: [number, number][] = [
    [-legOffsetX, -legOffsetZ],
    [legOffsetX, -legOffsetZ],
    [-legOffsetX, legOffsetZ],
    [legOffsetX, legOffsetZ],
  ];

  return (
    <group>
      {legPositions.map(([lx, lz], idx) => (
        <mesh key={idx} position={[lx, legH / 2, lz]} castShadow receiveShadow>
          <boxGeometry args={[legSize, legH, legSize]} />
          <meshStandardMaterial color="#3f3f46" roughness={0.6} />
        </mesh>
      ))}

      <mesh position={[0, seatH - seatThick / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[widthM, seatThick, depthM]} />
        <meshStandardMaterial color={color} roughness={0.75} />
      </mesh>

      <mesh
        position={[0, seatH + backH / 2, -depthM / 2 + 0.025]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[widthM, backH, 0.045]} />
        <meshStandardMaterial color={color} roughness={0.75} />
      </mesh>
    </group>
  );
}

function TableModel({ widthM, depthM, heightM, color }: ParametricModelProps) {
  const topThick = 0.04;
  const legSize = 0.055;
  const legH = heightM - topThick;
  const offsetX = widthM / 2 - legSize / 2 - 0.04;
  const offsetZ = depthM / 2 - legSize / 2 - 0.04;

  const legPositions: [number, number][] = [
    [-offsetX, -offsetZ],
    [offsetX, -offsetZ],
    [-offsetX, offsetZ],
    [offsetX, offsetZ],
  ];

  return (
    <group>
      <mesh position={[0, heightM - topThick / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[widthM, topThick, depthM]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>

      <mesh
        position={[0, heightM - topThick - 0.035, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[widthM - 0.12, 0.07, depthM - 0.12]} />
        <meshStandardMaterial color={color} roughness={0.65} />
      </mesh>

      {legPositions.map(([lx, lz], idx) => (
        <mesh key={idx} position={[lx, legH / 2, lz]} castShadow receiveShadow>
          <boxGeometry args={[legSize, legH, legSize]} />
          <meshStandardMaterial color={color} roughness={0.65} />
        </mesh>
      ))}
    </group>
  );
}

function DresserModel({ widthM, depthM, heightM, color }: ParametricModelProps) {
  const plinthH = 0.06;
  const topThick = 0.025;
  const bodyH = heightM - plinthH - topThick;
  const drawerCount = 4;
  const gap = 0.012;
  const drawerH = (bodyH - gap * (drawerCount + 1)) / drawerCount;

  return (
    <group>
      <mesh position={[0, plinthH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[widthM - 0.03, plinthH, depthM - 0.03]} />
        <meshStandardMaterial color="#52525b" roughness={0.8} />
      </mesh>

      <mesh
        position={[0, plinthH + bodyH / 2, -0.01]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[widthM - 0.01, bodyH, depthM - 0.02]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>

      <mesh position={[0, heightM - topThick / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[widthM, topThick, depthM]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>

      {Array.from({ length: drawerCount }).map((_, idx) => {
        const y = plinthH + gap + drawerH / 2 + idx * (drawerH + gap);
        return (
          <group key={idx}>
            <mesh position={[0, y, depthM / 2 - 0.01]} castShadow>
              <boxGeometry args={[widthM - 0.04, drawerH, 0.02]} />
              <meshStandardMaterial color={color} roughness={0.55} />
            </mesh>
            <mesh position={[0, y, depthM / 2 + 0.008]} castShadow>
              <boxGeometry
                args={[Math.min(widthM * 0.25, 0.16), 0.016, 0.018]}
              />
              <meshStandardMaterial
                color="#3f3f46"
                metalness={0.5}
                roughness={0.35}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function NightstandModel({
  widthM,
  depthM,
  heightM,
  color,
}: ParametricModelProps) {
  const legH = 0.08;
  const bodyH = heightM - legH;
  const drawerCount = 2;
  const gap = 0.012;
  const drawerH = (bodyH - gap * (drawerCount + 1)) / drawerCount;
  const legSize = 0.032;
  const ox = widthM / 2 - legSize / 2 - 0.02;
  const oz = depthM / 2 - legSize / 2 - 0.02;

  return (
    <group>
      {[
        [-ox, -oz],
        [ox, -oz],
        [-ox, oz],
        [ox, oz],
      ].map(([lx, lz], idx) => (
        <mesh key={idx} position={[lx, legH / 2, lz]} castShadow>
          <boxGeometry args={[legSize, legH, legSize]} />
          <meshStandardMaterial color="#3f3f46" roughness={0.65} />
        </mesh>
      ))}

      <mesh position={[0, legH + bodyH / 2, -0.01]} castShadow receiveShadow>
        <boxGeometry args={[widthM, bodyH, depthM - 0.02]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>

      {Array.from({ length: drawerCount }).map((_, idx) => {
        const y = legH + gap + drawerH / 2 + idx * (drawerH + gap);
        return (
          <group key={idx}>
            <mesh position={[0, y, depthM / 2 - 0.008]} castShadow>
              <boxGeometry args={[widthM - 0.03, drawerH, 0.018]} />
              <meshStandardMaterial color={color} roughness={0.55} />
            </mesh>
            <mesh position={[0, y, depthM / 2 + 0.008]} castShadow>
              <boxGeometry args={[0.08, 0.014, 0.016]} />
              <meshStandardMaterial
                color="#3f3f46"
                metalness={0.5}
                roughness={0.35}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function SofaModel({ widthM, depthM, heightM, color }: ParametricModelProps) {
  const legH = 0.08;
  const armW = Math.min(widthM * 0.1, 0.16);
  const backD = Math.min(depthM * 0.22, 0.2);
  const baseH = Math.min(heightM * 0.2, 0.16);
  const seatCushionH = Math.min(heightM * 0.22, 0.18);
  const armH = Math.min(heightM * 0.68, 0.62) - legH;
  const backH = heightM - legH;
  const innerW = Math.max(0.3, widthM - armW * 2);
  const seatD = Math.max(0.3, depthM - backD);
  const seatCount = widthM >= 1.8 ? 3 : 2;
  const gap = 0.015;
  const cushionW = (innerW - gap * (seatCount + 1)) / seatCount;
  const legOffsetX = widthM / 2 - 0.06;
  const legOffsetZ = depthM / 2 - 0.06;

  return (
    <group>
      {/* 4 pés */}
      {[
        [-legOffsetX, -legOffsetZ],
        [legOffsetX, -legOffsetZ],
        [-legOffsetX, legOffsetZ],
        [legOffsetX, legOffsetZ],
      ].map(([lx, lz], idx) => (
        <mesh key={idx} position={[lx, legH / 2, lz]} castShadow>
          <boxGeometry args={[0.045, legH, 0.045]} />
          <meshStandardMaterial color="#3f3f46" roughness={0.6} />
        </mesh>
      ))}

      {/* Base estrutural */}
      <mesh position={[0, legH + baseH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[widthM, baseH, depthM]} />
        <meshStandardMaterial color={color} roughness={0.85} />
      </mesh>

      {/* Braços esquerdo e direito */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[
            side * (widthM / 2 - armW / 2),
            legH + armH / 2,
            0,
          ]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[armW, armH, depthM]} />
          <meshStandardMaterial color={color} roughness={0.85} />
        </mesh>
      ))}

      {/* Encosto traseiro */}
      <mesh
        position={[0, legH + backH / 2, -depthM / 2 + backD / 2]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[innerW, backH, backD]} />
        <meshStandardMaterial color={color} roughness={0.88} />
      </mesh>

      {/* Almofadas de assento e encosto */}
      {Array.from({ length: seatCount }).map((_, idx) => {
        const x = -innerW / 2 + gap + cushionW / 2 + idx * (cushionW + gap);
        return (
          <group key={idx}>
            <mesh
              position={[
                x,
                legH + baseH + seatCushionH / 2,
                backD / 2,
              ]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[cushionW, seatCushionH, seatD - 0.02]} />
              <meshStandardMaterial color={color} roughness={0.92} />
            </mesh>
            <mesh
              position={[
                x,
                legH + baseH + seatCushionH + (backH - baseH - seatCushionH) * 0.45,
                -depthM / 2 + backD + 0.06,
              ]}
              castShadow
            >
              <boxGeometry
                args={[
                  cushionW * 0.94,
                  Math.max(0.2, (backH - baseH - seatCushionH) * 0.82),
                  0.12,
                ]}
              />
              <meshStandardMaterial color={color} roughness={0.94} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function ArmchairModel({
  widthM,
  depthM,
  heightM,
  color,
}: ParametricModelProps) {
  const legH = 0.14;
  const armW = Math.min(widthM * 0.14, 0.12);
  const backD = Math.min(depthM * 0.22, 0.18);
  const baseH = 0.14;
  const cushionH = 0.15;
  const armH = Math.min(heightM * 0.65, 0.56) - legH;
  const backH = heightM - legH;
  const innerW = Math.max(0.25, widthM - armW * 2);
  const seatD = Math.max(0.25, depthM - backD);
  const ox = widthM / 2 - 0.06;
  const oz = depthM / 2 - 0.06;

  return (
    <group>
      {[
        [-ox, -oz],
        [ox, -oz],
        [-ox, oz],
        [ox, oz],
      ].map(([lx, lz], idx) => (
        <mesh key={idx} position={[lx, legH / 2, lz]} castShadow>
          <boxGeometry args={[0.04, legH, 0.04]} />
          <meshStandardMaterial color="#52525b" roughness={0.6} />
        </mesh>
      ))}

      <mesh position={[0, legH + baseH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[widthM, baseH, depthM]} />
        <meshStandardMaterial color={color} roughness={0.85} />
      </mesh>

      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * (widthM / 2 - armW / 2), legH + armH / 2, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[armW, armH, depthM]} />
          <meshStandardMaterial color={color} roughness={0.85} />
        </mesh>
      ))}

      <mesh
        position={[0, legH + backH / 2, -depthM / 2 + backD / 2]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[innerW, backH, backD]} />
        <meshStandardMaterial color={color} roughness={0.88} />
      </mesh>

      <mesh
        position={[0, legH + baseH + cushionH / 2, backD / 2]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[innerW - 0.02, cushionH, seatD - 0.02]} />
        <meshStandardMaterial color={color} roughness={0.92} />
      </mesh>
    </group>
  );
}

function BookcaseModel({
  widthM,
  depthM,
  heightM,
  color,
}: ParametricModelProps) {
  const boardThick = 0.025;
  const backThick = 0.012;
  const shelfCount = 5;
  const innerW = Math.max(0.1, widthM - boardThick * 2);

  return (
    <group>
      {/* Laterais esquerda e direita */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * (widthM / 2 - boardThick / 2), heightM / 2, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[boardThick, heightM, depthM]} />
          <meshStandardMaterial color={color} roughness={0.62} />
        </mesh>
      ))}

      {/* Painel traseiro */}
      <mesh
        position={[0, heightM / 2, -depthM / 2 + backThick / 2]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[innerW, heightM, backThick]} />
        <meshStandardMaterial color={color} roughness={0.75} />
      </mesh>

      {/* Prateleiras internas + topo + base */}
      {Array.from({ length: shelfCount + 1 }).map((_, idx) => {
        const y =
          boardThick / 2 + (idx / shelfCount) * (heightM - boardThick);
        return (
          <mesh
            key={idx}
            position={[0, y, backThick / 2]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[innerW, boardThick, depthM - backThick]} />
            <meshStandardMaterial color={color} roughness={0.6} />
          </mesh>
        );
      })}
    </group>
  );
}

function ShelfModel({ widthM, depthM, heightM, color }: ParametricModelProps) {
  const postSize = 0.025;
  const boardThick = 0.022;
  const levels = 4;
  const ox = widthM / 2 - postSize / 2;
  const oz = depthM / 2 - postSize / 2;

  return (
    <group>
      {/* 4 colunas metálicas */}
      {[
        [-ox, -oz],
        [ox, -oz],
        [-ox, oz],
        [ox, oz],
      ].map(([px, pz], idx) => (
        <mesh key={idx} position={[px, heightM / 2, pz]} castShadow>
          <boxGeometry args={[postSize, heightM, postSize]} />
          <meshStandardMaterial
            color="#27272a"
            metalness={0.45}
            roughness={0.4}
          />
        </mesh>
      ))}

      {/* Prateleiras horizontais abertas */}
      {Array.from({ length: levels }).map((_, idx) => {
        const y = 0.1 + (idx / (levels - 1)) * (heightM - 0.14);
        return (
          <mesh key={idx} position={[0, y, 0]} castShadow receiveShadow>
            <boxGeometry args={[widthM - 0.01, boardThick, depthM - 0.01]} />
            <meshStandardMaterial color={color} roughness={0.58} />
          </mesh>
        );
      })}
    </group>
  );
}

function TvModel({ widthM, depthM, heightM, color }: ParametricModelProps) {
  const legH = 0.08;
  const rackH = Math.min(heightM * 0.4, 0.48);
  const rackBodyH = rackH - legH;
  const tvAreaH = Math.max(0.35, heightM - rackH);
  const standNeckH = Math.min(tvAreaH * 0.14, 0.1);
  const screenH = Math.max(0.28, tvAreaH - standNeckH - 0.02);
  const screenW = Math.min(widthM * 0.86, screenH * 1.78);
  const screenThick = 0.032;
  const ox = widthM / 2 - 0.06;
  const oz = depthM / 2 - 0.05;

  return (
    <group>
      {/* Pés do rack */}
      {[
        [-ox, -oz],
        [ox, -oz],
        [-ox, oz],
        [ox, oz],
      ].map(([lx, lz], idx) => (
        <mesh key={idx} position={[lx, legH / 2, lz]} castShadow>
          <boxGeometry args={[0.035, legH, 0.035]} />
          <meshStandardMaterial color="#27272a" roughness={0.55} />
        </mesh>
      ))}

      {/* Corpo do rack */}
      <mesh position={[0, legH + rackBodyH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[widthM, rackBodyH, depthM]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>

      {/* Nicho central frontal */}
      <mesh
        position={[0, legH + rackBodyH / 2, depthM / 2 - 0.01]}
        receiveShadow
      >
        <boxGeometry args={[widthM * 0.36, rackBodyH * 0.62, 0.025]} />
        <meshStandardMaterial color="#18181b" roughness={0.85} />
      </mesh>

      {/* Base e haste da TV */}
      <mesh position={[0, rackH + 0.01, -depthM * 0.08]} castShadow>
        <boxGeometry args={[screenW * 0.34, 0.02, Math.min(depthM * 0.5, 0.2)]} />
        <meshStandardMaterial color="#27272a" metalness={0.4} roughness={0.35} />
      </mesh>
      <mesh
        position={[0, rackH + 0.02 + standNeckH / 2, -depthM * 0.08]}
        castShadow
      >
        <boxGeometry args={[0.06, standNeckH, 0.04]} />
        <meshStandardMaterial color="#27272a" metalness={0.4} roughness={0.35} />
      </mesh>

      {/* Moldura da TV */}
      <mesh
        position={[
          0,
          rackH + 0.02 + standNeckH + screenH / 2,
          -depthM * 0.08,
        ]}
        castShadow
      >
        <boxGeometry args={[screenW, screenH, screenThick]} />
        <meshStandardMaterial color="#18181b" roughness={0.4} metalness={0.2} />
      </mesh>

      {/* Tela escura com leve reflexo */}
      <mesh
        position={[
          0,
          rackH + 0.02 + standNeckH + screenH / 2,
          -depthM * 0.08 + screenThick / 2 + 0.002,
        ]}
      >
        <planeGeometry args={[screenW - 0.035, screenH - 0.035]} />
        <meshStandardMaterial
          color="#09090b"
          roughness={0.18}
          metalness={0.35}
        />
      </mesh>
    </group>
  );
}

function BoxFallbackModel({
  widthM,
  depthM,
  heightM,
  color,
}: ParametricModelProps) {
  return (
    <mesh position={[0, heightM / 2, 0]} castShadow receiveShadow>
      <boxGeometry args={[widthM, heightM, depthM]} />
      <meshStandardMaterial color={color} roughness={0.7} />
    </mesh>
  );
}

export function ParametricModel({
  modelId,
  ...props
}: ParametricModelProps & { modelId: ParametricModelId }) {
  switch (modelId) {
    case "bed":
      return <BedModel {...props} />;
    case "wardrobe":
      return <WardrobeModel {...props} />;
    case "desk":
      return <DeskModel {...props} />;
    case "chair":
      return <ChairModel {...props} />;
    case "table":
      return <TableModel {...props} />;
    case "dresser":
      return <DresserModel {...props} />;
    case "nightstand":
      return <NightstandModel {...props} />;
    case "sofa":
      return <SofaModel {...props} />;
    case "armchair":
      return <ArmchairModel {...props} />;
    case "bookcase":
      return <BookcaseModel {...props} />;
    case "shelf":
      return <ShelfModel {...props} />;
    case "tv":
      return <TvModel {...props} />;
    default:
      return <BoxFallbackModel {...props} />;
  }
}
