import * as THREE from 'three';
import { createRoadTexture } from './textures';

// Continuous spline for the delivery van:
// Approaches from right of opening hero vista -> pulls into farm collection bay ->
// exits farm loop -> winds through countryside -> arrives at hotel receiving bay
export function createVanCurve(): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-60, 0.04, 24),   // 0.00 - Opening hero right-side approach
      new THREE.Vector3(-76, 0.04, 15),   // Curve toward farm plaza
      new THREE.Vector3(-92, 0.04, 4),    // Farm Collection Bay (~0.19)
      new THREE.Vector3(-91, 0.04, -12),  // Pull-through exit loop
      new THREE.Vector3(-68, 0.04, -17),  // Leaving farmland
      new THREE.Vector3(-38, 0.04, -6),   // Winding countryside S-bend
      new THREE.Vector3(-8, 0.04, 11),    // Countryside ridge pass
      new THREE.Vector3(16, 0.04, 2),     // Approaching hotel district
      new THREE.Vector3(34, 0.04, -11),   // 1.00 - Hotel Receiving Bay
    ],
    false,
    'catmullrom',
    0.45
  );
}

// Continuous spline for the motorbike courier:
// Approaches hotel front -> stops at hotel restaurant dispatch curb ->
// rides through modern urban boulevard -> arrives at customer townhouse
export function createBikeCurve(): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(46, 0.04, 18),    // 0.00 - Hotel front drive
      new THREE.Vector3(61, 0.04, 11),    // Hotel Restaurant Dispatch (~0.18)
      new THREE.Vector3(74, 0.04, 6),     // Entering urban boulevard
      new THREE.Vector3(93, 0.04, -6),    // Mid-city curve
      new THREE.Vector3(114, 0.04, 6),    // Shops & residential blocks
      new THREE.Vector3(132, 0.04, -4),   // 1.00 - Customer Residence Curb
    ],
    false,
    'catmullrom',
    0.45
  );
}

// Connecting hotel perimeter drive linking van arrival to bike dispatch seamlessly
export function createConnectorCurve(): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(16, 0.04, 2),
      new THREE.Vector3(26, 0.04, 15),
      new THREE.Vector3(46, 0.04, 18),
    ],
    false,
    'catmullrom',
    0.5
  );
}

// Pre-sampled road points for fast terrain flattening
const _vanCurve = createVanCurve();
const _bikeCurve = createBikeCurve();
const _connCurve = createConnectorCurve();

const ROAD_SAMPLES: THREE.Vector3[] = [
  ..._vanCurve.getPoints(120),
  ..._bikeCurve.getPoints(80),
  ..._connCurve.getPoints(30),
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function minDistToRoadSq(x: number, z: number): number {
  let minSq = Infinity;
  for (let i = 0; i < ROAD_SAMPLES.length; i++) {
    const p = ROAD_SAMPLES[i];
    const dx = x - p.x;
    const dz = z - p.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < minSq) minSq = d2;
  }
  return minSq;
}

export function getTerrainHeight(x: number, z: number): number {
  // Flatten near road corridor
  const roadDist = Math.sqrt(minDistToRoadSq(x, z));
  const roadFlatten = smoothstep(6.5, 22.0, roadDist);

  // Flatten farm plaza, hotel grounds, and urban district pads
  const farmDist = Math.hypot(x - -108, z - 0);
  const hotelDist = Math.hypot(x - 48, z - 0);
  const urbanDist = Math.hypot(x - 108, z - 0);

  const hubFlatten = Math.min(
    smoothstep(18, 34, farmDist),
    smoothstep(22, 38, hotelDist),
    smoothstep(26, 46, urbanDist)
  );

  const flatten = roadFlatten * hubFlatten;

  // Rolling countryside hills
  const wave1 = Math.sin(x * 0.032 + 0.5) * Math.cos(z * 0.038 - 0.3) * 6.5;
  const wave2 = Math.sin(x * 0.017 - 1.1) * 4.5 + Math.cos(z * 0.024 + 0.8) * 4.0;
  const ridgeBonus = smoothstep(26, 95, Math.abs(z)) * 9.0;
  const farRimBonus = smoothstep(145, 200, Math.abs(x)) * 7.5;

  const rawHeight = Math.max(0, wave1 + wave2 + 4.0 + ridgeBonus + farRimBonus);
  return rawHeight * flatten;
}

export function buildRoadRibbon(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  halfWidth: number,
  yOffset = 0.04
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(segments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3();
  const totalLen = curve.getLength();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = curve.getPointAt(t);
    const tangent = frames.tangents[i];
    side.crossVectors(up, tangent).normalize();

    const left = pt.clone().addScaledVector(side, halfWidth);
    const right = pt.clone().addScaledVector(side, -halfWidth);

    positions.push(left.x, yOffset, left.z);
    positions.push(right.x, yOffset, right.z);

    normals.push(0, 1, 0, 0, 1, 0);

    const vCoord = (t * totalLen) / 8;
    uvs.push(0, vCoord, 1, vCoord);

    if (i < segments) {
      const a = i * 2;
      const b = i * 2 + 1;
      const c = (i + 1) * 2;
      const d = (i + 1) * 2 + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

export function createTerrainAndRoads(maxAnisotropy: number): {
  group: THREE.Group;
  vanCurve: THREE.CatmullRomCurve3;
  bikeCurve: THREE.CatmullRomCurve3;
} {
  const group = new THREE.Group();
  const vanCurve = createVanCurve();
  const bikeCurve = createBikeCurve();
  const connCurve = createConnectorCurve();

  // 1. Continuous terrain mesh covering [-220..220] x [-160..160]
  const width = 440;
  const depth = 320;
  const segX = 176;
  const segZ = 128;
  const terrainGeo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);

  const farmGreen = new THREE.Color('#5f9c4e');
  const lushMeadow = new THREE.Color('#4a8b48');
  const hillOlive = new THREE.Color('#3f7843');
  const hotelLawn = new THREE.Color('#5a9a56');
  const urbanGround = new THREE.Color('#cbd5e1');
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getTerrainHeight(x, z);
    posAttr.setY(i, y);

    // Zone-based vertex color blending
    const urbanBlend = smoothstep(64, 92, x) * (1 - smoothstep(26, 48, Math.abs(z)));
    const hotelBlend = (1 - smoothstep(24, 42, Math.hypot(x - 48, z))) * 0.6;
    const hillBlend = smoothstep(2.0, 11.0, y);

    tmpColor.copy(farmGreen).lerp(lushMeadow, smoothstep(-110, 20, x) * 0.65);
    tmpColor.lerp(hillOlive, hillBlend * 0.75);
    tmpColor.lerp(hotelLawn, hotelBlend);
    tmpColor.lerp(urbanGround, urbanBlend);

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.0,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // 2. Road asphalt surface & subtle stone shoulder
  const roadTex = createRoadTexture(maxAnisotropy);
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.78,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const shoulderMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    roughness: 0.9,
    metalness: 0.02,
  });

  // Van highway ribbon
  const vanRoadMesh = new THREE.Mesh(buildRoadRibbon(vanCurve, 140, 2.7, 0.045), roadMat);
  vanRoadMesh.receiveShadow = true;
  group.add(vanRoadMesh);

  const vanShoulderMesh = new THREE.Mesh(buildRoadRibbon(vanCurve, 140, 3.25, 0.025), shoulderMat);
  vanShoulderMesh.receiveShadow = true;
  group.add(vanShoulderMesh);

  // Bike urban boulevard ribbon
  const bikeRoadMesh = new THREE.Mesh(buildRoadRibbon(bikeCurve, 90, 2.6, 0.045), roadMat);
  bikeRoadMesh.receiveShadow = true;
  group.add(bikeRoadMesh);

  const bikeShoulderMesh = new THREE.Mesh(buildRoadRibbon(bikeCurve, 90, 3.3, 0.025), shoulderMat);
  bikeShoulderMesh.receiveShadow = true;
  group.add(bikeShoulderMesh);

  // Connector road around hotel front
  const connRoadMesh = new THREE.Mesh(buildRoadRibbon(connCurve, 32, 2.5, 0.043), roadMat);
  connRoadMesh.receiveShadow = true;
  group.add(connRoadMesh);

  return { group, vanCurve, bikeCurve };
}
