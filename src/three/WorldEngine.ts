import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createTerrainAndRoads } from './terrain';
import { createDeliveryVan, createMotorbike, DeliveryVanRig, MotorbikeRig } from './models/vehicles';
import { createFarmland, FarmlandRig } from './models/farmland';
import { createHotel, HotelRig } from './models/hotel';
import { createUrbanDistrict, UrbanRig } from './models/urban';
import { createEnvironment, EnvironmentRig } from './models/environment';

export interface WorldEngineCallbacks {
  onProgressChange?: (progress: number) => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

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

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class WorldEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private reducedMotion: boolean;
  private callbacks: WorldEngineCallbacks;

  private vanCurve!: THREE.CatmullRomCurve3;
  private bikeCurve!: THREE.CatmullRomCurve3;
  private vanRig!: DeliveryVanRig;
  private bikeRig!: MotorbikeRig;
  private farmlandRig!: FarmlandRig;
  private hotelRig!: HotelRig;
  private urbanRig!: UrbanRig;
  private envRig!: EnvironmentRig;
  private sunLight!: THREE.DirectionalLight;

  private targetProgress = 0;
  private currentProgress = 0;
  private prevVanT = 0.01;
  private prevBikeT = 0.0;
  private vanWheelAngle = 0;
  private bikeWheelAngle = 0;

  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private elapsedTime = 0;

  // Reusable math scratch objects (zero GC in render loop)
  private readonly _v1 = new THREE.Vector3();
  private readonly _v2 = new THREE.Vector3();
  private readonly _tan = new THREE.Vector3();
  private readonly _tanNext = new THREE.Vector3();
  private readonly _camPos = new THREE.Vector3(-76, 15, 42);
  private readonly _camLook = new THREE.Vector3(-90, 2.5, 4);
  private readonly _targetCamPos = new THREE.Vector3();
  private readonly _targetCamLook = new THREE.Vector3();

  constructor(
    container: HTMLElement,
    reducedMotion = false,
    callbacks: WorldEngineCallbacks = {}
  ) {
    this.container = container;
    this.reducedMotion = reducedMotion;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    // 1. Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // 2. Scene, Sky & Horizon Fog
    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color('#cce7f8');
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2('#cce7f8', 0.0036);

    // 3. Camera
    const aspect = width / Math.max(height, 1);
    const fov = aspect < 0.85 ? 58 : 44;
    this.camera = new THREE.PerspectiveCamera(fov, aspect, 0.5, 650);
    this.camera.position.copy(this._camPos);
    this.camera.lookAt(this._camLook);

    // 4. Studio/Daylight Environment Map (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 5. Balanced 3-Point Daylight Rig
    this.setupLighting();

    // 6. Build Continuous 3D World
    const maxAnisotropy = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);
    const { group: terrainGroup, vanCurve, bikeCurve } = createTerrainAndRoads(maxAnisotropy);
    this.vanCurve = vanCurve;
    this.bikeCurve = bikeCurve;
    this.scene.add(terrainGroup);

    this.farmlandRig = createFarmland(maxAnisotropy, this.isSoftwareGl);
    this.scene.add(this.farmlandRig.group);

    this.hotelRig = createHotel(maxAnisotropy, this.isSoftwareGl);
    this.scene.add(this.hotelRig.group);

    this.urbanRig = createUrbanDistrict(this.isSoftwareGl);
    this.scene.add(this.urbanRig.group);

    this.envRig = createEnvironment(vanCurve, bikeCurve);
    this.scene.add(this.envRig.group);

    this.vanRig = createDeliveryVan(maxAnisotropy, this.isSoftwareGl);
    this.scene.add(this.vanRig.group);

    this.bikeRig = createMotorbike(this.isSoftwareGl);
    this.scene.add(this.bikeRig.group);

    // Pre-warm shaders on GPU devices
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Event listeners
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    // Initial evaluation & start loop
    this.evaluateWorldState(0, 0);
    this.tick();
  }

  private setupLighting(): void {
    // Cool sky / warm earth hemisphere fill
    const hemi = new THREE.HemisphereLight('#bae6fd', '#6b8e5a', 0.85);
    hemi.position.set(0, 80, 0);
    this.scene.add(hemi);

    // Warm golden daylight key light
    this.sunLight = new THREE.DirectionalLight('#fff6e5', 1.85);
    this.sunLight.position.set(-40, 85, 65);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 260;
    const d = 78;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Subtle cool rim/backlight for architectural separation
    const rimLight = new THREE.DirectionalLight('#7dd3fc', 0.55);
    rimLight.position.set(60, 45, -75);
    this.scene.add(rimLight);
  }

  public setTargetProgress(progress: number): void {
    this.targetProgress = clamp01(progress);
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const aspect = width / Math.max(height, 1);
    this.camera.fov = aspect < 0.85 ? 58 : 44;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.callbacks.onContextLost?.();
  };

  private handleContextRestored = (): void => {
    this.callbacks.onContextRestored?.();
    this.lastTime = performance.now();
    this.tick();
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.1);
    this.lastTime = now;
    this.elapsedTime += dt;

    // Smoothly damp currentProgress toward scroll targetProgress
    if (this.reducedMotion) {
      this.currentProgress = this.targetProgress;
    } else {
      this.currentProgress = THREE.MathUtils.damp(
        this.currentProgress,
        this.targetProgress,
        5.5,
        dt
      );
    }

    this.evaluateWorldState(this.currentProgress, dt);
    this.callbacks.onProgressChange?.(this.currentProgress);

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  /**
   * Computes van spline parameter [0..1] from scroll progress [0..1].
   * Van pauses at Farm Collection (0.145 -> 0.215) and Hotel Receiving (0.49 -> 0.56).
   */
  private getVanCurveT(p: number): number {
    if (p <= 0.145) {
      return lerp(0.015, 0.195, clamp01(p / 0.145));
    }
    if (p <= 0.215) {
      return 0.195; // Parked at Farm Loading Bay
    }
    if (p <= 0.49) {
      return lerp(0.195, 0.99, clamp01((p - 0.215) / (0.49 - 0.215)));
    }
    return 0.99; // Parked at Hotel Receiving Bay
  }

  /**
   * Computes motorbike spline parameter [0..1] from scroll progress [0..1].
   * Bike arrives at Hotel Dispatch (0.59 -> 0.64), pauses for bag loading (0.64 -> 0.70),
   * and delivers to Customer Residence (0.70 -> 0.85).
   */
  private getBikeCurveT(p: number): number {
    if (p <= 0.58) return 0.0;
    if (p <= 0.64) {
      return lerp(0.0, 0.19, clamp01((p - 0.58) / 0.06));
    }
    if (p <= 0.70) {
      return 0.19; // Stopped at Hotel Restaurant Dispatch Curb
    }
    if (p <= 0.855) {
      return lerp(0.19, 0.99, clamp01((p - 0.70) / 0.155));
    }
    return 0.99; // Stopped at Customer Residence Curb
  }

  private evaluateWorldState(p: number, dt: number): void {
    // 1. Ambient Environment Animations (Windmill, Drifting Clouds, City Traffic)
    if (!this.reducedMotion) {
      this.farmlandRig.windmillBlades.rotation.z -= dt * 0.95;

      for (const cloud of this.envRig.clouds) {
        cloud.group.position.x += cloud.speed * dt;
        if (cloud.group.position.x > 180) cloud.group.position.x = -180;
      }

      for (const car of this.urbanRig.ambientCars) {
        const phase = (this.elapsedTime * 3.8 * car.dir) % (car.range * 2);
        const offset = Math.abs(phase) - car.range;
        car.group.position.x = car.baseX + offset;
        car.group.rotation.y = car.dir > 0 ? 0 : Math.PI;
      }
    }

    // 2. Delivery Van Kinematics along Curved Road
    const vanT = this.getVanCurveT(p);
    this.vanCurve.getPointAt(vanT, this._v1);
    this.vanCurve.getTangentAt(vanT, this._tan);
    const lookT = Math.min(vanT + 0.012, 1);
    this.vanCurve.getTangentAt(lookT, this._tanNext);

    this.vanRig.group.position.copy(this._v1);
    const vanYaw = Math.atan2(this._tan.x, this._tan.z);
    this.vanRig.group.rotation.set(0, vanYaw, 0);

    // Wheel rotation proportional to distance traveled (handles reverse scroll smoothly!)
    const vanLen = this.vanCurve.getLength();
    const deltaVanDist = (vanT - this.prevVanT) * vanLen;
    this.prevVanT = vanT;
    this.vanWheelAngle += deltaVanDist / this.vanRig.wheelRadius;
    for (const w of this.vanRig.wheels) {
      w.rotation.x = this.vanWheelAngle;
    }

    // Front steering angle & subtle suspension roll/pitch
    const yawDiff = Math.atan2(
      this._tan.z * this._tanNext.x - this._tan.x * this._tanNext.z,
      this._tan.x * this._tanNext.x + this._tan.z * this._tanNext.z
    );
    const steerAngle = THREE.MathUtils.clamp(-yawDiff * 3.5, -0.35, 0.35);
    for (const fp of this.vanRig.frontWheelPivots) {
      fp.rotation.y = steerAngle;
    }

    const vanMoving = Math.abs(deltaVanDist) > 0.002 ? 1 : 0;
    const suspensionBounce =
      vanMoving * Math.sin(this.elapsedTime * 8.5) * 0.025 +
      Math.sin(p * 85) * 0.015;
    this.vanRig.chassisGroup.position.y = suspensionBounce;
    this.vanRig.chassisGroup.rotation.z = -steerAngle * 0.14;

    // 3. Van Doors, Farm Loading & Hotel Unloading Choreography
    const farmDoorOpen =
      smoothstep(0.14, 0.16, p) * (1 - smoothstep(0.205, 0.22, p));
    const hotelDoorOpen =
      smoothstep(0.485, 0.505, p) * (1 - smoothstep(0.555, 0.575, p));
    const doorOpenAmount = Math.max(farmDoorOpen, hotelDoorOpen);
    this.vanRig.leftDoorPivot.rotation.y = -doorOpenAmount * 1.95;
    this.vanRig.rightDoorPivot.rotation.y = doorOpenAmount * 1.95;

    // Farm worker arm animation during loading
    for (let i = 0; i < this.farmlandRig.farmWorkers.length; i++) {
      const worker = this.farmlandRig.farmWorkers[i];
      worker.armPivot.rotation.x =
        p > 0.14 && p < 0.22 ? -0.45 + Math.sin(this.elapsedTime * 5 + i) * 0.35 : 0;
    }

    // 3 Farm Crates glide from dock (-95.3, 0.48, z) into van rear bay (-92, 1.0, 2.2)
    for (let i = 0; i < this.farmlandRig.loadingCrates.length; i++) {
      const crate = this.farmlandRig.loadingCrates[i];
      const startP = 0.155 + i * 0.015;
      const tCrate = smoothstep(startP, startP + 0.02, p);
      const startX = -95.3;
      const startY = 0.48;
      const startZ = 2.8 + i * 1.1;

      crate.position.set(
        lerp(startX, -92.1, tCrate),
        lerp(startY, 0.95, tCrate) + Math.sin(tCrate * Math.PI) * 0.65,
        lerp(startZ, 2.1, tCrate)
      );
      crate.visible = tCrate < 0.98;

      // Show corresponding crate inside the van once loaded, hide once unloaded at hotel
      const unloadT = smoothstep(0.505 + i * 0.015, 0.525 + i * 0.015, p);
      this.vanRig.cargoCrates[i].visible = tCrate >= 0.98 && unloadT < 0.15;

      // Hotel dock unloading crates appear as van unloads
      const hotelCrate = this.hotelRig.unloadingCrates[i];
      hotelCrate.visible = unloadT > 0.05;
      hotelCrate.position.set(
        lerp(33.5, 35.4, unloadT),
        lerp(0.95, 0.63, unloadT) + Math.sin(unloadT * Math.PI) * 0.55,
        lerp(-11.8, -11.4 + i * 1.0, unloadT)
      );
    }

    // Hotel receiving staff motion
    for (let i = 0; i < this.hotelRig.receivingStaff.length; i++) {
      const st = this.hotelRig.receivingStaff[i];
      st.armPivot.rotation.x =
        p > 0.485 && p < 0.57 ? -0.4 + Math.sin(this.elapsedTime * 5 + i) * 0.3 : 0;
    }

    // 4. Motorbike Kinematics & Bag Transfer Choreography
    const bikeT = this.getBikeCurveT(p);
    this.bikeCurve.getPointAt(bikeT, this._v2);
    this.bikeCurve.getTangentAt(bikeT, this._tan);
    const bikeLookT = Math.min(bikeT + 0.015, 1);
    this.bikeCurve.getTangentAt(bikeLookT, this._tanNext);

    this.bikeRig.group.position.copy(this._v2);
    const bikeYaw = Math.atan2(this._tan.x, this._tan.z);
    this.bikeRig.group.rotation.set(0, bikeYaw, 0);

    const bikeLen = this.bikeCurve.getLength();
    const deltaBikeDist = (bikeT - this.prevBikeT) * bikeLen;
    this.prevBikeT = bikeT;
    this.bikeWheelAngle += deltaBikeDist / this.bikeRig.wheelRadius;
    for (const w of this.bikeRig.wheels) {
      w.rotation.x = this.bikeWheelAngle;
    }

    const bikeCurvature = Math.atan2(
      this._tan.z * this._tanNext.x - this._tan.x * this._tanNext.z,
      this._tan.x * this._tanNext.x + this._tan.z * this._tanNext.z
    );
    const bikeSpeedFactor = p > 0.70 && p < 0.85 ? 1 : 0.35;
    this.bikeRig.leanGroup.rotation.z = THREE.MathUtils.clamp(
      -bikeCurvature * 7.5 * bikeSpeedFactor,
      -0.25,
      0.25
    );
    this.bikeRig.handlePivot.rotation.y = THREE.MathUtils.clamp(-bikeCurvature * 2.5, -0.35, 0.35);

    // Dispatch Bag handoff (0.64 -> 0.69) from restaurant counter onto motorbike rack
    const bagLoadT = smoothstep(0.645, 0.685, p);
    const deliveredT = smoothstep(0.855, 0.88, p);
    this.hotelRig.chefFigure.armPivot.rotation.x =
      p > 0.63 && p < 0.695 ? -0.5 + Math.sin(this.elapsedTime * 5) * 0.25 : 0;

    if (bagLoadT < 0.98) {
      this.hotelRig.dispatchBag.visible = true;
      this.hotelRig.dispatchBag.position.set(
        lerp(60.4, 61.0, bagLoadT),
        lerp(1.24, 1.05, bagLoadT) + Math.sin(bagLoadT * Math.PI) * 0.75,
        lerp(6.6, 10.2, bagLoadT)
      );
      this.bikeRig.thermalBagGroup.visible = false;
    } else {
      this.hotelRig.dispatchBag.visible = false;
      this.bikeRig.thermalBagGroup.visible = deliveredT < 0.5;
    }

    // Customer reception at Townhouse (p >= 0.84)
    const custGreet = smoothstep(0.835, 0.87, p);
    this.urbanRig.customerArmPivot.rotation.z = custGreet * (0.4 + Math.sin(this.elapsedTime * 5) * 0.35);
    this.urbanRig.customerBag.visible = deliveredT >= 0.5;

    // 5. Scene Six Network Arcs Fade & Data Pulses
    const networkAlpha = smoothstep(0.875, 0.925, p);
    this.urbanRig.networkArcsGroup.visible = networkAlpha > 0.01;
    for (const mat of this.urbanRig.networkMaterials) {
      mat.opacity = networkAlpha * 0.88;
    }
    if (networkAlpha > 0.01) {
      for (const pulse of this.urbanRig.networkPulses) {
        const u = (this.elapsedTime * 0.28 + pulse.offset) % 1;
        pulse.curve.getPointAt(u, pulse.mesh.position);
      }
    }

    // 6. Smooth Cinematic Camera Choreography across all 7 Story Beats
    this.computeCameraRig(p, this._targetCamPos, this._targetCamLook);

    if (this.reducedMotion || dt === 0) {
      this._camPos.copy(this._targetCamPos);
      this._camLook.copy(this._targetCamLook);
    } else {
      const lambda = 6.0;
      this._camPos.x = THREE.MathUtils.damp(this._camPos.x, this._targetCamPos.x, lambda, dt);
      this._camPos.y = THREE.MathUtils.damp(this._camPos.y, this._targetCamPos.y, lambda, dt);
      this._camPos.z = THREE.MathUtils.damp(this._camPos.z, this._targetCamPos.z, lambda, dt);

      this._camLook.x = THREE.MathUtils.damp(this._camLook.x, this._targetCamLook.x, lambda, dt);
      this._camLook.y = THREE.MathUtils.damp(this._camLook.y, this._targetCamLook.y, lambda, dt);
      this._camLook.z = THREE.MathUtils.damp(this._camLook.z, this._targetCamLook.z, lambda, dt);
    }

    this.camera.position.copy(this._camPos);
    this.camera.lookAt(this._camLook);

    // Keep shadow camera centered around the active focal point so shadows stay crisp across the 250m world!
    this.sunLight.target.position.set(this._camLook.x, 0, this._camLook.z);
    this.sunLight.position.set(this._camLook.x - 45, 78, this._camLook.z + 55);
  }

  private computeCameraRig(
    p: number,
    outPos: THREE.Vector3,
    outLook: THREE.Vector3
  ): void {
    const vanPos = this.vanRig.group.position;
    const bikePos = this.bikeRig.group.position;

    if (p < 0.09) {
      // Hero -> Approach Farm
      // At p=0: Farmland prominently on LEFT (-114..-95), Van approaching on RIGHT (-61, 23)
      const t = smoothstep(0.0, 0.09, p);
      outPos.set(lerp(-74, -81, t), lerp(14.5, 8.2, t), lerp(44, 21, t));
      outLook.set(lerp(-89, -94, t), lerp(2.6, 2.1, t), lerp(5, 4, t));
    } else if (p < 0.24) {
      // Scene 1: Farm Collection (close orbit around loading deck & van)
      const t = smoothstep(0.09, 0.24, p);
      outPos.set(lerp(-81, -86, t), lerp(8.2, 6.8, t), lerp(21, -13, t));
      outLook.set(lerp(-94, -93, t), lerp(2.1, 1.8, t), lerp(4, 1.5, t));
    } else if (p < 0.43) {
      // Scene 2: Countryside Transportation (cinematic 3/4 follow beside & behind van)
      const t = smoothstep(0.24, 0.43, p);
      const offsetX = lerp(-12, -16, t);
      const offsetY = lerp(6.8, 8.5, t);
      const offsetZ = lerp(-14, 18, t);
      outPos.set(vanPos.x + offsetX, offsetY, vanPos.z + offsetZ);
      outLook.set(vanPos.x + 5, 1.8, vanPos.z);
    } else if (p < 0.59) {
      // Scene 3: Hotel Supply (arrival at receiving bay -> reveal grand hotel architecture)
      const t = smoothstep(0.43, 0.59, p);
      if (t < 0.55) {
        const sub = t / 0.55;
        outPos.set(lerp(18, 25, sub), lerp(8.5, 6.2, sub), lerp(16, -24, sub));
        outLook.set(lerp(34, 40, sub), lerp(2.2, 3.2, sub), lerp(-10, -7, sub));
      } else {
        const sub = (t - 0.55) / 0.45;
        outPos.set(lerp(25, 58, sub), lerp(6.2, 9.2, sub), lerp(-24, 26, sub));
        outLook.set(lerp(40, 52, sub), lerp(3.2, 3.4, sub), lerp(-7, 3, sub));
      }
    } else if (p < 0.74) {
      // Scene 4: Outgoing Hotel Orders (restaurant terrace -> motorbike dispatch)
      const t = smoothstep(0.59, 0.74, p);
      outPos.set(lerp(58, 69, t), lerp(9.2, 5.2, t), lerp(26, 20, t));
      outLook.set(lerp(52, bikePos.x + 2, t), lerp(3.4, 1.6, t), lerp(3, bikePos.z, t));
    } else if (p < 0.88) {
      // Scene 5: Last-Mile Urban Delivery (dynamic courier tracking -> customer stoop)
      const t = smoothstep(0.74, 0.88, p);
      if (t < 0.72) {
        const sub = t / 0.72;
        outPos.set(
          bikePos.x - 11 + sub * 2,
          lerp(5.2, 6.2, sub),
          bikePos.z + lerp(13, 14, sub)
        );
        outLook.set(bikePos.x + 4, 1.6, bikePos.z - 1.5);
      } else {
        const sub = (t - 0.72) / 0.28;
        outPos.set(lerp(bikePos.x - 9, 123, sub), lerp(6.2, 5.2, sub), lerp(bikePos.z + 14, 10, sub));
        outLook.set(lerp(bikePos.x + 4, 132.5, sub), lerp(1.6, 2.2, sub), lerp(bikePos.z - 1.5, -7.5, sub));
      }
    } else {
      // Scene 6: Company Impact Wide Panoramic Network Vista
      const t = smoothstep(0.88, 0.96, p);
      outPos.set(lerp(123, 12, t), lerp(5.2, 72, t), lerp(10, 148, t));
      outLook.set(lerp(132.5, 8, t), lerp(2.2, 4, t), lerp(-7.5, -2, t));
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
