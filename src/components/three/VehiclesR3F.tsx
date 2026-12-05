import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { createRadialShadowTexture, createVanBrandingTexture } from '../../three/pbrMaps';

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function getVanCurveT(p: number): number {
  if (p <= 0.145) return lerp(0.015, 0.195, clamp01(p / 0.145));
  if (p <= 0.215) return 0.195;
  if (p <= 0.49) return lerp(0.195, 0.99, clamp01((p - 0.215) / (0.49 - 0.215)));
  return 0.99;
}

export function getBikeCurveT(p: number): number {
  if (p <= 0.58) return 0.0;
  if (p <= 0.64) return lerp(0.0, 0.19, clamp01((p - 0.58) / 0.06));
  if (p <= 0.70) return 0.19;
  if (p <= 0.855) return lerp(0.19, 0.99, clamp01((p - 0.70) / 0.155));
  return 0.99;
}

interface VanActorProps {
  vanCurve: THREE.CatmullRomCurve3;
  smoothedProgressRef: React.MutableRefObject<number>;
  vanPosRef: React.MutableRefObject<THREE.Vector3>;
}

export const VanActor: React.FC<VanActorProps> = ({
  vanCurve,
  smoothedProgressRef,
  vanPosRef,
}) => {
  const { scene } = useGLTF('/models/van.glb');
  const { gl } = useThree();
  const rootRef = useRef<THREE.Group | null>(null);
  const shadowTex = useMemo(() => createRadialShadowTexture(), []);

  const vanClone = useMemo(() => scene.clone(true), [scene]);

  const nodes = useMemo(() => {
    const maxAniso = Math.min(gl.capabilities.getMaxAnisotropy(), 8);
    const liveryTex = createVanBrandingTexture(maxAniso);

    vanClone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          if (m && m.name === 'VanLiveryPanel') {
            const std = m as THREE.MeshPhysicalMaterial;
            std.map = liveryTex;
            std.needsUpdate = true;
          }
        }
      }
    });

    return {
      chassis: vanClone.getObjectByName('Chassis'),
      leftDoor: vanClone.getObjectByName('LeftDoor'),
      rightDoor: vanClone.getObjectByName('RightDoor'),
      steerFL: vanClone.getObjectByName('Steer_FL'),
      steerFR: vanClone.getObjectByName('Steer_FR'),
      wheels: [
        vanClone.getObjectByName('Wheel_FL'),
        vanClone.getObjectByName('Wheel_FR'),
        vanClone.getObjectByName('Wheel_RL'),
        vanClone.getObjectByName('Wheel_RR'),
      ],
      crates: [
        vanClone.getObjectByName('CargoCrate_0'),
        vanClone.getObjectByName('CargoCrate_1'),
        vanClone.getObjectByName('CargoCrate_2'),
      ],
    };
  }, [vanClone, gl]);

  const prevT = useRef(0.015);
  const wheelAngle = useRef(0);
  const _pos = useMemo(() => new THREE.Vector3(), []);
  const _tan = useMemo(() => new THREE.Vector3(), []);
  const _tanNext = useMemo(() => new THREE.Vector3(), []);
  const vanLen = useMemo(() => vanCurve.getLength(), [vanCurve]);

  useFrame((state) => {
    if (!rootRef.current) return;
    const p = smoothedProgressRef.current;
    const t = getVanCurveT(p);

    vanCurve.getPointAt(t, _pos);
    vanCurve.getTangentAt(t, _tan);
    vanCurve.getTangentAt(Math.min(t + 0.012, 1), _tanNext);

    rootRef.current.position.copy(_pos);
    vanPosRef.current.copy(_pos);
    rootRef.current.rotation.set(0, Math.atan2(_tan.x, _tan.z), 0);

    const deltaDist = (t - prevT.current) * vanLen;
    prevT.current = t;
    wheelAngle.current += deltaDist / 0.42;

    for (const w of nodes.wheels) {
      if (w) w.rotation.x = wheelAngle.current;
    }

    const yawDiff = Math.atan2(
      _tan.z * _tanNext.x - _tan.x * _tanNext.z,
      _tan.x * _tanNext.x + _tan.z * _tanNext.z
    );
    const steer = THREE.MathUtils.clamp(-yawDiff * 3.5, -0.35, 0.35);
    if (nodes.steerFL) nodes.steerFL.rotation.y = steer;
    if (nodes.steerFR) nodes.steerFR.rotation.y = steer;

    const moving = Math.abs(deltaDist) > 0.002 ? 1 : 0;
    if (nodes.chassis) {
      nodes.chassis.position.y =
        moving * Math.sin(state.clock.elapsedTime * 8.5) * 0.022 +
        Math.sin(p * 85) * 0.012;
      nodes.chassis.rotation.z = -steer * 0.14;
    }

    const farmOpen = smoothstep(0.14, 0.16, p) * (1 - smoothstep(0.205, 0.22, p));
    const hotelOpen = smoothstep(0.485, 0.505, p) * (1 - smoothstep(0.555, 0.575, p));
    const doorAmt = Math.max(farmOpen, hotelOpen);
    if (nodes.leftDoor) nodes.leftDoor.rotation.y = -doorAmt * 1.95;
    if (nodes.rightDoor) nodes.rightDoor.rotation.y = doorAmt * 1.95;

    for (let i = 0; i < 3; i++) {
      const crate = nodes.crates[i];
      if (!crate) continue;
      const loaded = smoothstep(0.155 + i * 0.015, 0.175 + i * 0.015, p) >= 0.98;
      const unloaded = smoothstep(0.505 + i * 0.015, 0.525 + i * 0.015, p) >= 0.15;
      crate.visible = loaded && !unloaded;
    }
  });

  return (
    <group ref={rootRef}>
      <primitive object={vanClone} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, -0.2]}>
        <planeGeometry args={[3.5, 6.6]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.58} />
      </mesh>
    </group>
  );
};

interface MotorbikeActorProps {
  bikeCurve: THREE.CatmullRomCurve3;
  smoothedProgressRef: React.MutableRefObject<number>;
  bikePosRef: React.MutableRefObject<THREE.Vector3>;
}

export const MotorbikeActor: React.FC<MotorbikeActorProps> = ({
  bikeCurve,
  smoothedProgressRef,
  bikePosRef,
}) => {
  const { scene } = useGLTF('/models/motorbike.glb');
  const rootRef = useRef<THREE.Group | null>(null);
  const shadowTex = useMemo(() => createRadialShadowTexture(), []);

  const bikeClone = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return c;
  }, [scene]);

  const nodes = useMemo(
    () => ({
      leanGroup: bikeClone.getObjectByName('LeanGroup'),
      handlePivot: bikeClone.getObjectByName('HandlePivot'),
      wheelF: bikeClone.getObjectByName('Wheel_F'),
      wheelR: bikeClone.getObjectByName('Wheel_R'),
      thermalBag: bikeClone.getObjectByName('ThermalBag'),
    }),
    [bikeClone]
  );

  const prevT = useRef(0);
  const wheelAngle = useRef(0);
  const _pos = useMemo(() => new THREE.Vector3(), []);
  const _tan = useMemo(() => new THREE.Vector3(), []);
  const _tanNext = useMemo(() => new THREE.Vector3(), []);
  const bikeLen = useMemo(() => bikeCurve.getLength(), [bikeCurve]);

  useFrame(() => {
    if (!rootRef.current) return;
    const p = smoothedProgressRef.current;
    const t = getBikeCurveT(p);

    bikeCurve.getPointAt(t, _pos);
    bikeCurve.getTangentAt(t, _tan);
    bikeCurve.getTangentAt(Math.min(t + 0.015, 1), _tanNext);

    rootRef.current.position.copy(_pos);
    bikePosRef.current.copy(_pos);
    rootRef.current.rotation.set(0, Math.atan2(_tan.x, _tan.z), 0);

    const deltaDist = (t - prevT.current) * bikeLen;
    prevT.current = t;
    wheelAngle.current += deltaDist / 0.31;
    if (nodes.wheelF) nodes.wheelF.rotation.x = wheelAngle.current;
    if (nodes.wheelR) nodes.wheelR.rotation.x = wheelAngle.current;

    const curvature = Math.atan2(
      _tan.z * _tanNext.x - _tan.x * _tanNext.z,
      _tan.x * _tanNext.x + _tan.z * _tanNext.z
    );
    const speedFactor = p > 0.7 && p < 0.85 ? 1 : 0.35;
    if (nodes.leanGroup) {
      nodes.leanGroup.rotation.z = THREE.MathUtils.clamp(-curvature * 7.5 * speedFactor, -0.25, 0.25);
    }
    if (nodes.handlePivot) {
      nodes.handlePivot.rotation.y = THREE.MathUtils.clamp(-curvature * 2.5, -0.35, 0.35);
    }

    const bagLoaded = smoothstep(0.645, 0.685, p) >= 0.98;
    const delivered = smoothstep(0.855, 0.88, p) >= 0.5;
    if (nodes.thermalBag) {
      nodes.thermalBag.visible = bagLoaded && !delivered;
    }
  });

  useEffect(() => {
    useGLTF.preload('/models/van.glb');
    useGLTF.preload('/models/motorbike.glb');
  }, []);

  return (
    <group ref={rootRef}>
      <primitive object={bikeClone} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <planeGeometry args={[1.6, 2.9]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.52} />
      </mesh>
    </group>
  );
};
