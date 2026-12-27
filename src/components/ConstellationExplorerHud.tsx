import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ConstellationLayerMode,
  ConstellationStarNode,
  HoveredStarState,
  PersonalizedConstellation,
} from '../types/cosmic';

interface ConstellationExplorerHudProps {
  constellation: PersonalizedConstellation;
  hoveredStar: HoveredStarState | null;
  selectedStar: ConstellationStarNode | null;
  layerMode: ConstellationLayerMode;
  explorerFullscreen: boolean;
  onSelectStar: (starId: string | null) => void;
  onChangeLayerMode: (mode: ConstellationLayerMode) => void;
  onReplayFormation: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  onToggleFullscreen: () => void;
  onScrollToStory: () => void;
}

export function ConstellationExplorerHud({
  constellation,
  hoveredStar,
  selectedStar,
  layerMode,
  explorerFullscreen,
  onSelectStar,
  onChangeLayerMode,
  onReplayFormation,
  onZoomIn,
  onZoomOut,
  onResetView,
  onToggleFullscreen,
  onScrollToStory,
}: ConstellationExplorerHudProps) {
  const visibleStars =
    layerMode === 'astronomical'
      ? constellation.stars.filter((s) => s.origin === 'astronomical')
      : constellation.stars;

  const cycleStar = (dir: 1 | -1) => {
    if (visibleStars.length === 0) return;
    const currentIdx = selectedStar
      ? visibleStars.findIndex((s) => s.id === selectedStar.id)
      : -1;
    const nextIdx =
      currentIdx === -1
        ? 0
        : (currentIdx + dir + visibleStars.length) % visibleStars.length;
    onSelectStar(visibleStars[nextIdx].id);
  };

  return (
    <>
      {/* Hover Tooltip tracking pointer */}
      <AnimatePresence>
        {hoveredStar && (
          <motion.div
            key={hoveredStar.star.id}
            className="star-hover-tooltip"
            style={{
              left: Math.min(hoveredStar.screenX + 18, window.innerWidth - 230),
              top: Math.max(hoveredStar.screenY - 18, 72),
            }}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.14 }}
          >
            <div className="tooltip-top">
              <span
                className={`legend-dot ${
                  hoveredStar.star.origin === 'personal'
                    ? 'legend-dot-personal'
                    : 'legend-dot-astro'
                }`}
              />
              <span className="tooltip-name">{hoveredStar.star.name}</span>
            </div>
            <div className="tooltip-sub">
              <span>{hoveredStar.star.designation}</span>
              {hoveredStar.star.distanceLy !== null && (
                <span> · {hoveredStar.star.distanceLy} ly</span>
              )}
            </div>
            <div className="tooltip-cta">Click star to inspect</div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Interactive Observatory Bar (docked inside Observatory stage) */}
      <div className="explorer-bottom-dock">
        <div className="explorer-interaction-hint">
          Drag sky to orbit · Click any star for coordinates &amp; lore
        </div>

        <motion.div
          className={`explorer-toolbar glass-card ${explorerFullscreen ? 'explorer-toolbar-expanded' : ''}`}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="explorer-toolbar-group">
            <button
              type="button"
              className={`tool-pill ${layerMode === 'combined' ? 'active' : ''}`}
              onClick={() => onChangeLayerMode('combined')}
              title="Show real astronomical stars plus personal birth signature"
            >
              <Sparkles size={14} />
              <span>Combined</span>
            </button>
            <button
              type="button"
              className={`tool-pill ${layerMode === 'astronomical' ? 'active' : ''}`}
              onClick={() => onChangeLayerMode('astronomical')}
              title="Show only authentic astronomical star coordinates"
            >
              <Eye size={14} />
              <span>Astronomical Only</span>
            </button>
          </div>

          <div className="toolbar-divider" />

          <div className="explorer-toolbar-group">
            <button
              type="button"
              className="tool-icon-btn"
              onClick={onZoomIn}
              title="Zoom in"
              aria-label="Zoom in on constellation"
            >
              <ZoomIn size={16} />
            </button>
            <button
              type="button"
              className="tool-icon-btn"
              onClick={onZoomOut}
              title="Zoom out"
              aria-label="Zoom out from constellation"
            >
              <ZoomOut size={16} />
            </button>
            <button
              type="button"
              className="tool-icon-btn"
              onClick={onResetView}
              title="Reset camera angle"
              aria-label="Reset camera view"
            >
              <RotateCcw size={15} />
            </button>
            <button
              type="button"
              className="tool-pill"
              onClick={onReplayFormation}
              title="Animate connecting lines again"
            >
              <RefreshCw size={14} />
              <span>Animate Lines</span>
            </button>
          </div>

          <div className="toolbar-divider" />

          <div className="explorer-toolbar-group">
            <button
              type="button"
              className={`tool-pill ${explorerFullscreen ? 'active-gold' : ''}`}
              onClick={onToggleFullscreen}
            >
              {explorerFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              <span>{explorerFullscreen ? 'Exit 3D Lock' : '3D Wheel Zoom'}</span>
            </button>

            {explorerFullscreen && (
              <button
                type="button"
                className="tool-pill"
                onClick={onScrollToStory}
              >
                <span>Back to Chronicle</span>
              </button>
            )}
          </div>
        </motion.div>
      </div>

      {/* Selected Star Inspector Card */}
      <AnimatePresence>
        {selectedStar && (
          <motion.aside
            key={selectedStar.id}
            className="glass-card star-inspector-card"
            initial={{ opacity: 0, x: 24, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24, scale: 0.96 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Selected star details"
          >
            <div className="inspector-head">
              <span
                className={`origin-badge ${
                  selectedStar.origin === 'astronomical'
                    ? 'origin-astro'
                    : 'origin-personal'
                }`}
              >
                {selectedStar.origin === 'astronomical'
                  ? 'ASTRONOMICAL CATALOG STAR'
                  : 'PERSONAL BIRTH SIGNATURE'}
              </span>

              <button
                type="button"
                className="inspector-close"
                onClick={() => onSelectStar(null)}
                aria-label="Close star inspector"
              >
                <X size={16} />
              </button>
            </div>

            <h3 className="inspector-star-name">{selectedStar.name}</h3>
            <p className="inspector-designation">{selectedStar.designation}</p>

            <div className="inspector-metrics">
              <div className="inspector-stat">
                <span>Right Ascension</span>
                <strong>{selectedStar.raDisplay}</strong>
              </div>
              <div className="inspector-stat">
                <span>Declination</span>
                <strong>{selectedStar.decDisplay}</strong>
              </div>
              <div className="inspector-stat">
                <span>Magnitude</span>
                <strong>{selectedStar.magnitude.toFixed(2)} mag</strong>
              </div>
              <div className="inspector-stat">
                <span>{selectedStar.distanceLy !== null ? 'Distance' : 'Classification'}</span>
                <strong>
                  {selectedStar.distanceLy !== null
                    ? `${selectedStar.distanceLy} ly`
                    : selectedStar.spectralType}
                </strong>
              </div>
            </div>

            {selectedStar.origin === 'astronomical' && (
              <div className="inspector-spectral-line">
                Spectral Class: <span>{selectedStar.spectralType}</span>
              </div>
            )}

            <p className="inspector-lore">{selectedStar.lore}</p>

            {selectedStar.personalDerivation && (
              <div className="inspector-derivation">
                <strong>Deterministic Basis:</strong> {selectedStar.personalDerivation}
              </div>
            )}

            <div className="inspector-nav">
              <button
                type="button"
                className="tool-pill"
                onClick={() => cycleStar(-1)}
              >
                <ChevronLeft size={14} />
                <span>Prev Star</span>
              </button>
              <button
                type="button"
                className="tool-pill"
                onClick={() => cycleStar(1)}
              >
                <span>Next Star</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
