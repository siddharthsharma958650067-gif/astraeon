import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { cosmicAudio } from './audio/cosmicAudio';
import { ConstellationExplorerHud } from './components/ConstellationExplorerHud';
import { CosmicJourneySections } from './components/CosmicJourneySections';
import { CosmicRevealPanel } from './components/CosmicRevealPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPortal } from './components/LandingPortal';
import { LoadingOverlay } from './components/LoadingOverlay';
import { TopHud } from './components/TopHud';
import { TransitionOverlay } from './components/TransitionOverlay';
import { UniverseCanvas, UniverseCanvasHandle } from './three/UniverseCanvas';
import {
  BirthInput,
  ConstellationLayerMode,
  ConstellationStarNode,
  ExperiencePhase,
  HoveredStarState,
  PersonalizedConstellation,
} from './types/cosmic';
import { detectQualityTier, generatePersonalizedConstellation } from './utils/astronomy';

export function App() {
  const canvasRef = useRef<UniverseCanvasHandle | null>(null);
  const quality = useMemo(() => detectQualityTier(), []);

  const [sceneReady, setSceneReady] = useState(false);
  const [phase, setPhase] = useState<ExperiencePhase>('landing');
  const [transitStatus, setTransitStatus] = useState('');
  const [constellation, setConstellation] = useState<PersonalizedConstellation | null>(null);
  const [lastInput, setLastInput] = useState<BirthInput | undefined>(undefined);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [layerMode, setLayerMode] = useState<ConstellationLayerMode>('combined');
  const [hoveredStar, setHoveredStar] = useState<HoveredStarState | null>(null);
  const [selectedStar, setSelectedStar] = useState<ConstellationStarNode | null>(null);
  const [explorerFullscreen, setExplorerFullscreen] = useState(false);

  // Lock page scroll while in traveling/forming or full 3D wheel-zoom Explorer mode
  useEffect(() => {
    const lockScroll = phase === 'traveling' || phase === 'forming' || explorerFullscreen;
    document.body.style.overflow = lockScroll ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [phase, explorerFullscreen]);

  // Escape key exits 3D wheel-zoom explorer or closes star inspector
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedStar) {
          canvasRef.current?.selectStarById(null);
        } else if (explorerFullscreen) {
          setExplorerFullscreen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedStar, explorerFullscreen]);

  useEffect(() => {
    return () => {
      cosmicAudio.dispose();
    };
  }, []);

  const handleToggleSound = useCallback(async () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    await cosmicAudio.setEnabled(next);
  }, [soundEnabled]);

  const handleLandingSubmit = useCallback(
    async (input: BirthInput) => {
      // Unlock Web Audio cleanly inside user submission gesture
      if (soundEnabled) {
        await cosmicAudio.unlock();
        cosmicAudio.playHyperspaceTransition();
      }

      const generated = generatePersonalizedConstellation(input);
      setLastInput(input);
      setConstellation(generated);
      setLayerMode('combined');
      setSelectedStar(null);
      setHoveredStar(null);
      setExplorerFullscreen(false);
      setPhase('traveling');
      setTransitStatus('Leaving Earth’s horizon…');

      window.scrollTo({ top: 0, behavior: 'auto' });

      canvasRef.current?.startJourney(generated, {
        onWarpStatus: (msg) => {
          setTransitStatus(msg);
          if (msg.startsWith('Approaching')) {
            setPhase('forming');
          }
        },
        onStarWake: (idx) => {
          cosmicAudio.playStarShimmer(idx);
        },
        onEdgeConnect: (idx, isPersonal) => {
          cosmicAudio.playEdgePulse(idx, isPersonal);
        },
        onFormationComplete: () => {
          cosmicAudio.playCompletionChord();
          setPhase('revealed');
        },
        onStarHover: (hovered) => {
          setHoveredStar(hovered);
        },
        onStarSelect: (star) => {
          if (star) {
            cosmicAudio.playInspectChime(star.origin === 'personal');
          }
          setSelectedStar(star);
        },
      });
    },
    [soundEnabled],
  );

  const handleReplayFormation = useCallback(async () => {
    if (soundEnabled) await cosmicAudio.unlock();
    canvasRef.current?.replayFormation();
  }, [soundEnabled]);

  const handleChangeLayerMode = useCallback((mode: ConstellationLayerMode) => {
    setLayerMode(mode);
    canvasRef.current?.setLayerMode(mode);
    if (mode === 'astronomical' && selectedStar?.origin === 'personal') {
      canvasRef.current?.selectStarById(null);
    }
  }, [selectedStar]);

  const handleSelectStar = useCallback((starId: string | null) => {
    canvasRef.current?.selectStarById(starId);
  }, []);

  const handleEnterFullscreenExplorer = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setExplorerFullscreen(true);
  }, []);

  const handleScrollToChronicle = useCallback(() => {
    setExplorerFullscreen(false);
    window.setTimeout(() => {
      const target = document.getElementById('cosmic-chronicle');
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  }, []);

  const handleStartAgain = useCallback(() => {
    setExplorerFullscreen(false);
    setSelectedStar(null);
    setHoveredStar(null);
    setConstellation(null);
    setLastInput(undefined);
    setPhase('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    canvasRef.current?.resetToLanding();
  }, []);

  const sceneCallbacks = useMemo(
    () => ({
      onWarpStatus: (msg: string) => setTransitStatus(msg),
      onStarWake: (idx: number) => cosmicAudio.playStarShimmer(idx),
      onEdgeConnect: (idx: number, isP: boolean) => cosmicAudio.playEdgePulse(idx, isP),
      onFormationComplete: () => {
        cosmicAudio.playCompletionChord();
        setPhase('revealed');
      },
      onStarHover: (hovered: HoveredStarState | null) => setHoveredStar(hovered),
      onStarSelect: (star: ConstellationStarNode | null) => {
        if (star) cosmicAudio.playInspectChime(star.origin === 'personal');
        setSelectedStar(star);
      },
    }),
    [],
  );

  return (
    <ErrorBoundary>
      <div className="astraeon-root">
        <LoadingOverlay visible={!sceneReady} />

        <UniverseCanvas
          ref={canvasRef}
          quality={quality}
          callbacks={sceneCallbacks}
          onReady={() => setSceneReady(true)}
          interactiveWheelZoom={phase === 'revealed' && explorerFullscreen}
        />

        <div className="ui-stage">
          <TopHud
            phase={phase}
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleSound}
            onStartAgain={handleStartAgain}
            explorerFullscreen={explorerFullscreen}
          />

          <AnimatePresence mode="wait">
            {phase === 'landing' && (
              <LandingPortal
                key="landing-portal"
                visible={phase === 'landing'}
                initialValues={lastInput}
                onSubmit={handleLandingSubmit}
              />
            )}
          </AnimatePresence>

          <TransitionOverlay phase={phase} statusMessage={transitStatus} />

          {phase === 'revealed' && constellation && (
            <>
              <section
                className={`observatory-stage ${explorerFullscreen ? 'observatory-fullscreen' : ''}`}
                aria-label="3D Constellation Observatory"
              >
                <div className="observatory-main-row">
                  {!explorerFullscreen && (
                    <CosmicRevealPanel
                      constellation={constellation}
                      onEnterExplorer={handleEnterFullscreenExplorer}
                      onScrollToStory={handleScrollToChronicle}
                    />
                  )}
                </div>

                <ConstellationExplorerHud
                  constellation={constellation}
                  hoveredStar={hoveredStar}
                  selectedStar={selectedStar}
                  layerMode={layerMode}
                  explorerFullscreen={explorerFullscreen}
                  onSelectStar={handleSelectStar}
                  onChangeLayerMode={handleChangeLayerMode}
                  onReplayFormation={handleReplayFormation}
                  onZoomIn={() => canvasRef.current?.zoomBy(0.78)}
                  onZoomOut={() => canvasRef.current?.zoomBy(1.28)}
                  onResetView={() => canvasRef.current?.resetCameraView()}
                  onToggleFullscreen={() => setExplorerFullscreen((prev) => !prev)}
                  onScrollToStory={handleScrollToChronicle}
                />
              </section>

              {!explorerFullscreen && (
                <CosmicJourneySections
                  constellation={constellation}
                  layerMode={layerMode}
                  selectedStar={selectedStar}
                  onSelectStar={handleSelectStar}
                  onChangeLayerMode={handleChangeLayerMode}
                  onLaunchFullscreenExplorer={handleEnterFullscreenExplorer}
                  onReplayFormation={handleReplayFormation}
                  onStartAgain={handleStartAgain}
                />
              )}
            </>
          )}
        </div>
      </div>
    </ErrorBoundary>
  );
}

export default App;
