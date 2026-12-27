import { motion } from 'framer-motion';
import { ArrowDown, Compass, Flame, Globe2, Mountain, Orbit, Waves, Wind } from 'lucide-react';
import { ElementType, PersonalizedConstellation } from '../types/cosmic';
import { formatBirthDateReadable } from '../utils/astronomy';
import { ZodiacGlyph } from './ZodiacGlyph';

interface CosmicRevealPanelProps {
  constellation: PersonalizedConstellation;
  onEnterExplorer: () => void;
  onScrollToStory: () => void;
}

function ElementIcon({ element }: { element: ElementType }) {
  switch (element) {
    case 'Fire':
      return <Flame size={15} />;
    case 'Earth':
      return <Mountain size={15} />;
    case 'Air':
      return <Wind size={15} />;
    case 'Water':
      return <Waves size={15} />;
  }
}

export function CosmicRevealPanel({
  constellation,
  onEnterExplorer,
  onScrollToStory,
}: CosmicRevealPanelProps) {
  const { zodiac, input, personalMetrics } = constellation;

  return (
    <motion.aside
      className="glass-card reveal-panel"
      initial={{ opacity: 0, x: -28, y: 12 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
      aria-label="Your Cosmic Identity"
    >
      <div className="reveal-header">
        <div className="reveal-title-group">
          <p className="eyebrow-gold">YOUR CONSTELLATION</p>
          <h2 className="reveal-sign-heading">
            {zodiac.signName}
            <span className="reveal-symbol-inline" aria-hidden="true">
              {zodiac.symbolUnicode}
            </span>
          </h2>
          <p className="reveal-tagline">Written in the stars, discovered by you.</p>
        </div>

        <ZodiacGlyph sign={zodiac.id} size={74} className="reveal-glyph" />
      </div>

      <div className="reveal-identity-strip">
        <div className="identity-chip">
          <span className="chip-label">Voyager</span>
          <span className="chip-value">{input.fullName}</span>
        </div>
        <div className="identity-chip">
          <span className="chip-label">Birth Date</span>
          <span className="chip-value">
            {formatBirthDateReadable(input.birthDate)}
            {input.birthTime && <span className="chip-subtime"> · {input.birthTime}</span>}
          </span>
        </div>
      </div>

      <div className="reveal-meta-grid">
        <div className="meta-box">
          <span className="meta-label">Constellation</span>
          <span className="meta-value">{zodiac.constellationName}</span>
        </div>
        <div className="meta-box">
          <span className="meta-label">Element</span>
          <span className={`meta-value element-badge element-${zodiac.element.toLowerCase()}`}>
            <ElementIcon element={zodiac.element} />
            <span>{zodiac.element}</span>
          </span>
        </div>
        <div className="meta-box">
          <span className="meta-label">Ruling Planet</span>
          <span className="meta-value">
            <Orbit size={14} className="inline-icon" />
            {zodiac.rulingPlanet}
          </span>
        </div>
        <div className="meta-box">
          <span className="meta-label">Personal Arc</span>
          <span className="meta-value mono-sm">{personalMetrics.natalDegreesLabel}</span>
        </div>
      </div>

      {input.birthPlace && (
        <div className="reveal-place-note">
          <Globe2 size={14} />
          <span>{personalMetrics.birthPlaceCoordinatesLabel}</span>
        </div>
      )}

      <p className="reveal-description">{zodiac.constellationSummary}</p>

      <div className="reveal-distinction-note">
        <span className="legend-dot legend-dot-astro" />
        <span>Starlight: Real J2000 coordinates</span>
        <span className="legend-sep">·</span>
        <span className="legend-dot legend-dot-personal" />
        <span>Gold: Birth personalization</span>
      </div>

      <div className="reveal-actions">
        <button
          type="button"
          className="primary-cosmic-btn reveal-btn-primary"
          onClick={onEnterExplorer}
        >
          <Compass size={16} />
          <span>Explore 3D Constellation</span>
        </button>

        <button
          type="button"
          className="secondary-cosmic-btn"
          onClick={onScrollToStory}
        >
          <span>Story &amp; Portrait</span>
          <ArrowDown size={15} />
        </button>
      </div>
    </motion.aside>
  );
}
