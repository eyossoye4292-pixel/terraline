import * as THREE from 'three';
import { createCropFieldTexture, createWoodCrateTexture } from '../textures';
import { getTerrainHeight } from '../terrain';

export interface FarmlandRig {
  group: THREE.Group;
  windmillBlades: THREE.Group;
  loadingCrates: THREE.Group[];
  farmWorkers: Array<{ group: THREE.Group; armPivot: THREE.Group }>;
}

function createProduceCrate(
  woodTex: THREE.CanvasTexture,
  fruitColor: string
): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85 });
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.52, 0.65), woodMat);
  crate.position.y = 0.26;
  crate.castShadow = true;
  crate.receiveShadow = true;
  g.add(crate);

  const fruitMat = new THREE.MeshStandardMaterial({ color: fruitColor, roughness: 0.55 });
  for (let i = 0; i < 6; i++) {
    const item = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), fruitMat);
    item.position.set(-0.22 + (i % 3) * 0.22, 0.54, i < 3 ? -0.13 : 0.13);
    item.castShadow = true;
    g.add(item);
  }
  return g;
}

function createFarmWorker(shirtColor: string): { group: THREE.Group; armPivot: THREE.Group } {
  const group = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.75 });
  const overallsMat = new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#e2a988', roughness: 0.72 });
  const hatMat = new THREE.MeshStandardMaterial({ color: '#d6b47c', roughness: 0.85 });

  // Legs
  for (const sx of [-0.11, 0.11]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.5, 4, 8), overallsMat);
    leg.position.set(sx, 0.38, 0);
    leg.castShadow = true;
    group.add(leg);
  }

  // Torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.45, 6, 12), overallsMat);
  torso.position.y = 1.05;
  torso.castShadow = true;
  group.add(torso);

  // Head + Straw Hat
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 14), skinMat);
  head.position.y = 1.54;
  head.castShadow = true;
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.04, 16), hatMat);
  hatBrim.position.y = 1.66;
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.14, 16), hatMat);
  hatCrown.position.y = 1.73;
  group.add(head, hatBrim, hatCrown);

  // Articulated arms for loading animation
  const armPivot = new THREE.Group();
  armPivot.position.set(0, 1.28, 0);
  for (const sx of [-0.26, 0.26]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.38, 4, 8), shirtMat);
    arm.position.set(sx, -0.15, 0.12);
    arm.rotation.x = -0.6;
    arm.castShadow = true;
    armPivot.add(arm);
  }
  group.add(armPivot);

  return { group, armPivot };
}

export function createFarmland(maxAnisotropy: number, isSoftwareGl: boolean): FarmlandRig {
  const group = new THREE.Group();
  const woodTex = createWoodCrateTexture(maxAnisotropy);
  const soilTex = createCropFieldTexture(maxAnisotropy);
  soilTex.repeat.set(4, 4);

  // 1. Modern White & Timber Barn (left side of opening hero vista)
  const barn = new THREE.Group();
  barn.position.set(-114, 0, -6);

  const barnWallMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.72 });
  const timberMat = new THREE.MeshStandardMaterial({ color: '#8b5e34', roughness: 0.8 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#2f855a', roughness: 0.52, metalness: 0.18 });

  const barnShape = new THREE.Shape();
  barnShape.moveTo(-4.5, 0);
  barnShape.lineTo(4.5, 0);
  barnShape.lineTo(4.5, 4.0);
  barnShape.lineTo(0, 6.4);
  barnShape.lineTo(-4.5, 4.0);
  barnShape.closePath();

  const barnBodyGeo = new THREE.ExtrudeGeometry(barnShape, {
    depth: 11,
    bevelEnabled: false,
  });
  barnBodyGeo.translate(0, 0, -5.5);
  const barnBody = new THREE.Mesh(barnBodyGeo, barnWallMat);
  barnBody.castShadow = true;
  barnBody.receiveShadow = true;
  barn.add(barnBody);

  // Overhanging pitched barn roof
  for (const side of [-1, 1]) {
    const roofPanel = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.25, 11.8), roofMat);
    roofPanel.position.set(side * 2.45, 5.25, 0);
    roofPanel.rotation.z = side * -0.49;
    roofPanel.castShadow = true;
    barn.add(roofPanel);
  }

  // Timber barn doors
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.0, 0.2), timberMat);
  doorFrame.position.set(0, 1.5, 5.55);
  barn.add(doorFrame);

  // Silo next to barn
  const siloMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.35, metalness: 0.4 });
  const silo = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 8.2, 20), siloMat);
  silo.position.set(-6.4, 4.1, -2.5);
  silo.castShadow = true;
  const siloDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.9, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    roofMat
  );
  siloDome.position.set(-6.4, 8.2, -2.5);
  barn.add(silo, siloDome);
  group.add(barn);

  // 2. Glass Greenhouse
  const greenhouse = new THREE.Group();
  greenhouse.position.set(-116, 0, 10);
  const ghGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#e0f2fe',
    roughness: 0.1,
    metalness: 0.1,
    transparent: true,
    opacity: isSoftwareGl ? 0.55 : 0.62,
  });
  const ghFrameMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.5 });

  const ghBase = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.5, 5.2), new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.8 }));
  ghBase.position.y = 0.25;
  const ghShell = new THREE.Mesh(new THREE.BoxGeometry(8.3, 2.5, 5.0), ghGlassMat);
  ghShell.position.y = 1.75;
  const ghRoof = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 8.4, 16, 1, false, 0, Math.PI), ghGlassMat);
  ghRoof.rotation.z = Math.PI / 2;
  ghRoof.position.y = 3.0;
  for (let x = -4; x <= 4; x += 2) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.6, 5.1), ghFrameMat);
    rib.position.set(x, 1.75, 0);
    greenhouse.add(rib);
  }
  greenhouse.add(ghBase, ghShell, ghRoof);
  group.add(greenhouse);

  // 3. Rotating Agricultural Windmill
  const windmill = new THREE.Group();
  windmill.position.set(-124, getTerrainHeight(-124, -14), -14);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.72, 10.5, 8), siloMat);
  tower.position.y = 5.25;
  tower.castShadow = true;
  const nacelle = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 1.2), roofMat);
  nacelle.position.y = 10.6;
  const windmillBlades = new THREE.Group();
  windmillBlades.position.set(0, 10.6, 0.7);
  for (let i = 0; i < 4; i++) {
    const bladePivot = new THREE.Group();
    bladePivot.rotation.z = (i * Math.PI) / 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 0.06), barnWallMat);
    blade.position.y = 1.7;
    blade.castShadow = true;
    bladePivot.add(blade);
    windmillBlades.add(bladePivot);
  }
  windmill.add(tower, nacelle, windmillBlades);
  group.add(windmill);

  // 4. Agricultural Crop Plots (Vegetables, Fruits & Golden Grain)
  const soilMat = new THREE.MeshStandardMaterial({ map: soilTex, roughness: 0.92 });
  const plotSpecs: Array<{ x: number; z: number; w: number; d: number; type: 'cabbage' | 'tomato' | 'grain' }> = [
    { x: -102, z: 18, w: 14, d: 9, type: 'cabbage' },
    { x: -102, z: -18, w: 15, d: 9, type: 'tomato' },
    { x: -124, z: 22, w: 16, d: 11, type: 'grain' },
    { x: -84, z: 26, w: 12, d: 8, type: 'cabbage' },
  ];

  const cabbageGeo = new THREE.DodecahedronGeometry(0.36, 1);
  const cabbageMat = new THREE.MeshStandardMaterial({ color: '#48bb78', roughness: 0.72 });
  const cabbageMesh = new THREE.InstancedMesh(cabbageGeo, cabbageMat, 96);
  cabbageMesh.castShadow = true;
  let cabIdx = 0;

  const tomatoFruitGeo = new THREE.SphereGeometry(0.11, 8, 8);
  const tomatoMat = new THREE.MeshStandardMaterial({ color: '#e53e3e', roughness: 0.48 });
  const tomatoMesh = new THREE.InstancedMesh(tomatoFruitGeo, tomatoMat, 96);
  let tomIdx = 0;

  const grainGeo = new THREE.ConeGeometry(0.16, 1.1, 6);
  const grainMat = new THREE.MeshStandardMaterial({ color: '#ecc94b', roughness: 0.82 });
  const grainMesh = new THREE.InstancedMesh(grainGeo, grainMat, 110);
  let grainIdx = 0;

  const dummy = new THREE.Object3D();

  for (const plot of plotSpecs) {
    const bedY = getTerrainHeight(plot.x, plot.z);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(plot.w, 0.22, plot.d), soilMat);
    bed.position.set(plot.x, bedY + 0.1, plot.z);
    bed.receiveShadow = true;
    group.add(bed);

    for (let px = -plot.w / 2 + 1.1; px <= plot.w / 2 - 1.1; px += 1.65) {
      for (let pz = -plot.d / 2 + 1.0; pz <= plot.d / 2 - 1.0; pz += 1.55) {
        const wx = plot.x + px;
        const wz = plot.z + pz;
        const wy = bedY + 0.25;

        if (plot.type === 'cabbage' && cabIdx < 96) {
          dummy.position.set(wx, wy + 0.2, wz);
          dummy.scale.setScalar(0.85 + Math.random() * 0.35);
          dummy.rotation.y = Math.random() * Math.PI;
          dummy.updateMatrix();
          cabbageMesh.setMatrixAt(cabIdx++, dummy.matrix);
        } else if (plot.type === 'tomato' && tomIdx < 96) {
          // Green bush + tomato fruit
          const stake = new THREE.Mesh(
            new THREE.CylinderGeometry(0.04, 0.05, 1.05, 6),
            timberMat
          );
          stake.position.set(wx, wy + 0.5, wz);
          const bush = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), new THREE.MeshStandardMaterial({ color: '#2f855a', roughness: 0.8 }));
          bush.position.set(wx, wy + 0.48, wz);
          group.add(stake, bush);

          dummy.position.set(wx + 0.22, wy + 0.55, wz + 0.14);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          tomatoMesh.setMatrixAt(tomIdx++, dummy.matrix);
        } else if (plot.type === 'grain' && grainIdx < 110) {
          dummy.position.set(wx, wy + 0.45, wz);
          dummy.scale.set(1, 0.85 + Math.random() * 0.4, 1);
          dummy.rotation.y = Math.random() * Math.PI;
          dummy.updateMatrix();
          grainMesh.setMatrixAt(grainIdx++, dummy.matrix);
        }
      }
    }
  }
  cabbageMesh.count = cabIdx;
  cabbageMesh.instanceMatrix.needsUpdate = true;
  cabbageMesh.computeBoundingSphere();

  tomatoMesh.count = tomIdx;
  tomatoMesh.instanceMatrix.needsUpdate = true;
  tomatoMesh.computeBoundingSphere();

  grainMesh.count = grainIdx;
  grainMesh.instanceMatrix.needsUpdate = true;
  grainMesh.computeBoundingSphere();

  group.add(cabbageMesh, tomatoMesh, grainMesh);

  // 5. Orchard Fruit Trees (Apples & Oranges)
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#744210', roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#276749', roughness: 0.78 });
  const orchardSpots: Array<[number, number, string]> = [
    [-124, 2, '#e53e3e'],
    [-128, -5, '#dd6b20'],
    [-120, -19, '#e53e3e'],
    [-108, -26, '#dd6b20'],
    [-95, -24, '#e53e3e'],
    [-86, 17, '#dd6b20'],
  ];

  for (const [ox, oz, fColor] of orchardSpots) {
    const oy = getTerrainHeight(ox, oz);
    const tree = new THREE.Group();
    tree.position.set(ox, oy, oz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.8, 8), trunkMat);
    trunk.position.y = 0.9;
    trunk.castShadow = true;
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 1), leafMat);
    crown.position.y = 2.6;
    crown.castShadow = true;
    tree.add(trunk, crown);

    const fMat = new THREE.MeshStandardMaterial({ color: fColor, roughness: 0.5 });
    for (let f = 0; f < 5; f++) {
      const angle = (f / 5) * Math.PI * 2;
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), fMat);
      fruit.position.set(Math.cos(angle) * 1.18, 2.3 + (f % 2) * 0.45, Math.sin(angle) * 1.18);
      tree.add(fruit);
    }
    group.add(tree);
  }

  // 6. Farm Collection Loading Deck & Produce Crates (right beside van stop at (-92, 0.04, 4))
  const deckGroup = new THREE.Group();
  deckGroup.position.set(-96.8, 0, 4);
  const deckPlatform = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.48, 7.2), timberMat);
  deckPlatform.position.y = 0.24;
  deckPlatform.castShadow = true;
  deckPlatform.receiveShadow = true;
  deckGroup.add(deckPlatform);

  const canopyPosts = [
    [-1.8, -3.2],
    [1.8, -3.2],
    [-1.8, 3.2],
    [1.8, 3.2],
  ];
  for (const [px, pz] of canopyPosts) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 0.18), timberMat);
    post.position.set(px, 1.8, pz);
    post.castShadow = true;
    deckGroup.add(post);
  }
  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 7.6), roofMat);
  canopyRoof.position.y = 3.45;
  canopyRoof.castShadow = true;
  deckGroup.add(canopyRoof);

  // Static stacked produce crates on the deck
  const staticCrates: Array<[number, number, number, string]> = [
    [-1.0, 0.48, -2.0, '#e53e3e'],
    [-1.0, 1.0, -2.0, '#dd6b20'],
    [-1.0, 0.48, -1.0, '#38a169'],
    [-0.2, 0.48, 2.0, '#e53e3e'],
    [0.8, 0.48, 2.1, '#dd6b20'],
  ];
  for (const [cx, cy, cz, cCol] of staticCrates) {
    const c = createProduceCrate(woodTex, cCol);
    c.position.set(cx, cy, cz);
    deckGroup.add(c);
  }
  group.add(deckGroup);

  // Animated Loading Crates (move from deck into the van during Scene 1)
  const loadingCrates: THREE.Group[] = [];
  const loadColors = ['#e53e3e', '#dd6b20', '#38a169'];
  for (let i = 0; i < 3; i++) {
    const crate = createProduceCrate(woodTex, loadColors[i]);
    crate.position.set(-95.3, 0.48, 2.8 + i * 1.1);
    group.add(crate);
    loadingCrates.push(crate);
  }

  // Farm Workers preparing & loading crates
  const worker1 = createFarmWorker('#38a169');
  worker1.group.position.set(-95.6, 0.48, 1.4);
  worker1.group.rotation.y = Math.PI / 2;
  group.add(worker1.group);

  const worker2 = createFarmWorker('#f6e05e');
  worker2.group.position.set(-95.4, 0.48, 5.4);
  worker2.group.rotation.y = Math.PI * 0.65;
  group.add(worker2.group);

  // Wooden split-rail fence framing the farm road border
  for (let fz = -12; fz <= 12; fz += 3.2) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 0.14), timberMat);
    post.position.set(-100, 0.55, fz);
    group.add(post);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 24), timberMat);
  rail.position.set(-100, 0.85, 0);
  group.add(rail);

  return {
    group,
    windmillBlades,
    loadingCrates,
    farmWorkers: [worker1, worker2],
  };
}
