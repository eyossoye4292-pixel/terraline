import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer, Sky } from '@react-three/drei';
import * as THREE from 'three';

interface AtmosphereProps {
  sunTargetRef: React.MutableRefObject<THREE.Vector3>;
  isSoftwareGl: boolean;
}

export const AtmosphereAndLights: React.FC<AtmosphereProps> = ({
  sunTargetRef,
  isSoftwareGl,
}) => {
  const dirLightRef = useRef<THREE.DirectionalLight | null>(null);
  const targetObj = useMemo(() => new THREE.Object3D(), []);
  const cloudsRef = useRef<THREE.Group | null>(null);

  // Shaded soft volumetric cloud cluster positions
  const cloudData = useMemo(() => {
    const items: Array<{ x: number; y: number; z: number; scale: number; speed: number; puffs: number[][] }> = [];
    let seed = 8812;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 16; i++) {
      const puffs: number[][] = [];
      const count = 4 + Math.floor(rand() * 4);
      for (let p = 0; p < count; p++) {
        puffs.push([
          (p - count / 2) * 3.2,
          (rand() - 0.5) * 1.4,
          (rand() - 0.5) * 2.4,
          2.8 + rand() * 2.4,
        ]);
      }
      items.push({
        x: -180 + (i / 16) * 360,
        y: 34 + rand() * 14,
        z: -95 + rand() * 115,
        scale: 0.9 + rand() * 0.7,
        speed: 0.45 + rand() * 0.65,
        puffs,
      });
    }
    return items;
  }, []);

  useFrame((_, dt) => {
    if (dirLightRef.current) {
      const tx = sunTargetRef.current.x;
      const tz = sunTargetRef.current.z;
      targetObj.position.set(tx, 0, tz);
      targetObj.updateMatrixWorld();
      dirLightRef.current.position.set(tx - 48, 62, tz + 68);
    }

    if (cloudsRef.current) {
      const children = cloudsRef.current.children;
      for (let i = 0; i < children.length; i++) {
        children[i].position.x += cloudData[i].speed * dt;
        if (children[i].position.x > 210) children[i].position.x = -210;
      }
    }
  });

  return (
    <>
      <color attach="background" args={['#d4e8f7']} />
      <fogExp2 attach="fog" args={['#d4e8f7', 0.0028]} />

      {/* Physical Atmospheric Scattering Sky */}
      <Sky
        distance={450000}
        sunPosition={[-50, 26, 75]}
        inclination={0.49}
        azimuth={0.22}
        turbidity={3.2}
        rayleigh={1.15}
        mieCoefficient={0.005}
        mieDirectionalG={0.82}
      />

      {/* Procedural HDRI Environment Lighting for Realistic Glass/Metal/Paint Reflections */}
      <Environment resolution={isSoftwareGl ? 64 : 256} frames={1} environmentIntensity={0.88}>
        <Lightformer
          form="rect"
          intensity={2.6}
          color="#fff7e6"
          position={[-40, 35, 50]}
          scale={[45, 25, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={1.3}
          color="#bae6fd"
          position={[0, 50, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[80, 80, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#7dd3fc"
          position={[50, 15, -50]}
          scale={[60, 25, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.55}
          color="#5b7a4f"
          position={[0, -25, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[120, 120, 1]}
        />
      </Environment>

      {/* Sky / Ground Bounce Fill */}
      <hemisphereLight args={['#cce7fa', '#4d663f', 0.62]} position={[0, 80, 0]} />

      {/* Primary Warm Sunlight with Tight Tracking Soft Shadows */}
      <primitive object={targetObj} />
      <directionalLight
        ref={dirLightRef}
        color="#fff3dc"
        intensity={2.45}
        position={[-48, 62, 68]}
        target={targetObj}
        castShadow={!isSoftwareGl}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={10}
        shadow-camera-far={240}
        shadow-camera-left={-65}
        shadow-camera-right={65}
        shadow-camera-top={65}
        shadow-camera-bottom={-65}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />

      {/* Cool Atmospheric Rim Light */}
      <directionalLight color="#93c5fd" intensity={0.48} position={[65, 38, -75]} />

      {/* Soft Volumetric Cloud Layer */}
      <group ref={cloudsRef}>
        {cloudData.map((c, idx) => (
          <group key={idx} position={[c.x, c.y, c.z]} scale={c.scale}>
            {c.puffs.map((p, pi) => (
              <mesh key={pi} position={[p[0], p[1], p[2]]} scale={[1.35, 0.72, 1.0]}>
                <sphereGeometry args={[p[3], 12, 10]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.95} metalness={0} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </>
  );
};
