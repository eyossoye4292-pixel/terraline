import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { JOURNEY_SCENES } from './data/journeyData';
import { LogisticsCanvas } from './components/three/LogisticsCanvas';
import { Navbar } from './components/Navbar';
import { StoryOverlay } from './components/StoryOverlay';
import { Footer } from './components/Footer';
import { ContactModal } from './components/ContactModal';
import { FallbackExperience } from './components/FallbackExperience';

gsap.registerPlugin(ScrollTrigger);

function hasWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

export default function App() {
  const scrollTrackRef = useRef<HTMLDivElement | null>(null);
  const footerWrapperRef = useRef<HTMLDivElement | null>(null);
  const targetProgressRef = useRef(0);
  const lastUiProgressRef = useRef(-1);

  const [webglReady] = useState<boolean>(() => hasWebGLSupport());
  const [contextLost, setContextLost] = useState(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [progress, setProgress] = useState(0);
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [footerVisible, setFooterVisible] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  const updateActiveScene = useCallback((p: number) => {
    if (Math.abs(p - lastUiProgressRef.current) > 0.003) {
      lastUiProgressRef.current = p;
      setProgress(p);
    }
    let matched = 0;
    for (let i = 0; i < JOURNEY_SCENES.length; i++) {
      const s = JOURNEY_SCENES[i];
      if (p >= s.progressStart && (p < s.progressEnd || i === JOURNEY_SCENES.length - 1)) {
        matched = i;
        break;
      }
    }
    setActiveSceneIndex((prev) => (prev !== matched ? matched : prev));
  }, []);

  useEffect(() => {
    if (!webglReady || !scrollTrackRef.current) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    motionQuery.addEventListener('change', handleMotionChange);

    // Master GSAP ScrollTrigger scrubbing the continuous 3D journey
    const st = ScrollTrigger.create({
      trigger: scrollTrackRef.current,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        targetProgressRef.current = self.progress;
      },
    });

    // Footer visibility trigger to gracefully clear overlay cards when footer enters
    let footerTrigger: ScrollTrigger | null = null;
    if (footerWrapperRef.current) {
      footerTrigger = ScrollTrigger.create({
        trigger: footerWrapperRef.current,
        start: 'top 85%',
        end: 'bottom bottom',
        onEnter: () => setFooterVisible(true),
        onLeaveBack: () => setFooterVisible(false),
      });
    }

    return () => {
      st.kill();
      footerTrigger?.kill();
      motionQuery.removeEventListener('change', handleMotionChange);
    };
  }, [webglReady]);

  const handleNavigate = useCallback(
    (targetProgress: number) => {
      if (!webglReady || contextLost) return;

      if (targetProgress >= 0.995 && footerWrapperRef.current) {
        footerWrapperRef.current.scrollIntoView({ behavior: 'smooth' });
        return;
      }

      const track = scrollTrackRef.current;
      if (!track) return;
      const maxScroll = Math.max(track.offsetHeight - window.innerHeight, 1);
      const targetY = track.offsetTop + maxScroll * targetProgress;

      window.scrollTo({
        top: targetY,
        behavior: 'smooth',
      });
    },
    [webglReady, contextLost]
  );

  const activeSectionId = JOURNEY_SCENES[activeSceneIndex]?.id || 'hero';

  if (!webglReady || contextLost) {
    return (
      <div className="min-h-screen bg-[#E0F2FE]">
        <Navbar
          activeSectionId={activeSectionId}
          onNavigate={handleNavigate}
          onOpenGetStarted={() => setContactOpen(true)}
        />
        <FallbackExperience onOpenContact={() => setContactOpen(true)} />
        <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#0B192C]">
      {/* React Three Fiber + Drei Photorealistic 3D Scene */}
      <LogisticsCanvas
        targetProgressRef={targetProgressRef}
        reducedMotion={reducedMotion}
        onProgressChange={updateActiveScene}
        onContextLost={() => setContextLost(true)}
        onContextRestored={() => setContextLost(false)}
      />

      {/* Persistent Top Floating Navbar */}
      <Navbar
        activeSectionId={footerVisible ? 'footer' : activeSectionId}
        onNavigate={handleNavigate}
        onOpenGetStarted={() => setContactOpen(true)}
      />

      {/* Synchronized Narrative Overlay & Scroll Progress */}
      <StoryOverlay
        progress={progress}
        activeSceneIndex={activeSceneIndex}
        footerVisible={footerVisible}
        onJumpToProgress={handleNavigate}
      />

      {/* Continuous Scroll Track Driving GSAP ScrollTrigger */}
      <main>
        <div
          ref={scrollTrackRef}
          className="relative z-10 pointer-events-none"
          style={{ height: '720vh' }}
        >
          {JOURNEY_SCENES.map((scene) => (
            <section
              key={scene.id}
              id={scene.id}
              aria-label={scene.chapterLabel}
              className="h-screen w-full"
            />
          ))}
        </div>

        {/* Architectural Footer Ending the 3D Journey */}
        <div ref={footerWrapperRef} className="relative z-30">
          <Footer
            onNavigate={handleNavigate}
            onOpenContact={() => setContactOpen(true)}
          />
        </div>
      </main>

      {/* Contact / Get Started Modal */}
      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
    </div>
  );
}
