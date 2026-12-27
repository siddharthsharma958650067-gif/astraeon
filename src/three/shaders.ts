export const milkyWayVertexShader = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const milkyWayFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uGalaxyDetail;
  uniform float uWarp;
  varying vec3 vWorldDir;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3D(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);

    return mix(
      mix(
        mix(hash31(i + vec3(0.0, 0.0, 0.0)), hash31(i + vec3(1.0, 0.0, 0.0)), f.x),
        mix(hash31(i + vec3(0.0, 1.0, 0.0)), hash31(i + vec3(1.0, 1.0, 0.0)), f.x),
        f.y
      ),
      mix(
        mix(hash31(i + vec3(0.0, 0.0, 1.0)), hash31(i + vec3(1.0, 0.0, 1.0)), f.x),
        mix(hash31(i + vec3(0.0, 1.0, 1.0)), hash31(i + vec3(1.0, 1.0, 1.0)), f.x),
        f.y
      ),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise3D(p);
      p = p * 2.03 + vec3(17.1, 31.7, 11.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);

    // Tilt Milky Way galactic plane realistically (~58 deg inclination)
    float tilt = 0.96;
    float c = cos(tilt);
    float s = sin(tilt);
    vec3 galDir = vec3(
      dir.x,
      dir.y * c - dir.z * s,
      dir.y * s + dir.z * c
    );
    // Secondary yaw rotation
    float yaw = 0.48;
    float cy = cos(yaw);
    float sy = sin(yaw);
    galDir = vec3(
      galDir.x * cy - galDir.z * sy,
      galDir.y,
      galDir.x * sy + galDir.z * cy
    );

    // Galactic plane concentration
    float bandMask = exp(-abs(galDir.y) * 5.2);
    float broadHalo = exp(-abs(galDir.y) * 2.1);

    // Galactic center bulge around +Z / slight X
    float centerDot = clamp(dot(galDir, normalize(vec3(0.25, 0.0, 0.96))), 0.0, 1.0);
    float coreBulge = pow(centerDot, 4.0);

    vec3 noiseCoord = galDir * 4.2 + vec3(0.0, uTime * 0.004, uTime * 0.003);
    float cloudA = fbm(noiseCoord);
    float cloudB = fbm(noiseCoord * 2.2 + vec3(5.2, -3.4, 2.8));

    // Dark cosmic dust rift cutting through the bright Milky Way lane
    float dustRift = exp(-abs(galDir.y + (cloudA - 0.5) * 0.14) * 26.0);
    float riftCarve = smoothstep(0.36, 0.72, cloudB) * dustRift;

    // Deep space base colors (#03040B -> #080D25)
    vec3 deepVoid = vec3(0.0118, 0.0157, 0.0431);
    vec3 midnightGlow = vec3(0.0314, 0.0510, 0.1451);
    vec3 nebulaPurple = vec3(0.427, 0.259, 0.784);
    vec3 electricBlue = vec3(0.278, 0.545, 1.000);
    vec3 warmCoreGold = vec3(0.851, 0.725, 0.471);

    vec3 col = mix(deepVoid, midnightGlow, broadHalo * 0.85 + cloudA * 0.28);

    // Spiral arm starlight clouds
    float milkyIntensity = bandMask * (0.45 + 0.95 * cloudA * cloudB) * (0.95 + 0.62 * uGalaxyDetail);
    milkyIntensity *= (1.0 - riftCarve * 0.76);

    vec3 bandColor = mix(electricBlue * 0.68, nebulaPurple * 0.78, cloudB);
    bandColor = mix(bandColor, vec3(0.92, 0.93, 1.0), smoothstep(0.42, 0.82, cloudA) * 0.52);
    bandColor = mix(bandColor, warmCoreGold * 0.95, coreBulge * 0.68);

    col += bandColor * milkyIntensity * (0.72 + uGalaxyDetail * 0.42);

    // Subtle deep-sky violet nebula wisps away from galactic plane
    float outerWisp = smoothstep(0.52, 0.86, fbm(dir * 2.4 + vec3(1.7, 2.3, -1.1)));
    col += mix(nebulaPurple, electricBlue, 0.45) * outerWisp * 0.13;

    // Warp tunnel subtle radial blue bloom during hyperspace transition
    col += electricBlue * uWarp * 0.09 * (0.4 + 0.6 * bandMask);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const starfieldVertexShader = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aPhase;
  attribute float aTwinkleSpeed;
  attribute float aBrightness;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uRegionBoost;
  uniform vec3 uRegionCenter;
  uniform float uWarp;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float dist = max(-mvPosition.z, 1.0);

    // Gentle organic twinkling (never erratic blinking)
    float twinkle = 0.80 + 0.20 * sin(uTime * aTwinkleSpeed + aPhase);
    float slowShimmer = 0.92 + 0.08 * cos(uTime * (aTwinkleSpeed * 0.47) + aPhase * 1.7);

    // Subtle boost to stars in the approached constellation sector
    float distToRegion = length(position - uRegionCenter);
    float regionFactor = 1.0 + uRegionBoost * 0.65 * exp(-(distToRegion * distToRegion) / 2600.0);

    vColor = aColor * regionFactor;
    vAlpha = clamp(aBrightness * twinkle * slowShimmer * (1.0 - uWarp * 0.35) * 1.18, 0.22, 1.0);

    float pointSize = aSize * uPixelRatio * (310.0 / dist) * (0.95 + 0.12 * twinkle);
    gl_PointSize = clamp(pointSize, 1.4, 24.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const starfieldFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Crisp hot star core + soft atmospheric falloff
    float core = exp(-d * 11.0);
    float halo = exp(-d * 4.5) * 0.45;
    float alpha = (core + halo) * vAlpha;

    vec3 finalCol = mix(vColor, vec3(0.96, 0.95, 1.0), core * 0.72);
    gl_FragColor = vec4(finalCol, alpha);
  }
`;

export const hyperspaceVertexShader = /* glsl */ `
  attribute float aStreakEnd;
  attribute float aSpeed;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uWarp;
  uniform vec3 uCameraPos;
  uniform vec3 uForwardDir;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vTip;

  void main() {
    // Wrap star positions smoothly relative to camera along travel corridor
    vec3 rel = position - uCameraPos;
    float tunnelDepth = 180.0;
    float along = dot(rel, uForwardDir);
    vec3 ortho = rel - uForwardDir * along;

    float wrappedAlong = mod(along + uTime * (12.0 + aSpeed * 40.0) * (0.2 + uWarp * 1.6), tunnelDepth) - tunnelDepth * 0.5;
    vec3 worldPos = uCameraPos + ortho + uForwardDir * wrappedAlong;

    // Stretch trailing vertex backward along travel axis when uWarp > 0
    float streakLength = uWarp * (6.5 + aSpeed * 18.0);
    worldPos -= uForwardDir * (aStreakEnd * streakLength);

    vColor = aColor;
    vTip = 1.0 - aStreakEnd;
    vAlpha = uWarp * (0.35 + 0.65 * vTip);

    gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
  }
`;

export const hyperspaceFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vTip;

  void main() {
    if (vAlpha <= 0.01) discard;
    vec3 col = mix(vColor, vec3(0.96, 0.95, 1.0), vTip * 0.65);
    gl_FragColor = vec4(col, vAlpha * 0.92);
  }
`;

export const nebulaVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const nebulaFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uSeed;
  uniform float uOpacity;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm2(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise2(p);
      p = p * 2.04 + vec2(4.1, 7.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 centered = vUv - vec2(0.5);
    float r = length(centered) * 2.0;
    float radialFade = smoothstep(1.0, 0.12, r);
    if (radialFade <= 0.001) discard;

    vec2 p = vUv * 3.4 + vec2(uSeed * 13.7, uTime * 0.014);
    float n1 = fbm2(p);
    float n2 = fbm2(p * 1.9 - vec2(uTime * 0.011, 2.5));
    float density = smoothstep(0.24, 0.85, n1 * 0.65 + n2 * 0.45) * radialFade;

    vec3 col = mix(uColorA, uColorB, n2);
    gl_FragColor = vec4(col, density * uOpacity);
  }
`;

export const celestialCoreVertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vObjPos;

  void main() {
    vObjPos = position;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const celestialCoreFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vObjPos;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(n, v), 0.0), 2.35);

    vec3 flowPos = normalize(vObjPos) * 3.8 + vec3(uTime * 0.12, -uTime * 0.08, uTime * 0.06);
    float plasma = noise(flowPos) * 0.6 + noise(flowPos * 2.3) * 0.4;

    vec3 innerDeep = vec3(0.06, 0.08, 0.28);
    vec3 purpleVeil = vec3(0.427, 0.259, 0.784);
    vec3 electric = vec3(0.278, 0.545, 1.0);
    vec3 goldRim = vec3(0.851, 0.725, 0.471);
    vec3 starlight = vec3(0.957, 0.949, 1.0);

    vec3 col = mix(innerDeep, purpleVeil, plasma * 0.85);
    col = mix(col, electric, fresnel * 0.9);
    col = mix(col, goldRim, pow(fresnel, 1.6) * 0.55);
    col += starlight * pow(fresnel, 4.2) * 0.65;

    gl_FragColor = vec4(col, uOpacity);
  }
`;

export const constellationStarVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uReveal;
  uniform float uPulseIntensity;
  uniform float uHovered;
  uniform float uSelected;
  uniform float uSizeScale;

  varying vec2 vUv;

  void main() {
    vUv = uv;
    float pulse = 1.0 + uPulseIntensity * 0.07 * sin(uTime * 2.1 + uSizeScale * 3.0);
    float focusBoost = 1.0 + uHovered * 0.22 + uSelected * 0.30;
    float scale = uSizeScale * (0.45 + 0.55 * uReveal) * pulse * focusBoost;
    vec3 scaled = position * scale;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(scaled, 1.0);
  }
`;

export const constellationStarFragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uReveal;
  uniform float uPulseIntensity;
  uniform float uHovered;
  uniform float uSelected;
  uniform float uIsPersonal;
  uniform float uLayerOpacity;
  uniform float uTime;

  varying vec2 vUv;

  void main() {
    vec2 p = vUv - vec2(0.5);
    float d = length(p);
    if (d > 0.5) discard;

    float core = exp(-d * 18.0);
    float halo = exp(-d * 6.2) * (0.55 + 0.25 * uReveal + 0.15 * uPulseIntensity * sin(uTime * 2.4));

    // Delicate 4-point diffraction star spikes
    float spikeX = exp(-abs(p.y) * 44.0) * exp(-abs(p.x) * 7.0);
    float spikeY = exp(-abs(p.x) * 44.0) * exp(-abs(p.y) * 7.0);
    float spikes = (spikeX + spikeY) * (0.35 + 0.55 * uReveal);

    // Selection/hover celestial reticle ring
    float ringDist = abs(d - 0.32);
    float ring = smoothstep(0.025, 0.0, ringDist) * (uHovered * 0.55 + uSelected * 0.95 + uIsPersonal * 0.22);

    vec3 starlight = vec3(0.957, 0.949, 1.0);
    vec3 col = mix(uColor, starlight, core * 0.85);
    col += uColor * ring;

    float alpha = (core * 1.1 + halo + spikes * 0.72 + ring * 0.85) * (0.15 + 0.85 * uReveal) * uLayerOpacity;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

export const constellationLineVertexShader = /* glsl */ `
  attribute float aProgress;
  varying float vProgress;

  void main() {
    vProgress = aProgress;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const constellationLineFragmentShader = /* glsl */ `
  uniform float uDrawProgress;
  uniform float uTime;
  uniform float uIsPersonal;
  uniform float uCompletionGlow;
  uniform float uLayerOpacity;

  varying float vProgress;

  void main() {
    if (vProgress > uDrawProgress) discard;

    // Luminous comet-like leading spark as line draws
    float headDist = uDrawProgress - vProgress;
    float headSpark = exp(-headDist * 28.0) * step(0.001, uDrawProgress) * (1.0 - smoothstep(0.98, 1.0, uDrawProgress));

    // Gentle traveling shimmer once constellation is complete
    float shimmer = 0.0;
    if (uCompletionGlow > 0.01) {
      float wave = fract(vProgress - uTime * 0.24);
      shimmer = exp(-abs(wave - 0.5) * 16.0) * 0.32 * uCompletionGlow;
    }

    // Personal edges get a delicate dashed filigree cadence
    float dashPattern = 1.0;
    if (uIsPersonal > 0.5) {
      dashPattern = 0.42 + 0.58 * smoothstep(-0.2, 0.25, sin(vProgress * 38.0));
    }

    vec3 astroBase = vec3(0.278, 0.545, 1.0); // #478BFF
    vec3 starlight = vec3(0.957, 0.949, 1.0); // #F4F2FF
    vec3 gold = vec3(0.851, 0.725, 0.471);    // #D9B978

    vec3 baseCol = uIsPersonal > 0.5 ? gold : mix(astroBase, starlight, 0.58);
    vec3 finalCol = mix(baseCol, starlight, headSpark * 0.85 + shimmer * 0.6);

    float baseAlpha = (uIsPersonal > 0.5 ? 0.78 : 0.84) * dashPattern;
    float alpha = (baseAlpha + headSpark * 0.7 + shimmer) * uLayerOpacity;

    gl_FragColor = vec4(finalCol, clamp(alpha, 0.0, 1.0));
  }
`;

export const pulseRingVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const pulseRingFragmentShader = /* glsl */ `
  uniform float uProgress;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    if (uProgress <= 0.001 || uProgress >= 0.999) discard;
    vec2 p = vUv - vec2(0.5);
    float d = length(p) * 2.0;
    float targetR = mix(0.08, 0.95, uProgress);
    float ring = exp(-abs(d - targetR) * 22.0);
    float fade = (1.0 - uProgress) * (1.0 - uProgress);
    gl_FragColor = vec4(uColor, ring * fade * 0.95);
  }
`;
