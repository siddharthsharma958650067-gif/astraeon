export type ZodiacSignId =
  | 'aries'
  | 'taurus'
  | 'gemini'
  | 'cancer'
  | 'leo'
  | 'virgo'
  | 'libra'
  | 'scorpio'
  | 'sagittarius'
  | 'capricorn'
  | 'aquarius'
  | 'pisces';

export type ElementType = 'Fire' | 'Earth' | 'Air' | 'Water';

export type GenderOption = '' | 'female' | 'male' | 'non-binary' | 'other' | 'prefer-not-to-say';

export type QualityTier = 'low' | 'medium' | 'high';

export type ExperiencePhase =
  | 'landing'
  | 'traveling'
  | 'forming'
  | 'revealed';

export type ConstellationLayerMode = 'combined' | 'astronomical';

export interface BirthInput {
  fullName: string;
  birthDate: string; // YYYY-MM-DD
  birthTime: string; // HH:MM or ''
  birthPlace: string; // free text or ''
  gender: GenderOption;
}

export interface AstronomicalStarRaw {
  id: string;
  name: string;
  designation: string;
  /** Right Ascension in decimal hours (0 - 24) */
  raHours: number;
  /** Declination in decimal degrees (-90 to +90) */
  decDeg: number;
  /** Visual apparent magnitude */
  magnitude: number;
  /** Distance from Earth in light-years */
  distanceLy: number;
  /** Spectral classification (e.g., B7V, K5III) */
  spectralType: string;
  /** Short astronomical / mythological note */
  lore: string;
}

export interface ZodiacCatalogEntry {
  id: ZodiacSignId;
  signName: string;
  constellationName: string;
  symbolUnicode: string;
  dateRangeLabel: string;
  element: ElementType;
  rulingPlanet: string;
  rulingPlanetNote: string;
  constellationSummary: string;
  mythologicalOrigin: string;
  keyTraits: string[];
  cosmicColorHex: string;
  stars: AstronomicalStarRaw[];
  /** Pairs of star IDs forming the classical astronomical constellation pattern */
  edges: [string, string][];
}

export type StarOriginKind = 'astronomical' | 'personal';

export interface ConstellationStarNode {
  id: string;
  name: string;
  designation: string;
  origin: StarOriginKind;
  /** 3D position in local constellation space (centered near [0,0,0]) */
  localPosition: [number, number, number];
  /** 3D position in world cosmic space */
  worldPosition: [number, number, number];
  /** Normalized 2D projection [-1, 1] for portrait canvas */
  projected2D: [number, number];
  magnitude: number;
  /** Normalized size factor for rendering */
  visualSize: number;
  colorHex: string;
  raDisplay: string;
  decDisplay: string;
  distanceLy: number | null;
  spectralType: string;
  lore: string;
  personalDerivation?: string;
}

export interface ConstellationEdge {
  id: string;
  fromId: string;
  toId: string;
  origin: StarOriginKind;
  sequenceIndex: number;
}

export interface PersonalizedConstellation {
  seedHash: number;
  signatureCode: string;
  input: BirthInput;
  zodiac: ZodiacCatalogEntry;
  stars: ConstellationStarNode[];
  edges: ConstellationEdge[];
  /** World-space center where this constellation lives in the 3D universe */
  sectorCenter: [number, number, number];
  /** Recommended camera offset in world space looking toward sectorCenter */
  idealCameraOffset: [number, number, number];
  /** Deterministic personal insights derived from birth details */
  personalMetrics: {
    natalDegreesLabel: string;
    meridianShiftLabel: string;
    harmonicFrequencyHz: number;
    timeOfDayArchetype: string;
    birthPlaceCoordinatesLabel: string | null;
  };
}

export interface HoveredStarState {
  star: ConstellationStarNode;
  screenX: number;
  screenY: number;
}

export interface CosmicPersonalityProfile {
  archetypeTitle: string;
  overview: string;
  elementalNote: string;
  planetaryInfluence: string;
  strengths: string[];
  reflectionPrompt: string;
  disclaimer: string;
}

export interface CosmicStory {
  heading: string;
  subtitle: string;
  chapters: {
    title: string;
    paragraphs: string[];
  }[];
  closingQuote: string;
}
