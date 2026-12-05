"use client";

import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

interface ExternalModel3DProps {
  url: string;
  widthM: number;
  depthM: number;
  heightM: number;
  fallbackColor: string;
}

interface LoadedAsset {
  scene: THREE.Group;
  size: THREE.Vector3;
  center: THREE.Vector3;
  minY: number;
}

function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      const materials = Array.isArray(obj.material)
        ? obj.material
        : [obj.material];
      for (const mat of materials) {
        if (mat && typeof mat.dispose === "function") {
          mat.dispose();
        }
      }
    }
  });
}

export function ExternalModel3D({
  url,
  widthM,
  depthM,
  heightM,
  fallbackColor,
}: ExternalModel3DProps) {
  const [asset, setAsset] = useState<LoadedAsset | null>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let loadedRoot: THREE.Group | null = null;
    const loader = new GLTFLoader();

    setHasError(false);
    setAsset(null);

    loader.load(
      url,
      (gltf) => {
        if (cancelled) {
          disposeObject3D(gltf.scene);
          return;
        }

        const root = gltf.scene;
        root.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });

        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        loadedRoot = root;
        setAsset({
          scene: root,
          size,
          center,
          minY: box.min.y,
        });
      },
      undefined,
      () => {
        if (!cancelled) {
          setHasError(true);
        }
      }
    );

    return () => {
      cancelled = true;
      if (loadedRoot) {
        disposeObject3D(loadedRoot);
      }
    };
  }, [url]);

  const transform = useMemo(() => {
    if (!asset) return null;

    const sx = asset.size.x > 1e-4 ? widthM / asset.size.x : 1;
    const sy = asset.size.y > 1e-4 ? heightM / asset.size.y : 1;
    const sz = asset.size.z > 1e-4 ? depthM / asset.size.z : 1;

    return {
      scale: [sx, sy, sz] as [number, number, number],
      position: [
        -asset.center.x * sx,
        -asset.minY * sy,
        -asset.center.z * sz,
      ] as [number, number, number],
    };
  }, [asset, widthM, depthM, heightM]);

  if (!asset || !transform) {
    return (
      <mesh position={[0, heightM / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[widthM, heightM, depthM]} />
        <meshStandardMaterial
          color={hasError ? "#ef4444" : fallbackColor}
          roughness={0.75}
          wireframe={!hasError}
          transparent
          opacity={hasError ? 0.45 : 0.6}
        />
      </mesh>
    );
  }

  return (
    <group position={transform.position} scale={transform.scale}>
      <primitive object={asset.scene} />
    </group>
  );
}
