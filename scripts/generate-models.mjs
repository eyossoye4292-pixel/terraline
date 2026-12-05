import fs from 'fs';
import path from 'path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

// Minimal FileReader polyfill for Node binary GLB export
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class {
    async readAsArrayBuffer(blob) {
      const ab = await blob.arrayBuffer();
      this.result = ab;
      if (typeof this.onloadend === 'function') this.onloadend({ target: this });
      if (typeof this.onload === 'function') this.onload({ target: this });
    }
    async readAsDataURL(blob) {
      const ab = await blob.arrayBuffer();
      const b64 = Buffer.from(ab).toString('base64');
      this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
      if (typeof this.onloadend === 'function') this.onloadend({ target: this });
      if (typeof this.onload === 'function') this.onload({ target: this });
    }
  };
}

const outDir = path.resolve(process.cwd(), 'public/models');
fs.mkdirSync(outDir, { recursive: true });

function exportGLB(root, filename) {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    exporter.parse(
      root,
      (result) => {
        if (result instanceof ArrayBuffer) {
          const outPath = path.join(outDir, filename);
          fs.writeFileSync(outPath, Buffer.from(result));
          console.log(`Generated ${filename} (${(result.byteLength / 1024).toFixed(1)} KB)`);
          resolve();
        } else {
          reject(new Error(`Expected ArrayBuffer for ${filename}`));
        }
      },
      (err) => reject(err),
      { binary: true }
    );
  });
}

// Helper: Sculpted tire profile via LatheGeometry
function createSculptedWheel(radius, width, rimColorHex, tireColorHex) {
  const wheelGroup = new THREE.Group();

  // Tire cross-section profile
  const halfW = width * 0.5;
  const innerR = radius * 0.58;
  const shoulderR = radius * 0.94;
  const pts = [
    new THREE.Vector2(innerR, -halfW * 0.85),
    new THREE.Vector2(shoulderR, -halfW),
    new THREE.Vector2(radius, -halfW * 0.72),
    new THREE.Vector2(radius, halfW * 0.72),
    new THREE.Vector2(shoulderR, halfW),
    new THREE.Vector2(innerR, halfW * 0.85),
    new THREE.Vector2(innerR, -halfW * 0.85),
  ];
  const tireGeo = new THREE.LatheGeometry(pts, 32);
  tireGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({
    name: 'TireRubber',
    color: tireColorHex,
    roughness: 0.86,
    metalness: 0.04,
  });
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  tire.receiveShadow = true;
  wheelGroup.add(tire);

  // Machined alloy rim barrel + dish
  const rimMat = new THREE.MeshStandardMaterial({
    name: 'AlloyRim',
    color: rimColorHex,
    roughness: 0.22,
    metalness: 0.88,
  });
  const rimBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(innerR * 1.02, innerR * 1.02, width * 0.78, 24),
    rimMat
  );
  rimBarrel.rotation.z = Math.PI / 2;
  wheelGroup.add(rimBarrel);

  // 5 sculpted spokes + hub cap
  const spokeGeo = new THREE.BoxGeometry(width * 0.82, innerR * 0.22, innerR * 1.85);
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(spokeGeo, rimMat);
    spoke.rotation.x = (i / 5) * Math.PI;
    wheelGroup.add(spoke);
  }

  // Brake disc & caliper
  const discMat = new THREE.MeshStandardMaterial({
    name: 'BrakeDisc',
    color: '#94a3b8',
    roughness: 0.3,
    metalness: 0.92,
  });
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(innerR * 0.78, innerR * 0.78, 0.04, 20),
    discMat
  );
  disc.rotation.z = Math.PI / 2;
  wheelGroup.add(disc);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(innerR * 0.24, innerR * 0.24, width * 0.88, 16),
    new THREE.MeshStandardMaterial({ name: 'HubCap', color: '#0b192c', roughness: 0.3, metalness: 0.7 })
  );
  hub.rotation.z = Math.PI / 2;
  wheelGroup.add(hub);

  return wheelGroup;
}

// ============================================================================
// 1. DELIVERY VAN (van.glb)
// ============================================================================
function buildVanModel() {
  const root = new THREE.Group();
  root.name = 'DeliveryVanRoot';

  const chassis = new THREE.Group();
  chassis.name = 'Chassis';
  root.add(chassis);

  const paintMat = new THREE.MeshPhysicalMaterial({
    name: 'VanWhitePaint',
    color: '#f8fafc',
    roughness: 0.24,
    metalness: 0.12,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });
  const navyTrimMat = new THREE.MeshStandardMaterial({
    name: 'VanNavyTrim',
    color: '#0b192c',
    roughness: 0.42,
    metalness: 0.35,
  });
  const greenMat = new THREE.MeshStandardMaterial({
    name: 'VanGreenAccent',
    color: '#2f855a',
    roughness: 0.32,
    metalness: 0.18,
  });
  const darkPlasticMat = new THREE.MeshStandardMaterial({
    name: 'VanDarkPlastic',
    color: '#1e293b',
    roughness: 0.72,
    metalness: 0.08,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    name: 'VanGlass',
    color: '#0f172a',
    roughness: 0.06,
    metalness: 0.2,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.82,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    name: 'ChromeTrim',
    color: '#e2e8f0',
    roughness: 0.15,
    metalness: 0.95,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    name: 'VanHeadlight',
    color: '#ffffff',
    emissive: '#fef9c3',
    emissiveIntensity: 1.2,
    roughness: 0.12,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    name: 'VanTaillight',
    color: '#dc2626',
    emissive: '#ef4444',
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const liveryMat = new THREE.MeshPhysicalMaterial({
    name: 'VanLiveryPanel',
    color: '#ffffff',
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.65,
  });

  // Sculpted aerodynamic cab silhouette (+Z forward)
  const cabShape = new THREE.Shape();
  cabShape.moveTo(0.75, 0.38);
  cabShape.lineTo(2.42, 0.38);
  cabShape.quadraticCurveTo(2.68, 0.44, 2.68, 0.72);
  cabShape.lineTo(2.58, 1.18);
  cabShape.quadraticCurveTo(2.45, 1.32, 2.28, 1.42);
  cabShape.lineTo(1.78, 2.08);
  cabShape.quadraticCurveTo(1.55, 2.34, 1.18, 2.38);
  cabShape.lineTo(0.75, 2.38);
  cabShape.closePath();

  const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: 1.88,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.08,
    bevelSegments: 4,
    curveSegments: 16,
  });
  cabGeo.translate(0, 0, -0.94);
  cabGeo.rotateY(-Math.PI / 2);
  const cabMesh = new THREE.Mesh(cabGeo, paintMat);
  cabMesh.castShadow = true;
  cabMesh.receiveShadow = true;
  chassis.add(cabMesh);

  // Aerodynamic roof wind deflector over cab into cargo box
  const fairingShape = new THREE.Shape();
  fairingShape.moveTo(0.78, 2.34);
  fairingShape.lineTo(1.42, 2.34);
  fairingShape.quadraticCurveTo(1.05, 2.66, 0.78, 2.68);
  fairingShape.closePath();
  const fairingGeo = new THREE.ExtrudeGeometry(fairingShape, {
    depth: 1.84,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 3,
  });
  fairingGeo.translate(0, 0, -0.92);
  fairingGeo.rotateY(-Math.PI / 2);
  const fairingMesh = new THREE.Mesh(fairingGeo, paintMat);
  fairingMesh.castShadow = true;
  chassis.add(fairingMesh);

  // Recessed Windshield & Side Door Glass
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.78, 0.08), glassMat);
  windshield.position.set(0, 1.72, 2.04);
  windshield.rotation.x = -0.68;
  chassis.add(windshield);

  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.56, 0.88), glassMat);
  sideWin.position.set(0, 1.68, 1.38);
  chassis.add(sideWin);

  // Side Mirrors on sculpted arms
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.06), darkPlasticMat);
    arm.position.set(sx * 1.12, 1.56, 1.82);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.26, 0.16), navyTrimMat);
    housing.position.set(sx * 1.24, 1.58, 1.78);
    housing.castShadow = true;
    chassis.add(arm, housing);

    // Wheel arch flares (front & rear)
    for (const wz of [1.72, -1.68]) {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(0.52, 0.075, 10, 20, Math.PI),
        darkPlasticMat
      );
      arch.rotation.y = Math.PI / 2;
      arch.position.set(sx * 1.04, 0.42, wz);
      chassis.add(arch);
    }

    // LED Headlamp assemblies
    const lampHousing = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.12), darkPlasticMat);
    lampHousing.position.set(sx * 0.74, 0.88, 2.58);
    const lampLens = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.14), headlightMat);
    lampLens.position.set(sx * 0.74, 0.88, 2.59);
    chassis.add(lampHousing, lampLens);
  }

  // Front Bumper & Slatted Grille
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.3, 0.28), darkPlasticMat);
  frontBumper.position.set(0, 0.45, 2.62);
  frontBumper.castShadow = true;
  chassis.add(frontBumper);

  const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.38, 0.14), navyTrimMat);
  grilleFrame.position.set(0, 0.86, 2.59);
  chassis.add(grilleFrame);

  for (let s = 0; s < 3; s++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.035, 0.16), chromeMat);
    slat.position.set(0, 0.76 + s * 0.1, 2.6);
    chassis.add(slat);
  }

  const frontEmblem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 16), greenMat);
  frontEmblem.rotation.x = Math.PI / 2;
  frontEmblem.position.set(0, 0.86, 2.67);
  chassis.add(frontEmblem);

  // Insulated Refrigerated Cargo Box
  const cargoFloor = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.16, 3.68), darkPlasticMat);
  cargoFloor.position.set(0, 0.56, -1.0);
  cargoFloor.castShadow = true;
  cargoFloor.receiveShadow = true;
  chassis.add(cargoFloor);

  const cargoRoof = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 3.7), paintMat);
  cargoRoof.position.set(0, 2.62, -1.0);
  cargoRoof.castShadow = true;
  chassis.add(cargoRoof);

  // Roof refrigeration unit
  const reefer = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.28, 0.75), paintMat);
  reefer.position.set(0, 2.8, 0.35);
  reefer.castShadow = true;
  const reeferGrille = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.06), navyTrimMat);
  reeferGrille.position.set(0, 2.8, 0.72);
  chassis.add(reefer, reeferGrille);

  const cargoFront = new THREE.Mesh(new THREE.BoxGeometry(2.16, 1.98, 0.12), paintMat);
  cargoFront.position.set(0, 1.59, 0.78);
  chassis.add(cargoFront);

  // Side Panels (dedicated UV-mapped planes for clean livery branding)
  const leftSideMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.98, 3.66), [
    paintMat,
    liveryMat,
    paintMat,
    paintMat,
    paintMat,
    paintMat,
  ]);
  leftSideMesh.name = 'CargoLeftWall';
  leftSideMesh.position.set(-1.05, 1.59, -1.0);
  leftSideMesh.castShadow = true;
  leftSideMesh.receiveShadow = true;
  chassis.add(leftSideMesh);

  const rightSideMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.98, 3.66), [
    liveryMat,
    paintMat,
    paintMat,
    paintMat,
    paintMat,
    paintMat,
  ]);
  rightSideMesh.name = 'CargoRightWall';
  rightSideMesh.position.set(1.05, 1.59, -1.0);
  rightSideMesh.castShadow = true;
  rightSideMesh.receiveShadow = true;
  chassis.add(rightSideMesh);

  // Side rub rails & marker lights
  for (const sx of [-1.11, 1.11]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 3.64), navyTrimMat);
    rail.position.set(sx, 0.68, -1.0);
    chassis.add(rail);
  }

  // Rear Bumper & Taillights
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.22, 0.2), darkPlasticMat);
  rearBumper.position.set(0, 0.48, -2.86);
  chassis.add(rearBumper);

  for (const sx of [-0.9, 0.9]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.08), taillightMat);
    tail.position.set(sx, 0.84, -2.84);
    chassis.add(tail);
  }

  // Articulated Rear Double Doors
  const leftDoor = new THREE.Group();
  leftDoor.name = 'LeftDoor';
  leftDoor.position.set(-1.02, 1.59, -2.82);
  const ldPanel = new THREE.Mesh(new THREE.BoxGeometry(0.99, 1.92, 0.08), paintMat);
  ldPanel.position.set(0.5, 0, 0);
  ldPanel.castShadow = true;
  const ldBand = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.26, 0.095), greenMat);
  ldBand.position.set(0.5, -0.62, 0);
  const ldHandle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.12), chromeMat);
  ldHandle.position.set(0.92, -0.05, -0.03);
  leftDoor.add(ldPanel, ldBand, ldHandle);
  chassis.add(leftDoor);

  const rightDoor = new THREE.Group();
  rightDoor.name = 'RightDoor';
  rightDoor.position.set(1.02, 1.59, -2.82);
  const rdPanel = new THREE.Mesh(new THREE.BoxGeometry(0.99, 1.92, 0.08), paintMat);
  rdPanel.position.set(-0.5, 0, 0);
  rdPanel.castShadow = true;
  const rdBand = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.26, 0.095), greenMat);
  rdBand.position.set(-0.5, -0.62, 0);
  const rdHandle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.12), chromeMat);
  rdHandle.position.set(-0.92, -0.05, -0.03);
  rightDoor.add(rdPanel, rdBand, rdHandle);
  chassis.add(rightDoor);

  // Cargo Crates inside Van Bay
  const woodCrateMat = new THREE.MeshStandardMaterial({
    name: 'CargoWood',
    color: '#c89b66',
    roughness: 0.82,
  });
  const produceColors = ['#e53e3e', '#dd6b20', '#38a169'];
  for (let i = 0; i < 3; i++) {
    const cg = new THREE.Group();
    cg.name = `CargoCrate_${i}`;
    cg.position.set(-0.44 + i * 0.44, 0.65, -1.75 + (i % 2) * 0.65);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.52), woodCrateMat);
    box.position.y = 0.22;
    box.castShadow = true;
    cg.add(box);
    const fMat = new THREE.MeshStandardMaterial({ color: produceColors[i], roughness: 0.55 });
    for (let k = 0; k < 4; k++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), fMat);
      f.position.set(k % 2 === 0 ? -0.14 : 0.14, 0.46, k < 2 ? -0.1 : 0.1);
      cg.add(f);
    }
    chassis.add(cg);
  }

  // Four Sculpted Wheels
  const wheelRadius = 0.42;
  const wheelSpecs = [
    { name: 'FL', x: -1.0, z: 1.72, front: true },
    { name: 'FR', x: 1.0, z: 1.72, front: true },
    { name: 'RL', x: -1.0, z: -1.68, front: false },
    { name: 'RR', x: 1.0, z: -1.68, front: false },
  ];
  for (const w of wheelSpecs) {
    const pivot = new THREE.Group();
    pivot.name = w.front ? `Steer_${w.name}` : `Mount_${w.name}`;
    pivot.position.set(w.x, wheelRadius, w.z);
    const wheel = createSculptedWheel(wheelRadius, 0.28, '#cbd5e1', '#1e293b');
    wheel.name = `Wheel_${w.name}`;
    pivot.add(wheel);
    root.add(pivot);
  }

  return root;
}

// ============================================================================
// 2. ELECTRIC DELIVERY MOTORBIKE + COURIER (motorbike.glb)
// ============================================================================
function buildMotorbikeModel() {
  const root = new THREE.Group();
  root.name = 'MotorbikeRoot';

  const leanGroup = new THREE.Group();
  leanGroup.name = 'LeanGroup';
  root.add(leanGroup);

  const navyMat = new THREE.MeshPhysicalMaterial({
    name: 'BikeNavyPaint',
    color: '#0b192c',
    roughness: 0.24,
    metalness: 0.45,
    clearcoat: 0.85,
  });
  const whiteMat = new THREE.MeshPhysicalMaterial({
    name: 'BikeWhitePaint',
    color: '#f8fafc',
    roughness: 0.22,
    metalness: 0.1,
    clearcoat: 0.8,
  });
  const greenMat = new THREE.MeshStandardMaterial({
    name: 'BikeGreenBag',
    color: '#2f855a',
    roughness: 0.45,
    metalness: 0.08,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    name: 'BikeChrome',
    color: '#cbd5e1',
    roughness: 0.2,
    metalness: 0.9,
  });
  const visorMat = new THREE.MeshPhysicalMaterial({
    name: 'BikeVisor',
    color: '#38bdf8',
    roughness: 0.08,
    metalness: 0.2,
    transparent: true,
    opacity: 0.72,
  });

  // Sculpted chassis fairing
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-0.76, 0.34);
  bodyShape.lineTo(0.62, 0.34);
  bodyShape.quadraticCurveTo(0.88, 0.48, 0.84, 0.94);
  bodyShape.lineTo(0.48, 1.04);
  bodyShape.quadraticCurveTo(0.32, 0.56, 0.1, 0.52);
  bodyShape.lineTo(-0.26, 0.52);
  bodyShape.lineTo(-0.68, 0.86);
  bodyShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 3,
    curveSegments: 14,
  });
  bodyGeo.translate(0, 0, -0.18);
  bodyGeo.rotateY(-Math.PI / 2);
  const bodyMesh = new THREE.Mesh(bodyGeo, whiteMat);
  bodyMesh.castShadow = true;
  leanGroup.add(bodyMesh);

  // Contoured Saddle
  const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.52, 6, 14), navyMat);
  seat.rotation.x = Math.PI / 2;
  seat.scale.set(1.05, 1, 0.58);
  seat.position.set(0, 0.84, -0.18);
  seat.castShadow = true;
  leanGroup.add(seat);

  // Rear Rack + Insulated Courier Thermal Bag
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 0.56), metalMat);
  rack.position.set(0, 0.84, -0.78);
  leanGroup.add(rack);

  const bagGroup = new THREE.Group();
  bagGroup.name = 'ThermalBag';
  bagGroup.position.set(0, 0.87, -0.8);
  const bagShell = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.46, 0.5), greenMat);
  bagShell.position.y = 0.23;
  bagShell.castShadow = true;
  const bagCap = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.53), navyMat);
  bagCap.position.y = 0.48;
  const bagReflective = new THREE.Mesh(new THREE.BoxGeometry(0.535, 0.07, 0.515), whiteMat);
  bagReflective.position.y = 0.25;
  bagGroup.add(bagShell, bagCap, bagReflective);
  leanGroup.add(bagGroup);

  // Handlebar & Front Fork Assembly
  const handlePivot = new THREE.Group();
  handlePivot.name = 'HandlePivot';
  handlePivot.position.set(0, 0.96, 0.64);
  for (const fx of [-0.11, 0.11]) {
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.68, 10), metalMat);
    fork.position.set(fx, -0.28, 0.06);
    fork.rotation.x = -0.3;
    handlePivot.add(fork);
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.76, 12), navyMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.14, -0.04);
  const screen = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.42, 16, 1, true, -0.8, 1.6), visorMat);
  screen.position.set(0, 0.34, 0.08);
  screen.rotation.x = -0.35;
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 14, 14),
    new THREE.MeshStandardMaterial({
      name: 'BikeHeadlight',
      color: '#ffffff',
      emissive: '#fef08a',
      emissiveIntensity: 1.2,
    })
  );
  lamp.position.set(0, 0.0, 0.18);
  handlePivot.add(bar, screen, lamp);
  leanGroup.add(handlePivot);

  // Stylized Realistic Courier Rider
  const rider = new THREE.Group();
  const jacketMat = new THREE.MeshStandardMaterial({ color: '#102a43', roughness: 0.62 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.4, 8, 14), jacketMat);
  torso.position.set(0, 1.26, -0.08);
  torso.rotation.x = 0.25;
  torso.castShadow = true;

  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.26), greenMat);
  vest.position.set(0, 1.26, -0.08);
  vest.rotation.x = 0.25;

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 16), whiteMat);
  helmet.position.set(0, 1.66, 0.02);
  helmet.castShadow = true;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.11, 0.16), visorMat);
  visor.position.set(0, 1.65, 0.12);

  for (const sx of [-0.22, 0.22]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.42, 6, 10), jacketMat);
    arm.position.set(sx, 1.24, 0.2);
    arm.rotation.x = 1.15;
    arm.rotation.z = sx > 0 ? 0.18 : -0.18;
    rider.add(arm);

    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.48, 6, 10), navyMat);
    leg.position.set(sx * 0.85, 0.72, 0.08);
    leg.rotation.x = -0.38;
    rider.add(leg);
  }
  rider.add(torso, vest, helmet, visor);
  leanGroup.add(rider);

  // Wheels
  const wheelRadius = 0.31;
  const frontW = createSculptedWheel(wheelRadius, 0.14, '#cbd5e1', '#1e293b');
  frontW.name = 'Wheel_F';
  frontW.position.set(0, wheelRadius, 0.78);

  const rearW = createSculptedWheel(wheelRadius, 0.16, '#cbd5e1', '#1e293b');
  rearW.name = 'Wheel_R';
  rearW.position.set(0, wheelRadius, -0.74);

  leanGroup.add(frontW, rearW);
  return root;
}

// ============================================================================
// 3. MODERN ARCHITECTURAL HOTEL (hotel.glb)
// ============================================================================
function buildHotelModel() {
  const root = new THREE.Group();
  root.name = 'HotelRoot';

  const stoneMat = new THREE.MeshStandardMaterial({
    name: 'HotelLimestone',
    color: '#e8edf2',
    roughness: 0.65,
    metalness: 0.04,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    name: 'HotelConcrete',
    color: '#cbd5e1',
    roughness: 0.82,
    metalness: 0.02,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    name: 'HotelCedarWood',
    color: '#a46941',
    roughness: 0.68,
    metalness: 0.04,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    name: 'HotelDarkMetal',
    color: '#0f1f33',
    roughness: 0.32,
    metalness: 0.78,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    name: 'HotelCurtainGlass',
    color: '#bae6fd',
    roughness: 0.06,
    metalness: 0.18,
    clearcoat: 1.0,
    reflectivity: 0.9,
    transparent: true,
    opacity: 0.78,
  });
  const warmGlowMat = new THREE.MeshStandardMaterial({
    name: 'HotelWarmInterior',
    color: '#fef3c7',
    emissive: '#fde68a',
    emissiveIntensity: 0.6,
    roughness: 0.4,
  });
  const greenAwningMat = new THREE.MeshStandardMaterial({
    name: 'HotelTerraceAwning',
    color: '#2f855a',
    roughness: 0.6,
  });

  // Grand Stone Plaza
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(38, 0.22, 30), concreteMat);
  plaza.position.set(0, 0.11, 2);
  plaza.receiveShadow = true;
  root.add(plaza);

  // Ground Lobby Podium
  const podium = new THREE.Mesh(new THREE.BoxGeometry(23, 4.4, 13.5), stoneMat);
  podium.position.set(0, 2.3, -1);
  podium.castShadow = true;
  podium.receiveShadow = true;
  root.add(podium);

  // Double-height recessed glass lobby + warm interior
  const lobbyGlass = new THREE.Mesh(new THREE.BoxGeometry(12.2, 3.8, 0.25), glassMat);
  lobbyGlass.position.set(0, 2.1, 5.75);
  const lobbyGlow = new THREE.Mesh(new THREE.BoxGeometry(11.6, 3.4, 0.2), warmGlowMat);
  lobbyGlow.position.set(0, 2.0, 5.45);
  root.add(lobbyGlass, lobbyGlow);

  // Cantilevered Porte-Cochere Entrance Canopy with Cedar Soffit
  const canopyFrame = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.52, 5.2), metalMat);
  canopyFrame.position.set(0, 4.05, 7.8);
  canopyFrame.castShadow = true;
  const canopySoffit = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.36, 4.9), woodMat);
  canopySoffit.position.set(0, 3.92, 7.8);
  root.add(canopyFrame, canopySoffit);

  for (const sx of [-4.8, 4.8]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 3.9, 16), stoneMat);
    col.position.set(sx, 2.05, 9.8);
    col.castShadow = true;
    root.add(col);
  }

  // Stepped Architectural Guestroom Floors with Balconies & Timber Soffits
  for (let floor = 0; floor < 4; floor++) {
    const yBase = 4.5 + floor * 2.75;
    const fw = floor < 3 ? 20.5 : 15.2;

    const core = new THREE.Mesh(new THREE.BoxGeometry(fw - 1.4, 2.4, 10.6), stoneMat);
    core.position.set(0, yBase + 1.2, -1.2);
    core.castShadow = true;
    core.receiveShadow = true;

    const glassBand = new THREE.Mesh(new THREE.BoxGeometry(fw - 1.8, 1.9, 10.9), glassMat);
    glassBand.position.set(0, yBase + 1.2, -1.2);

    const interiorBand = new THREE.Mesh(new THREE.BoxGeometry(fw - 2.2, 1.5, 10.4), warmGlowMat);
    interiorBand.position.set(0, yBase + 1.15, -1.2);

    const slab = new THREE.Mesh(new THREE.BoxGeometry(fw + 0.8, 0.3, 12.6), stoneMat);
    slab.position.set(0, yBase + 2.55, -0.9);
    slab.castShadow = true;

    const soffit = new THREE.Mesh(new THREE.BoxGeometry(fw + 0.4, 0.1, 12.2), woodMat);
    soffit.position.set(0, yBase + 2.38, -0.9);

    // Glass balcony rail on front
    const rail = new THREE.Mesh(new THREE.BoxGeometry(fw + 0.6, 0.68, 0.08), glassMat);
    rail.position.set(0, yBase + 0.48, 5.35);

    for (let mx = -fw / 2 + 1.4; mx <= fw / 2 - 1.4; mx += 2.6) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.3, 11.2), metalMat);
      mullion.position.set(mx, yBase + 1.2, -1.2);
      root.add(mullion);
    }

    root.add(core, interiorBand, glassBand, slab, soffit, rail);
  }

  // Rooftop Architectural Pergola Crown
  const crownBeam = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.38, 11.8), metalMat);
  crownBeam.position.set(0, 15.8, -1.1);
  root.add(crownBeam);

  // West Receiving & Loading Bay
  const dock = new THREE.Group();
  dock.position.set(-12.8, 0.22, -8.5);
  const dockPlat = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.48, 7.2), concreteMat);
  dockPlat.position.y = 0.24;
  dockPlat.castShadow = true;
  dockPlat.receiveShadow = true;
  const dockRoof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.2, 7.8), metalMat);
  dockRoof.position.set(-0.3, 3.25, 0);
  dockRoof.castShadow = true;
  const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.65, 3.8), metalMat);
  shutter.position.set(1.6, 1.55, 0);
  dock.add(dockPlat, dockRoof, shutter);
  root.add(dock);

  // East Restaurant Terrace & Dispatch Counter
  const terrace = new THREE.Group();
  terrace.position.set(12.4, 0.22, 7.8);
  const awning = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.16, 4.6), greenAwningMat);
  awning.position.set(0, 3.15, 0);
  awning.rotation.x = 0.18;
  awning.castShadow = true;
  const counter = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.08, 1.15), woodMat);
  counter.position.set(0, 0.54, 0.6);
  counter.castShadow = true;
  terrace.add(awning, counter);
  root.add(terrace);

  return root;
}

// ============================================================================
// 4. FARM ESTATE ARCHITECTURE (farm.glb)
// ============================================================================
function buildFarmModel() {
  const root = new THREE.Group();
  root.name = 'FarmRoot';

  const plasterMat = new THREE.MeshStandardMaterial({
    name: 'BarnPlaster',
    color: '#f4f1ea',
    roughness: 0.85,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    name: 'FarmTimber',
    color: '#7c512d',
    roughness: 0.78,
  });
  const greenRoofMat = new THREE.MeshStandardMaterial({
    name: 'FarmMetalRoof',
    color: '#285e47',
    roughness: 0.46,
    metalness: 0.32,
  });
  const siloMetalMat = new THREE.MeshStandardMaterial({
    name: 'GalvanizedSteel',
    color: '#cbd5e1',
    roughness: 0.34,
    metalness: 0.72,
  });
  const ghGlassMat = new THREE.MeshPhysicalMaterial({
    name: 'GreenhouseGlass',
    color: '#e0f2fe',
    roughness: 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: 0.62,
  });

  // Main Timber & White Barn
  const barn = new THREE.Group();
  barn.position.set(-114, 0, -6);
  const barnShape = new THREE.Shape();
  barnShape.moveTo(-4.8, 0);
  barnShape.lineTo(4.8, 0);
  barnShape.lineTo(4.8, 4.2);
  barnShape.lineTo(0, 6.8);
  barnShape.lineTo(-4.8, 4.2);
  barnShape.closePath();

  const barnGeo = new THREE.ExtrudeGeometry(barnShape, { depth: 11.6, bevelEnabled: false });
  barnGeo.translate(0, 0, -5.8);
  const barnMesh = new THREE.Mesh(barnGeo, plasterMat);
  barnMesh.castShadow = true;
  barnMesh.receiveShadow = true;
  barn.add(barnMesh);

  for (const side of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.24, 12.6), greenRoofMat);
    roof.position.set(side * 2.6, 5.45, 0);
    roof.rotation.z = side * -0.495;
    roof.castShadow = true;
    barn.add(roof);
  }

  // Timber sliding doors + iron track
  const door = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.1, 0.22), timberMat);
  door.position.set(0, 1.55, 5.85);
  barn.add(door);

  // Silo
  const silo = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 8.6, 24), siloMetalMat);
  silo.position.set(-6.8, 4.3, -2.5);
  silo.castShadow = true;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2.0, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    greenRoofMat
  );
  dome.position.set(-6.8, 8.6, -2.5);
  barn.add(silo, dome);
  root.add(barn);

  // Glass Greenhouse
  const gh = new THREE.Group();
  gh.position.set(-116, 0, 10);
  const ghWall = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.55, 5.4), plasterMat);
  ghWall.position.y = 0.275;
  const ghGlass = new THREE.Mesh(new THREE.BoxGeometry(8.5, 2.6, 5.1), ghGlassMat);
  ghGlass.position.y = 1.85;
  const ghArch = new THREE.Mesh(
    new THREE.CylinderGeometry(2.65, 2.65, 8.6, 20, 1, false, 0, Math.PI),
    ghGlassMat
  );
  ghArch.rotation.z = Math.PI / 2;
  ghArch.position.y = 3.15;
  gh.add(ghWall, ghGlass, ghArch);
  root.add(gh);

  // Farm Loading Deck
  const deck = new THREE.Group();
  deck.position.set(-96.8, 0, 4);
  const deckPlat = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.48, 7.4), timberMat);
  deckPlat.position.y = 0.24;
  deckPlat.castShadow = true;
  deckPlat.receiveShadow = true;
  deck.add(deckPlat);
  for (const [px, pz] of [
    [-1.9, -3.3],
    [1.9, -3.3],
    [-1.9, 3.3],
    [1.9, 3.3],
  ]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.3, 0.18), timberMat);
    post.position.set(px, 1.85, pz);
    post.castShadow = true;
    deck.add(post);
  }
  const deckRoof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.16, 7.8), greenRoofMat);
  deckRoof.position.y = 3.55;
  deckRoof.castShadow = true;
  deck.add(deckRoof);
  root.add(deck);

  return root;
}

// ============================================================================
// 5. URBAN TOWNHOUSE (townhouse.glb)
// ============================================================================
function buildTownhouseModel() {
  const root = new THREE.Group();
  root.name = 'TownhouseRoot';

  const brickMat = new THREE.MeshStandardMaterial({
    name: 'TownhouseStone',
    color: '#f1f5f9',
    roughness: 0.76,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    name: 'TownhouseTrim',
    color: '#0b192c',
    roughness: 0.38,
    metalness: 0.45,
  });
  const oakMat = new THREE.MeshStandardMaterial({
    name: 'TownhouseOak',
    color: '#8b5a2b',
    roughness: 0.72,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    name: 'TownhouseGlass',
    color: '#bae6fd',
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.8,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(7.8, 7.6, 7.0), brickMat);
  body.position.y = 3.8;
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.42, 7.4), trimMat);
  cornice.position.y = 7.75;
  root.add(cornice);

  const steps = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.36, 1.5), brickMat);
  steps.position.set(0, 0.18, 4.1);
  steps.receiveShadow = true;
  root.add(steps);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.35, 0.18), oakMat);
  door.position.set(0, 1.54, 3.48);
  root.add(door);

  for (const wx of [-2.2, 2.2]) {
    for (const wy of [1.9, 5.2]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.65, 0.16), glassMat);
      win.position.set(wx, wy, 3.48);
      root.add(win);
    }
  }
  const upperCenterWin = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.65, 0.16), glassMat);
  upperCenterWin.position.set(0, 5.2, 3.48);
  root.add(upperCenterWin);

  return root;
}

async function run() {
  await exportGLB(buildVanModel(), 'van.glb');
  await exportGLB(buildMotorbikeModel(), 'motorbike.glb');
  await exportGLB(buildHotelModel(), 'hotel.glb');
  await exportGLB(buildFarmModel(), 'farm.glb');
  await exportGLB(buildTownhouseModel(), 'townhouse.glb');
  console.log('All GLB models generated cleanly in public/models/');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
