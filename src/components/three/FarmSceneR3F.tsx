import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import {
  createCedarWoodPBR,
  createSoilFurrowPBR,
  createStoneFacadePBR,
} from '../../three/pbrMaps';
import { getTerrainHeight } from '../../three/terrain';

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

interface FarmSceneProps {
  smoothedProgressRef: React.MutableRefObject<number>;
}

const WorkerFigure: React.FC<{
  position: [number, number, number];
  rotationY: number;
  shirtColor: string;
  armRef: React.RefObject<THREE.Group | null>;
}> = ({ position, rotationY, shirtColor, armRef }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {[-0.11, 0.11].map((sx, idx) => (
      <mesh key={idx} position={[sx, 0.38, 0]} castShadow>
        <capsuleGeometry args={[0.08, 0.5, 4, 10]} />
        <meshStandardMaterial color="#1e3a5f" roughness={0.8} />
      </mesh>
    ))}
    <mesh position={[0, 1.05, 0]} castShadow>
      <capsuleGeometry args={[0.2, 0.45, 6, 12]} />
      <meshStandardMaterial color="#1e3a5f" roughness={0.8} />
    </mesh>
    <mesh position={[0, 1.54, 0]} castShadow>
      <sphereGeometry args={[0.17, 14, 14]} />
      <meshStandardMaterial color="#e2a988" roughness={0.72} />
    </mesh>
    <mesh position={[0, 1.66, 0]}>
      <cylinderGeometry args={[0.32, 0.34, 0.04, 16]} />
      <meshStandardMaterial color="#d6b47c" roughness={0.85} />
    </mesh>
    <mesh position={[0, 1.73, 0]}>
      <cylinderGeometry args={[0.16, 0.19, 0.14, 16]} />
      <meshStandardMaterial color="#d6b47c" roughness={0.85} />
    </mesh>
    <group ref={armRef} position={[0, 1.28, 0]}>
      {[-0.26, 0.26].map((sx, idx) => (
        <mesh key={idx} position={[sx, -0.15, 0.12]} rotation={[-0.6, 0, 0]} castShadow>
          <capsuleGeometry args={[0.06, 0.38, 4, 8]} />
          <meshStandardMaterial color={shirtColor} roughness={0.75} />
        </mesh>
      ))}
    </group>
  </group>
);

export const FarmSceneR3F: React.FC<FarmSceneProps> = ({ smoothedProgressRef }) => {
  const { scene } = useGLTF('/models/farm.glb');
  const { gl } = useThree();
  const maxAniso = Math.min(gl.capabilities.getMaxAnisotropy(), 8);

  const woodPBR = useMemo(() => createCedarWoodPBR(maxAniso), [maxAniso]);
  const plasterPBR = useMemo(() => createStoneFacadePBR(maxAniso), [maxAniso]);
  const soilPBR = useMemo(() => createSoilFurrowPBR(maxAniso), [maxAniso]);

  const farmClone = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat?.name === 'FarmTimber') {
          mat.map = woodPBR.map;
          mat.normalMap = woodPBR.normalMap;
          mat.roughnessMap = woodPBR.roughnessMap;
          mat.needsUpdate = true;
        } else if (mat?.name === 'BarnPlaster') {
          mat.normalMap = plasterPBR.normalMap;
          mat.roughnessMap = plasterPBR.roughnessMap;
          mat.needsUpdate = true;
        }
      }
    });
    return c;
  }, [scene, woodPBR, plasterPBR]);

  const windmillRef = useRef<THREE.Group | null>(null);
  const worker1Arm = useRef<THREE.Group | null>(null);
  const worker2Arm = useRef<THREE.Group | null>(null);
  const crate0Ref = useRef<THREE.Group | null>(null);
  const crate1Ref = useRef<THREE.Group | null>(null);
  const crate2Ref = useRef<THREE.Group | null>(null);

  // Swaying Golden Wheat Stalks & Detailed Crop Beds
  const wheatRef = useRef<THREE.InstancedMesh | null>(null);
  const cabbageRef = useRef<THREE.InstancedMesh | null>(null);
  const tomatoFruitRef = useRef<THREE.InstancedMesh | null>(null);
  const windTime = useMemo(() => ({ value: 0 }), []);

  const wheatMat = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: '#dfb248',
      roughness: 0.78,
      metalness: 0.02,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = windTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float hF = clamp((position.y + 0.55) / 1.1, 0.0, 1.0);
           transformed.x += sin(uTime * 2.1 + instanceMatrix[3][0] * 0.35 + instanceMatrix[3][2] * 0.2) * 0.14 * hF * hF;`
        );
    };
    return mat;
  }, [windTime]);

  const cropPlots = useMemo(
    () => [
      { x: -102, z: 18, w: 14, d: 9, type: 'cabbage' as const },
      { x: -102, z: -18, w: 15, d: 9, type: 'tomato' as const },
      { x: -124, z: 22, w: 16, d: 11, type: 'wheat' as const },
      { x: -84, z: 26, w: 12, d: 8, type: 'cabbage' as const },
    ],
    []
  );

  const tomatoBushes = useMemo(() => {
    const items: Array<{ x: number; y: number; z: number }> = [];
    const plot = cropPlots[1];
    const by = getTerrainHeight(plot.x, plot.z) + 0.24;
    for (let px = -plot.w / 2 + 1.2; px <= plot.w / 2 - 1.2; px += 1.75) {
      for (let pz = -plot.d / 2 + 1.1; pz <= plot.d / 2 - 1.1; pz += 1.65) {
        items.push({ x: plot.x + px, y: by, z: plot.z + pz });
      }
    }
    return items;
  }, [cropPlots]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    let cabIdx = 0;
    let tomIdx = 0;
    let whIdx = 0;

    for (const plot of cropPlots) {
      const by = getTerrainHeight(plot.x, plot.z) + 0.24;
      if (plot.type === 'cabbage' && cabbageRef.current) {
        for (let px = -plot.w / 2 + 1.0; px <= plot.w / 2 - 1.0; px += 1.5) {
          for (let pz = -plot.d / 2 + 1.0; pz <= plot.d / 2 - 1.0; pz += 1.45) {
            if (cabIdx >= 110) break;
            dummy.position.set(plot.x + px, by + 0.2, plot.z + pz);
            dummy.scale.set(1.1, 0.72, 1.1);
            dummy.rotation.y = (cabIdx * 0.7) % Math.PI;
            dummy.updateMatrix();
            cabbageRef.current.setMatrixAt(cabIdx++, dummy.matrix);
          }
        }
      } else if (plot.type === 'wheat' && wheatRef.current) {
        for (let px = -plot.w / 2 + 0.6; px <= plot.w / 2 - 0.6; px += 0.85) {
          for (let pz = -plot.d / 2 + 0.6; pz <= plot.d / 2 - 0.6; pz += 0.85) {
            if (whIdx >= 260) break;
            dummy.position.set(plot.x + px, by + 0.55, plot.z + pz);
            dummy.scale.set(1, 0.9 + ((whIdx * 13) % 5) * 0.08, 1);
            dummy.rotation.y = whIdx * 0.5;
            dummy.updateMatrix();
            wheatRef.current.setMatrixAt(whIdx++, dummy.matrix);
          }
        }
      }
    }

    if (tomatoFruitRef.current) {
      for (const tb of tomatoBushes) {
        if (tomIdx >= 96) break;
        dummy.position.set(tb.x + 0.22, tb.y + 0.58, tb.z + 0.14);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        tomatoFruitRef.current.setMatrixAt(tomIdx++, dummy.matrix);
      }
    }

    if (cabbageRef.current) {
      cabbageRef.current.count = cabIdx;
      cabbageRef.current.instanceMatrix.needsUpdate = true;
      cabbageRef.current.computeBoundingSphere();
    }
    if (wheatRef.current) {
      wheatRef.current.count = whIdx;
      wheatRef.current.instanceMatrix.needsUpdate = true;
      wheatRef.current.computeBoundingSphere();
    }
    if (tomatoFruitRef.current) {
      tomatoFruitRef.current.count = tomIdx;
      tomatoFruitRef.current.instanceMatrix.needsUpdate = true;
      tomatoFruitRef.current.computeBoundingSphere();
    }
  }, [cropPlots, tomatoBushes]);

  useFrame((state, dt) => {
    windTime.value += dt;
    if (windmillRef.current) {
      windmillRef.current.rotation.z -= dt * 0.9;
    }

    const p = smoothedProgressRef.current;
    const activeLoad = p > 0.14 && p < 0.22;
    if (worker1Arm.current) {
      worker1Arm.current.rotation.x = activeLoad ? -0.45 + Math.sin(state.clock.elapsedTime * 5) * 0.35 : 0;
    }
    if (worker2Arm.current) {
      worker2Arm.current.rotation.x = activeLoad ? -0.45 + Math.sin(state.clock.elapsedTime * 5 + 1.2) * 0.35 : 0;
    }

    const refs = [crate0Ref.current, crate1Ref.current, crate2Ref.current];
    for (let i = 0; i < 3; i++) {
      const crate = refs[i];
      if (!crate) continue;
      const startP = 0.155 + i * 0.015;
      const tCrate = smoothstep(startP, startP + 0.02, p);
      crate.position.set(
        lerp(-95.3, -92.1, tCrate),
        lerp(0.48, 0.95, tCrate) + Math.sin(tCrate * Math.PI) * 0.65,
        lerp(2.8 + i * 1.1, 2.1, tCrate)
      );
      crate.visible = tCrate < 0.98;
    }
  });

  useEffect(() => {
    useGLTF.preload('/models/farm.glb');
  }, []);

  const orchardTrees = useMemo(
    () => [
      { x: -124, z: 2, fColor: '#e53e3e' },
      { x: -128, z: -5, fColor: '#dd6b20' },
      { x: -120, z: -19, fColor: '#e53e3e' },
      { x: -108, z: -26, fColor: '#dd6b20' },
      { x: -95, z: -24, fColor: '#e53e3e' },
      { x: -86, z: 17, fColor: '#dd6b20' },
    ],
    []
  );

  return (
    <group>
      {/* Farm GLB Architecture (Barn, Silo, Greenhouse, Loading Deck) */}
      <primitive object={farmClone} />

      {/* Rotating Windmill Tower */}
      <group position={[-124, getTerrainHeight(-124, -14), -14]}>
        <mesh position={[0, 5.25, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.72, 10.5, 10]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.65} />
        </mesh>
        <mesh position={[0, 10.6, 0]}>
          <boxGeometry args={[0.75, 0.75, 1.2]} />
          <meshStandardMaterial color="#285e47" roughness={0.5} />
        </mesh>
        <group ref={windmillRef} position={[0, 10.6, 0.7]}>
          {[0, 1, 2, 3].map((i) => (
            <group key={i} rotation={[0, 0, (i * Math.PI) / 2]}>
              <mesh position={[0, 1.7, 0]} castShadow>
                <boxGeometry args={[0.32, 3.2, 0.06]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.6} />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* Furrowed Soil Beds with Normal + Roughness PBR Maps */}
      {cropPlots.map((plot, idx) => (
        <mesh
          key={idx}
          position={[plot.x, getTerrainHeight(plot.x, plot.z) + 0.1, plot.z]}
          receiveShadow
        >
          <boxGeometry args={[plot.w, 0.24, plot.d]} />
          <meshStandardMaterial
            map={soilPBR.map}
            normalMap={soilPBR.normalMap}
            normalScale={new THREE.Vector2(1.4, 1.4)}
            roughnessMap={soilPBR.roughnessMap}
            roughness={0.92}
          />
        </mesh>
      ))}

      {/* Instanced Cabbages, Tomatoes & Swaying Golden Wheat */}
      <instancedMesh ref={cabbageRef} args={[undefined, undefined, 110]} castShadow>
        <dodecahedronGeometry args={[0.36, 1]} />
        <meshStandardMaterial color="#48a868" roughness={0.72} />
      </instancedMesh>
      <instancedMesh ref={wheatRef} args={[undefined, wheatMat, 260]} castShadow>
        <coneGeometry args={[0.14, 1.1, 6]} />
      </instancedMesh>
      <instancedMesh ref={tomatoFruitRef} args={[undefined, undefined, 96]}>
        <sphereGeometry args={[0.11, 8, 8]} />
        <meshStandardMaterial color="#e53e3e" roughness={0.42} />
      </instancedMesh>
      {tomatoBushes.map((tb, idx) => (
        <group key={idx} position={[tb.x, tb.y, tb.z]}>
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.04, 0.05, 1.05, 6]} />
            <meshStandardMaterial color="#7c512d" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.48, 0]} castShadow>
            <dodecahedronGeometry args={[0.34, 1]} />
            <meshStandardMaterial color="#2f7a4d" roughness={0.8} />
          </mesh>
        </group>
      ))}

      {/* Fruit Orchard Multi-Cluster Trees */}
      {orchardTrees.map((ot, idx) => (
        <group key={idx} position={[ot.x, getTerrainHeight(ot.x, ot.z), ot.z]}>
          <mesh position={[0, 0.95, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.28, 1.9, 10]} />
            <meshStandardMaterial color="#5c3d24" roughness={0.9} />
          </mesh>
          <mesh position={[0, 2.7, 0]} castShadow>
            <dodecahedronGeometry args={[1.35, 2]} />
            <meshStandardMaterial color="#2c6b42" roughness={0.8} />
          </mesh>
          <mesh position={[0.7, 2.35, 0.4]} castShadow>
            <dodecahedronGeometry args={[0.95, 2]} />
            <meshStandardMaterial color="#367a4d" roughness={0.8} />
          </mesh>
          {[0, 1, 2, 3, 4].map((f) => {
            const ang = (f / 5) * Math.PI * 2;
            return (
              <mesh
                key={f}
                position={[Math.cos(ang) * 1.15, 2.35 + (f % 2) * 0.4, Math.sin(ang) * 1.15]}
              >
                <sphereGeometry args={[0.13, 10, 10]} />
                <meshStandardMaterial color={ot.fColor} roughness={0.45} />
              </mesh>
            );
          })}
        </group>
      ))}

      {/* Farm Loading Deck Crates & Workers */}
      <WorkerFigure
        position={[-95.6, 0.48, 1.4]}
        rotationY={Math.PI / 2}
        shirtColor="#38a169"
        armRef={worker1Arm}
      />
      <WorkerFigure
        position={[-95.4, 0.48, 5.4]}
        rotationY={Math.PI * 0.65}
        shirtColor="#f6e05e"
        armRef={worker2Arm}
      />

      {[
        { ref: crate0Ref, color: '#e53e3e', z: 2.8 },
        { ref: crate1Ref, color: '#dd6b20', z: 3.9 },
        { ref: crate2Ref, color: '#38a169', z: 5.0 },
      ].map((c, idx) => (
        <group key={idx} ref={c.ref} position={[-95.3, 0.48, c.z]}>
          <mesh position={[0, 0.26, 0]} castShadow>
            <boxGeometry args={[0.85, 0.52, 0.65]} />
            <meshStandardMaterial
              map={woodPBR.map}
              normalMap={woodPBR.normalMap}
              roughness={0.82}
            />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((fi) => (
            <mesh
              key={fi}
              position={[-0.22 + (fi % 3) * 0.22, 0.54, fi < 3 ? -0.13 : 0.13]}
            >
              <sphereGeometry args={[0.11, 10, 10]} />
              <meshStandardMaterial color={c.color} roughness={0.5} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Timber Split-Rail Fence */}
      {[-12, -8.8, -5.6, -2.4, 0.8, 4, 7.2, 10.4].map((fz, i) => (
        <mesh key={i} position={[-100, 0.55, fz]} castShadow>
          <boxGeometry args={[0.14, 1.1, 0.14]} />
          <meshStandardMaterial map={woodPBR.map} roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[-100, 0.85, -0.8]}>
        <boxGeometry args={[0.08, 0.1, 24]} />
        <meshStandardMaterial map={woodPBR.map} roughness={0.85} />
      </mesh>
    </group>
  );
};
