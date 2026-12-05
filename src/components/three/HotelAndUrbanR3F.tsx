import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { createCedarWoodPBR, createStoneFacadePBR } from '../../three/pbrMaps';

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

interface HotelAndUrbanProps {
  smoothedProgressRef: React.MutableRefObject<number>;
}

const StaffPerson: React.FC<{
  position: [number, number, number];
  rotationY: number;
  suit: string;
  apron: string;
  armRef: React.RefObject<THREE.Group | null>;
}> = ({ position, rotationY, suit, apron, armRef }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {[-0.1, 0.1].map((sx, i) => (
      <mesh key={i} position={[sx, 0.38, 0]} castShadow>
        <capsuleGeometry args={[0.075, 0.46, 4, 8]} />
        <meshStandardMaterial color={suit} roughness={0.7} />
      </mesh>
    ))}
    <mesh position={[0, 1.04, 0]} castShadow>
      <capsuleGeometry args={[0.18, 0.44, 6, 12]} />
      <meshStandardMaterial color={suit} roughness={0.68} />
    </mesh>
    <mesh position={[0, 0.96, 0.08]}>
      <boxGeometry args={[0.32, 0.52, 0.24]} />
      <meshStandardMaterial color={apron} roughness={0.72} />
    </mesh>
    <mesh position={[0, 1.52, 0]} castShadow>
      <sphereGeometry args={[0.16, 14, 14]} />
      <meshStandardMaterial color="#e2a988" roughness={0.72} />
    </mesh>
    <group ref={armRef} position={[0, 1.26, 0]}>
      {[-0.24, 0.24].map((sx, i) => (
        <mesh key={i} position={[sx, -0.14, 0.12]} rotation={[-0.55, 0, 0]}>
          <capsuleGeometry args={[0.055, 0.36, 4, 8]} />
          <meshStandardMaterial color={suit} roughness={0.68} />
        </mesh>
      ))}
    </group>
  </group>
);

export const HotelAndUrbanR3F: React.FC<HotelAndUrbanProps> = ({ smoothedProgressRef }) => {
  const { scene: hotelScene } = useGLTF('/models/hotel.glb');
  const { scene: townhouseScene } = useGLTF('/models/townhouse.glb');
  const { gl } = useThree();
  const maxAniso = Math.min(gl.capabilities.getMaxAnisotropy(), 8);

  const stonePBR = useMemo(() => createStoneFacadePBR(maxAniso), [maxAniso]);
  const woodPBR = useMemo(() => createCedarWoodPBR(maxAniso), [maxAniso]);

  const hotelClone = useMemo(() => {
    const c = hotelScene.clone(true);
    c.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat?.name === 'HotelLimestone') {
          mat.map = stonePBR.map;
          mat.normalMap = stonePBR.normalMap;
          mat.roughnessMap = stonePBR.roughnessMap;
          mat.needsUpdate = true;
        } else if (mat?.name === 'HotelCedarWood') {
          mat.map = woodPBR.map;
          mat.normalMap = woodPBR.normalMap;
          mat.roughnessMap = woodPBR.roughnessMap;
          mat.needsUpdate = true;
        }
      }
    });
    return c;
  }, [hotelScene, stonePBR, woodPBR]);

  const townhouseClone = useMemo(() => {
    const c = townhouseScene.clone(true);
    c.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat?.name === 'TownhouseStone') {
          mat.normalMap = stonePBR.normalMap;
          mat.roughnessMap = stonePBR.roughnessMap;
          mat.needsUpdate = true;
        }
      }
    });
    return c;
  }, [townhouseScene, stonePBR]);

  const staff1Arm = useRef<THREE.Group | null>(null);
  const staff2Arm = useRef<THREE.Group | null>(null);
  const chefArm = useRef<THREE.Group | null>(null);
  const dispatchBagRef = useRef<THREE.Group | null>(null);
  const custArmRef = useRef<THREE.Group | null>(null);
  const custBagRef = useRef<THREE.Group | null>(null);

  const uCrate0 = useRef<THREE.Group | null>(null);
  const uCrate1 = useRef<THREE.Group | null>(null);
  const uCrate2 = useRef<THREE.Group | null>(null);

  const car1Ref = useRef<THREE.Group | null>(null);
  const car2Ref = useRef<THREE.Group | null>(null);

  // Scene 6 Network Arcs
  const arcGroupRef = useRef<THREE.Group | null>(null);
  const arcCurves = useMemo(
    () => [
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(-104, 4, 4),
          new THREE.Vector3(-60, 19, -4),
          new THREE.Vector3(-10, 22, 6),
          new THREE.Vector3(34, 7, -8),
        ]),
        color: '#38a169',
      },
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(48, 15, 2),
          new THREE.Vector3(78, 22, 4),
          new THREE.Vector3(106, 18, -2),
          new THREE.Vector3(132, 6, -4),
        ]),
        color: '#38bdf8',
      },
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(-114, 7, -6),
          new THREE.Vector3(-25, 28, -14),
          new THREE.Vector3(48, 16, -2),
        ]),
        color: '#7dd3fc',
      },
    ],
    []
  );
  const arcMaterials = useMemo(
    () =>
      arcCurves.map(
        (ac) =>
          new THREE.MeshBasicMaterial({
            color: ac.color,
            transparent: true,
            opacity: 0,
          })
      ),
    [arcCurves]
  );
  const pulseMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 }),
    []
  );
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([null, null, null]);

  const urbanBuildings = useMemo(
    () => [
      { x: 78, z: -13, w: 9, h: 9.8, d: 7, wall: '#eef2f6', accent: '#0b192c', awning: true, rotY: 0 },
      { x: 91, z: -15, w: 11, h: 13.2, d: 8, wall: '#cbd5e1', accent: '#2f855a', awning: false, rotY: 0 },
      { x: 105, z: -13, w: 10, h: 8.8, d: 7, wall: '#f1f5f9', accent: '#1e3a5f', awning: true, rotY: 0 },
      { x: 118, z: -15, w: 9.5, h: 11.4, d: 7.5, wall: '#e2e8f0', accent: '#0b192c', awning: false, rotY: 0 },
      { x: 84, z: 15, w: 10, h: 10.6, d: 7.5, wall: '#f8fafc', accent: '#2f855a', awning: true, rotY: Math.PI },
      { x: 99, z: 16, w: 12, h: 14.2, d: 8, wall: '#cbd5e1', accent: '#0b192c', awning: false, rotY: Math.PI },
      { x: 116, z: 16, w: 10.5, h: 9.4, d: 7.5, wall: '#f8fafc', accent: '#38a169', awning: true, rotY: Math.PI },
    ],
    []
  );

  useFrame((state) => {
    const p = smoothedProgressRef.current;
    const t = state.clock.elapsedTime;

    // Hotel Receiving Unload
    const uRefs = [uCrate0.current, uCrate1.current, uCrate2.current];
    for (let i = 0; i < 3; i++) {
      const uc = uRefs[i];
      if (!uc) continue;
      const unloadT = smoothstep(0.505 + i * 0.015, 0.525 + i * 0.015, p);
      uc.visible = unloadT > 0.05;
      uc.position.set(
        lerp(33.5, 35.4, unloadT),
        lerp(0.95, 0.63, unloadT) + Math.sin(unloadT * Math.PI) * 0.55,
        lerp(-11.8, -11.4 + i * 1.0, unloadT)
      );
    }

    const receivingActive = p > 0.485 && p < 0.57;
    if (staff1Arm.current) {
      staff1Arm.current.rotation.x = receivingActive ? -0.4 + Math.sin(t * 5) * 0.3 : 0;
    }
    if (staff2Arm.current) {
      staff2Arm.current.rotation.x = receivingActive ? -0.4 + Math.sin(t * 5 + 1.1) * 0.3 : 0;
    }

    // Restaurant Dispatch Bag Handoff
    const bagLoadT = smoothstep(0.645, 0.685, p);
    const deliveredT = smoothstep(0.855, 0.88, p);
    if (chefArm.current) {
      chefArm.current.rotation.x = p > 0.63 && p < 0.695 ? -0.5 + Math.sin(t * 5) * 0.25 : 0;
    }
    if (dispatchBagRef.current) {
      if (bagLoadT < 0.98) {
        dispatchBagRef.current.visible = true;
        dispatchBagRef.current.position.set(
          lerp(60.4, 61.0, bagLoadT),
          lerp(1.24, 1.05, bagLoadT) + Math.sin(bagLoadT * Math.PI) * 0.75,
          lerp(6.6, 10.2, bagLoadT)
        );
      } else {
        dispatchBagRef.current.visible = false;
      }
    }

    // Customer Reception
    const custGreet = smoothstep(0.835, 0.87, p);
    if (custArmRef.current) {
      custArmRef.current.rotation.z = custGreet * (0.4 + Math.sin(t * 5) * 0.35);
    }
    if (custBagRef.current) {
      custBagRef.current.visible = deliveredT >= 0.5;
    }

    // Ambient City Traffic
    if (car1Ref.current) {
      const phase = (t * 3.8) % 56;
      car1Ref.current.position.x = 85 + (Math.abs(phase) - 28);
    }
    if (car2Ref.current) {
      const phase = (t * 3.8) % 56;
      car2Ref.current.position.x = 122 - (Math.abs(phase) - 28);
    }

    // Scene 6 Network Arcs & Data Pulses
    const netAlpha = smoothstep(0.875, 0.925, p);
    if (arcGroupRef.current) {
      arcGroupRef.current.visible = netAlpha > 0.01;
      for (const m of arcMaterials) m.opacity = netAlpha * 0.86;
      pulseMat.opacity = netAlpha * 0.95;
      if (netAlpha > 0.01) {
        for (let i = 0; i < arcCurves.length; i++) {
          const pm = pulseRefs.current[i];
          if (pm) {
            const u = (t * 0.28 + i * 0.33) % 1;
            arcCurves[i].curve.getPointAt(u, pm.position);
          }
        }
      }
    }
  });

  useEffect(() => {
    useGLTF.preload('/models/hotel.glb');
    useGLTF.preload('/models/townhouse.glb');
  }, []);

  return (
    <group>
      {/* Modern Architectural Hotel GLB */}
      <primitive object={hotelClone} position={[48, 0, -2]} />

      {/* Landscaped Hotel Planters */}
      {[
        [-7.2, 8.8, 3.6],
        [7.2, 8.8, 3.6],
        [-12.5, 4.5, 4.0],
        [12.5, 4.5, 4.0],
      ].map(([px, pz, h], idx) => (
        <group key={idx} position={[48 + px, 0.22, -2 + pz]}>
          <mesh position={[0, 0.32, 0]} castShadow>
            <cylinderGeometry args={[0.7, 0.6, 0.65, 14]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.65 + h * 0.2, 0]}>
            <cylinderGeometry args={[0.12, 0.16, h * 0.45, 8]} />
            <meshStandardMaterial color="#6b4423" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.65 + h * 0.58, 0]} castShadow>
            <dodecahedronGeometry args={[1.05, 2]} />
            <meshStandardMaterial color="#2f7d4d" roughness={0.76} />
          </mesh>
        </group>
      ))}

      {/* Hotel Receiving Staff & Unloading Crates */}
      <StaffPerson
        position={[35.8, 0.7, -8.2]}
        rotationY={-Math.PI * 0.65}
        suit="#0b192c"
        apron="#f8fafc"
        armRef={staff1Arm}
      />
      <StaffPerson
        position={[36.4, 0.7, -12.6]}
        rotationY={-Math.PI * 0.4}
        suit="#0b192c"
        apron="#38a169"
        armRef={staff2Arm}
      />

      {[uCrate0, uCrate1, uCrate2].map((cref, idx) => (
        <group key={idx} ref={cref} position={[35.2, 0.7, -11.4 + idx]}>
          <mesh position={[0, 0.24, 0]} castShadow>
            <boxGeometry args={[0.75, 0.48, 0.58]} />
            <meshStandardMaterial map={woodPBR.map} normalMap={woodPBR.normalMap} roughness={0.82} />
          </mesh>
        </group>
      ))}

      {/* Restaurant Dispatch Chef & Thermal Bag */}
      <StaffPerson
        position={[60.2, 0.22, 6.9]}
        rotationY={0.2}
        suit="#ffffff"
        apron="#0b192c"
        armRef={chefArm}
      />
      <group ref={dispatchBagRef} position={[60.4, 1.24, 6.6]}>
        <mesh position={[0, 0.2, 0]} castShadow>
          <boxGeometry args={[0.46, 0.4, 0.42]} />
          <meshStandardMaterial color="#2f855a" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.42, 0]}>
          <boxGeometry args={[0.48, 0.07, 0.44]} />
          <meshStandardMaterial color="#0b192c" roughness={0.4} />
        </mesh>
      </group>

      {/* Urban Sidewalk Plazas */}
      <mesh position={[106, 0.08, -14]} receiveShadow>
        <boxGeometry args={[74, 0.16, 16]} />
        <meshStandardMaterial color="#e2e8f0" normalMap={stonePBR.normalMap} roughness={0.85} />
      </mesh>
      <mesh position={[104, 0.08, 14]} receiveShadow>
        <boxGeometry args={[68, 0.16, 16]} />
        <meshStandardMaterial color="#e2e8f0" normalMap={stonePBR.normalMap} roughness={0.85} />
      </mesh>

      {/* Urban Buildings with PBR Stone & Glass */}
      {urbanBuildings.map((b, idx) => (
        <group key={idx} position={[b.x, 0.16, b.z]} rotation={[0, b.rotY, 0]}>
          <mesh position={[0, b.h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial
              color={b.wall}
              normalMap={stonePBR.normalMap}
              roughnessMap={stonePBR.roughnessMap}
              roughness={0.72}
            />
          </mesh>
          <mesh position={[0, b.h + 0.15, 0]}>
            <boxGeometry args={[b.w + 0.35, 0.35, b.d + 0.35]} />
            <meshStandardMaterial color={b.accent} roughness={0.4} metalness={0.4} />
          </mesh>
          <mesh position={[0, 1.35, 0]}>
            <boxGeometry args={[b.w * 0.72, 2.1, b.d + 0.12]} />
            <meshStandardMaterial color="#fef3c7" emissive="#fde68a" emissiveIntensity={0.45} />
          </mesh>
          {b.awning && (
            <mesh position={[0, 2.75, b.d / 2 + 0.6]} rotation={[0.25, 0, 0]} castShadow>
              <boxGeometry args={[b.w * 0.8, 0.16, 1.4]} />
              <meshStandardMaterial color={b.accent} roughness={0.6} />
            </mesh>
          )}
          {Array.from({ length: Math.floor((b.h - 3.2) / 2.6) }).map((_, fi) => (
            <mesh key={fi} position={[0, 4.1 + fi * 2.5, 0]}>
              <boxGeometry args={[b.w * 0.76, 1.35, b.d + 0.12]} />
              <meshPhysicalMaterial
                color="#bae6fd"
                roughness={0.08}
                metalness={0.18}
                clearcoat={1}
                transparent
                opacity={0.8}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Streetlamps & Urban Trees */}
      {[76, 89.5, 103, 116.5, 130].map((lx, idx) => (
        <React.Fragment key={idx}>
          {[-7.5, 9.5].map((lz, j) => (
            <group key={j} position={[lx, 0.16, lz]}>
              <mesh position={[0, 2.2, 0]} castShadow>
                <cylinderGeometry args={[0.06, 0.09, 4.4, 8]} />
                <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.7} />
              </mesh>
              <mesh position={[0, 4.25, lz < 0 ? 0.7 : -0.7]}>
                <sphereGeometry args={[0.18, 10, 10]} />
                <meshStandardMaterial color="#fef9c3" emissive="#fef08a" emissiveIntensity={0.75} />
              </mesh>
            </group>
          ))}
          <group position={[lx + 5.2, 0.16, -7.8]}>
            <mesh position={[0, 0.9, 0]}>
              <cylinderGeometry args={[0.1, 0.14, 1.8, 8]} />
              <meshStandardMaterial color="#6b4423" roughness={0.9} />
            </mesh>
            <mesh position={[0, 2.55, 0]} castShadow>
              <dodecahedronGeometry args={[1.15, 2]} />
              <meshStandardMaterial color="#388e58" roughness={0.78} />
            </mesh>
          </group>
        </React.Fragment>
      ))}

      {/* Customer Townhouse GLB & Waiting Customer */}
      <primitive object={townhouseClone} position={[133, 0.16, -12.5]} />
      <group position={[132.4, 0.48, -7.9]}>
        {[-0.1, 0.1].map((sx, i) => (
          <mesh key={i} position={[sx, 0.38, 0]}>
            <capsuleGeometry args={[0.075, 0.46, 4, 8]} />
            <meshStandardMaterial color="#0b192c" roughness={0.75} />
          </mesh>
        ))}
        <mesh position={[0, 1.02, 0]} castShadow>
          <capsuleGeometry args={[0.18, 0.42, 6, 12]} />
          <meshStandardMaterial color="#0284c7" roughness={0.65} />
        </mesh>
        <mesh position={[0, 1.5, 0]}>
          <sphereGeometry args={[0.16, 14, 14]} />
          <meshStandardMaterial color="#e2a988" roughness={0.72} />
        </mesh>
        <group ref={custArmRef} position={[0.24, 1.24, 0]}>
          <mesh position={[0, -0.14, 0.1]}>
            <capsuleGeometry args={[0.055, 0.36, 4, 8]} />
            <meshStandardMaterial color="#0284c7" roughness={0.65} />
          </mesh>
        </group>
        <group ref={custBagRef} position={[-0.28, 0.85, 0.25]} visible={false}>
          <mesh>
            <boxGeometry args={[0.36, 0.34, 0.3]} />
            <meshStandardMaterial color="#2f855a" roughness={0.45} />
          </mesh>
        </group>
      </group>

      {/* Secondary Boulevard Ambient Traffic */}
      <mesh position={[104, 0.03, 25]} receiveShadow>
        <boxGeometry args={[76, 0.05, 5.2]} />
        <meshStandardMaterial color="#3b4552" roughness={0.85} />
      </mesh>
      {[
        { ref: car1Ref, x: 85, z: 24, col: '#f8fafc', rot: 0 },
        { ref: car2Ref, x: 122, z: 26.2, col: '#0b192c', rot: Math.PI },
      ].map((c, idx) => (
        <group key={idx} ref={c.ref} position={[c.x, 0.05, c.z]} rotation={[0, c.rot, 0]}>
          <mesh position={[0, 0.52, 0]} castShadow>
            <boxGeometry args={[3.4, 0.72, 1.55]} />
            <meshPhysicalMaterial color={c.col} roughness={0.25} metalness={0.3} clearcoat={0.7} />
          </mesh>
          <mesh position={[-0.1, 1.12, 0]}>
            <boxGeometry args={[1.9, 0.58, 1.38]} />
            <meshStandardMaterial color="#1e293b" roughness={0.15} />
          </mesh>
        </group>
      ))}

      {/* Scene 6 Network Arcs */}
      <group ref={arcGroupRef} visible={false}>
        {arcCurves.map((ac, i) => (
          <React.Fragment key={i}>
            <mesh material={arcMaterials[i]}>
              <tubeGeometry args={[ac.curve, 64, 0.24, 8, false]} />
            </mesh>
            <mesh
              ref={(el) => {
                pulseRefs.current[i] = el;
              }}
              material={pulseMat}
            >
              <sphereGeometry args={[0.68, 12, 12]} />
            </mesh>
          </React.Fragment>
        ))}
      </group>
    </group>
  );
};
