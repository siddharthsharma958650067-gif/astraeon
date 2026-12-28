import { PersonalizedConstellation } from '../types/cosmic';
import { formatBirthDateReadable, mulberry32 } from './astronomy';

export type PortraitTheme = 'obsidian-gold' | 'nebula-violet';

/**
 * Renders a high-resolution 1600x2000 Cosmic Portrait onto an offscreen (or provided) canvas.
 */
export function renderCosmicPortraitCanvas(
  constellation: PersonalizedConstellation,
  theme: PortraitTheme = 'obsidian-gold',
): HTMLCanvasElement {
  const width = 1600;
  const height = 2000;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const rand = mulberry32(constellation.seedHash ^ 0xa5a55a5a);
  const isGoldTheme = theme === 'obsidian-gold';

  // 1. Deep cosmic sky background gradient
  const bgGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.42,
    80,
    width * 0.5,
    height * 0.45,
    height * 0.72,
  );
  bgGrad.addColorStop(0, isGoldTheme ? '#0B1233' : '#160E3B');
  bgGrad.addColorStop(0.55, '#060A1E');
  bgGrad.addColorStop(1, '#03040B');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Subtle Milky Way & Nebula soft clouds
  const drawNebulaCloud = (cx: number, cy: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(3,4,11,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  };

  drawNebulaCloud(width * 0.34, height * 0.32, 620, 'rgba(109, 66, 200, 0.16)');
  drawNebulaCloud(width * 0.68, height * 0.44, 560, 'rgba(71, 139, 255, 0.14)');
  drawNebulaCloud(width * 0.5, height * 0.4, 480, 'rgba(217, 185, 120, 0.06)');

  // Diagonal faint Milky Way dust ribbon
  ctx.save();
  ctx.translate(width * 0.5, height * 0.42);
  ctx.rotate(-0.42);
  const bandGrad = ctx.createLinearGradient(0, -320, 0, 320);
  bandGrad.addColorStop(0, 'rgba(71,139,255,0)');
  bandGrad.addColorStop(0.5, 'rgba(148,168,255,0.06)');
  bandGrad.addColorStop(1, 'rgba(71,139,255,0)');
  ctx.fillStyle = bandGrad;
  ctx.fillRect(-1200, -320, 2400, 640);
  ctx.restore();

  // 3. Deterministic scattered background stars
  for (let i = 0; i < 950; i += 1) {
    const x = rand() * width;
    const y = rand() * height;
    const r = Math.pow(rand(), 3.2) * 2.1 + 0.45;
    const alpha = 0.18 + rand() * 0.65;
    const tintRoll = rand();
    let color = `rgba(244, 242, 255, ${alpha})`;
    if (tintRoll < 0.18) color = `rgba(142, 184, 255, ${alpha})`;
    else if (tintRoll > 0.88) color = `rgba(255, 224, 172, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  // 4. Outer fine celestial chart border & subtle astrolabe rings
  ctx.strokeStyle = 'rgba(217, 185, 120, 0.34)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(56, 56, width - 112, height - 112);

  ctx.strokeStyle = 'rgba(244, 242, 255, 0.10)';
  ctx.lineWidth = 1;
  ctx.strokeRect(72, 72, width - 144, height - 144);

  const chartCenterX = width * 0.5;
  const chartCenterY = height * 0.42;
  const chartRadius = 475;

  // Astrolabe reference circles
  [chartRadius, chartRadius * 0.72, chartRadius * 1.14].forEach((radius, idx) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(chartCenterX, chartCenterY, radius, 0, Math.PI * 2);
    ctx.strokeStyle = idx === 0 ? 'rgba(217, 185, 120, 0.25)' : 'rgba(244, 242, 255, 0.08)';
    ctx.lineWidth = idx === 0 ? 1.5 : 1;
    if (idx === 1) ctx.setLineDash([6, 10]);
    ctx.stroke();
    ctx.restore();
  });

  // Degree ticks around outer astrolabe ring
  ctx.save();
  ctx.translate(chartCenterX, chartCenterY);
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const inner = deg % 30 === 0 ? chartRadius - 14 : deg % 15 === 0 ? chartRadius - 9 : chartRadius - 5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(rad) * inner, Math.sin(rad) * inner);
    ctx.lineTo(Math.cos(rad) * chartRadius, Math.sin(rad) * chartRadius);
    ctx.strokeStyle = deg % 30 === 0 ? 'rgba(217, 185, 120, 0.45)' : 'rgba(244, 242, 255, 0.16)';
    ctx.lineWidth = deg % 30 === 0 ? 1.5 : 1;
    ctx.stroke();
  }
  ctx.restore();

  // Subtle translucent zodiac glyph watermark behind constellation
  ctx.save();
  ctx.font = '400 320px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(217, 185, 120, 0.045)';
  ctx.fillText(constellation.zodiac.symbolUnicode, chartCenterX, chartCenterY + 12);
  ctx.restore();

  // 5. Header typography
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(217, 185, 120, 0.88)';
  ctx.font = '500 22px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('A S T R A E O N   ·   C E L E S T I A L   P O R T R A I T', chartCenterX, 145);

  ctx.fillStyle = 'rgba(244, 242, 255, 0.58)';
  ctx.font = '400 20px "JetBrains Mono", monospace';
  ctx.fillText(
    `${constellation.zodiac.constellationName.toUpperCase()}   ·   ${constellation.personalMetrics.natalDegreesLabel.toUpperCase()}`,
    chartCenterX,
    188,
  );

  // 6. Plot Constellation Edges
  const scale = 370;
  const toCanvasXY = (proj: [number, number]): [number, number] => [
    chartCenterX + proj[0] * scale,
    chartCenterY - proj[1] * scale,
  ];

  const starById = new Map(constellation.stars.map((s) => [s.id, s]));

  for (const edge of constellation.edges) {
    const fromStar = starById.get(edge.fromId);
    const toStar = starById.get(edge.toId);
    if (!fromStar || !toStar) continue;

    const [x1, y1] = toCanvasXY(fromStar.projected2D);
    const [x2, y2] = toCanvasXY(toStar.projected2D);

    ctx.save();
    // Soft glow stroke
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle =
      edge.origin === 'personal' ? 'rgba(217, 185, 120, 0.28)' : 'rgba(71, 139, 255, 0.35)';
    ctx.lineWidth = edge.origin === 'personal' ? 4 : 6;
    ctx.stroke();

    // Crisp core stroke
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    if (edge.origin === 'personal') {
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = 'rgba(217, 185, 120, 0.85)';
      ctx.lineWidth = 1.75;
    } else {
      ctx.strokeStyle = 'rgba(244, 242, 255, 0.88)';
      ctx.lineWidth = 2.1;
    }
    ctx.stroke();
    ctx.restore();
  }

  // 7. Plot Constellation Stars & Labels
  for (const star of constellation.stars) {
    const [sx, sy] = toCanvasXY(star.projected2D);
    const isPersonal = star.origin === 'personal';
    const radius = isPersonal ? 7.5 : 5.5 + star.visualSize * 3.8;

    // Halo glow
    const glowGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius * 4.2);
    if (isPersonal) {
      glowGrad.addColorStop(0, 'rgba(217, 185, 120, 0.95)');
      glowGrad.addColorStop(0.35, 'rgba(217, 185, 120, 0.32)');
      glowGrad.addColorStop(1, 'rgba(217, 185, 120, 0)');
    } else {
      glowGrad.addColorStop(0, 'rgba(244, 242, 255, 0.98)');
      glowGrad.addColorStop(0.32, 'rgba(71, 139, 255, 0.36)');
      glowGrad.addColorStop(1, 'rgba(71, 139, 255, 0)');
    }
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(sx, sy, radius * 4.2, 0, Math.PI * 2);
    ctx.fill();

    // 4-point diffraction flare for brighter or personal stars
    if (star.magnitude < 2.9 || isPersonal) {
      const spikeLen = radius * (isPersonal ? 2.8 : 3.2);
      ctx.strokeStyle = isPersonal ? 'rgba(217, 185, 120, 0.72)' : 'rgba(244, 242, 255, 0.76)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(sx - spikeLen, sy);
      ctx.lineTo(sx + spikeLen, sy);
      ctx.moveTo(sx, sy - spikeLen);
      ctx.lineTo(sx, sy + spikeLen);
      ctx.stroke();
    }

    // Personal ring marker
    if (isPersonal) {
      ctx.beginPath();
      ctx.arc(sx, sy, radius * 1.95, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(217, 185, 120, 0.65)';
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }

    // Core disc
    ctx.beginPath();
    ctx.arc(sx, sy, radius * 0.66, 0, Math.PI * 2);
    ctx.fillStyle = isPersonal ? '#ffe6ad' : star.colorHex;
    ctx.fill();

    // Label key bright astronomical stars & personal beacon I
    const shouldLabel =
      (star.origin === 'astronomical' && star.magnitude <= 2.65) ||
      star.id === 'personal_natal';

    if (shouldLabel) {
      ctx.save();
      ctx.font = isPersonal
        ? '500 18px "Plus Jakarta Sans", sans-serif'
        : '400 18px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = isPersonal ? 'rgba(217, 185, 120, 0.9)' : 'rgba(244, 242, 255, 0.76)';
      ctx.fillText(star.name, sx + radius * 1.7 + 6, sy + 5);
      ctx.restore();
    }
  }

  // 8. User Identity Plaque beneath constellation
  const plaqueTop = 1445;

  // Gold filigree divider with central diamond star
  ctx.strokeStyle = 'rgba(217, 185, 120, 0.42)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(320, plaqueTop);
  ctx.lineTo(width - 320, plaqueTop);
  ctx.stroke();

  ctx.fillStyle = '#D9B978';
  ctx.beginPath();
  ctx.moveTo(chartCenterX, plaqueTop - 8);
  ctx.lineTo(chartCenterX + 8, plaqueTop);
  ctx.lineTo(chartCenterX, plaqueTop + 8);
  ctx.lineTo(chartCenterX - 8, plaqueTop);
  ctx.closePath();
  ctx.fill();

  // User Full Name
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F4F2FF';
  const nameLength = constellation.input.fullName.length;
  const nameFontSize = nameLength > 26 ? 52 : nameLength > 18 ? 64 : 74;
  ctx.font = `500 ${nameFontSize}px "Cinzel", Georgia, serif`;
  ctx.fillText(constellation.input.fullName.toUpperCase(), chartCenterX, plaqueTop + 108);

  // Zodiac & Constellation line
  ctx.fillStyle = '#D9B978';
  ctx.font = '500 30px "Cinzel", Georgia, serif';
  ctx.fillText(
    `${constellation.zodiac.symbolUnicode}   ${constellation.zodiac.signName.toUpperCase()}  ·  ${constellation.zodiac.constellationName.toUpperCase()}`,
    chartCenterX,
    plaqueTop + 178,
  );

  // Metadata line
  const readableDate = formatBirthDateReadable(constellation.input.birthDate);
  const metaParts = [
    readableDate,
    constellation.input.birthTime ? `${constellation.input.birthTime}` : null,
    constellation.input.birthPlace || null,
  ].filter(Boolean);

  ctx.fillStyle = 'rgba(244, 242, 255, 0.78)';
  ctx.font = '400 24px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(metaParts.join('   ·   '), chartCenterX, plaqueTop + 236);

  ctx.fillStyle = 'rgba(244, 242, 255, 0.62)';
  ctx.font = '400 21px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(
    `Element: ${constellation.zodiac.element}   ·   Ruling Planet: ${constellation.zodiac.rulingPlanet}`,
    chartCenterX,
    plaqueTop + 284,
  );

  // Bottom Legend + Signature Code
  ctx.fillStyle = 'rgba(244, 242, 255, 0.45)';
  ctx.font = '400 17px "JetBrains Mono", monospace';
  ctx.fillText(
    `STARLIGHT: REAL J2000 COORDINATES   |   GOLD: PERSONAL BIRTH SIGNATURE   |   ${constellation.signatureCode}`,
    chartCenterX,
    height - 110,
  );

  return canvas;
}

export function downloadCosmicPortraitPng(
  constellation: PersonalizedConstellation,
  theme: PortraitTheme = 'obsidian-gold',
): void {
  const canvas = renderCosmicPortraitCanvas(constellation, theme);
  const safeName = constellation.input.fullName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'explorer';
  const fileName = `ASTRAEON-${safeName}-${constellation.zodiac.id}.png`;

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }, 'image/png');
}
