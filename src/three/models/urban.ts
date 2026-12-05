import * as THREE from 'three';

export interface UrbanRig {
  group: THREE.Group;
  customerArmPivot: THREE.Group;
  customerBag: THREE.Group;
  ambientCars: Array<{ group: THREE.Group; baseX: number; dir: number; range: number }>;
  networkArcsGroup: THREE.Group;
  networkMaterials: THREE.MeshBasicMaterial[];
  networkPulses: Array<{ mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; offset: number }>;
}

function createUrbanBuilding(
  width: number,
  height: number,
  depth: number,
  wallColor: string,
  accentColor: string,
  hasAwning: boolean,
  isSoftwareGl: boolean
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.45, metalness: 0.25 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    roughness: 0.1,
    metalness: 0.15,
    transparent: true,
    opacity: isSoftwareGl ? 0.65 : 0.8,
  });
  const warmShopMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#fde68a',
    emissiveIntensity: 0.45,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
  body.position.y = height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Roof cornice
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(width + 0.3, 0.35, depth + 0.3), trimMat);
  cornice.position.y = height + 0.15;
  g.add(cornice);

  // Storefront ground window
  const shopWin = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, 2.1, depth + 0.12), warmShopMat);
  shopWin.position.y = 1.35;
  g.add(shopWin);

  if (hasAwning) {
    const awning = new THREE.Mesh(new THREE.BoxGeometry(width * 0.8, 0.16, 1.4), trimMat);
    awning.position.set(0, 2.75, depth / 2 + 0.6);
    awning.rotation.x = 0.25;
    awning.castShadow = true;
    g.add(awning);
  }

  // Upper floor window rows
  const floors = Math.floor((height - 3.2) / 2.6);
  for (let f = 0; f < floors; f++) {
    const wy = 4.1 + f * 2.5;
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(width * 0.76, 1.35, depth + 0.12), glassMat);
    winBand.position.y = wy;
    g.add(winBand);
  }

  return g;
}

function createAmbientCar(color: string): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, metalness: 0.25, clearcoat: 0.6 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.15 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.72, 1.55), bodyMat);
  chassis.position.y = 0.52;
  chassis.castShadow = true;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.58, 1.38), glassMat);
  cabin.position.set(-0.1, 1.12, 0);
  g.add(chassis, cabin);

  const wGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 14);
  wGeo.rotateX(Math.PI / 2);
  for (const [wx, wz] of [
    [-1.05, 0.76],
    [1.05, 0.76],
    [-1.05, -0.76],
    [1.05, -0.76],
  ]) {
    const w = new THREE.Mesh(wGeo, wheelMat);
    w.position.set(wx, 0.28, wz);
    g.add(w);
  }
  return g;
}

export function createUrbanDistrict(isSoftwareGl: boolean): UrbanRig {
  const group = new THREE.Group();

  // 1. Urban Sidewalk Plazas flanking the boulevard
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.86 });
  const northPlaza = new THREE.Mesh(new THREE.BoxGeometry(72, 0.16, 16), sidewalkMat);
  northPlaza.position.set(106, 0.08, -14);
  northPlaza.receiveShadow = true;

  const southPlaza = new THREE.Mesh(new THREE.BoxGeometry(66, 0.16, 16), sidewalkMat);
  southPlaza.position.set(104, 0.08, 14);
  southPlaza.receiveShadow = true;
  group.add(northPlaza, southPlaza);

  // 2. Contemporary Urban Buildings & Boutique Storefronts
  const buildingSpecs: Array<{
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    wall: string;
    accent: string;
    awning: boolean;
    rotY?: number;
  }> = [
    { x: 78, z: -13, w: 9, h: 9.5, d: 7, wall: '#f8fafc', accent: '#0b192c', awning: true },
    { x: 91, z: -15, w: 11, h: 12.8, d: 8, wall: '#cbd5e1', accent: '#2f855a', awning: false },
    { x: 105, z: -13, w: 10, h: 8.6, d: 7, wall: '#f1f5f9', accent: '#1e3a5f', awning: true },
    { x: 118, z: -15, w: 9.5, h: 11.2, d: 7.5, wall: '#e2e8f0', accent: '#0b192c', awning: false },
    { x: 84, z: 15, w: 10, h: 10.5, d: 7.5, wall: '#f8fafc', accent: '#2f855a', awning: true, rotY: Math.PI },
    { x: 99, z: 16, w: 12, h: 14.0, d: 8, wall: '#cbd5e1', accent: '#0b192c', awning: false, rotY: Math.PI },
    { x: 116, z: 16, w: 10.5, h: 9.2, d: 7.5, wall: '#f8fafc', accent: '#38a169', awning: true, rotY: Math.PI },
  ];

  for (const b of buildingSpecs) {
    const bMesh = createUrbanBuilding(b.w, b.h, b.d, b.wall, b.accent, b.awning, isSoftwareGl);
    bMesh.position.set(b.x, 0.16, b.z);
    if (b.rotY) bMesh.rotation.y = b.rotY;
    group.add(bMesh);
  }

  // 3. Streetlamps & Urban Trees
  const poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.7 });
  const globeMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fef08a',
    emissiveIntensity: 0.7,
  });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#744210', roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#38a169', roughness: 0.78 });

  for (let lx = 76; lx <= 130; lx += 13.5) {
    for (const lz of [-7.5, 9.5]) {
      const lamp = new THREE.Group();
      lamp.position.set(lx, 0.16, lz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.4, 8), poleMat);
      pole.position.y = 2.2;
      pole.castShadow = true;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.8), poleMat);
      arm.position.set(0, 4.35, lz < 0 ? 0.35 : -0.35);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), globeMat);
      globe.position.set(0, 4.25, lz < 0 ? 0.7 : -0.7);
      lamp.add(pole, arm, globe);
      group.add(lamp);
    }

    // Street tree
    const tree = new THREE.Group();
    tree.position.set(lx + 5.2, 0.16, -7.8);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.8, 8), trunkMat);
    trunk.position.y = 0.9;
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), leafMat);
    crown.position.y = 2.55;
    crown.castShadow = true;
    tree.add(trunk, crown);
    group.add(tree);
  }

  // 4. Customer Destination Townhouse (at (133, 0.16, -11.5) facing road curb at (132, 0.04, -4))
  const townhouse = new THREE.Group();
  townhouse.position.set(133, 0.16, -12.5);
  const thBody = createUrbanBuilding(7.5, 7.2, 6.8, '#ffffff', '#2f855a', true, isSoftwareGl);
  townhouse.add(thBody);

  const steps = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.32, 1.4),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.75 })
  );
  steps.position.set(0, 0.16, 4.0);
  townhouse.add(steps);
  group.add(townhouse);

  // Waiting Customer on Townhouse Front Stoop
  const customer = new THREE.Group();
  customer.position.set(132.4, 0.48, -7.9);
  const custJacket = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.65 });
  const custPants = new THREE.MeshStandardMaterial({ color: '#0b192c', roughness: 0.75 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#e2a988', roughness: 0.72 });

  for (const sx of [-0.1, 0.1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.46, 4, 8), custPants);
    leg.position.set(sx, 0.38, 0);
    customer.add(leg);
  }
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.42, 6, 12), custJacket);
  torso.position.y = 1.02;
  torso.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), skinMat);
  head.position.y = 1.5;

  const customerArmPivot = new THREE.Group();
  customerArmPivot.position.set(0.24, 1.24, 0);
  const waveArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.36, 4, 8), custJacket);
  waveArm.position.set(0, -0.14, 0.1);
  customerArmPivot.add(waveArm);

  // Received order bag held by customer on arrival
  const customerBag = new THREE.Group();
  customerBag.position.set(-0.28, 0.85, 0.25);
  const bagMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.34, 0.3),
    new THREE.MeshStandardMaterial({ color: '#2f855a', roughness: 0.45 })
  );
  customerBag.add(bagMesh);
  customerBag.visible = false;

  customer.add(torso, head, customerArmPivot, customerBag);
  group.add(customer);

  // 5. Subtle Ambient City Cars on secondary avenue (z = 26)
  const ambientRoad = new THREE.Mesh(
    new THREE.BoxGeometry(74, 0.05, 5.2),
    new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85 })
  );
  ambientRoad.position.set(104, 0.03, 25);
  ambientRoad.receiveShadow = true;
  group.add(ambientRoad);

  const car1 = createAmbientCar('#f8fafc');
  car1.position.set(85, 0.05, 24);
  group.add(car1);

  const car2 = createAmbientCar('#0b192c');
  car2.position.set(122, 0.05, 26.2);
  car2.rotation.y = Math.PI;
  group.add(car2);

  const ambientCars = [
    { group: car1, baseX: 85, dir: 1, range: 28 },
    { group: car2, baseX: 122, dir: -1, range: 28 },
  ];

  // 6. Scene Six: Elevated Network Connection Arcs linking Farm -> Hotel -> Urban Customer
  const networkArcsGroup = new THREE.Group();
  const networkMaterials: THREE.MeshBasicMaterial[] = [];
  const networkPulses: Array<{ mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; offset: number }> = [];

  const arcDefs: Array<{ pts: THREE.Vector3[]; color: string }> = [
    {
      pts: [
        new THREE.Vector3(-104, 4, 4),
        new THREE.Vector3(-60, 19, -4),
        new THREE.Vector3(-10, 22, 6),
        new THREE.Vector3(34, 7, -8),
      ],
      color: '#38a169',
    },
    {
      pts: [
        new THREE.Vector3(48, 15, 2),
        new THREE.Vector3(78, 22, 4),
        new THREE.Vector3(106, 18, -2),
        new THREE.Vector3(132, 6, -4),
      ],
      color: '#38bdf8',
    },
    {
      pts: [
        new THREE.Vector3(-114, 7, -6),
        new THREE.Vector3(-25, 28, -14),
        new THREE.Vector3(48, 16, -2),
      ],
      color: '#7dd3fc',
    },
  ];

  for (let i = 0; i < arcDefs.length; i++) {
    const def = arcDefs[i];
    const curve = new THREE.CatmullRomCurve3(def.pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 64, 0.24, 8, false);
    const mat = new THREE.MeshBasicMaterial({
      color: def.color,
      transparent: true,
      opacity: 0,
    });
    networkMaterials.push(mat);
    const tube = new THREE.Mesh(tubeGeo, mat);
    networkArcsGroup.add(tube);

    const pulseMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0,
    });
    networkMaterials.push(pulseMat);
    const pulseMesh = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 12), pulseMat);
    networkArcsGroup.add(pulseMesh);
    networkPulses.push({ mesh: pulseMesh, curve, offset: i * 0.33 });
  }

  group.add(networkArcsGroup);

  return {
    group,
    customerArmPivot,
    customerBag,
    ambientCars,
    networkArcsGroup,
    networkMaterials,
    networkPulses,
  };
}
