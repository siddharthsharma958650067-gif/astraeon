import {
  CosmicPersonalityProfile,
  CosmicStory,
  PersonalizedConstellation,
  ZodiacSignId,
} from '../types/cosmic';
import { formatBirthDateReadable, mulberry32 } from '../utils/astronomy';

interface SignNarrativeSeed {
  archetypeTitle: string;
  coreOverview: string;
  elementalTone: string;
  planetaryTone: string;
  strengths: string[];
  reflectionPrompt: string;
  storyMotif: string;
  constellationBackdrop: string;
}

const SIGN_NARRATIVES: Record<ZodiacSignId, SignNarrativeSeed> = {
  aries: {
    archetypeTitle: 'Keeper of the First Flame',
    coreOverview:
      'Born beneath the pioneering arch of Aries, you carry the unmistakable spark of beginnings—an instinct to cross unknown thresholds before hesitation can weigh the wings.',
    elementalTone:
      'As a Fire sign, your spirit burns clearest when given motion, honest challenge, and room to invent your own horizon.',
    planetaryTone:
      'Guided traditionally by Mars, your inner compass values directness, courage under pressure, and fierce loyalty to whatever genuinely moves your heart.',
    strengths: ['Decisive Courage', 'Catalytic Energy', 'Unfiltered Honesty', 'Trailblazing Instinct'],
    reflectionPrompt: 'Where might slowing down for a single quiet breath turn fierce momentum into lasting mastery?',
    storyMotif: 'the golden ram’s horn that cleaved open the frost of the vernal night',
    constellationBackdrop: 'where Hamal’s warm amber beacon announces the first turning of spring',
  },
  taurus: {
    archetypeTitle: 'Architect of Enduring Beauty',
    coreOverview:
      'Under the quiet majesty of Taurus, your presence feels rooted like ancient stone warmed by sun—patient, perceptive, and deeply attuned to the textures of the living world.',
    elementalTone:
      'Earth grounds your imagination in form and substance, turning fleeting inspiration into things built to outlast seasons.',
    planetaryTone:
      'Traditionally ruled by Venus, you possess an innate sense of proportion, sensory richness, and devotion to what is authentic and serene.',
    strengths: ['Unshakable Patience', 'Aesthetic Discernment', 'Loyal Steadfastness', 'Tactile Wisdom'],
    reflectionPrompt: 'Which long-held comfort is ready to soften so new beauty can take root beside the old?',
    storyMotif: 'the patient eye of Aldebaran watching over the Pleiades across winter skies',
    constellationBackdrop: 'where the V-shaped Hyades cradle glowing sapphire starlight',
  },
  gemini: {
    archetypeTitle: 'Cartographer of Twin Horizons',
    coreOverview:
      'Guided by Gemini’s mirrored beacons, your mind dances effortlessly between perspectives—gathering ideas, stories, and quiet nuances that others walk right past.',
    elementalTone:
      'Air keeps your curiosity nimble and electric, turning dialogue, observation, and synthesis into a natural form of alchemy.',
    planetaryTone:
      'Traditionally ruled by Mercury, messenger between worlds, your gift lies in translating complexity into lucid, living conversation.',
    strengths: ['Quicksilver Curiosity', 'Expressive Wit', 'Bridge-Building', 'Multidimensional Insight'],
    reflectionPrompt: 'What story waits to be heard beneath your quickest thoughts when stillness enters the room?',
    storyMotif: 'the silver thread connecting Castor and Pollux above the winter river of the Milky Way',
    constellationBackdrop: 'where six orbiting suns of Castor converse across fifty light-years',
  },
  cancer: {
    archetypeTitle: 'Guardian of the Tidal Sanctuary',
    coreOverview:
      'Beneath Cancer’s gentle arc, you feel life through undercurrents—sensing unspoken moods, preserving cherished memories, and creating shelter wherever you truly care.',
    elementalTone:
      'Water shapes your intuition into an inner tide, quietly remembering what matters and nourishing growth behind protective armor.',
    planetaryTone:
      'Traditionally ruled by the Moon, your rhythms mirror waxing and waning illumination: deeply reflective, protective, and unexpectedly resilient.',
    strengths: ['Empathic Depth', 'Quiet Tenacity', 'Memory Keeper', 'Nurturing Shelter'],
    reflectionPrompt: 'How might opening a small window in your sanctuary invite light without risking what you protect?',
    storyMotif: 'the ancient Beehive Cluster glowing like a lantern inside a quiet shell',
    constellationBackdrop: 'where Praesepe shimmers softly between twin guardian stars',
  },
  leo: {
    archetypeTitle: 'Sovereign of the Solar Heart',
    coreOverview:
      'Framed by Leo’s luminous Sickle, you bring unmistakable warmth into any space—combining generous spirit with a quiet determination to live visibly and wholeheartedly.',
    elementalTone:
      'Fire ignites your creative pride and magnanimity, illuminating paths not just for yourself but for everyone drawn into your orbit.',
    planetaryTone:
      'Traditionally ruled by the Sun, your vitality radiates outward from integrity: you thrive when your actions match your deepest convictions.',
    strengths: ['Radiant Generosity', 'Creative Courage', 'Magnetism', 'Stalwart Devotion'],
    reflectionPrompt: 'When applause grows quiet, which quiet craft brings your heart its purest warmth?',
    storyMotif: 'the royal heart of Regulus spinning faster than a storm of starlight',
    constellationBackdrop: 'where the curved Sickle rises crowned in golden mane',
  },
  virgo: {
    archetypeTitle: 'Weaver of Subtle Harmonies',
    coreOverview:
      'Born beneath Virgo’s luminous expanse, you notice the hidden architecture behind chaos—refining, tending, and restoring clarity through patient, observant care.',
    elementalTone:
      'Earth lends practical elegance to your ideals, turning keen perception into tangible service and quiet excellence.',
    planetaryTone:
      'Traditionally ruled by Mercury, your intellect seeks pattern, truth, and craft—never content with surface polish when deeper coherence is possible.',
    strengths: ['Precision of Sight', 'Thoughtful Craft', 'Quiet Integrity', 'Restorative Care'],
    reflectionPrompt: 'What becomes possible when you extend the same gentleness to yourself that you offer to your work?',
    storyMotif: 'the sapphire flame of Spica gleaming inside a sea of distant galaxies',
    constellationBackdrop: 'where twin suns spiral tightly in silver equilibrium',
  },
  libra: {
    archetypeTitle: 'Steward of Celestial Equilibrium',
    coreOverview:
      'Under Libra’s balanced geometry, you move through the world measuring grace against truth—drawn toward harmony, thoughtful dialogue, and elegance of spirit.',
    elementalTone:
      'Air lifts your perception above noise, letting you hold opposing viewpoints in delicate suspension until genuine symmetry emerges.',
    planetaryTone:
      'Traditionally ruled by Venus, beauty for you is never mere ornament; it is the outward sign of proportion, fairness, and mutual care.',
    strengths: ['Poised Diplomacy', 'Aesthetic Clarity', 'Relational Wisdom', 'Fair Judgment'],
    reflectionPrompt: 'Which honest boundary today would create a truer balance than polite compromise?',
    storyMotif: 'the twin pans of the Scales poised above the southern horizon',
    constellationBackdrop: 'where pale emerald Zubeneschamali anchors autumn’s equinox poise',
  },
  scorpio: {
    archetypeTitle: 'Alchemist of the Deep Meridian',
    coreOverview:
      'Set along Scorpius’ sweep through the galactic core, your gaze seldom lingers at the surface—you are wired for depth, emotional truth, and fierce renewal.',
    elementalTone:
      'Water carries your intensity into still, fathomless currents where superficial answers dissolve and real transformation begins.',
    planetaryTone:
      'Traditionally ruled by Mars, your resilience runs quietly beneath composure: once committed, you possess rare staying power and piercing focus.',
    strengths: ['Penetrating Insight', 'Fearless Depth', 'Transformative Will', 'Unwavering Loyalty'],
    reflectionPrompt: 'What old armor have you already outgrown that can now be set down in peace?',
    storyMotif: 'crimson supergiant Antares burning like an ember at the Milky Way’s heart',
    constellationBackdrop: 'where the scorpion’s tail curves into the brightest star clouds of summer',
  },
  sagittarius: {
    archetypeTitle: 'Voyager of the Open Sky',
    coreOverview:
      'Aimed straight toward the Milky Way’s heart, Sagittarius endows you with restless wonder—a conviction that every boundary is merely an invitation to look farther.',
    elementalTone:
      'Fire animates your curiosity with optimism and candor, fueling adventures of both distance and mind.',
    planetaryTone:
      'Traditionally ruled by Jupiter, you gravitate toward big questions, generous humor, and philosophies wide enough to hold a complex world.',
    strengths: ['Expansive Vision', 'Buoyant Spirit', 'Truth-Seeking Candor', 'Adventurous Heart'],
    reflectionPrompt: 'Which nearby wonder has waited patiently while your eyes scanned the distant horizon?',
    storyMotif: 'the arrow of Alnasl pointing directly toward the galactic core',
    constellationBackdrop: 'where the Teapot pours endless rivers of starlight across the summer dusk',
  },
  capricorn: {
    archetypeTitle: 'Builder of Quiet Summits',
    coreOverview:
      'Framed by Capricornus’ timeless arc, you understand what most overlook: that enduring brilliance is shaped patiently, step by deliberate step, far above passing trends.',
    elementalTone:
      'Earth steadies your vision with quiet discipline and dry wit, turning ambitious dreams into real architectures.',
    planetaryTone:
      'Traditionally ruled by Saturn, time is not your adversary but your collaborator—refining character, discernment, and mastery with every year.',
    strengths: ['Strategic Endurance', 'Composed Authority', 'Dry Wit', 'Long-Horizon Vision'],
    reflectionPrompt: 'What joy deserves space on today’s path without waiting for the final summit?',
    storyMotif: 'Deneb Algedi gleaming steadily along the ancient Celestial Sea',
    constellationBackdrop: 'where the quiet kite of Capricorn bridges ocean depth and mountain peaks',
  },
  aquarius: {
    archetypeTitle: 'Bearer of Uncharted Starlight',
    coreOverview:
      'Pouring luminous streams across Aquarius, your spirit thrives slightly ahead of the clock—drawn to original patterns, collective possibility, and authentic independence.',
    elementalTone:
      'Air charges your imagination with clarity and detachment, letting you reimagine systems others assume are immovable.',
    planetaryTone:
      'Traditionally ruled by Saturn, your originality rests on quiet structure: ideals meant not just to sparkle in theory, but to reshape how people live.',
    strengths: ['Original Vision', 'Principled Independence', 'Pattern Synthesis', 'Wide Compassion'],
    reflectionPrompt: 'Where might letting someone closer into your inner cosmos warm the blueprint you carry?',
    storyMotif: 'the silver Water Jar pouring Eta Aquariid stardust across the night',
    constellationBackdrop: 'where twin yellow supergiants Sadalsuud and Sadalmelik crown the celestial equator',
  },
  pisces: {
    archetypeTitle: 'Dreamer of the Twin Tides',
    coreOverview:
      'Woven by Pisces’ silver ribbon, you experience life with porous grace—hearing music inside silence, feeling beauty in nuance, and bridging memory with imagination.',
    elementalTone:
      'Water softens rigid edges into empathy and artistic intuition, allowing you to inhabit subtle worlds effortlessly.',
    planetaryTone:
      'Traditionally ruled by Jupiter, your compassion and creative horizon stretch wide—seeking meaning large enough to embrace mystery.',
    strengths: ['Boundless Empathy', 'Poetic Intuition', 'Creative Fluidity', 'Gentle Wisdom'],
    reflectionPrompt: 'What anchor of daily ritual helps your richest dreams take clear shape in waking hours?',
    storyMotif: 'the double knot of Alrescha uniting two currents swimming through endless sky',
    constellationBackdrop: 'where twin fishes glide beside the quiet majesty of Andromeda',
  },
};

export function buildPersonalityProfile(
  constellation: PersonalizedConstellation,
): CosmicPersonalityProfile {
  const seed = SIGN_NARRATIVES[constellation.zodiac.id];
  const firstName = constellation.input.fullName.split(/\s+/)[0] || constellation.input.fullName;

  const timeSentence = constellation.input.birthTime
    ? `Born during the ${constellation.personalMetrics.timeOfDayArchetype.toLowerCase()} (${constellation.input.birthTime}), your chart signature leans toward a reflective, nuanced expression of ${constellation.zodiac.signName} energy.`
    : `Centered along ${constellation.personalMetrics.natalDegreesLabel}, your zodiac signature reflects the classic balance of ${constellation.zodiac.signName}’s sky season.`;

  return {
    archetypeTitle: `${firstName} — ${seed.archetypeTitle}`,
    overview: `${seed.coreOverview} ${timeSentence}`,
    elementalNote: seed.elementalTone,
    planetaryInfluence: `${seed.planetaryTone} (${constellation.zodiac.rulingPlanetNote}.)`,
    strengths: seed.strengths,
    reflectionPrompt: seed.reflectionPrompt,
    disclaimer:
      'Written as an entertaining, poetic reflection inspired by traditional astrology and astronomical lore—not scientific fact or deterministic prediction.',
  };
}

export function buildCosmicStory(constellation: PersonalizedConstellation): CosmicStory {
  const { input, zodiac, personalMetrics, seedHash } = constellation;
  const seed = SIGN_NARRATIVES[zodiac.id];
  const rand = mulberry32(seedHash ^ 0x9e3779b9);

  const firstName = input.fullName.split(/\s+/)[0] || input.fullName;
  const brightestStar = [...zodiac.stars].sort((a, b) => a.magnitude - b.magnitude)[0];
  const birthReadable = formatBirthDateReadable(input.birthDate);
  const placePhrase = input.birthPlace
    ? `above the quiet horizon of ${input.birthPlace}`
    : 'above a turning horizon wrapped in indigo dusk';

  const timeMomentPhrase = input.birthTime
    ? `at ${input.birthTime}, beneath the ${personalMetrics.timeOfDayArchetype.toLowerCase()} sky`
    : 'at the exact turn of the earth’s quiet meridian';

  const openings = [
    `Long before anyone named the seasons, light from ${brightestStar.name} set out across ${brightestStar.distanceLy} light-years of silence—crossing dust clouds and nebulae so it would reach ${placePhrase} on ${birthReadable}.`,
    `In the slow exhale between distant galaxies, a single thread of starlight left ${brightestStar.name} (${brightestStar.designation}) centuries ago, traveling through cold violet void toward the moment ${firstName} arrived on ${birthReadable}.`,
  ];

  const middleTurns = [
    `As the sky wheeled ${timeMomentPhrase}, the ancient pattern of ${zodiac.constellationName}—${seed.constellationBackdrop}—aligned silently with ${zodiac.rulingPlanet}’s watchful orbit. Around those real, timeless suns, three golden harmonic sparks kindled specifically for ${input.fullName}: one from the day of arrival, one from the cadence of your name, and one echoing the horizon itself.`,
    `Tradition remembers ${seed.storyMotif}, yet the universe never repeats the exact same geometry twice. On ${birthReadable} ${timeMomentPhrase}, the celestial sphere wove your personal meridian arc (${personalMetrics.meridianShiftLabel}) directly around ${brightestStar.name}, turning ancient sky into a private lantern carrying ${firstName}’s signature.`,
  ];

  const endings = [
    `So whenever night deepens into #03040B dark and ordinary noise fades, remember that your story was never meant to stay small. Part astronomical heirloom, part living myth, the stars of ${zodiac.constellationName} remain open above you—waiting each time ${firstName} chooses wonder, courage, and quiet truth.`,
  ];

  const opening = openings[Math.floor(rand() * openings.length)];
  const middle = middleTurns[Math.floor(rand() * middleTurns.length)];
  const ending = endings[0];

  return {
    heading: 'THE STORY OF A SOUL WRITTEN IN STARDUST',
    subtitle: `A fictional cosmic chronicle composed for ${input.fullName} · ${zodiac.signName} (${zodiac.constellationName})`,
    chapters: [
      {
        title: 'I. The Light That Traveled First',
        paragraphs: [opening],
      },
      {
        title: `II. Beneath ${zodiac.constellationName}`,
        paragraphs: [middle],
      },
      {
        title: 'III. The Living Constellation',
        paragraphs: [ending],
      },
    ],
    closingQuote: `"Every star has a place, ${firstName}. Yours was listening before you ever looked up."`,
  };
}
