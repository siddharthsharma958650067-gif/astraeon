import { RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { ExperiencePhase } from '../types/cosmic';

interface TopHudProps {
  phase: ExperiencePhase;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onStartAgain: () => void;
  explorerFullscreen: boolean;
  onToggleExplorerFullscreen?: () => void;
}

export function TopHud({
  phase,
  soundEnabled,
  onToggleSound,
  onStartAgain,
  explorerFullscreen,
}: TopHudProps) {
  return (
    <header className="top-hud">
      <div className="top-hud-left">
        <div className="brand-mark" aria-label="ASTRAEON">
          <span className="brand-star" aria-hidden="true">✦</span>
          <span className="brand-wordmark">ASTRAEON</span>
        </div>

        {phase !== 'landing' && (
          <span className="phase-pill">
            {phase === 'traveling' && 'Hyperspace Transit'}
            {phase === 'forming' && 'Aligning Stars'}
            {phase === 'revealed' && (explorerFullscreen ? '3D Planetarium Mode' : 'Cosmic Observatory')}
          </span>
        )}
      </div>

      <div className="top-hud-right">
        {phase === 'revealed' && (
          <button
            type="button"
            className="hud-btn hud-btn-ghost"
            onClick={onStartAgain}
            title="Start again with new birth information"
          >
            <RotateCcw size={15} />
            <span>Start Again</span>
          </button>
        )}

        <button
          type="button"
          className={`hud-btn ${soundEnabled ? 'hud-btn-sound-on' : 'hud-btn-ghost'}`}
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Turn cosmic sound off' : 'Turn cosmic sound on'}
        >
          {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          <span>Sound {soundEnabled ? 'ON' : 'OFF'}</span>
          {soundEnabled && (
            <span className="sound-bars" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
