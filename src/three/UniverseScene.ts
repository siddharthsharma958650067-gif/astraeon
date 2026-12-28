import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';
import {
  ConstellationLayerMode,
  ConstellationStarNode,
  HoveredStarState,
  PersonalizedConstellation,
  QualityTier,
} from '../types/cosmic';
import { mulberry32 } from '../utils/astronomy';
import {
  celestialCoreFragmentShader,
  celestialCoreVertexShader,
  constellationLineFragmentShader,
  constellationLineVertexShader,
  constellationStarFragmentShader,
  constellationStarVertexShader,
  hyperspaceFragmentShader,
  hyperspaceVertexShader,
  milkyWayFragmentShader,
  milkyWayVertexShader,
  nebulaFragmentShader,
  nebulaVertexShader,
  pulseRingFragmentShader,
  pulseRingVertexShader,
  starfieldFragmentShader,
  starfieldVertexShader,
} from './shaders';

export interface SceneCallbacks {
  onWarpStatus?: (message: string) => void;
  onStarWake?: (index: number) => void;
  onEdgeConnect?: (index: number, isPersonal: boolean) => void;
  onFormationComplete?: () => void;
  onStarHover?: (hovered: HoveredStarState | null) => void;
  onStarSelect?: (star: ConstellationStarNode | null) => void;
}

interface StarVisualEntry {
  node: ConstellationStarNode;
  billboard: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  hitbox: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  material: THREE.ShaderMaterial;
}

interface EdgeVisualEntry {
  fromId: string;
  toId: string;
  isPersonal: boolean;
  mesh: THREE.Mesh<THREE.CylinderGeometry, THREE.ShaderMaterial>;
  material: THREE.ShaderMaterial;
}

interface PulseRingEntry {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  material: THREE.ShaderMaterial;
  active: boolean;
}

function createGlowSpriteTexture(innerColor: string, midColor: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, innerColor);
    g.addColorStop(0.28, midColor);
    g.addColorStop(1, 'rgba(3,4,11,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createDistantGalaxyTexture(hueShift: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.translate(size / 2, size / 2);
    // Core glow
    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.44);
    core.addColorStop(0, 'rgba(255, 240, 214, 0.85)');
    core.addColorStop(0.22, hueShift > 0.5 ? 'rgba(145, 175, 255, 0.32)' : 'rgba(170, 130, 255, 0.32)');
    core.addColorStop(0.65, 'rgba(71, 139, 255, 0.06)');
    core.addColorStop(1, 'rgba(3, 4, 11, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.46, 0, Math.PI * 2);
    ctx.fill();

    // Subtle spiral arms
    for (let arm = 0; arm < 2; arm += 1) {
      const baseAngle = arm * Math.PI;
      for (let i = 0; i < 65; i += 1) {
        const t = i / 65;
        const r = t * size * 0.38;
        const angle = baseAngle + t * 3.2;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r * 0.52;
        const dotAlpha = (1 - t) * 0.16;
        ctx.fillStyle = hueShift > 0.5
          ? `rgba(175, 205, 255, ${dotAlpha})`
          : `rgba(195, 165, 255, ${dotAlpha})`;
        ctx.beginPath();
        ctx.arc(x, y, 5 * (1 - t * 0.55) + 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export class UniverseScene {
  private container: HTMLElement;
  private quality: QualityTier;
  private callbacks: SceneCallbacks;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;

  private clock = new THREE.Clock();
  private rafId: number | null = null;
  private disposed = false;

  // Parallax & Camera Rig
  private mode: 'landing' | 'traveling' | 'constellation' = 'landing';
  private parallaxTarget = new THREE.Vector2(0, 0);
  private parallaxCurrent = new THREE.Vector2(0, 0);
  private landingCameraBase = new THREE.Vector3(0, -0.3, 23.5);
  private landingTargetBase = new THREE.Vector3(0, 2.0, -16);

  // Environment Uniforms & Objects
  private milkyWayMat!: THREE.ShaderMaterial;
  private starfieldMat!: THREE.ShaderMaterial;
  private hyperspaceMat!: THREE.ShaderMaterial;
  private hyperspacePoints!: THREE.LineSegments;
  private dustPoints!: THREE.Points;
  private nebulaPlanes: { mesh: THREE.Mesh; mat: THREE.ShaderMaterial }[] = [];
  private galaxySprites: THREE.Sprite[] = [];
  private disposableTextures: THREE.Texture[] = [];

  // Landing Celestial Core
  private landingCoreGroup = new THREE.Group();
  private celestialCoreMat!: THREE.ShaderMaterial;
  private landingOrbitRings: THREE.Mesh[] = [];
  private landingCoronaSprite!: THREE.Sprite;

  // Active Constellation Group
  private constellationGroup = new THREE.Group();
  private starEntries: StarVisualEntry[] = [];
  private edgeEntries: EdgeVisualEntry[] = [];
  private pulsePool: PulseRingEntry[] = [];
  private activeConstellation: PersonalizedConstellation | null = null;
  private activeTimeline: gsap.core.Timeline | null = null;
  private layerMode: ConstellationLayerMode = 'combined';

  // Pointer & Raycasting
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2(-99, -99);
  private pointerClient = { x: 0, y: 0 };
  private hoveredStarId: string | null = null;
  private pointerDownPos = { x: 0, y: 0 };
  private interactionEnabled = false;

  constructor(container: HTMLElement, quality: QualityTier, callbacks: SceneCallbacks = {}) {
    this.container = container;
    this.quality = quality;
    this.callbacks = callbacks;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    const maxDpr = quality === 'high' ? 1.75 : quality === 'medium' ? 1.5 : 1.15;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, maxDpr);

    this.renderer = new THREE.WebGLRenderer({
      antialias: quality !== 'low',
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setClearColor(0x03040b, 1);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(54, width / height, 0.1, 1000);
    this.camera.position.copy(this.landingCameraBase);
    this.camera.lookAt(this.landingTargetBase);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.enablePan = false;
    this.controls.minDistance = 14;
    this.controls.maxDistance = 68;
    this.controls.rotateSpeed = 0.65;
    this.controls.zoomSpeed = 0.82;
    this.controls.enabled = false;

    this.buildMilkyWayDome();
    this.buildDeepStarfield(pixelRatio);
    this.buildHyperspaceStreaks();
    this.buildNebulaFormations();
    this.buildDistantGalaxies();
    this.buildForegroundDust();
    this.buildLandingCelestialCore();
    this.buildPulsePool();

    this.scene.add(this.constellationGroup);
    this.bindEvents();
    this.animate();
  }

  private buildMilkyWayDome(): void {
    const geo = new THREE.SphereGeometry(460, 48, 32);
    this.milkyWayMat = new THREE.ShaderMaterial({
      vertexShader: milkyWayVertexShader,
      fragmentShader: milkyWayFragmentShader,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uGalaxyDetail: { value: 0.35 },
        uWarp: { value: 0 },
      },
    });
    const dome = new THREE.Mesh(geo, this.milkyWayMat);
    this.scene.add(dome);
  }

  private buildDeepStarfield(pixelRatio: number): void {
    const starCount = this.quality === 'high' ? 11000 : this.quality === 'medium' ? 6800 : 3400;
    const rand = mulberry32(4201337);

    const positions = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);
    const colors = new Float32Array(starCount * 3);
    const phases = new Float32Array(starCount);
    const speeds = new Float32Array(starCount);
    const brightness = new Float32Array(starCount);

    const palette = [
      new THREE.Color('#F4F2FF'), // Starlight white
      new THREE.Color('#A8C7FF'), // Hot B/A blue-white
      new THREE.Color('#7CAEFF'), // Electric blue
      new THREE.Color('#FFE8BE'), // Warm solar cream
      new THREE.Color('#FFCA8A'), // Amber K-giant
      new THREE.Color('#D8C8FF'), // Subtle lavender star
    ];

    // Match galactic plane tilt used in milkyWayFragmentShader
    const tiltMat = new THREE.Matrix4()
      .makeRotationY(-0.48)
      .multiply(new THREE.Matrix4().makeRotationX(-0.96));
    const tmp = new THREE.Vector3();

    for (let i = 0; i < starCount; i += 1) {
      const isGalacticBand = i < starCount * 0.48;
      const radius = 65 + Math.pow(rand(), 0.72) * 355;

      if (isGalacticBand) {
        // Concentrated natural clustering along the Milky Way plane
        const lon = rand() * Math.PI * 2;
        const gaussian = (rand() + rand() + rand() - 1.5) * 0.22;
        const lat = Math.max(-1.2, Math.min(1.2, gaussian));
        tmp.set(
          Math.cos(lat) * Math.cos(lon) * radius,
          Math.sin(lat) * radius,
          Math.cos(lat) * Math.sin(lon) * radius,
        );
        tmp.applyMatrix4(tiltMat);
      } else {
        // Isotropic full-sky stellar distribution
        const u = rand() * 2 - 1;
        const theta = rand() * Math.PI * 2;
        const s = Math.sqrt(Math.max(0, 1 - u * u));
        tmp.set(s * Math.cos(theta) * radius, u * radius, s * Math.sin(theta) * radius);
      }

      positions[i * 3] = tmp.x;
      positions[i * 3 + 1] = tmp.y;
      positions[i * 3 + 2] = tmp.z;

      // Realistic magnitude power-law: most stars tiny, few dazzling bright
      const magRoll = Math.pow(rand(), 4.4);
      sizes[i] = 0.85 + magRoll * 3.1;
      brightness[i] = 0.26 + magRoll * 0.74;

      const colorChoice =
        rand() < 0.44
          ? palette[0]
          : palette[1 + Math.floor(rand() * (palette.length - 1))];
      colors[i * 3] = colorChoice.r;
      colors[i * 3 + 1] = colorChoice.g;
      colors[i * 3 + 2] = colorChoice.b;

      phases[i] = rand() * Math.PI * 2;
      speeds[i] = 0.35 + rand() * 1.15;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aTwinkleSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aBrightness', new THREE.BufferAttribute(brightness, 1));

    this.starfieldMat = new THREE.ShaderMaterial({
      vertexShader: starfieldVertexShader,
      fragmentShader: starfieldFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uRegionBoost: { value: 0 },
        uRegionCenter: { value: new THREE.Vector3(0, 0, 0) },
        uWarp: { value: 0 },
      },
    });

    const points = new THREE.Points(geo, this.starfieldMat);
    this.scene.add(points);
  }

  private buildHyperspaceStreaks(): void {
    const streakCount = this.quality === 'high' ? 1400 : this.quality === 'medium' ? 950 : 500;
    const rand = mulberry32(991177);

    const positions = new Float32Array(streakCount * 2 * 3);
    const streakEnds = new Float32Array(streakCount * 2);
    const speeds = new Float32Array(streakCount * 2);
    const colors = new Float32Array(streakCount * 2 * 3);

    const streakPalette = [
      new THREE.Color('#F4F2FF'),
      new THREE.Color('#478BFF'),
      new THREE.Color('#9EC4FF'),
      new THREE.Color('#D9B978'),
    ];

    for (let i = 0; i < streakCount; i += 1) {
      const r = 4.5 + rand() * 58;
      const angle = rand() * Math.PI * 2;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      const z = (rand() - 0.5) * 180;
      const spd = 0.4 + rand() * 1.1;
      const col = streakPalette[Math.floor(rand() * streakPalette.length)];

      for (let v = 0; v < 2; v += 1) {
        const idx = i * 2 + v;
        positions[idx * 3] = x;
        positions[idx * 3 + 1] = y;
        positions[idx * 3 + 2] = z;
        streakEnds[idx] = v; // 0 = tip, 1 = tail
        speeds[idx] = spd;
        colors[idx * 3] = col.r;
        colors[idx * 3 + 1] = col.g;
        colors[idx * 3 + 2] = col.b;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aStreakEnd', new THREE.BufferAttribute(streakEnds, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    this.hyperspaceMat = new THREE.ShaderMaterial({
      vertexShader: hyperspaceVertexShader,
      fragmentShader: hyperspaceFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uWarp: { value: 0 },
        uCameraPos: { value: new THREE.Vector3() },
        uForwardDir: { value: new THREE.Vector3(0, 0, -1) },
      },
    });

    this.hyperspacePoints = new THREE.LineSegments(geo, this.hyperspaceMat);
    this.hyperspacePoints.frustumCulled = false;
    this.scene.add(this.hyperspacePoints);
  }

  private buildNebulaFormations(): void {
    const count = this.quality === 'high' ? 14 : this.quality === 'medium' ? 10 : 6;
    const rand = mulberry32(77331);
    const planeGeo = new THREE.PlaneGeometry(1, 1);

    const colorPairs: [string, string][] = [
      ['#6D42C8', '#478BFF'],
      ['#478BFF', '#201854'],
      ['#7A4BE0', '#D9B978'],
      ['#36217A', '#478BFF'],
    ];

    for (let i = 0; i < count; i += 1) {
      const dist = 190 + rand() * 150;
      const theta = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.4;
      const phi = (rand() - 0.5) * 1.1;

      const pair = colorPairs[i % colorPairs.length];
      const mat = new THREE.ShaderMaterial({
        vertexShader: nebulaVertexShader,
        fragmentShader: nebulaFragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uColorA: { value: new THREE.Color(pair[0]) },
          uColorB: { value: new THREE.Color(pair[1]) },
          uSeed: { value: rand() * 10 },
          uOpacity: { value: 0.14 + rand() * 0.12 },
        },
      });

      const mesh = new THREE.Mesh(planeGeo, mat);
      mesh.position.set(
        Math.cos(phi) * Math.cos(theta) * dist,
        Math.sin(phi) * dist * 0.75,
        Math.cos(phi) * Math.sin(theta) * dist,
      );
      const scale = 110 + rand() * 95;
      mesh.scale.set(scale * 1.3, scale, 1);
      this.scene.add(mesh);
      this.nebulaPlanes.push({ mesh, mat });
    }
  }

  private buildDistantGalaxies(): void {
    const texA = createDistantGalaxyTexture(0.8);
    const texB = createDistantGalaxyTexture(0.2);
    this.disposableTextures.push(texA, texB);

    const specs = [
      { pos: [-240, 85, -260], scale: 42, tex: texA, rot: 0.5 },
      { pos: [260, -70, -210], scale: 34, tex: texB, rot: -0.7 },
      { pos: [-180, -110, 260], scale: 38, tex: texA, rot: 1.1 },
      { pos: [210, 120, 230], scale: 30, tex: texB, rot: -0.35 },
    ];

    for (const s of specs) {
      const mat = new THREE.SpriteMaterial({
        map: s.tex,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        rotation: s.rot,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(s.pos[0], s.pos[1], s.pos[2]);
      sprite.scale.set(s.scale, s.scale * 0.65, 1);
      this.scene.add(sprite);
      this.galaxySprites.push(sprite);
    }
  }

  private buildForegroundDust(): void {
    const count = this.quality === 'high' ? 650 : this.quality === 'medium' ? 380 : 180;
    const rand = mulberry32(55221);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const cBlue = new THREE.Color('#478BFF');
    const cPurple = new THREE.Color('#6D42C8');
    const cGold = new THREE.Color('#D9B978');

    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (rand() - 0.5) * 260;
      positions[i * 3 + 1] = (rand() - 0.5) * 180;
      positions[i * 3 + 2] = (rand() - 0.5) * 260;

      const pick = rand() < 0.5 ? cBlue : rand() < 0.8 ? cPurple : cGold;
      colors[i * 3] = pick.r;
      colors[i * 3 + 1] = pick.g;
      colors[i * 3 + 2] = pick.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const tex = createGlowSpriteTexture('rgba(244,242,255,0.7)', 'rgba(71,139,255,0.18)');
    this.disposableTextures.push(tex);

    const mat = new THREE.PointsMaterial({
      size: 1.35,
      map: tex,
      vertexColors: true,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.dustPoints = new THREE.Points(geo, mat);
    this.scene.add(this.dustPoints);
  }

  private buildLandingCelestialCore(): void {
    this.landingCoreGroup.position.copy(this.landingTargetBase);

    // Central luminous plasma sphere
    const sphereGeo = new THREE.SphereGeometry(3.4, 48, 48);
    this.celestialCoreMat = new THREE.ShaderMaterial({
      vertexShader: celestialCoreVertexShader,
      fragmentShader: celestialCoreFragmentShader,
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.96 },
      },
    });
    const coreMesh = new THREE.Mesh(sphereGeo, this.celestialCoreMat);
    this.landingCoreGroup.add(coreMesh);

    // Outer soft atmospheric corona halo
    const coronaTex = createGlowSpriteTexture(
      'rgba(109, 66, 200, 0.42)',
      'rgba(71, 139, 255, 0.16)',
    );
    this.disposableTextures.push(coronaTex);
    const coronaMat = new THREE.SpriteMaterial({
      map: coronaTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.landingCoronaSprite = new THREE.Sprite(coronaMat);
    this.landingCoronaSprite.scale.set(19, 19, 1);
    this.landingCoreGroup.add(this.landingCoronaSprite);

    // Three delicate astrolabe orbital rings
    const ringConfigs = [
      { radius: 5.1, tube: 0.025, color: 0xd9b978, opacity: 0.55, tiltX: 1.12, tiltY: 0.38 },
      { radius: 6.4, tube: 0.018, color: 0x478bff, opacity: 0.4, tiltX: 0.55, tiltY: -0.72 },
      { radius: 7.8, tube: 0.016, color: 0xf4f2ff, opacity: 0.28, tiltX: -0.82, tiltY: 0.25 },
    ];

    for (const cfg of ringConfigs) {
      const ringGeo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 12, 128);
      const ringMat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: cfg.opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.set(cfg.tiltX, cfg.tiltY, 0);
      this.landingCoreGroup.add(ring);
      this.landingOrbitRings.push(ring);
    }

    this.scene.add(this.landingCoreGroup);
  }

  private buildPulsePool(): void {
    const geo = new THREE.PlaneGeometry(5.5, 5.5);
    for (let i = 0; i < 6; i += 1) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: pulseRingVertexShader,
        fragmentShader: pulseRingFragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uProgress: { value: 0 },
          uColor: { value: new THREE.Color('#F4F2FF') },
        },
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.pulsePool.push({ mesh, material: mat, active: false });
    }
  }

  private triggerPulseAt(worldPos: THREE.Vector3, isPersonal: boolean): void {
    const slot = this.pulsePool.find((p) => !p.active) || this.pulsePool[0];
    slot.active = true;
    slot.mesh.visible = true;
    slot.mesh.position.copy(worldPos);
    slot.material.uniforms.uColor.value.set(isPersonal ? '#D9B978' : '#7CAEFF');
    slot.material.uniforms.uProgress.value = 0.01;

    gsap.killTweensOf(slot.material.uniforms.uProgress);
    gsap.to(slot.material.uniforms.uProgress, {
      value: 1,
      duration: 1.05,
      ease: 'power2.out',
      onComplete: () => {
        slot.active = false;
        slot.mesh.visible = false;
        slot.material.uniforms.uProgress.value = 0;
      },
    });
  }

  public setWheelZoomEnabled(enabled: boolean): void {
    this.controls.enableZoom = enabled;
  }

  public setParallax(nx: number, ny: number): void {
    this.parallaxTarget.set(
      Math.max(-1, Math.min(1, nx)),
      Math.max(-1, Math.min(1, ny)),
    );
  }

  public setLayerMode(mode: ConstellationLayerMode): void {
    this.layerMode = mode;
    const personalOpacity = mode === 'astronomical' ? 0.0 : 1.0;

    for (const s of this.starEntries) {
      if (s.node.origin === 'personal') {
        gsap.to(s.material.uniforms.uLayerOpacity, {
          value: personalOpacity,
          duration: 0.55,
          ease: 'power2.out',
        });
        s.hitbox.visible = personalOpacity > 0.1;
      }
    }
    for (const e of this.edgeEntries) {
      if (e.isPersonal) {
        gsap.to(e.material.uniforms.uLayerOpacity, {
          value: personalOpacity,
          duration: 0.55,
          ease: 'power2.out',
        });
      }
    }
  }

  private clearConstellationObjects(): void {
    if (this.activeTimeline) {
      this.activeTimeline.kill();
      this.activeTimeline = null;
    }

    for (const s of this.starEntries) {
      s.billboard.geometry.dispose();
      s.material.dispose();
      s.hitbox.geometry.dispose();
      s.hitbox.material.dispose();
    }
    for (const e of this.edgeEntries) {
      e.mesh.geometry.dispose();
      e.material.dispose();
    }

    this.starEntries = [];
    this.edgeEntries = [];
    this.hoveredStarId = null;
    this.constellationGroup.clear();
  }

  private buildConstellationMeshes(constellation: PersonalizedConstellation): void {
    this.clearConstellationObjects();
    this.activeConstellation = constellation;

    const starGeo = new THREE.PlaneGeometry(3.2, 3.2);
    const hitboxGeo = new THREE.SphereGeometry(1.15, 10, 10);

    const starMap = new Map<string, StarVisualEntry>();

    for (const node of constellation.stars) {
      const isPersonal = node.origin === 'personal';
      const mat = new THREE.ShaderMaterial({
        vertexShader: constellationStarVertexShader,
        fragmentShader: constellationStarFragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color(node.colorHex) },
          uReveal: { value: 0.05 },
          uPulseIntensity: { value: 0 },
          uHovered: { value: 0 },
          uSelected: { value: 0 },
          uIsPersonal: { value: isPersonal ? 1.0 : 0.0 },
          uLayerOpacity: { value: isPersonal && this.layerMode === 'astronomical' ? 0.0 : 1.0 },
          uSizeScale: { value: node.visualSize },
        },
      });

      const billboard = new THREE.Mesh(starGeo.clone(), mat);
      billboard.position.set(...node.worldPosition);

      const hitboxMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitbox = new THREE.Mesh(hitboxGeo.clone(), hitboxMat);
      hitbox.position.set(...node.worldPosition);
      hitbox.userData = { starId: node.id };

      this.constellationGroup.add(billboard);
      this.constellationGroup.add(hitbox);

      const entry: StarVisualEntry = { node, billboard, hitbox, material: mat };
      this.starEntries.push(entry);
      starMap.set(node.id, entry);
    }

    starGeo.dispose();
    hitboxGeo.dispose();

    // Build smooth 3D glowing starlight beams (cylindrical tubes with radial falloff + progress shader)
    const upAxis = new THREE.Vector3(0, 1, 0);
    for (const edge of constellation.edges) {
      const fromEntry = starMap.get(edge.fromId);
      const toEntry = starMap.get(edge.toId);
      if (!fromEntry || !toEntry) continue;

      const p1 = new THREE.Vector3(...fromEntry.node.worldPosition);
      const p2 = new THREE.Vector3(...toEntry.node.worldPosition);
      const diff = new THREE.Vector3().subVectors(p2, p1);
      const length = diff.length();
      if (length < 0.001) continue;

      const radius = edge.origin === 'personal' ? 0.065 : 0.095;
      const geo = new THREE.CylinderGeometry(radius, radius, length, 8, 1, true);
      // Cylinder UV.y goes from 0 at bottom (-length/2) to 1 at top (+length/2)
      const uvs = geo.attributes.uv;
      const progressAttr = new Float32Array(uvs.count);
      for (let i = 0; i < uvs.count; i += 1) {
        progressAttr[i] = uvs.getY(i);
      }
      geo.setAttribute('aProgress', new THREE.BufferAttribute(progressAttr, 1));

      const mat = new THREE.ShaderMaterial({
        vertexShader: constellationLineVertexShader,
        fragmentShader: constellationLineFragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uDrawProgress: { value: 0 },
          uTime: { value: 0 },
          uIsPersonal: { value: edge.origin === 'personal' ? 1.0 : 0.0 },
          uCompletionGlow: { value: 0 },
          uLayerOpacity: {
            value: edge.origin === 'personal' && this.layerMode === 'astronomical' ? 0.0 : 1.0,
          },
        },
      });

      const mesh = new THREE.Mesh(geo, mat);
      const midpoint = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
      mesh.position.copy(midpoint);
      mesh.quaternion.setFromUnitVectors(upAxis, diff.clone().normalize());

      this.constellationGroup.add(mesh);
      this.edgeEntries.push({
        fromId: edge.fromId,
        toId: edge.toId,
        isPersonal: edge.origin === 'personal',
        mesh,
        material: mat,
      });
    }
  }

  /**
   * Executes the full "Leaving Earth" hyperspace travel + 10-step constellation formation sequence.
   */
  public startJourney(constellation: PersonalizedConstellation, callbacks?: SceneCallbacks): void {
    if (callbacks) {
      this.callbacks = { ...this.callbacks, ...callbacks };
    }
    this.mode = 'traveling';
    this.controls.enabled = false;
    this.interactionEnabled = false;
    this.hoveredStarId = null;
    this.callbacks.onStarHover?.(null);
    this.callbacks.onStarSelect?.(null);

    this.buildConstellationMeshes(constellation);

    const sectorCenter = new THREE.Vector3(...constellation.sectorCenter);
    const idealCamPos = new THREE.Vector3(...constellation.sectorCenter).add(
      new THREE.Vector3(...constellation.idealCameraOffset),
    );
    const approachCamPos = new THREE.Vector3(...constellation.sectorCenter).add(
      new THREE.Vector3(...constellation.idealCameraOffset).multiplyScalar(1.42),
    );

    this.starfieldMat.uniforms.uRegionCenter.value.copy(sectorCenter);
    this.starfieldMat.uniforms.uRegionBoost.value = 0;

    // Orient hyperspace travel direction toward destination sector
    const travelDir = sectorCenter.clone().sub(this.camera.position).normalize();
    this.hyperspaceMat.uniforms.uForwardDir.value.copy(travelDir);

    const camLookTarget = this.landingTargetBase.clone();
    const fovProxy = { fov: this.camera.fov };

    const tl = gsap.timeline();
    this.activeTimeline = tl;

    // Phase A: Leaving Earth — landing celestial core expands/fades as camera launches forward
    tl.call(() => this.callbacks.onWarpStatus?.('Leaving Earth’s horizon…'), [], 0);

    tl.to(
      this.celestialCoreMat.uniforms.uOpacity,
      { value: 0, duration: 1.05, ease: 'power2.in' },
      0,
    );
    tl.to(
      this.landingCoronaSprite.material,
      { opacity: 0, duration: 1.0, ease: 'power2.in' },
      0,
    );
    this.landingOrbitRings.forEach((ring) => {
      tl.to(
        ring.material as THREE.MeshBasicMaterial,
        { opacity: 0, duration: 0.9, ease: 'power2.in' },
        0,
      );
    });
    tl.to(
      this.landingCoreGroup.scale,
      { x: 2.8, y: 2.8, z: 2.8, duration: 1.1, ease: 'power2.in' },
      0,
    );

    // Phase B: Hyperspace Cruise & Milky Way expansion
    tl.to(
      this.milkyWayMat.uniforms.uWarp,
      { value: 1, duration: 0.95, ease: 'power2.inOut' },
      0.25,
    );
    tl.to(
      this.starfieldMat.uniforms.uWarp,
      { value: 1, duration: 0.9, ease: 'power2.inOut' },
      0.25,
    );
    tl.to(
      this.hyperspaceMat.uniforms.uWarp,
      { value: 1, duration: 0.85, ease: 'power2.in' },
      0.3,
    );
    tl.to(
      fovProxy,
      {
        fov: 76,
        duration: 1.4,
        ease: 'power2.inOut',
        onUpdate: () => {
          this.camera.fov = fovProxy.fov;
          this.camera.updateProjectionMatrix();
        },
      },
      0.3,
    );

    tl.call(() => this.callbacks.onWarpStatus?.('Crossing the Milky Way spiral…'), [], 1.35);

    tl.to(
      this.milkyWayMat.uniforms.uGalaxyDetail,
      { value: 1.0, duration: 2.3, ease: 'power2.out' },
      0.8,
    );

    // Camera travels smoothly across space toward the constellation's sector
    tl.to(
      this.camera.position,
      {
        x: approachCamPos.x,
        y: approachCamPos.y,
        z: approachCamPos.z,
        duration: 3.4,
        ease: 'power2.inOut',
        onUpdate: () => {
          this.camera.lookAt(camLookTarget);
        },
      },
      0.25,
    );
    tl.to(
      camLookTarget,
      {
        x: sectorCenter.x,
        y: sectorCenter.y,
        z: sectorCenter.z,
        duration: 2.6,
        ease: 'power2.inOut',
      },
      0.4,
    );

    // Decelerate out of hyperspace into open deep space
    tl.call(
      () => this.callbacks.onWarpStatus?.(`Approaching ${constellation.zodiac.constellationName}…`),
      [],
      2.65,
    );

    tl.to(
      [
        this.hyperspaceMat.uniforms.uWarp,
        this.starfieldMat.uniforms.uWarp,
        this.milkyWayMat.uniforms.uWarp,
      ],
      { value: 0, duration: 1.15, ease: 'power3.out' },
      2.75,
    );
    tl.to(
      fovProxy,
      {
        fov: 52,
        duration: 1.35,
        ease: 'power3.out',
        onUpdate: () => {
          this.camera.fov = fovProxy.fov;
          this.camera.updateProjectionMatrix();
        },
      },
      2.65,
    );

    // Hide landing core completely after arrival
    tl.call(() => {
      this.landingCoreGroup.visible = false;
      this.mode = 'constellation';
      this.controls.target.copy(sectorCenter);
    }, [], 3.7);

    // Step 1-3 of Constellation Formation: camera glides closer, surrounding stars brighten, constellation stars awaken
    tl.to(
      this.camera.position,
      {
        x: idealCamPos.x,
        y: idealCamPos.y,
        z: idealCamPos.z,
        duration: 2.2,
        ease: 'power2.out',
        onUpdate: () => {
          this.camera.lookAt(sectorCenter);
        },
      },
      3.75,
    );
    tl.to(
      this.starfieldMat.uniforms.uRegionBoost,
      { value: 1.0, duration: 1.6, ease: 'power2.out' },
      3.8,
    );

    this.appendFormationSequence(tl, 4.1);
  }

  /**
   * Appends steps 3–10 of the constellation light-up & line-drawing sequence onto a GSAP timeline.
   */
  private appendFormationSequence(tl: gsap.core.Timeline, startAt: number): void {
    const starMap = new Map(this.starEntries.map((s) => [s.node.id, s]));

    // Awaken constellation stars gently
    this.starEntries.forEach((entry, idx) => {
      const t = startAt + idx * 0.08;
      tl.to(
        entry.material.uniforms.uReveal,
        { value: 0.72, duration: 0.65, ease: 'power2.out' },
        t,
      );
      if (idx % 2 === 0) {
        tl.call(() => this.callbacks.onStarWake?.(idx), [], t);
      }
    });

    // Light up the very first anchor star brightly with a pulse ring
    let cursor = startAt + Math.min(this.starEntries.length * 0.08, 0.8) + 0.25;
    const firstStarId = this.edgeEntries[0]?.fromId ?? this.starEntries[0]?.node.id;
    const firstStar = firstStarId ? starMap.get(firstStarId) : undefined;
    if (firstStar) {
      tl.to(
        firstStar.material.uniforms.uReveal,
        { value: 1.25, duration: 0.35, ease: 'power2.out' },
        cursor,
      );
      tl.to(
        firstStar.material.uniforms.uReveal,
        { value: 1.0, duration: 0.45, ease: 'power2.inOut' },
        cursor + 0.35,
      );
      tl.call(
        () => {
          this.triggerPulseAt(firstStar.billboard.position, firstStar.node.origin === 'personal');
          this.callbacks.onStarWake?.(0);
        },
        [],
        cursor,
      );
      cursor += 0.38;
    }

    // Draw each constellation edge sequentially with glowing head + destination light pulse
    this.edgeEntries.forEach((edge, idx) => {
      const drawDur = edge.isPersonal ? 0.42 : 0.34;
      const fromStar = starMap.get(edge.fromId);
      const toStar = starMap.get(edge.toId);

      if (fromStar) {
        tl.to(
          fromStar.material.uniforms.uReveal,
          { value: 1.0, duration: 0.25, ease: 'power1.out' },
          cursor,
        );
      }

      tl.to(
        edge.material.uniforms.uDrawProgress,
        { value: 1.0, duration: drawDur, ease: 'power1.inOut' },
        cursor,
      );

      const arriveTime = cursor + drawDur;
      if (toStar) {
        tl.to(
          toStar.material.uniforms.uReveal,
          { value: 1.32, duration: 0.2, ease: 'power2.out' },
          arriveTime,
        );
        tl.to(
          toStar.material.uniforms.uReveal,
          { value: 1.0, duration: 0.45, ease: 'power2.inOut' },
          arriveTime + 0.2,
        );
        tl.call(
          () => {
            this.triggerPulseAt(toStar.billboard.position, edge.isPersonal);
            this.callbacks.onEdgeConnect?.(idx, edge.isPersonal);
          },
          [],
          arriveTime,
        );
      }

      cursor += drawDur * 0.88 + 0.08;
    });

    // Final unified cosmic glow & gentle living pulse
    const finishAt = cursor + 0.25;
    this.edgeEntries.forEach((edge) => {
      tl.to(
        edge.material.uniforms.uCompletionGlow,
        { value: 1.0, duration: 1.1, ease: 'power2.out' },
        finishAt,
      );
    });
    this.starEntries.forEach((entry) => {
      tl.to(
        entry.material.uniforms.uPulseIntensity,
        { value: 1.0, duration: 1.0, ease: 'power2.out' },
        finishAt,
      );
    });

    tl.call(
      () => {
        this.controls.enabled = true;
        this.interactionEnabled = true;
        this.callbacks.onFormationComplete?.();
      },
      [],
      finishAt + 0.35,
    );
  }

  /**
   * Replays the star-by-star constellation connection animation from the current explorer view.
   */
  public replayFormation(): void {
    if (!this.activeConstellation || this.mode !== 'constellation') return;
    if (this.activeTimeline) {
      this.activeTimeline.kill();
      this.activeTimeline = null;
    }

    for (const s of this.starEntries) {
      s.material.uniforms.uReveal.value = 0.08;
      s.material.uniforms.uPulseIntensity.value = 0;
    }
    for (const e of this.edgeEntries) {
      e.material.uniforms.uDrawProgress.value = 0;
      e.material.uniforms.uCompletionGlow.value = 0;
    }

    const tl = gsap.timeline();
    this.activeTimeline = tl;
    this.appendFormationSequence(tl, 0.12);
  }

  public zoomBy(factor: number): void {
    if (this.mode !== 'constellation' || !this.activeConstellation) return;
    const target = this.controls.target;
    const offset = this.camera.position.clone().sub(target);
    const nextDist = Math.max(
      this.controls.minDistance,
      Math.min(this.controls.maxDistance, offset.length() * factor),
    );
    offset.setLength(nextDist);
    const dest = target.clone().add(offset);
    gsap.to(this.camera.position, {
      x: dest.x,
      y: dest.y,
      z: dest.z,
      duration: 0.55,
      ease: 'power2.out',
    });
  }

  public resetCameraView(): void {
    if (this.mode !== 'constellation' || !this.activeConstellation) return;
    const sectorCenter = new THREE.Vector3(...this.activeConstellation.sectorCenter);
    const idealPos = sectorCenter
      .clone()
      .add(new THREE.Vector3(...this.activeConstellation.idealCameraOffset));
    gsap.to(this.controls.target, {
      x: sectorCenter.x,
      y: sectorCenter.y,
      z: sectorCenter.z,
      duration: 0.9,
      ease: 'power2.out',
    });
    gsap.to(this.camera.position, {
      x: idealPos.x,
      y: idealPos.y,
      z: idealPos.z,
      duration: 0.9,
      ease: 'power2.out',
    });
  }

  public selectStarById(starId: string | null): void {
    for (const s of this.starEntries) {
      const targetVal = s.node.id === starId ? 1.0 : 0.0;
      gsap.to(s.material.uniforms.uSelected, {
        value: targetVal,
        duration: 0.3,
        ease: 'power2.out',
      });
    }
    const foundEntry = this.starEntries.find((s) => s.node.id === starId);
    if (foundEntry) {
      this.triggerPulseAt(foundEntry.billboard.position, foundEntry.node.origin === 'personal');
    }
    this.callbacks.onStarSelect?.(foundEntry?.node ?? null);
  }

  public resetToLanding(): void {
    this.clearConstellationObjects();
    this.activeConstellation = null;
    this.mode = 'landing';
    this.controls.enabled = false;
    this.interactionEnabled = false;
    this.hoveredStarId = null;
    this.callbacks.onStarHover?.(null);
    this.callbacks.onStarSelect?.(null);

    this.landingCoreGroup.visible = true;
    this.landingCoreGroup.scale.set(1, 1, 1);
    this.celestialCoreMat.uniforms.uOpacity.value = 0.96;
    this.landingCoronaSprite.material.opacity = 0.85;
    const baseOpacities = [0.55, 0.4, 0.28];
    this.landingOrbitRings.forEach((ring, i) => {
      (ring.material as THREE.MeshBasicMaterial).opacity = baseOpacities[i] ?? 0.35;
    });

    this.milkyWayMat.uniforms.uGalaxyDetail.value = 0.35;
    this.milkyWayMat.uniforms.uWarp.value = 0;
    this.starfieldMat.uniforms.uWarp.value = 0;
    this.starfieldMat.uniforms.uRegionBoost.value = 0;
    this.hyperspaceMat.uniforms.uWarp.value = 0;

    this.camera.fov = 54;
    this.camera.updateProjectionMatrix();
    this.camera.position.copy(this.landingCameraBase);
    this.camera.lookAt(this.landingTargetBase);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('pointermove', this.handleWindowPointerMove);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointerleave', this.handlePointerLeave);
  }

  private handleWindowPointerMove = (e: PointerEvent): void => {
    if (this.mode !== 'landing') return;
    const w = Math.max(window.innerWidth, 1);
    const h = Math.max(window.innerHeight, 1);
    const nx = (e.clientX / w) * 2 - 1;
    const ny = -((e.clientY / h) * 2 - 1);
    this.setParallax(nx, ny);
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    this.pointerNdc.set(nx, ny);
    this.pointerClient = { x: e.clientX, y: e.clientY };

    if (this.mode === 'landing') {
      this.setParallax(nx, ny);
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.interactionEnabled || this.mode !== 'constellation') return;
    const moveDist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (moveDist > 6) return; // Dragging orbit, not clicking a star

    const rect = this.renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    this.raycaster.setFromCamera(new THREE.Vector2(nx, ny), this.camera);

    const hitboxes = this.starEntries.filter((s) => s.hitbox.visible).map((s) => s.hitbox);
    const hits = this.raycaster.intersectObjects(hitboxes, false);
    if (hits.length > 0) {
      const starId = hits[0].object.userData.starId as string;
      this.selectStarById(starId);
    }
  };

  private handlePointerLeave = (): void => {
    this.pointerNdc.set(-99, -99);
    if (this.hoveredStarId) {
      this.updateHoveredStar(null);
    }
  };

  private updateHoveredStar(nextId: string | null): void {
    if (this.hoveredStarId === nextId) {
      if (nextId) {
        const entry = this.starEntries.find((s) => s.node.id === nextId);
        if (entry) {
          this.callbacks.onStarHover?.({
            star: entry.node,
            screenX: this.pointerClient.x,
            screenY: this.pointerClient.y,
          });
        }
      }
      return;
    }

    this.hoveredStarId = nextId;
    for (const s of this.starEntries) {
      const isHovered = s.node.id === nextId;
      gsap.to(s.material.uniforms.uHovered, {
        value: isHovered ? 1.0 : 0.0,
        duration: 0.2,
        ease: 'power1.out',
      });
    }

    this.renderer.domElement.style.cursor = nextId ? 'pointer' : 'grab';

    if (nextId) {
      const entry = this.starEntries.find((s) => s.node.id === nextId);
      if (entry) {
        this.callbacks.onStarHover?.({
          star: entry.node,
          screenX: this.pointerClient.x,
          screenY: this.pointerClient.y,
        });
      }
    } else {
      this.callbacks.onStarHover?.(null);
    }
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);

    const elapsed = this.clock.getElapsedTime();

    // Update environment uniforms
    this.milkyWayMat.uniforms.uTime.value = elapsed;
    this.starfieldMat.uniforms.uTime.value = elapsed;
    this.hyperspaceMat.uniforms.uTime.value = elapsed;
    this.hyperspaceMat.uniforms.uCameraPos.value.copy(this.camera.position);

    this.dustPoints.rotation.y = elapsed * 0.0045;
    this.dustPoints.rotation.x = Math.sin(elapsed * 0.003) * 0.03;

    for (const neb of this.nebulaPlanes) {
      neb.mat.uniforms.uTime.value = elapsed;
      neb.mesh.quaternion.copy(this.camera.quaternion);
    }

    for (let i = 0; i < this.galaxySprites.length; i += 1) {
      this.galaxySprites[i].material.rotation += (i % 2 === 0 ? 1 : -1) * 0.00018;
    }

    // Smooth Landing parallax & central celestial sphere animation
    if (this.mode === 'landing') {
      this.parallaxCurrent.lerp(this.parallaxTarget, 0.045);

      const driftX = Math.sin(elapsed * 0.16) * 0.65;
      const driftY = Math.cos(elapsed * 0.13) * 0.35;

      this.camera.position.set(
        this.landingCameraBase.x + this.parallaxCurrent.x * 2.1 + driftX,
        this.landingCameraBase.y + this.parallaxCurrent.y * 1.4 + driftY,
        this.landingCameraBase.z,
      );
      this.camera.lookAt(
        this.landingTargetBase.x + this.parallaxCurrent.x * 0.55,
        this.landingTargetBase.y + this.parallaxCurrent.y * 0.45,
        this.landingTargetBase.z,
      );

      this.celestialCoreMat.uniforms.uTime.value = elapsed;
      this.landingCoreGroup.rotation.y = elapsed * 0.04 + this.parallaxCurrent.x * 0.12;
      this.landingCoreGroup.rotation.x = this.parallaxCurrent.y * 0.08;

      if (this.landingOrbitRings[0]) this.landingOrbitRings[0].rotation.z = elapsed * 0.14;
      if (this.landingOrbitRings[1]) this.landingOrbitRings[1].rotation.z = -elapsed * 0.1;
      if (this.landingOrbitRings[2]) this.landingOrbitRings[2].rotation.x += 0.0012;
    }

    // Constellation star billboarding, gentle drift & raycast hover
    if (this.mode === 'constellation') {
      this.controls.update();

      for (const s of this.starEntries) {
        s.billboard.quaternion.copy(this.camera.quaternion);
        s.material.uniforms.uTime.value = elapsed;
      }
      for (const e of this.edgeEntries) {
        e.material.uniforms.uTime.value = elapsed;
      }
      for (const p of this.pulsePool) {
        if (p.active) p.mesh.quaternion.copy(this.camera.quaternion);
      }

      if (this.interactionEnabled && this.pointerNdc.x > -1.5) {
        this.raycaster.setFromCamera(this.pointerNdc, this.camera);
        const hitboxes = this.starEntries.filter((s) => s.hitbox.visible).map((s) => s.hitbox);
        const hits = this.raycaster.intersectObjects(hitboxes, false);
        const hitId = hits.length > 0 ? (hits[0].object.userData.starId as string) : null;
        this.updateHoveredStar(hitId);
      }
    } else if (this.mode === 'traveling') {
      for (const s of this.starEntries) {
        s.billboard.quaternion.copy(this.camera.quaternion);
        s.material.uniforms.uTime.value = elapsed;
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);

    if (this.activeTimeline) this.activeTimeline.kill();

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.handleWindowPointerMove);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('pointerleave', this.handlePointerLeave);

    this.clearConstellationObjects();
    this.controls.dispose();
    this.disposableTextures.forEach((t) => t.dispose());
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
