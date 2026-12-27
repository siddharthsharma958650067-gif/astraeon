import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Compass,
  Download,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Star,
  Telescope,
} from 'lucide-react';
import { buildCosmicStory, buildPersonalityProfile } from '../data/cosmicNarratives';
import {
  ConstellationLayerMode,
  ConstellationStarNode,
  PersonalizedConstellation,
} from '../types/cosmic';
import {
  PortraitTheme,
  downloadCosmicPortraitPng,
  renderCosmicPortraitCanvas,
} from '../utils/portraitRenderer';
import { ZodiacGlyph } from './ZodiacGlyph';

interface CosmicJourneySectionsProps {
  constellation: PersonalizedConstellation;
  layerMode: ConstellationLayerMode;
  selectedStar: ConstellationStarNode | null;
  onSelectStar: (starId: string) => void;
  onChangeLayerMode: (mode: ConstellationLayerMode) => void;
  onLaunchFullscreenExplorer: () => void;
  onReplayFormation: () => void;
  onStartAgain: () => void;
}

export function CosmicJourneySections({
  constellation,
  layerMode,
  selectedStar,
  onSelectStar,
  onChangeLayerMode,
  onLaunchFullscreenExplorer,
  onReplayFormation,
  onStartAgain,
}: CosmicJourneySectionsProps) {
  const personality = useMemo(() => buildPersonalityProfile(constellation), [constellation]);
  const story = useMemo(() => buildCosmicStory(constellation), [constellation]);

  const [portraitTheme, setPortraitTheme] = useState<PortraitTheme>('obsidian-gold');
  const [savedNotice, setSavedNotice] = useState(false);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const dest = previewCanvasRef.current;
    if (!dest) return;
    const offscreen = renderCosmicPortraitCanvas(constellation, portraitTheme);
    dest.width = offscreen.width;
    dest.height = offscreen.height;
    const ctx = dest.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, dest.width, dest.height);
      ctx.drawImage(offscreen, 0, 0);
    }
  }, [constellation, portraitTheme]);

  const handleSavePortrait = () => {
    downloadCosmicPortraitPng(constellation, portraitTheme);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2800);
  };

  return (
    <div id="cosmic-chronicle" className="chronicle-wrapper">
      {/* A. COSMIC PERSONALITY */}
      <motion.section
        className="chronicle-section"
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.18 }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="section-heading-block">
          <p className="eyebrow-gold">01 · ARCHETYPE &amp; TEMPERAMENT</p>
          <h2 className="section-title">COSMIC PERSONALITY</h2>
          <p className="section-subtitle">{personality.archetypeTitle}</p>
        </div>

        <div className="glass-card personality-card">
          <div className="personality-lead">
            <div className="personality-glyph-col">
              <ZodiacGlyph sign={constellation.zodiac.id} size={86} />
              <span className="personality-date-range">{constellation.zodiac.dateRangeLabel}</span>
            </div>
            <div className="personality-text-col">
              <p className="editorial-lead">{personality.overview}</p>
              <div className="trait-pills">
                {personality.strengths.map((trait) => (
                  <span key={trait} className="trait-pill">
                    <Sparkles size={12} />
                    <span>{trait}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="personality-columns">
            <div className="personality-subblock">
              <h3>Elemental Current · {constellation.zodiac.element}</h3>
              <p>{personality.elementalNote}</p>
            </div>
            <div className="personality-subblock">
              <h3>Traditional Ruler · {constellation.zodiac.rulingPlanet}</h3>
              <p>{personality.planetaryInfluence}</p>
            </div>
          </div>

          <div className="reflection-box">
            <span className="reflection-label">Celestial Reflection</span>
            <p>&ldquo;{personality.reflectionPrompt}&rdquo;</p>
          </div>

          <p className="astrology-disclaimer">{personality.disclaimer}</p>
        </div>
      </motion.section>

      {/* B. YOUR COSMIC STORY */}
      <motion.section
        className="chronicle-section"
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.16 }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="section-heading-block">
          <p className="eyebrow-gold">02 · CELESTIAL CHRONICLE</p>
          <h2 className="section-title">{story.heading}</h2>
          <p className="section-subtitle">{story.subtitle}</p>
        </div>

        <article className="glass-card story-card">
          <div className="story-chapters">
            {story.chapters.map((chapter) => (
              <div key={chapter.title} className="story-chapter">
                <h3 className="chapter-title">{chapter.title}</h3>
                {chapter.paragraphs.map((para) => (
                  <p key={para.slice(0, 28)} className="story-paragraph">
                    {para}
                  </p>
                ))}
              </div>
            ))}
          </div>

          <blockquote className="story-closing-quote">{story.closingQuote}</blockquote>
        </article>
      </motion.section>

      {/* C. EXPLORE YOUR CONSTELLATION */}
      <motion.section
        className="chronicle-section"
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="section-heading-block">
          <p className="eyebrow-gold">03 · INTERACTIVE PLANETARIUM</p>
          <h2 className="section-title">EXPLORE YOUR CONSTELLATION</h2>
          <p className="section-subtitle">
            Inspect every real J2000 catalog star and deterministic personal harmonic node in{' '}
            {constellation.zodiac.constellationName}
          </p>
        </div>

        <div className="glass-card explorer-summary-card">
          <div className="explorer-summary-top">
            <div className="explorer-summary-copy">
              <h3>Interactive 3D Sky Observatory</h3>
              <p>
                Enter full 3D planetarium mode to rotate freely around {constellation.zodiac.constellationName},
                zoom in on individual suns, watch the lines illuminate again, or toggle between real
                astronomical coordinates and your personalized birth layer.
              </p>
            </div>

            <div className="explorer-summary-actions">
              <button
                type="button"
                className="primary-cosmic-btn"
                onClick={onLaunchFullscreenExplorer}
              >
                <Compass size={16} />
                <span>Open 3D Explorer</span>
              </button>
              <button
                type="button"
                className="secondary-cosmic-btn"
                onClick={() => {
                  onReplayFormation();
                  onLaunchFullscreenExplorer();
                }}
              >
                <RefreshCw size={15} />
                <span>Animate Connections Again</span>
              </button>
            </div>
          </div>

          <div className="layer-filter-row">
            <span className="layer-filter-label">
              <Telescope size={14} />
              <span>Star Registry ({constellation.stars.length} stars):</span>
            </span>
            <div className="explorer-toolbar-group">
              <button
                type="button"
                className={`tool-pill ${layerMode === 'combined' ? 'active' : ''}`}
                onClick={() => onChangeLayerMode('combined')}
              >
                Combined View
              </button>
              <button
                type="button"
                className={`tool-pill ${layerMode === 'astronomical' ? 'active' : ''}`}
                onClick={() => onChangeLayerMode('astronomical')}
              >
                Astronomical Only
              </button>
            </div>
          </div>

          <div className="star-roster-grid">
            {constellation.stars
              .filter((s) => layerMode === 'combined' || s.origin === 'astronomical')
              .map((star) => {
                const isSelected = selectedStar?.id === star.id;
                return (
                  <button
                    key={star.id}
                    type="button"
                    className={`star-roster-item ${
                      star.origin === 'personal' ? 'is-personal' : 'is-astro'
                    } ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => {
                      onSelectStar(star.id);
                      onLaunchFullscreenExplorer();
                    }}
                  >
                    <div className="roster-item-head">
                      <span
                        className={`legend-dot ${
                          star.origin === 'personal' ? 'legend-dot-personal' : 'legend-dot-astro'
                        }`}
                      />
                      <span className="roster-star-name">{star.name}</span>
                      <Star size={12} className="roster-arrow" />
                    </div>
                    <div className="roster-item-meta">
                      <span>{star.designation}</span>
                      <span>
                        {star.distanceLy !== null
                          ? `${star.distanceLy} ly · ${star.magnitude.toFixed(1)}m`
                          : 'Birth Signature'}
                      </span>
                    </div>
                  </button>
                );
              })}
          </div>
        </div>
      </motion.section>

      {/* D. YOUR COSMIC PORTRAIT */}
      <motion.section
        className="chronicle-section"
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="section-heading-block">
          <p className="eyebrow-gold">04 · KEEPSAKE STAR CHART</p>
          <h2 className="section-title">YOUR COSMIC PORTRAIT</h2>
          <p className="section-subtitle">
            A high-resolution archival constellation chart inscribed with your name
          </p>
        </div>

        <div className="glass-card portrait-card">
          <div className="portrait-canvas-frame">
            <canvas
              ref={previewCanvasRef}
              className="portrait-preview-canvas"
              aria-label={`Cosmic Portrait for ${constellation.input.fullName}`}
            />
          </div>

          <div className="portrait-controls-col">
            <p className="eyebrow-gold">ARCHIVAL EDITION</p>
            <h3>{constellation.input.fullName}</h3>
            <p className="portrait-desc">
              Generated at 1600 × 2000 px with your exact {constellation.zodiac.constellationName}{' '}
              coordinates, seeded celestial background stars, and deterministic personal birth nodes.
            </p>

            <div className="portrait-theme-picker">
              <span className="theme-picker-label">Chart Palette</span>
              <div className="explorer-toolbar-group">
                <button
                  type="button"
                  className={`tool-pill ${portraitTheme === 'obsidian-gold' ? 'active-gold' : ''}`}
                  onClick={() => setPortraitTheme('obsidian-gold')}
                >
                  Obsidian Gold
                </button>
                <button
                  type="button"
                  className={`tool-pill ${portraitTheme === 'nebula-violet' ? 'active' : ''}`}
                  onClick={() => setPortraitTheme('nebula-violet')}
                >
                  Nebula Violet
                </button>
              </div>
            </div>

            <div className="portrait-metadata-list">
              <div>
                <span>Signature ID</span>
                <strong className="mono-sm">{constellation.signatureCode}</strong>
              </div>
              <div>
                <span>Harmonic Note</span>
                <strong>{constellation.personalMetrics.harmonicFrequencyHz.toFixed(2)} Hz</strong>
              </div>
            </div>

            <button
              type="button"
              className="primary-cosmic-btn portrait-save-btn"
              onClick={handleSavePortrait}
            >
              <Download size={17} />
              <span>{savedNotice ? 'PORTRAIT SAVED ✓' : 'SAVE IMAGE (PNG)'}</span>
            </button>
          </div>
        </div>
      </motion.section>

      {/* E. START AGAIN */}
      <motion.section
        className="chronicle-section chronicle-footer-section"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="glass-card start-again-card">
          <p className="eyebrow-gold">05 · ANOTHER HORIZON</p>
          <h2>CHART ANOTHER UNIVERSE</h2>
          <p>
            Enter new birth details for someone you love—or explore how another time and place
            reshapes the stars.
          </p>
          <button
            type="button"
            className="primary-cosmic-btn"
            onClick={onStartAgain}
          >
            <RotateCcw size={16} />
            <span>START AGAIN</span>
          </button>
        </div>
      </motion.section>
    </div>
  );
}
