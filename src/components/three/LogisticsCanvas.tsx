import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import * as THREE from 'three';
import { createBikeCurve, createVanCurve } from '../../three/terrain';
import { AtmosphereAndLights } from './AtmosphereAndLights';
import { TerrainAndRoad } from './TerrainAndRoad';
import { VanActor, MotorbikeActor } from './VehiclesR3F';
import { FarmSceneR3F } from './FarmSceneR3F';
import { HotelAndUrbanR3F } from './HotelAndUrbanR3F';

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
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

interface SceneDirectorProps {
  targetProgressRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
  onProgressChange: (p: number) => void;
  isSoftwareGl: boolean;
}

const SceneDirector: React.FC<SceneDirectorProps> = ({
  targetProgressRef,
  reducedMotion,
  onProgressChange,
  isSoftwareGl,
}) => {
  const { camera, size } = useThree();
  const vanCurve = useMemo(() => createVanCurve(), []);
  const bikeCurve = useMemo(() => createBikeCurve(), []);

  const smoothedProgressRef = useRef(0);
  const vanPosRef = useRef(new THREE.Vector3(-60, 0.04, 24));
  const bikePosRef = useRef(new THREE.Vector3(46, 0.04, 18));
  const sunTargetRef = useRef(new THREE.Vector3(-90, 0, 4));

  const camPos = useRef(new THREE.Vector3(-72, 10.2, 38));
  const camLook = useRef(new THREE.Vector3(-90, 2.2, 4));
  const _targetPos = useMemo(() => new THREE.Vector3(), []);
  const _targetLook = useMemo(() => new THREE.Vector3(), []);

  // Adapt camera FOV cleanly for portrait mobile screens
  useEffect(() => {
    const persp = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(size.height, 1);
    persp.fov = aspect < 0.85 ? 54 : 38;
    persp.updateProjectionMatrix();
  }, [camera, size]);

  useFrame((_, rawDt) => {
    const dt = Math.min(Math.max(rawDt, 0.001), 0.1);
    const targetP = targetProgressRef.current;

    if (reducedMotion) {
      smoothedProgressRef.current = targetP;
    } else {
      smoothedProgressRef.current = THREE.MathUtils.damp(
        smoothedProgressRef.current,
        targetP,
        5.5,
        dt
      );
    }

    const p = smoothedProgressRef.current;
    onProgressChange(p);

    const vp = vanPosRef.current;
    const bp = bikePosRef.current;

    // Cinematic grounded camera perspective across all 7 story beats
    if (p < 0.09) {
      const t = smoothstep(0.0, 0.09, p);
      _targetPos.set(lerp(-72, -80, t), lerp(10.2, 6.8, t), lerp(38, 19, t));
      _targetLook.set(lerp(-90, -94, t), lerp(2.2, 1.9, t), lerp(4.5, 4, t));
    } else if (p < 0.24) {
      const t = smoothstep(0.09, 0.24, p);
      _targetPos.set(lerp(-80, -85, t), lerp(6.8, 5.4, t), lerp(19, -12, t));
      _targetLook.set(lerp(-94, -93, t), lerp(1.9, 1.6, t), lerp(4, 1.5, t));
    } else if (p < 0.43) {
      const t = smoothstep(0.24, 0.43, p);
      _targetPos.set(vp.x + lerp(-12, -15, t), lerp(5.2, 6.8, t), vp.z + lerp(-12, 15, t));
      _targetLook.set(vp.x + 4, 1.5, vp.z);
    } else if (p < 0.59) {
      const t = smoothstep(0.43, 0.59, p);
      if (t < 0.55) {
        const sub = t / 0.55;
        _targetPos.set(lerp(18, 25, sub), lerp(6.8, 5.2, sub), lerp(14, -22, sub));
        _targetLook.set(lerp(34, 41, sub), lerp(1.8, 3.0, sub), lerp(-10, -7, sub));
      } else {
        const sub = (t - 0.55) / 0.45;
        _targetPos.set(lerp(25, 57, sub), lerp(5.2, 7.6, sub), lerp(-22, 24, sub));
        _targetLook.set(lerp(41, 52, sub), lerp(3.0, 3.2, sub), lerp(-7, 3, sub));
      }
    } else if (p < 0.74) {
      const t = smoothstep(0.59, 0.74, p);
      _targetPos.set(lerp(57, 68, t), lerp(7.6, 4.4, t), lerp(24, 18, t));
      _targetLook.set(lerp(52, bp.x + 2, t), lerp(3.2, 1.5, t), lerp(3, bp.z, t));
    } else if (p < 0.88) {
      const t = smoothstep(0.74, 0.88, p);
      if (t < 0.72) {
        const sub = t / 0.72;
        _targetPos.set(bp.x - 10 + sub * 2, lerp(4.4, 5.0, sub), bp.z + lerp(11, 12, sub));
        _targetLook.set(bp.x + 4, 1.4, bp.z - 1.5);
      } else {
        const sub = (t - 0.72) / 0.28;
        _targetPos.set(lerp(bp.x - 8, 123, sub), lerp(5.0, 4.2, sub), lerp(bp.z + 12, 8.5, sub));
        _targetLook.set(lerp(bp.x + 4, 132.5, sub), lerp(1.4, 2.0, sub), lerp(bp.z - 1.5, -7.5, sub));
      }
    } else {
      const t = smoothstep(0.88, 0.96, p);
      _targetPos.set(lerp(123, 12, t), lerp(4.2, 68, t), lerp(8.5, 144, t));
      _targetLook.set(lerp(132.5, 8, t), lerp(2.0, 4, t), lerp(-7.5, -2, t));
    }

    if (reducedMotion) {
      camPos.current.copy(_targetPos);
      camLook.current.copy(_targetLook);
    } else {
      camPos.current.x = THREE.MathUtils.damp(camPos.current.x, _targetPos.x, 6, dt);
      camPos.current.y = THREE.MathUtils.damp(camPos.current.y, _targetPos.y, 6, dt);
      camPos.current.z = THREE.MathUtils.damp(camPos.current.z, _targetPos.z, 6, dt);
      camLook.current.x = THREE.MathUtils.damp(camLook.current.x, _targetLook.x, 6, dt);
      camLook.current.y = THREE.MathUtils.damp(camLook.current.y, _targetLook.y, 6, dt);
      camLook.current.z = THREE.MathUtils.damp(camLook.current.z, _targetLook.z, 6, dt);
    }

    camera.position.copy(camPos.current);
    camera.lookAt(camLook.current);
    sunTargetRef.current.copy(camLook.current);
  });

  return (
    <>
      <AtmosphereAndLights sunTargetRef={sunTargetRef} isSoftwareGl={isSoftwareGl} />
      <TerrainAndRoad />
      <Suspense fallback={null}>
        <FarmSceneR3F smoothedProgressRef={smoothedProgressRef} />
        <HotelAndUrbanR3F smoothedProgressRef={smoothedProgressRef} />
        <VanActor
          vanCurve={vanCurve}
          smoothedProgressRef={smoothedProgressRef}
          vanPosRef={vanPosRef}
        />
        <MotorbikeActor
          bikeCurve={bikeCurve}
          smoothedProgressRef={smoothedProgressRef}
          bikePosRef={bikePosRef}
        />
      </Suspense>
    </>
  );
};

const ProgressiveLoaderHUD: React.FC = () => {
  const { active, progress } = useProgress();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!active && progress >= 100) {
      const id = window.setTimeout(() => setDismissed(true), 350);
      return () => clearTimeout(id);
    }
  }, [active, progress]);

  if (dismissed) return null;

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#0B192C] flex flex-col items-center justify-center px-6 transition-opacity duration-500 ${
        !active && progress >= 100 ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="w-full max-w-sm text-center">
        <p className="font-display text-lg font-semibold text-white tracking-tight">
          Loading 3D Environment
        </p>
        <p className="mt-1 text-xs text-slate-300">
          Preparing terrain, vehicles, and architectural models
        </p>
        <div className="mt-5 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#38A169] transition-all duration-150"
            style={{ width: `${Math.round(progress)}%` }}
          />
        </div>
        <p className="mt-2 text-xs font-medium text-slate-400 tabular-nums">
          {Math.round(progress)}%
        </p>
      </div>
    </div>
  );
};

interface LogisticsCanvasProps {
  targetProgressRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
  onProgressChange: (p: number) => void;
  onContextLost: () => void;
  onContextRestored: () => void;
}

export const LogisticsCanvas: React.FC<LogisticsCanvasProps> = ({
  targetProgressRef,
  reducedMotion,
  onProgressChange,
  onContextLost,
  onContextRestored,
}) => {
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);

  return (
    <div className="fixed inset-0 z-0 w-full h-full">
      <ProgressiveLoaderHUD />
      <Canvas
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 1 : [1, 2]}
        camera={{ fov: 38, near: 0.5, far: 750, position: [-72, 10.2, 38] }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.02,
        }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            onContextLost();
          });
          gl.domElement.addEventListener('webglcontextrestored', () => {
            onContextRestored();
          });
        }}
      >
        <SceneDirector
          targetProgressRef={targetProgressRef}
          reducedMotion={reducedMotion}
          onProgressChange={onProgressChange}
          isSoftwareGl={isSoftwareGl}
        />
      </Canvas>
    </div>
  );
};
