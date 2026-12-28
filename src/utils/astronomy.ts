import { ZODIAC_CATALOG } from '../data/zodiacCatalog';
import {
  BirthInput,
  ConstellationEdge,
  ConstellationStarNode,
  PersonalizedConstellation,
  QualityTier,
  ZodiacSignId,
} from '../types/cosmic';

/**
 * Deterministic 32-bit FNV-1a string hash.
 */
export function fnv1aHash(value: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Deterministic Mulberry32 PRNG seeded by a 32-bit unsigned integer.
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Calculate tropical zodiac sign strictly from YYYY-MM-DD birth date.
 */
export function getZodiacSignFromDate(dateStr: string): ZodiacSignId {
  const [, mStr, dStr] = dateStr.split('-');
  const month = Number(mStr);
  const day = Number(dStr);

  if ((month === 3 && day >= 21) || (month === 4 && day <= 19)) return 'aries';
  if ((month === 4 && day >= 20) || (month === 5 && day <= 20)) return 'taurus';
  if ((month === 5 && day >= 21) || (month === 6 && day <= 20)) return 'gemini';
  if ((month === 6 && day >= 21) || (month === 7 && day <= 22)) return 'cancer';
  if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) return 'leo';
  if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) return 'virgo';
  if ((month === 9 && day >= 23) || (month === 10 && day <= 22)) return 'libra';
  if ((month === 10 && day >= 23) || (month === 11 && day <= 21)) return 'scorpio';
  if ((month === 11 && day >= 22) || (month === 12 && day <= 21)) return 'sagittarius';
  if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) return 'capricorn';
  if ((month === 1 && day >= 20) || (month === 2 && day <= 18)) return 'aquarius';
  return 'pisces';
}

/**
 * Map stellar spectral type (O, B, A, F, G, K, M) to a realistic starlight hex tint.
 */
export function spectralClassToColorHex(spectralType: string): string {
  const letter = spectralType.trim().charAt(0).toUpperCase();
  switch (letter) {
    case 'O':
      return '#8bb4ff';
    case 'B':
      return '#a8c7ff';
    case 'A':
      return '#f4f2ff';
    case 'F':
      return '#fff6e3';
    case 'G':
      return '#ffe7b3';
    case 'K':
      return '#ffc480';
    case 'M':
      return '#ff966e';
    default:
      return '#f4f2ff';
  }
}

export function formatRaHours(raHours: number): string {
  const normalized = ((raHours % 24) + 24) % 24;
  const h = Math.floor(normalized);
  const mFloat = (normalized - h) * 60;
  const m = Math.floor(mFloat);
  const s = Math.round((mFloat - m) * 60);
  const mm = String(m).padStart(2, '0');
  const ss = String(s === 60 ? 59 : s).padStart(2, '0');
  return `${String(h).padStart(2, '0')}h ${mm}m ${ss}s`;
}

export function formatDecDeg(decDeg: number): string {
  const sign = decDeg >= 0 ? '+' : '−';
  const abs = Math.abs(decDeg);
  const d = Math.floor(abs);
  const mFloat = (abs - d) * 60;
  const m = Math.floor(mFloat);
  return `${sign}${String(d).padStart(2, '0')}° ${String(m).padStart(2, '0')}′`;
}

export function formatBirthDateReadable(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function getTimeOfDayArchetype(birthTime: string): string {
  if (!birthTime) return 'Timeless Zenith (No Birth Time Entered)';
  const [hhStr] = birthTime.split(':');
  const hour = Number(hhStr);
  if (hour >= 4 && hour < 8) return 'Dawn Horizon';
  if (hour >= 8 && hour < 12) return 'Morning Ascent';
  if (hour >= 12 && hour < 17) return 'Solar Zenith';
  if (hour >= 17 && hour < 21) return 'Velvet Twilight';
  return 'Midnight Meridian';
}

function deriveBirthPlaceCoordsLabel(place: string, rand: () => number): string | null {
  const trimmed = place.trim();
  if (!trimmed) return null;
  // Deterministic illustrative celestial-meridian offset derived from place name
  const latVal = (rand() * 116 - 58).toFixed(1);
  const lonVal = (rand() * 340 - 170).toFixed(1);
  const latNum = Number(latVal);
  const lonNum = Number(lonVal);
  return `${trimmed} · Meridian Hash ${Math.abs(latNum).toFixed(1)}°${latNum >= 0 ? 'N' : 'S'}, ${Math.abs(lonNum).toFixed(1)}°${lonNum >= 0 ? 'E' : 'W'}`;
}

/**
 * Projects astronomical (RA, Dec) onto a local 3D tangent coordinate system centered at the
 * constellation's circular mean sky position (properly handling RA 0h/24h wraparound like Pisces).
 * Astronomical stars get realistic relative Z parallax from light-year distance, while keeping
 * the canonical sky silhouette immediately recognizable from the default viewing angle.
 */
export function generatePersonalizedConstellation(rawInput: BirthInput): PersonalizedConstellation {
  const input: BirthInput = {
    fullName: rawInput.fullName.trim(),
    birthDate: rawInput.birthDate,
    birthTime: rawInput.birthTime.trim(),
    birthPlace: rawInput.birthPlace.trim(),
    gender: rawInput.gender,
  };

  const zodiacId = getZodiacSignFromDate(input.birthDate);
  const zodiac = ZODIAC_CATALOG[zodiacId];

  const seedMaterial = [
    input.fullName.toLowerCase(),
    input.birthDate,
    input.birthTime || 'no-time',
    input.birthPlace.toLowerCase() || 'no-place',
    input.gender || 'unspecified',
  ].join('|');

  const seedHash = fnv1aHash(seedMaterial);
  const rand = mulberry32(seedHash);

  // Build deterministic celestial sector in our 3D space (well inside the Milky Way dome, radius ~140-185)
  const sectorAzimuth = ((zodiac.stars[0].raHours / 24) * Math.PI * 2) + (rand() - 0.5) * 0.35;
  const sectorElevation = ((zodiac.stars[0].decDeg / 90) * 0.45) + (rand() - 0.5) * 0.16;
  const sectorDistance = 138 + rand() * 34;

  const sectorCenter: [number, number, number] = [
    Math.cos(sectorAzimuth) * Math.cos(sectorElevation) * sectorDistance,
    Math.sin(sectorElevation) * sectorDistance * 0.85,
    Math.sin(sectorAzimuth) * Math.cos(sectorElevation) * sectorDistance,
  ];

  // Camera gazes toward sectorCenter from slightly inward toward origin + cosmic angle
  const dirLen = Math.hypot(sectorCenter[0], sectorCenter[1], sectorCenter[2]) || 1;
  const dirX = sectorCenter[0] / dirLen;
  const dirY = sectorCenter[1] / dirLen;
  const dirZ = sectorCenter[2] / dirLen;
  const cameraDist = 36;
  const idealCameraOffset: [number, number, number] = [
    -dirX * cameraDist + (rand() - 0.5) * 4,
    -dirY * cameraDist + 2.5,
    -dirZ * cameraDist + (rand() - 0.5) * 4,
  ];

  // 1. Compute circular mean RA and mean Dec of the real astronomical constellation
  let sinSum = 0;
  let cosSum = 0;
  let decSum = 0;
  for (const s of zodiac.stars) {
    const raRad = (s.raHours / 24) * Math.PI * 2;
    sinSum += Math.sin(raRad);
    cosSum += Math.cos(raRad);
    decSum += s.decDeg;
  }
  const meanRaRad = Math.atan2(sinSum / zodiac.stars.length, cosSum / zodiac.stars.length);
  const meanDecRad = ((decSum / zodiac.stars.length) * Math.PI) / 180;

  // Tangent plane unit basis at (meanRaRad, meanDecRad)
  const centerVec = [
    Math.cos(meanDecRad) * Math.cos(meanRaRad),
    Math.sin(meanDecRad),
    Math.cos(meanDecRad) * Math.sin(meanRaRad),
  ];
  // East unit vector (astronomical sky increases RA to the East = left when looking up, so negate for intuitive viewer orientation)
  const eastVec = [Math.sin(meanRaRad), 0, -Math.cos(meanRaRad)];
  // North unit vector = center x east (wait: let's compute exact d/dDec)
  const northVec = [
    -Math.sin(meanDecRad) * Math.cos(meanRaRad),
    Math.cos(meanDecRad),
    -Math.sin(meanDecRad) * Math.sin(meanRaRad),
  ];

  // Project each astronomical star onto tangent (x, y)
  const rawTangents = zodiac.stars.map((s) => {
    const raRad = (s.raHours / 24) * Math.PI * 2;
    const decRad = (s.decDeg * Math.PI) / 180;
    const v = [
      Math.cos(decRad) * Math.cos(raRad),
      Math.sin(decRad),
      Math.cos(decRad) * Math.sin(raRad),
    ];
    // East-West inverted horizontally so West-to-East sky silhouette matches standard star charts
    const xProj = -(v[0] * eastVec[0] + v[1] * eastVec[1] + v[2] * eastVec[2]);
    const yProj = v[0] * northVec[0] + v[1] * northVec[1] + v[2] * northVec[2];
    const zDot = v[0] * centerVec[0] + v[1] * centerVec[1] + v[2] * centerVec[2];
    return { star: s, xProj, yProj, zDot };
  });

  // Normalize scale so every constellation occupies ~[-11, +11] units cleanly in 3D space
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const t of rawTangents) {
    if (t.xProj < minX) minX = t.xProj;
    if (t.xProj > maxX) maxX = t.xProj;
    if (t.yProj < minY) minY = t.yProj;
    if (t.yProj > maxY) maxY = t.yProj;
  }
  const span = Math.max(maxX - minX, maxY - minY, 0.05);
  const centerX = (minX + maxX) * 0.5;
  const centerY = (minY + maxY) * 0.5;
  const targetWidth = 20;
  const normScale = targetWidth / span;

  // Orthonormal frame facing the camera at sectorCenter -> idealCameraOffset
  const camNormLen = Math.hypot(idealCameraOffset[0], idealCameraOffset[1], idealCameraOffset[2]) || 1;
  const forwardToCam: [number, number, number] = [
    idealCameraOffset[0] / camNormLen,
    idealCameraOffset[1] / camNormLen,
    idealCameraOffset[2] / camNormLen,
  ];
  // World up reference
  const worldUp: [number, number, number] = Math.abs(forwardToCam[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
  // right = worldUp x forwardToCam
  const rightRaw: [number, number, number] = [
    worldUp[1] * forwardToCam[2] - worldUp[2] * forwardToCam[1],
    worldUp[2] * forwardToCam[0] - worldUp[0] * forwardToCam[2],
    worldUp[0] * forwardToCam[1] - worldUp[1] * forwardToCam[0],
  ];
  const rightLen = Math.hypot(rightRaw[0], rightRaw[1], rightRaw[2]) || 1;
  const rightAxis: [number, number, number] = [
    rightRaw[0] / rightLen,
    rightRaw[1] / rightLen,
    rightRaw[2] / rightLen,
  ];
  const upAxis: [number, number, number] = [
    forwardToCam[1] * rightAxis[2] - forwardToCam[2] * rightAxis[1],
    forwardToCam[2] * rightAxis[0] - forwardToCam[0] * rightAxis[2],
    forwardToCam[0] * rightAxis[1] - forwardToCam[1] * rightAxis[0],
  ];

  // Deterministic subtle personal tilt angle (-8° to +8°) applied gently around camera axis
  const personalTilt = (rand() - 0.5) * 0.22;
  const cosTilt = Math.cos(personalTilt);
  const sinTilt = Math.sin(personalTilt);

  const localToWorld = (lx: number, ly: number, lz: number): [number, number, number] => [
    sectorCenter[0] + rightAxis[0] * lx + upAxis[0] * ly + forwardToCam[0] * lz,
    sectorCenter[1] + rightAxis[1] * lx + upAxis[1] * ly + forwardToCam[1] * lz,
    sectorCenter[2] + rightAxis[2] * lx + upAxis[2] * ly + forwardToCam[2] * lz,
  ];

  const astroNodes: ConstellationStarNode[] = rawTangents.map(({ star, xProj, yProj }) => {
    const nx = (xProj - centerX) * normScale;
    const ny = (yProj - centerY) * normScale;

    // Gentle real-distance parallax depth in 3D (logarithmic distance spread from ~30 to ~1200 ly)
    const logDist = Math.log10(Math.max(star.distanceLy, 20));
    const nz = (2.15 - logDist) * 4.5;

    const rx = nx * cosTilt - ny * sinTilt;
    const ry = nx * sinTilt + ny * cosTilt;

    // Visual size inversely related to apparent magnitude (brighter star = smaller mag = larger node)
    const clampedMag = Math.min(Math.max(star.magnitude, 0.7), 5.0);
    const visualSize = 1.65 - (clampedMag - 0.7) * 0.21;

    return {
      id: star.id,
      name: star.name,
      designation: star.designation,
      origin: 'astronomical',
      localPosition: [rx, ry, nz],
      worldPosition: localToWorld(rx, ry, nz),
      projected2D: [rx / 13.5, ry / 13.5],
      magnitude: star.magnitude,
      visualSize,
      colorHex: spectralClassToColorHex(star.spectralType),
      raDisplay: formatRaHours(star.raHours),
      decDisplay: formatDecDeg(star.decDeg),
      distanceLy: star.distanceLy,
      spectralType: star.spectralType,
      lore: star.lore,
    };
  });

  // 2. Build deterministic Personal Birth Signature nodes (distinct gold harmonic stars)
  const firstName = input.fullName.split(/\s+/)[0] || input.fullName;
  const natalAngle = rand() * Math.PI * 2;
  const nameAngle = natalAngle + (Math.PI * 2) / 3 + (rand() - 0.5) * 0.45;
  const thirdAngle = natalAngle + (Math.PI * 4) / 3 + (rand() - 0.5) * 0.45;

  const findNearestAstroStar = (lx: number, ly: number): ConstellationStarNode => {
    let best = astroNodes[0];
    let bestDist = Infinity;
    for (const node of astroNodes) {
      const dx = node.localPosition[0] - lx;
      const dy = node.localPosition[1] - ly;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        best = node;
      }
    }
    return best;
  };

  const personalNodesSpec = [
    {
      id: 'personal_natal',
      name: `${firstName}’s Natal Beacon`,
      designation: 'ASTRAEON · Natal Node I',
      angle: natalAngle,
      radius: 10.6 + rand() * 2.2,
      zOffset: (rand() - 0.5) * 4.5,
      mag: 1.75,
      lore: `An artistic birth-resonance star positioned along the ${zodiac.signName} ecliptic arc from ${formatBirthDateReadable(input.birthDate)}.`,
      derivation: `Derived deterministically from birth date (${input.birthDate}) and ${zodiac.rulingPlanet} solar phase.`,
    },
    {
      id: 'personal_nominal',
      name: `Harmonic of ${firstName}`,
      designation: 'ASTRAEON · Name Node II',
      angle: nameAngle,
      radius: 10.2 + rand() * 2.6,
      zOffset: (rand() - 0.5) * 4.5,
      mag: 2.05,
      lore: `A golden personal resonance node encoding the cadence and numeric signature of "${input.fullName}".`,
      derivation: `Derived via FNV-1a hash of "${input.fullName}" combined with the ${zodiac.constellationName} centroid.`,
    },
    {
      id: 'personal_meridian',
      name: input.birthPlace
        ? `${input.birthPlace.split(',')[0].trim()} Horizon Star`
        : input.birthTime
          ? `${getTimeOfDayArchetype(input.birthTime)} Star`
          : `${zodiac.element} Resonance Node`,
      designation: 'ASTRAEON · Meridian Node III',
      angle: thirdAngle,
      radius: 10.4 + rand() * 2.4,
      zOffset: (rand() - 0.5) * 4.5,
      mag: 2.2,
      lore: input.birthPlace || input.birthTime
        ? `A meridian anchor reflecting your birth ${input.birthTime ? `at ${input.birthTime}` : ''}${input.birthTime && input.birthPlace ? ' in ' : ''}${input.birthPlace || ''}.`
        : `A delicate harmonic anchor balancing ${firstName}’s ${zodiac.element.toLowerCase()} elemental geometry.`,
      derivation: input.birthPlace || input.birthTime
        ? `Generated from ${[input.birthTime && `time ${input.birthTime}`, input.birthPlace && `location "${input.birthPlace}"`].filter(Boolean).join(' & ')}.`
        : `Derived from elemental symmetry (${zodiac.element}) within your deterministic cosmic seed.`,
    },
  ];

  const personalNodes: ConstellationStarNode[] = [];
  const personalEdges: ConstellationEdge[] = [];

  // Create astronomical edges first
  const astroEdges: ConstellationEdge[] = zodiac.edges
    .filter(([fromId, toId]) => {
      const hasA = astroNodes.some((n) => n.id === fromId);
      const hasB = astroNodes.some((n) => n.id === toId);
      return hasA && hasB;
    })
    .map(([fromId, toId], idx) => ({
      id: `astro_edge_${idx}_${fromId}_${toId}`,
      fromId,
      toId,
      origin: 'astronomical',
      sequenceIndex: idx,
    }));

  personalNodesSpec.forEach((spec, idx) => {
    const lx = Math.cos(spec.angle) * spec.radius;
    const ly = Math.sin(spec.angle) * spec.radius;
    const lz = spec.zOffset;

    const anchor = findNearestAstroStar(lx, ly);

    // Pull node gently so it sits artistically ~4-5.5 units from its anchor star without overlapping
    const dx = lx - anchor.localPosition[0];
    const dy = ly - anchor.localPosition[1];
    const dist = Math.hypot(dx, dy) || 1;
    const targetGap = 4.2 + rand() * 1.4;
    const finalX = anchor.localPosition[0] + (dx / dist) * targetGap;
    const finalY = anchor.localPosition[1] + (dy / dist) * targetGap;

    personalNodes.push({
      id: spec.id,
      name: spec.name,
      designation: spec.designation,
      origin: 'personal',
      localPosition: [finalX, finalY, lz],
      worldPosition: localToWorld(finalX, finalY, lz),
      projected2D: [finalX / 13.5, finalY / 13.5],
      magnitude: spec.mag,
      visualSize: 1.28,
      colorHex: '#d9b978',
      raDisplay: 'Personal Arc',
      decDisplay: 'Birth Signature',
      distanceLy: null,
      spectralType: 'Harmonic Gold',
      lore: spec.lore,
      personalDerivation: spec.derivation,
    });

    personalEdges.push({
      id: `personal_edge_${idx}_${anchor.id}_${spec.id}`,
      fromId: anchor.id,
      toId: spec.id,
      origin: 'personal',
      sequenceIndex: astroEdges.length + idx,
    });
  });

  // Normalize all projected2D coordinates cleanly inside [-0.88, 0.88] so Portrait Canvas always frames perfectly
  const allNodes = [...astroNodes, ...personalNodes];
  let pMax = 0.01;
  for (const n of allNodes) {
    pMax = Math.max(pMax, Math.abs(n.projected2D[0]), Math.abs(n.projected2D[1]));
  }
  const fitFactor = 0.84 / pMax;
  for (const n of allNodes) {
    n.projected2D = [n.projected2D[0] * fitFactor, n.projected2D[1] * fitFactor];
  }

  // Build deterministic signature code & personal metrics
  const signatureCode = `AST-${zodiac.id.slice(0, 3).toUpperCase()}-${seedHash.toString(16).toUpperCase().padStart(8, '0')}`;
  const [, monthStr, dayStr] = input.birthDate.split('-');
  const deg = (((Number(monthStr) * 29 + Number(dayStr) * 7 + (seedHash % 360)) % 30) + rand() * 0.99).toFixed(2);
  const meridianMinutes = input.birthTime
    ? (() => {
        const [h, m] = input.birthTime.split(':').map(Number);
        return `${((h * 15 + m * 0.25) % 360).toFixed(1)}° Sidereal Arc`;
      })()
    : `${((seedHash % 3600) / 10).toFixed(1)}° Epoch Arc`;

  const pentatonicHz = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
  const harmonicFrequencyHz = pentatonicHz[seedHash % pentatonicHz.length];

  return {
    seedHash,
    signatureCode,
    input,
    zodiac,
    stars: allNodes,
    edges: [...astroEdges, ...personalEdges],
    sectorCenter,
    idealCameraOffset,
    personalMetrics: {
      natalDegreesLabel: `${deg}° ${zodiac.signName}`,
      meridianShiftLabel: meridianMinutes,
      harmonicFrequencyHz,
      timeOfDayArchetype: getTimeOfDayArchetype(input.birthTime),
      birthPlaceCoordinatesLabel: deriveBirthPlaceCoordsLabel(input.birthPlace, rand),
    },
  };
}

/**
 * Automatic hardware/device capability detection to keep 3D rendering smooth on mobile, laptops, and desktops.
 */
export function detectQualityTier(): QualityTier {
  if (typeof window === 'undefined') return 'medium';
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4;
  const isSmallScreen = window.innerWidth < 768;
  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  if (prefersReducedMotion || cores <= 2 || mem <= 2 || (isSmallScreen && cores <= 4)) {
    return 'low';
  }
  if (cores >= 8 && mem >= 8 && !isSmallScreen) {
    return 'high';
  }
  return 'medium';
}
