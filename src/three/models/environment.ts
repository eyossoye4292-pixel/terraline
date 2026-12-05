import * as THREE from 'three';
import { getTerrainHeight } from '../terrain';

export interface EnvironmentRig {
  group: THREE.Group;
  clouds: Array<{ group: THREE.Group; baseX: number; speed: number }>;
}

export function createEnvironment(vanCurve: THREE.CatmullRomCurve3, bikeCurve: THREE.CatmullRomCurve3): EnvironmentRig {
  const group = new THREE.Group();

  // Sample road points to ensure trees never spawn on the road or inside hub plazas
  const roadPts = [...vanCurve.getPoints(80), ...bikeCurve.getPoints(50)];
  function isClearSpot(x: number, z: number): boolean {
    if (Math.hypot(x - -106, z) < 25) return false; // Farm hub
    if (Math.hypot(x - 48, z) < 24) return false;  // Hotel hub
    if (x > 68 && Math.abs(z) < 28) return false;  // Urban corridor
    for (let i = 0; i < roadPts.length; i++) {
      if (Math.hypot(x - roadPts[i].x, z - roadPts[i].z) < 7.5) return false;
    }
    return true;
  }

  // 1. InstancedMesh Countryside Pine & Broadleaf Trees (with ±15% scale & botanical tint variation)
  const maxTrees = 220;
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.2, 7);
  trunkGeo.translate(0, 1.1, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: 0.9 });

  const crownGeo = new THREE.ConeGeometry(1.45, 3.8, 8);
  crownGeo.translate(0, 3.7, 0);
  const crownMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 });

  const trunksInst = new THREE.InstancedMesh(trunkGeo, trunkMat, maxTrees);
  trunksInst.castShadow = true;
  const crownsInst = new THREE.InstancedMesh(crownGeo, crownMat, maxTrees);
  crownsInst.castShadow = true;
  crownsInst.receiveShadow = true;

  const palette = [
    new THREE.Color('#276749'),
    new THREE.Color('#2f855a'),
    new THREE.Color('#38a169'),
    new THREE.Color('#285e61'),
  ];

  const dummy = new THREE.Object3D();
  let count = 0;

  // Deterministic pseudo-random generator for stable landscape composition
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let attempt = 0; attempt < 900 && count < maxTrees; attempt++) {
    const x = -155 + rand() * 310;
    const z = -95 + rand() * 190;
    if (!isClearSpot(x, z)) continue;

    const y = getTerrainHeight(x, z);
    const scale = 0.82 + rand() * 0.42;

    dummy.position.set(x, y - 0.05, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(scale, scale * (0.9 + rand() * 0.25), scale);
    dummy.updateMatrix();

    trunksInst.setMatrixAt(count, dummy.matrix);
    crownsInst.setMatrixAt(count, dummy.matrix);
    crownsInst.setColorAt(count, palette[Math.floor(rand() * palette.length)]);
    count++;
  }

  trunksInst.count = count;
  trunksInst.instanceMatrix.needsUpdate = true;
  trunksInst.computeBoundingSphere();

  crownsInst.count = count;
  crownsInst.instanceMatrix.needsUpdate = true;
  if (crownsInst.instanceColor) crownsInst.instanceColor.needsUpdate = true;
  crownsInst.computeBoundingSphere();

  group.add(trunksInst, crownsInst);

  // 2. InstancedMesh Roadside Bushes & Rocks
  const maxRocks = 90;
  const rockGeo = new THREE.DodecahedronGeometry(0.65, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.92 });
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, maxRocks);
  let rockCount = 0;

  for (let attempt = 0; attempt < 300 && rockCount < maxRocks; attempt++) {
    const x = -135 + rand() * 210;
    const z = -55 + rand() * 110;
    if (!isClearSpot(x, z)) continue;
    const y = getTerrainHeight(x, z);
    const s = 0.6 + rand() * 0.8;
    dummy.position.set(x, y + s * 0.2, z);
    dummy.rotation.set(rand(), rand(), rand());
    dummy.scale.set(s * 1.2, s * 0.75, s);
    dummy.updateMatrix();
    rockInst.setMatrixAt(rockCount++, dummy.matrix);
  }
  rockInst.count = rockCount;
  rockInst.instanceMatrix.needsUpdate = true;
  rockInst.computeBoundingSphere();
  group.add(rockInst);

  // 3. Soft Volumetric Multi-Puff 3D Clouds
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.95,
    metalness: 0.0,
  });
  const clouds: Array<{ group: THREE.Group; baseX: number; speed: number }> = [];

  for (let c = 0; c < 18; c++) {
    const cg = new THREE.Group();
    const baseX = -160 + (c / 18) * 320 + (rand() - 0.5) * 20;
    const cy = 28 + rand() * 14;
    const cz = -75 + rand() * 110;

    const puffs = 3 + Math.floor(rand() * 3);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(2.6 + rand() * 1.8, 12, 10),
        cloudMat
      );
      puff.position.set((p - puffs / 2) * 2.5, (rand() - 0.5) * 1.0, (rand() - 0.5) * 1.8);
      puff.scale.set(1.3, 0.78, 1.0);
      cg.add(puff);
    }

    cg.position.set(baseX, cy, cz);
    group.add(cg);
    clouds.push({ group: cg, baseX, speed: 0.6 + rand() * 0.8 });
  }

  return { group, clouds };
}
