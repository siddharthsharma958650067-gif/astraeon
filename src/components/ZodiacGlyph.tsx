import { motion } from 'framer-motion';
import { ZodiacSignId } from '../types/cosmic';

interface ZodiacGlyphProps {
  sign: ZodiacSignId;
  size?: number;
  className?: string;
}

const GLYPH_PATHS: Record<ZodiacSignId, string[]> = {
  aries: [
    'M50 84 V44 C50 24 34 14 21 22 C12 28 14 42 25 42',
    'M50 44 C50 24 66 14 79 22 C88 28 86 42 75 42',
  ],
  taurus: [
    'M22 18 C22 36 35 44 50 44 C65 44 78 36 78 18',
    'M50 44 A20 20 0 1 0 50 84 A20 20 0 1 0 50 44',
  ],
  gemini: [
    'M22 22 Q50 32 78 22',
    'M22 78 Q50 68 78 78',
    'M37 26 V74',
    'M63 26 V74',
  ],
  cancer: [
    'M22 36 A11 11 0 1 0 44 36 A11 11 0 1 0 22 36',
    'M33 25 C55 21 72 28 82 40',
    'M56 64 A11 11 0 1 0 78 64 A11 11 0 1 0 56 64',
    'M67 75 C45 79 28 72 18 60',
  ],
  leo: [
    'M21 62 A11 11 0 1 0 43 62 A11 11 0 1 0 21 62',
    'M41 55 C45 25 68 18 75 36 C81 51 64 78 78 82 C85 83 89 77 86 71',
  ],
  virgo: [
    'M20 26 V72',
    'M20 38 C20 24 38 24 38 38 V72',
    'M38 38 C38 24 56 24 56 38 V72',
    'M56 38 C56 24 74 24 74 42 C74 58 64 72 52 80',
    'M56 54 C69 52 82 60 82 72 C82 79 75 84 68 80',
  ],
  libra: [
    'M16 74 H84',
    'M16 60 H36 A14 14 0 1 1 64 60 H84',
  ],
  scorpio: [
    'M18 26 V68',
    'M18 38 C18 24 36 24 36 38 V68',
    'M36 38 C36 24 54 24 54 38 V68 C54 78 62 82 70 76 L83 63',
    'M73 63 H83 V73',
  ],
  sagittarius: [
    'M22 78 L78 22',
    'M52 22 H78 V48',
    'M30 46 L54 70',
  ],
  capricorn: [
    'M20 26 L36 70 L52 34 C58 22 74 24 74 40 C74 54 58 64 66 76 C73 84 85 80 84 68 C83 56 68 54 58 64',
  ],
  aquarius: [
    'M16 38 L28 28 L40 38 L52 28 L64 38 L76 28 L86 38',
    'M16 62 L28 52 L40 62 L52 52 L64 62 L76 52 L86 62',
  ],
  pisces: [
    'M24 20 C42 36 42 64 24 80',
    'M76 20 C58 36 58 64 76 80',
    'M20 50 H80',
  ],
};

export function ZodiacGlyph({ sign, size = 76, className = '' }: ZodiacGlyphProps) {
  const paths = GLYPH_PATHS[sign];

  return (
    <div
      className={`zodiac-glyph-wrap ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={`zodiac-grad-${sign}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F4F2FF" />
            <stop offset="50%" stopColor="#D9B978" />
            <stop offset="100%" stopColor="#478BFF" />
          </linearGradient>
          <filter id={`zodiac-glow-${sign}`} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Subtle rotating sacred geometry halo */}
        <motion.circle
          cx="50"
          cy="50"
          r="45"
          stroke="rgba(217, 185, 120, 0.24)"
          strokeWidth="0.9"
          strokeDasharray="3 5"
          animate={{ rotate: 360 }}
          transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: '50px 50px' }}
        />

        {paths.map((d, idx) => (
          <motion.path
            key={d}
            d={d}
            stroke={`url(#zodiac-grad-${sign})`}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter={`url(#zodiac-glow-${sign})`}
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{
              pathLength: { duration: 1.35, delay: 0.25 + idx * 0.2, ease: [0.22, 1, 0.36, 1] },
              opacity: { duration: 0.4, delay: 0.2 + idx * 0.2 },
            }}
          />
        ))}
      </svg>
    </div>
  );
}
