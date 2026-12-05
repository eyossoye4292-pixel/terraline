import * as THREE from 'three';
import { createHotelFacadeTexture, createWoodCrateTexture } from '../textures';

export interface HotelRig {
  group: THREE.Group;
  unloadingCrates: THREE.Group[];
  receivingStaff: Array<{ group: THREE.Group; armPivot: THREE.Group }>;
  dispatchBag: THREE.Group;
  chefFigure: { group: THREE.Group; armPivot: THREE.Group };
}

function createStaffFigure(uniformColor: string, apronColor: string): {
  group: THREE.Group;
  armPivot: THREE.Group;
} {
  const group = new THREE.Group();
  const suitMat = new THREE.MeshStandardMaterial({ color: uniformColor, roughness: 0.65 });
  const apronMat = new THREE.MeshStandardMaterial({ color: apronColor, roughness: 0.72 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#e2a988', roughness: 0.7 });

  for (const sx of [-0.1, 0.1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.48, 4, 8), suitMat);
    leg.position.set(sx, 0.38, 0);
    leg.castShadow = true;
    group.add(leg);
  }
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.44, 6, 12), suitMat);
  torso.position.y = 1.04;
  torso.castShadow = true;
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.24), apronMat);
  apron.position.set(0, 0.96, 0.08);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), skinMat);
  head.position.y = 1.52;
  head.castShadow = true;

  const armPivot = new THREE.Group();
  armPivot.position.set(0, 1.26, 0);
  for (const sx of [-0.24, 0.24]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.36, 4, 8), suitMat);
    arm.position.set(sx, -0.14, 0.12);
    arm.rotation.x = -0.55;
    armPivot.add(arm);
  }
  group.add(torso, apron, head, armPivot);
  return { group, armPivot };
}

function createPlanterTree(height = 3.2): THREE.Group {
  const g = new THREE.Group();
  const planter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.7, 0.6, 0.65, 12),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.6 })
  );
  planter.position.y = 0.325;
  planter.castShadow = true;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.16, height * 0.45, 8),
    new THREE.MeshStandardMaterial({ color: '#744210', roughness: 0.9 })
  );
  trunk.position.y = 0.65 + height * 0.2;
  const foliage = new THREE.Mesh(
    new THREE.ConeGeometry(0.95, height * 0.65, 10),
    new THREE.MeshStandardMaterial({ color: '#2f855a', roughness: 0.72 })
  );
  foliage.position.y = 0.65 + height * 0.6;
  foliage.castShadow = true;
  g.add(planter, trunk, foliage);
  return g;
}

export function createHotel(maxAnisotropy: number, isSoftwareGl: boolean): HotelRig {
  const group = new THREE.Group();
  const hotelOrigin = new THREE.Group();
  hotelOrigin.position.set(48, 0, -2);
  group.add(hotelOrigin);

  const facadeTex = createHotelFacadeTexture(maxAnisotropy);
  facadeTex.repeat.set(3, 2);

  const stoneMat = new THREE.MeshStandardMaterial({ map: facadeTex, roughness: 0.55, metalness: 0.05 });
  const navySteelMat = new THREE.MeshStandardMaterial({ color: '#0b192c', roughness: 0.35, metalness: 0.6 });
  const timberSoffitMat = new THREE.MeshStandardMaterial({ color: '#b7794d', roughness: 0.72 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: isSoftwareGl ? 0.65 : 0.78,
  });
  const warmLobbyMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#fde68a',
    emissiveIntensity: 0.55,
    roughness: 0.4,
  });

  // 1. Stone Plaza & Courtyard Pad
  const plaza = new THREE.Mesh(
    new THREE.BoxGeometry(36, 0.18, 28),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.85 })
  );
  plaza.position.set(0, 0.09, 2);
  plaza.receiveShadow = true;
  hotelOrigin.add(plaza);

  // 2. Ground Floor Podium & Glass Lobby
  const podium = new THREE.Mesh(new THREE.BoxGeometry(22, 4.2, 13), stoneMat);
  podium.position.set(0, 2.2, -1);
  podium.castShadow = true;
  podium.receiveShadow = true;
  hotelOrigin.add(podium);

  // Glowing double-height glass lobby entrance
  const lobbyGlass = new THREE.Mesh(new THREE.BoxGeometry(11.5, 3.6, 0.3), glassMat);
  lobbyGlass.position.set(0, 2.0, 5.55);
  const lobbyGlow = new THREE.Mesh(new THREE.BoxGeometry(10.8, 3.2, 0.2), warmLobbyMat);
  lobbyGlow.position.set(0, 1.9, 5.3);
  hotelOrigin.add(lobbyGlass, lobbyGlow);

  // Cantilevered Porte-Cochère Entrance Canopy
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.42, 4.8), timberSoffitMat);
  canopy.position.set(0, 3.85, 7.6);
  canopy.castShadow = true;
  const canopyRim = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.48, 4.95), navySteelMat);
  canopyRim.position.set(0, 3.92, 7.6);
  // Support pillars
  for (const sx of [-4.6, 4.6]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.8, 12), stoneMat);
    col.position.set(sx, 1.9, 9.4);
    col.castShadow = true;
    hotelOrigin.add(col);
  }
  hotelOrigin.add(canopyRim, canopy);

  // Hotel Sign on Canopy
  const signBacking = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.62, 0.14), navySteelMat);
  signBacking.position.set(0, 4.45, 9.95);
  const signTrim = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.12, 0.16),
    new THREE.MeshStandardMaterial({ color: '#38a169', emissive: '#2f855a', emissiveIntensity: 0.35 })
  );
  signTrim.position.set(0, 4.18, 9.96);
  hotelOrigin.add(signBacking, signTrim);

  // 3. Multi-Story Stepped Guestroom Tower (4 upper stories)
  for (let floor = 0; floor < 4; floor++) {
    const yBase = 4.3 + floor * 2.6;
    const floorWidth = floor < 3 ? 19.5 : 14.5;
    const core = new THREE.Mesh(new THREE.BoxGeometry(floorWidth - 1.2, 2.3, 10.6), stoneMat);
    core.position.set(0, yBase + 1.15, -1.2);
    core.castShadow = true;
    core.receiveShadow = true;

    const glassBand = new THREE.Mesh(new THREE.BoxGeometry(floorWidth - 1.6, 1.75, 10.85), glassMat);
    glassBand.position.set(0, yBase + 1.15, -1.2);

    const slab = new THREE.Mesh(new THREE.BoxGeometry(floorWidth + 0.6, 0.28, 12.2), stoneMat);
    slab.position.set(0, yBase + 2.45, -1.0);
    slab.castShadow = true;

    // Balcony mullions
    for (let mx = -floorWidth / 2 + 1.5; mx <= floorWidth / 2 - 1.5; mx += 2.6) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 11.1), navySteelMat);
      mullion.position.set(mx, yBase + 1.15, -1.2);
      hotelOrigin.add(mullion);
    }

    hotelOrigin.add(core, glassBand, slab);
  }

  // Rooftop Pergola Crown
  const crown = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.32, 11.4), navySteelMat);
  crown.position.set(0, 15.1, -1.2);
  hotelOrigin.add(crown);

  // Landscaping Planters flanking the entrance
  for (const [px, pz, h] of [
    [-7.2, 8.8, 3.6],
    [7.2, 8.8, 3.6],
    [-12.5, 4.5, 4.0],
    [12.5, 4.5, 4.0],
  ] as Array<[number, number, number]>) {
    const pt = createPlanterTree(h);
    pt.position.set(px, 0.18, pz);
    hotelOrigin.add(pt);
  }

  // 4. West Receiving & Loading Bay (near van arrival at world (34, 0.04, -11) -> local (-14, 0, -9))
  const dock = new THREE.Group();
  dock.position.set(-12.5, 0.18, -8.5);
  const dockPlatform = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.45, 7.0), stoneMat);
  dockPlatform.position.y = 0.22;
  dockPlatform.castShadow = true;
  dockPlatform.receiveShadow = true;
  const dockCanopy = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 7.6), navySteelMat);
  dockCanopy.position.set(-0.4, 3.2, 0);
  dockCanopy.castShadow = true;
  const rollDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 2.6, 3.8),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.45, metalness: 0.5 })
  );
  rollDoor.position.set(1.5, 1.5, 0);
  dock.add(dockPlatform, dockCanopy, rollDoor);
  hotelOrigin.add(dock);

  // Receiving Staff & Unloading Crates
  const staff1 = createStaffFigure('#0b192c', '#f8fafc');
  staff1.group.position.set(35.8, 0.63, -8.2);
  staff1.group.rotation.y = -Math.PI * 0.65;
  group.add(staff1.group);

  const staff2 = createStaffFigure('#0b192c', '#38a169');
  staff2.group.position.set(36.4, 0.63, -12.6);
  staff2.group.rotation.y = -Math.PI * 0.4;
  group.add(staff2.group);

  const woodTex = createWoodCrateTexture(maxAnisotropy);
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85 });
  const unloadingCrates: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.48, 0.58), woodMat);
    box.position.y = 0.24;
    box.castShadow = true;
    c.add(box);
    c.position.set(35.2, 0.63, -11.4 + i * 1.0);
    group.add(c);
    unloadingCrates.push(c);
  }

  // 5. East Restaurant Terrace & Outgoing Order Dispatch (world ~(61, 0, 8) -> local (13, 0, 10))
  const terrace = new THREE.Group();
  terrace.position.set(12.2, 0.18, 7.8);

  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.16, 4.4),
    new THREE.MeshStandardMaterial({ color: '#2f855a', roughness: 0.6 })
  );
  awning.position.set(0, 3.1, 0);
  awning.rotation.x = 0.18;
  awning.castShadow = true;
  terrace.add(awning);

  const passCounter = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.05, 1.1), timberSoffitMat);
  passCounter.position.set(0, 0.52, 0.6);
  passCounter.castShadow = true;
  terrace.add(passCounter);

  // Café tables & warm lamps
  for (const tx of [-1.8, 1.8]) {
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.08, 14), stoneMat);
    table.position.set(tx, 0.78, 2.8);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.15, 0.78, 10), navySteelMat);
    leg.position.set(tx, 0.39, 2.8);
    terrace.add(table, leg);
  }
  hotelOrigin.add(terrace);

  // Chef / Order Coordinator behind dispatch pass counter
  const chefFigure = createStaffFigure('#ffffff', '#0b192c');
  chefFigure.group.position.set(60.2, 0.18, 6.9);
  chefFigure.group.rotation.y = 0.2;
  group.add(chefFigure.group);

  // Insulated Delivery Bag resting on the dispatch counter before courier secures it
  const dispatchBag = new THREE.Group();
  dispatchBag.position.set(60.4, 1.24, 6.6);
  const dBagBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.4, 0.42),
    new THREE.MeshStandardMaterial({ color: '#2f855a', roughness: 0.45 })
  );
  dBagBody.position.y = 0.2;
  dBagBody.castShadow = true;
  const dBagTop = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.44), navySteelMat);
  dBagTop.position.y = 0.42;
  dispatchBag.add(dBagBody, dBagTop);
  group.add(dispatchBag);

  return {
    group,
    unloadingCrates,
    receivingStaff: [staff1, staff2],
    dispatchBag,
    chefFigure,
  };
}
