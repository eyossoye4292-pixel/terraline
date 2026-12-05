import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  buildRoadRibbon,
  createConnectorCurve,
  createBikeCurve,
  createVanCurve,
  getTerrainHeight,
} from '../../three/terrain';
import { createAsphaltPBR, createGrassTerrainPBR } from '../../three/pbrMaps';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export const TerrainAndRoad: React.FC = () => {
  const { gl } = useThree();
  const maxAnisotropy = Math.min(gl.capabilities.getMaxAnisotropy(), 8);

  const vanCurve = useMemo(() => createVanCurve(), []);
  const bikeCurve = useMemo(() => createBikeCurve(), []);
  const connCurve = useMemo(() => createConnectorCurve(), []);

  const grassPBR = useMemo(() => createGrassTerrainPBR(maxAnisotropy), [maxAnisotropy]);
  const asphaltPBR = useMemo(() => createAsphaltPBR(maxAnisotropy), [maxAnisotropy]);

  // Continuous Terrain BufferGeometry with rich botanical zone colors
  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(460, 340, 184, 136);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const lushPasture = new THREE.Color('#5a8f49');
    const sunlitMeadow = new THREE.Color('#6da052');
    const hillForest = new THREE.Color('#446e3c');
    const hotelLawn = new THREE.Color('#5b9452');
    const urbanSlate = new THREE.Color('#94a3b8');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const urbanBlend = smoothstep(66, 94, x) * (1 - smoothstep(26, 48, Math.abs(z)));
      const hotelBlend = (1 - smoothstep(24, 42, Math.hypot(x - 48, z))) * 0.55;
      const hillBlend = smoothstep(2.0, 12.0, y);

      tmp.copy(lushPasture).lerp(sunlitMeadow, smoothstep(-115, 15, x) * 0.65);
      tmp.lerp(hillForest, hillBlend * 0.78);
      tmp.lerp(hotelLawn, hotelBlend);
      tmp.lerp(urbanSlate, urbanBlend);

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Road Ribbons
  const vanRoadGeo = useMemo(() => buildRoadRibbon(vanCurve, 150, 2.75, 0.05), [vanCurve]);
  const vanCurbGeo = useMemo(() => buildRoadRibbon(vanCurve, 150, 3.35, 0.025), [vanCurve]);
  const bikeRoadGeo = useMemo(() => buildRoadRibbon(bikeCurve, 100, 2.65, 0.05), [bikeCurve]);
  const bikeCurbGeo = useMemo(() => buildRoadRibbon(bikeCurve, 100, 3.4, 0.025), [bikeCurve]);
  const connRoadGeo = useMemo(() => buildRoadRibbon(connCurve, 36, 2.5, 0.048), [connCurve]);

  // 2,400 Swaying 3D Grass Tufts + 190 Multi-Cluster Botanical Countryside Trees
  const grassRef = useRef<THREE.InstancedMesh | null>(null);
  const trunkRef = useRef<THREE.InstancedMesh | null>(null);
  const canopyARef = useRef<THREE.InstancedMesh | null>(null);
  const canopyBRef = useRef<THREE.InstancedMesh | null>(null);
  const canopyCRef = useRef<THREE.InstancedMesh | null>(null);
  const windTimeUniform = useMemo(() => ({ value: 0 }), []);

  // Sculpted 3-blade grass tuft geometry
  const grassTuftGeo = useMemo(() => {
    const positions: number[] = [];
    const normals: number[] = [];
    const blades = [
      { ang: 0, tilt: 0.14, h: 0.55 },
      { ang: 2.1, tilt: 0.18, h: 0.45 },
      { ang: 4.2, tilt: 0.16, h: 0.5 },
    ];
    for (const b of blades) {
      const ca = Math.cos(b.ang);
      const sa = Math.sin(b.ang);
      const w = 0.055;
      const tipX = ca * b.tilt;
      const tipZ = sa * b.tilt;
      // Two triangles per curved blade
      positions.push(
        -sa * w, 0, ca * w,
        sa * w, 0, -ca * w,
        tipX, b.h, tipZ
      );
      normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    return g;
  }, []);

  const grassMat = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.82,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = windTimeUniform;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform float uTime;'
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float hFactor = clamp(position.y / 0.55, 0.0, 1.0);
           transformed.x += sin(uTime * 1.8 + instanceMatrix[3][0] * 0.25 + instanceMatrix[3][2] * 0.2) * 0.08 * hFactor * hFactor;`
        );
    };
    return mat;
  }, [windTimeUniform]);

  useEffect(() => {
    const roadPts = [...vanCurve.getPoints(90), ...bikeCurve.getPoints(60), ...connCurve.getPoints(20)];
    const isClear = (x: number, z: number, minRoadDist: number) => {
      if (Math.hypot(x - -106, z) < 25) return false;
      if (Math.hypot(x - 48, z) < 25) return false;
      if (x > 68 && Math.abs(z) < 28) return false;
      for (let i = 0; i < roadPts.length; i++) {
        if (Math.hypot(x - roadPts[i].x, z - roadPts[i].z) < minRoadDist) return false;
      }
      return true;
    };

    let seed = 7331;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const dummy = new THREE.Object3D();

    // Populate 2,400 grass tufts
    if (grassRef.current) {
      const grassColors = [
        new THREE.Color('#4f8a42'),
        new THREE.Color('#649c4b'),
        new THREE.Color('#73a854'),
        new THREE.Color('#47783c'),
      ];
      let gCount = 0;
      for (let i = 0; i < 6000 && gCount < 2400; i++) {
        const x = -145 + rand() * 240;
        const z = -65 + rand() * 130;
        if (!isClear(x, z, 4.2)) continue;
        const y = getTerrainHeight(x, z);
        const s = 0.8 + rand() * 0.9;
        dummy.position.set(x, y - 0.02, z);
        dummy.rotation.set(0, rand() * Math.PI * 2, 0);
        dummy.scale.set(s, s * (0.85 + rand() * 0.5), s);
        dummy.updateMatrix();
        grassRef.current.setMatrixAt(gCount, dummy.matrix);
        grassRef.current.setColorAt(gCount, grassColors[Math.floor(rand() * grassColors.length)]);
        gCount++;
      }
      grassRef.current.count = gCount;
      grassRef.current.instanceMatrix.needsUpdate = true;
      if (grassRef.current.instanceColor) grassRef.current.instanceColor.needsUpdate = true;
      grassRef.current.computeBoundingSphere();
    }

    // Populate 190 multi-cluster organic botanical trees
    if (trunkRef.current && canopyARef.current && canopyBRef.current && canopyCRef.current) {
      const leafPalette = [
        new THREE.Color('#2d5a36'),
        new THREE.Color('#386e3d'),
        new THREE.Color('#447d43'),
        new THREE.Color('#264d2f'),
      ];
      let tCount = 0;
      for (let i = 0; i < 900 && tCount < 190; i++) {
        const x = -165 + rand() * 320;
        const z = -105 + rand() * 210;
        if (!isClear(x, z, 8.0)) continue;
        const y = getTerrainHeight(x, z);
        const scale = 0.85 + rand() * 0.55;
        const yaw = rand() * Math.PI * 2;

        // Trunk
        dummy.position.set(x, y - 0.05, z);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(scale, scale, scale);
        dummy.updateMatrix();
        trunkRef.current.setMatrixAt(tCount, dummy.matrix);

        // Multi-cluster asymmetrical leaf crown
        const cCol = leafPalette[Math.floor(rand() * leafPalette.length)];
        dummy.position.set(x, y + 3.6 * scale, z);
        dummy.scale.set(scale * 1.15, scale * 0.95, scale * 1.15);
        dummy.updateMatrix();
        canopyARef.current.setMatrixAt(tCount, dummy.matrix);
        canopyARef.current.setColorAt(tCount, cCol);

        dummy.position.set(x + Math.cos(yaw) * 0.85 * scale, y + 3.0 * scale, z + Math.sin(yaw) * 0.85 * scale);
        dummy.scale.set(scale * 0.85, scale * 0.8, scale * 0.85);
        dummy.updateMatrix();
        canopyBRef.current.setMatrixAt(tCount, dummy.matrix);
        canopyBRef.current.setColorAt(tCount, cCol);

        dummy.position.set(x - Math.cos(yaw) * 0.75 * scale, y + 3.2 * scale, z - Math.sin(yaw) * 0.75 * scale);
        dummy.scale.set(scale * 0.78, scale * 0.78, scale * 0.78);
        dummy.updateMatrix();
        canopyCRef.current.setMatrixAt(tCount, dummy.matrix);
        canopyCRef.current.setColorAt(tCount, cCol);

        tCount++;
      }

      for (const im of [trunkRef.current, canopyARef.current, canopyBRef.current, canopyCRef.current]) {
        im.count = tCount;
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.computeBoundingSphere();
      }
    }
  }, [vanCurve, bikeCurve, connCurve]);

  useFrame((_, dt) => {
    windTimeUniform.value += dt;
  });

  return (
    <group>
      {/* Rolling Natural Terrain */}
      <mesh geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial
          vertexColors
          map={grassPBR.map}
          normalMap={grassPBR.normalMap}
          normalScale={new THREE.Vector2(0.85, 0.85)}
          roughnessMap={grassPBR.roughnessMap}
          roughness={0.94}
          metalness={0.0}
        />
      </mesh>

      {/* Asphalt Highway & Boulevards with Micro-Aggregate Normals */}
      <mesh geometry={vanRoadGeo} receiveShadow>
        <meshStandardMaterial
          map={asphaltPBR.map}
          normalMap={asphaltPBR.normalMap}
          normalScale={new THREE.Vector2(1.1, 1.1)}
          roughnessMap={asphaltPBR.roughnessMap}
          roughness={0.86}
          metalness={0.04}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>
      <mesh geometry={vanCurbGeo} receiveShadow>
        <meshStandardMaterial color="#8b96a3" roughness={0.92} metalness={0.02} />
      </mesh>

      <mesh geometry={bikeRoadGeo} receiveShadow>
        <meshStandardMaterial
          map={asphaltPBR.map}
          normalMap={asphaltPBR.normalMap}
          normalScale={new THREE.Vector2(1.1, 1.1)}
          roughnessMap={asphaltPBR.roughnessMap}
          roughness={0.86}
          metalness={0.04}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>
      <mesh geometry={bikeCurbGeo} receiveShadow>
        <meshStandardMaterial color="#cbd5e1" roughness={0.86} metalness={0.02} />
      </mesh>

      <mesh geometry={connRoadGeo} receiveShadow>
        <meshStandardMaterial
          map={asphaltPBR.map}
          normalMap={asphaltPBR.normalMap}
          normalScale={new THREE.Vector2(1.1, 1.1)}
          roughnessMap={asphaltPBR.roughnessMap}
          roughness={0.86}
          metalness={0.04}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      {/* Swaying Grass Blades */}
      <instancedMesh
        ref={grassRef}
        args={[grassTuftGeo, grassMat, 2400]}
        frustumCulled={false}
      />

      {/* Organic Multi-Cluster Countryside Trees */}
      <instancedMesh ref={trunkRef} args={[undefined, undefined, 190]} castShadow receiveShadow>
        <cylinderGeometry args={[0.16, 0.28, 2.8, 8]} />
        <meshStandardMaterial color="#5c3d24" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={canopyARef} args={[undefined, undefined, 190]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.65, 2]} />
        <meshStandardMaterial color="#ffffff" roughness={0.84} />
      </instancedMesh>
      <instancedMesh ref={canopyBRef} args={[undefined, undefined, 190]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.35, 2]} />
        <meshStandardMaterial color="#ffffff" roughness={0.84} />
      </instancedMesh>
      <instancedMesh ref={canopyCRef} args={[undefined, undefined, 190]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.25, 2]} />
        <meshStandardMaterial color="#ffffff" roughness={0.84} />
      </instancedMesh>
    </group>
  );
};
