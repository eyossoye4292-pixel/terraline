import * as THREE from 'three';
import { createContactShadowTexture, createVanLiveryTexture } from '../textures';

export interface DeliveryVanRig {
  group: THREE.Group;
  chassisGroup: THREE.Group;
  wheels: THREE.Group[];
  frontWheelPivots: THREE.Group[];
  leftDoorPivot: THREE.Group;
  rightDoorPivot: THREE.Group;
  cargoCrates: THREE.Group[];
  wheelRadius: number;
}

export interface MotorbikeRig {
  group: THREE.Group;
  leanGroup: THREE.Group;
  wheels: THREE.Group[];
  handlePivot: THREE.Group;
  thermalBagGroup: THREE.Group;
  wheelRadius: number;
}

function createCrateProp(color = '#2f855a'): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#c89b66', roughness: 0.85 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, 0.5), woodMat);
  box.position.y = 0.21;
  box.castShadow = true;
  g.add(box);

  const produceMat = new THREE.MeshStandardMaterial({ color, roughness: 0.65 });
  for (let i = 0; i < 4; i++) {
    const item = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), produceMat);
    item.position.set((i % 2 === 0 ? -0.14 : 0.14), 0.44, i < 2 ? -0.1 : 0.1);
    g.add(item);
  }
  return g;
}

export function createDeliveryVan(maxAnisotropy: number, isSoftwareGl: boolean): DeliveryVanRig {
  const group = new THREE.Group();
  const chassisGroup = new THREE.Group();
  group.add(chassisGroup);

  const wheelRadius = 0.42;

  // Materials
  const whitePaint = new THREE.MeshPhysicalMaterial({
    color: '#f8fafc',
    roughness: 0.28,
    metalness: 0.1,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
  });
  const navyTrim = new THREE.MeshStandardMaterial({
    color: '#0b192c',
    roughness: 0.45,
    metalness: 0.35,
  });
  const greenAccent = new THREE.MeshStandardMaterial({
    color: '#2f855a',
    roughness: 0.35,
    metalness: 0.2,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#1e293b',
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: isSoftwareGl ? 0.72 : 0.86,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.88, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.25, metalness: 0.85 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#fef08a',
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: '#dc2626',
    emissive: '#ef4444',
    emissiveIntensity: 0.6,
    roughness: 0.3,
  });

  // Ground contact shadow
  const shadowTex = createContactShadowTexture();
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 6.4),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  group.add(contactShadow);

  // Van oriented with +Z as forward direction
  // 1. Sculpted Cab Profile (ExtrudeGeometry along X, centered)
  const cabShape = new THREE.Shape();
  cabShape.moveTo(0.85, 0.38);
  cabShape.lineTo(2.45, 0.38);
  cabShape.lineTo(2.58, 0.65);
  cabShape.lineTo(2.48, 1.18);
  cabShape.lineTo(1.85, 1.98);
  cabShape.lineTo(1.1, 2.22);
  cabShape.lineTo(0.82, 2.22);
  cabShape.closePath();

  const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: 1.92,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  // Rotate so shape X -> +Z (forward), shape Y -> +Y (up), extrude depth -> X
  cabGeo.translate(0, 0, -0.96);
  cabGeo.rotateY(-Math.PI / 2);
  const cabMesh = new THREE.Mesh(cabGeo, whitePaint);
  cabMesh.castShadow = true;
  cabMesh.receiveShadow = true;
  chassisGroup.add(cabMesh);

  // Cab windshield & side windows
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.72, 0.12), glassMat);
  windshield.position.set(0, 1.58, 2.08);
  windshield.rotation.x = -0.66;
  chassisGroup.add(windshield);

  const sideWinGeo = new THREE.BoxGeometry(2.08, 0.58, 0.85);
  const sideWindows = new THREE.Mesh(sideWinGeo, glassMat);
  sideWindows.position.set(0, 1.56, 1.42);
  chassisGroup.add(sideWindows);

  // Front grille, bumper & headlights
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.28, 0.24), navyTrim);
  bumper.position.set(0, 0.44, 2.58);
  chassisGroup.add(bumper);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.38, 0.12), navyTrim);
  grille.position.set(0, 0.84, 2.55);
  chassisGroup.add(grille);

  const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 16), greenAccent);
  badge.rotation.x = Math.PI / 2;
  badge.position.set(0, 0.86, 2.61);
  chassisGroup.add(badge);

  for (const sx of [-0.76, 0.76]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.1), headlightMat);
    lamp.position.set(sx, 0.84, 2.55);
    chassisGroup.add(lamp);

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.16), navyTrim);
    mirror.position.set(sx * 1.42, 1.45, 1.78);
    chassisGroup.add(mirror);
  }

  // 2. Insulated Cargo Box (with hollow interior bay for loading crates!)
  const liveryTex = createVanLiveryTexture(maxAnisotropy);
  const liveryMat = new THREE.MeshPhysicalMaterial({
    map: liveryTex,
    roughness: 0.34,
    metalness: 0.08,
    clearcoat: 0.45,
  });

  // Floor of cargo bay
  const cargoFloor = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.14, 3.55), navyTrim);
  cargoFloor.position.set(0, 0.56, -0.95);
  cargoFloor.castShadow = true;
  cargoFloor.receiveShadow = true;
  chassisGroup.add(cargoFloor);

  // Cargo roof
  const cargoRoof = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.14, 3.58), whitePaint);
  cargoRoof.position.set(0, 2.48, -0.95);
  cargoRoof.castShadow = true;
  chassisGroup.add(cargoRoof);

  // Front bulkhead of cargo box
  const cargoFront = new THREE.Mesh(new THREE.BoxGeometry(2.12, 1.88, 0.12), whitePaint);
  cargoFront.position.set(0, 1.52, 0.78);
  chassisGroup.add(cargoFront);

  // Left & Right branded walls (plane faces oriented outward)
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.86, 3.54), [
    whitePaint,
    liveryMat,
    whitePaint,
    whitePaint,
    whitePaint,
    whitePaint,
  ]);
  leftWall.position.set(-1.02, 1.52, -0.95);
  leftWall.castShadow = true;
  chassisGroup.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.86, 3.54), [
    liveryMat,
    whitePaint,
    whitePaint,
    whitePaint,
    whitePaint,
    whitePaint,
  ]);
  rightWall.position.set(1.02, 1.52, -0.95);
  rightWall.castShadow = true;
  chassisGroup.add(rightWall);

  // Rear bumper & taillights
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.2, 0.18), navyTrim);
  rearBumper.position.set(0, 0.48, -2.74);
  chassisGroup.add(rearBumper);

  for (const sx of [-0.88, 0.88]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.08), taillightMat);
    tail.position.set(sx, 0.78, -2.73);
    chassisGroup.add(tail);
  }

  // Articulated Rear Double Doors
  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(-1.0, 1.52, -2.71);
  const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.82, 0.08), whitePaint);
  leftDoor.position.set(0.5, 0, 0);
  leftDoor.castShadow = true;
  const leftStripe = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.22, 0.095), greenAccent);
  leftStripe.position.set(0.5, -0.58, 0);
  leftDoorPivot.add(leftDoor, leftStripe);
  chassisGroup.add(leftDoorPivot);

  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(1.0, 1.52, -2.71);
  const rightDoor = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.82, 0.08), whitePaint);
  rightDoor.position.set(-0.5, 0, 0);
  rightDoor.castShadow = true;
  const rightStripe = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.22, 0.095), greenAccent);
  rightStripe.position.set(-0.5, -0.58, 0);
  rightDoorPivot.add(rightDoor, rightStripe);
  chassisGroup.add(rightDoorPivot);

  // Cargo crates resting inside the van bay (toggled/animated during loading/unloading)
  const cargoCrates: THREE.Group[] = [];
  const crateColors = ['#e53e3e', '#dd6b20', '#2f855a'];
  for (let i = 0; i < 3; i++) {
    const crate = createCrateProp(crateColors[i]);
    crate.position.set(-0.42 + i * 0.42, 0.63, -1.65 + (i % 2) * 0.6);
    chassisGroup.add(crate);
    cargoCrates.push(crate);
  }

  // 3. Four Wheels (grounded at y = wheelRadius)
  const wheels: THREE.Group[] = [];
  const frontWheelPivots: THREE.Group[] = [];

  const wheelPositions: Array<[number, number, boolean]> = [
    [-0.98, 1.72, true],
    [0.98, 1.72, true],
    [-0.98, -1.68, false],
    [0.98, -1.68, false],
  ];

  const tireGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.28, 24);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(wheelRadius * 0.6, wheelRadius * 0.6, 0.3, 14);
  rimGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.32, 0.08, wheelRadius * 0.95);

  for (const [wx, wz, isFront] of wheelPositions) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wx, wheelRadius, wz);

    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, rimMat);
    const spoke1 = new THREE.Mesh(spokeGeo, navyTrim);
    const spoke2 = new THREE.Mesh(spokeGeo, navyTrim);
    spoke2.rotation.x = Math.PI / 2;

    spinGroup.add(tire, rim, spoke1, spoke2);
    steerPivot.add(spinGroup);
    group.add(steerPivot);

    wheels.push(spinGroup);
    if (isFront) frontWheelPivots.push(steerPivot);
  }

  return {
    group,
    chassisGroup,
    wheels,
    frontWheelPivots,
    leftDoorPivot,
    rightDoorPivot,
    cargoCrates,
    wheelRadius,
  };
}

export function createMotorbike(isSoftwareGl: boolean): MotorbikeRig {
  const group = new THREE.Group();
  const leanGroup = new THREE.Group();
  group.add(leanGroup);

  const wheelRadius = 0.3;

  const navyBody = new THREE.MeshPhysicalMaterial({
    color: '#0b192c',
    roughness: 0.28,
    metalness: 0.45,
    clearcoat: 0.7,
  });
  const whiteFairing = new THREE.MeshPhysicalMaterial({
    color: '#f8fafc',
    roughness: 0.25,
    metalness: 0.1,
    clearcoat: 0.6,
  });
  const greenBoxMat = new THREE.MeshStandardMaterial({
    color: '#2f855a',
    roughness: 0.42,
    metalness: 0.1,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    roughness: 0.25,
    metalness: 0.85,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.88 });
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: '#38bdf8',
    roughness: 0.1,
    metalness: 0.2,
    transparent: true,
    opacity: isSoftwareGl ? 0.65 : 0.78,
  });

  // Ground contact shadow
  const shadowTex = createContactShadowTexture();
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 2.8),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  group.add(contactShadow);

  // Bike frame oriented forward along +Z
  const frameShape = new THREE.Shape();
  frameShape.moveTo(-0.72, 0.36);
  frameShape.lineTo(0.65, 0.36);
  frameShape.lineTo(0.82, 0.88);
  frameShape.lineTo(0.45, 0.98);
  frameShape.lineTo(0.28, 0.56);
  frameShape.lineTo(-0.22, 0.56);
  frameShape.lineTo(-0.62, 0.82);
  frameShape.closePath();

  const frameGeo = new THREE.ExtrudeGeometry(frameShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  frameGeo.translate(0, 0, -0.17);
  frameGeo.rotateY(-Math.PI / 2);
  const frameMesh = new THREE.Mesh(frameGeo, whiteFairing);
  frameMesh.castShadow = true;
  leanGroup.add(frameMesh);

  // Seat
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.72), navyBody);
  seat.position.set(0, 0.82, -0.2);
  seat.castShadow = true;
  leanGroup.add(seat);

  // Rear courier rack & Insulated Delivery Thermal Bag
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.52), metalMat);
  rack.position.set(0, 0.82, -0.78);
  leanGroup.add(rack);

  const thermalBagGroup = new THREE.Group();
  thermalBagGroup.position.set(0, 0.85, -0.8);
  const bagBody = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.48), greenBoxMat);
  bagBody.position.y = 0.22;
  bagBody.castShadow = true;
  const bagLid = new THREE.Mesh(new THREE.BoxGeometry(0.53, 0.08, 0.51), navyBody);
  bagLid.position.y = 0.45;
  const bagStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.515, 0.08, 0.495),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 })
  );
  bagStripe.position.y = 0.24;
  thermalBagGroup.add(bagBody, bagLid, bagStripe);
  leanGroup.add(thermalBagGroup);

  // Front fork & handlebars
  const handlePivot = new THREE.Group();
  handlePivot.position.set(0, 0.92, 0.62);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.5, 10), metalMat);
  stem.rotation.x = -0.28;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 10), navyBody);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.18, -0.05);
  const windscreen = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.04), visorMat);
  windscreen.position.set(0, 0.34, 0.1);
  windscreen.rotation.x = -0.35;
  const headlamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 12, 12),
    new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fef08a', emissiveIntensity: 0.95 })
  );
  headlamp.position.set(0, 0.02, 0.16);
  handlePivot.add(stem, bar, windscreen, headlamp);
  leanGroup.add(handlePivot);

  // Stylized Courier Rider
  const rider = new THREE.Group();
  const jacketMat = new THREE.MeshStandardMaterial({ color: '#102a43', roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#e2a988', roughness: 0.75 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.38, 6, 12), jacketMat);
  torso.position.set(0, 1.24, -0.08);
  torso.rotation.x = 0.26;
  torso.castShadow = true;
  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.24), greenBoxMat);
  vest.position.set(0, 1.24, -0.08);
  vest.rotation.x = 0.26;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), whiteFairing);
  head.position.set(0, 1.62, 0.02);
  head.castShadow = true;
  const helmetVisor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.14), visorMat);
  helmetVisor.position.set(0, 1.61, 0.12);

  for (const sx of [-0.22, 0.22]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.42, 4, 8), jacketMat);
    arm.position.set(sx, 1.22, 0.2);
    arm.rotation.x = 1.15;
    arm.rotation.z = sx > 0 ? 0.18 : -0.18;
    rider.add(arm);

    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.46, 4, 8), navyBody);
    leg.position.set(sx * 0.85, 0.72, 0.08);
    leg.rotation.x = -0.35;
    rider.add(leg);
  }
  rider.add(torso, vest, head, helmetVisor);
  leanGroup.add(rider);

  // Front & Rear Wheels
  const wheels: THREE.Group[] = [];
  const tireGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.14, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(wheelRadius * 0.58, wheelRadius * 0.58, 0.16, 12);
  rimGeo.rotateZ(Math.PI / 2);

  for (const wz of [0.76, -0.74]) {
    const spinGroup = new THREE.Group();
    spinGroup.position.set(0, wheelRadius, wz);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, metalMat);
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, wheelRadius * 0.95), navyBody);
    spinGroup.add(tire, rim, spoke);
    leanGroup.add(spinGroup);
    wheels.push(spinGroup);
  }

  return {
    group,
    leanGroup,
    wheels,
    handlePivot,
    thermalBagGroup,
    wheelRadius,
  };
}
