import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  ConstellationLayerMode,
  ConstellationStarNode,
  HoveredStarState,
  PersonalizedConstellation,
  QualityTier,
} from '../types/cosmic';
import { SceneCallbacks, UniverseScene } from '../three/UniverseScene';

export interface UniverseCanvasHandle {
  startJourney: (constellation: PersonalizedConstellation, callbacks?: SceneCallbacks) => void;
  replayFormation: () => void;
  setLayerMode: (mode: ConstellationLayerMode) => void;
  zoomBy: (factor: number) => void;
  resetCameraView: () => void;
  selectStarById: (starId: string | null) => void;
  resetToLanding: () => void;
}

interface UniverseCanvasProps {
  quality: QualityTier;
  callbacks: SceneCallbacks;
  onReady: () => void;
  interactiveWheelZoom: boolean;
}

function checkWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export const UniverseCanvas = forwardRef<UniverseCanvasHandle, UniverseCanvasProps>(
  ({ quality, callbacks, onReady, interactiveWheelZoom }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const sceneRef = useRef<UniverseScene | null>(null);
    const callbacksRef = useRef(callbacks);
    callbacksRef.current = callbacks;

    const [webglError, setWebglError] = useState<string | null>(null);

    useEffect(() => {
      const el = containerRef.current;
      if (!el) return undefined;

      if (!checkWebGLSupport()) {
        setWebglError('WebGL is unavailable in this browser or device configuration.');
        onReady();
        return undefined;
      }

      try {
        const instance = new UniverseScene(el, quality, {
          onWarpStatus: (msg) => callbacksRef.current.onWarpStatus?.(msg),
          onStarWake: (idx) => callbacksRef.current.onStarWake?.(idx),
          onEdgeConnect: (idx, isP) => callbacksRef.current.onEdgeConnect?.(idx, isP),
          onFormationComplete: () => callbacksRef.current.onFormationComplete?.(),
          onStarHover: (h: HoveredStarState | null) => callbacksRef.current.onStarHover?.(h),
          onStarSelect: (s: ConstellationStarNode | null) => callbacksRef.current.onStarSelect?.(s),
        });
        sceneRef.current = instance;

        // Give the GPU 1 frame to warm shaders before lifting loading curtain
        const timer = window.setTimeout(() => {
          onReady();
        }, 380);

        return () => {
          window.clearTimeout(timer);
          instance.dispose();
          sceneRef.current = null;
        };
      } catch (err) {
        setWebglError(
          err instanceof Error
            ? err.message
            : 'Unable to initialize the 3D WebGL universe.',
        );
        onReady();
        return undefined;
      }
      // Intentionally mount once for quality tier; quality tier is detected at mount
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [quality]);

    // Dynamically enable/disable OrbitControls mouse wheel zoom based on active Explorer lock
    useEffect(() => {
      sceneRef.current?.setWheelZoomEnabled(interactiveWheelZoom);
    }, [interactiveWheelZoom]);

    useImperativeHandle(ref, () => ({
      startJourney: (constellation, cbs) => sceneRef.current?.startJourney(constellation, cbs),
      replayFormation: () => sceneRef.current?.replayFormation(),
      setLayerMode: (mode) => sceneRef.current?.setLayerMode(mode),
      zoomBy: (factor) => sceneRef.current?.zoomBy(factor),
      resetCameraView: () => sceneRef.current?.resetCameraView(),
      selectStarById: (id) => sceneRef.current?.selectStarById(id),
      resetToLanding: () => sceneRef.current?.resetToLanding(),
    }));

    return (
      <div
        ref={containerRef}
        className="universe-canvas-host"
        aria-label="Interactive 3D cosmic environment"
      >
        {webglError && (
          <div className="webgl-fallback">
            <div className="glass-card webgl-fallback-card">
              <h3>Celestial Renderer Unavailable</h3>
              <p>{webglError}</p>
              <p className="muted-note">
                You can still calculate your constellation, read your story, and export your Cosmic Portrait below.
              </p>
            </div>
          </div>
        )}
      </div>
    );
  },
);

UniverseCanvas.displayName = 'UniverseCanvas';
