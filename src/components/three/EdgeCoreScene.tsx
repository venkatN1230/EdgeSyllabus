import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';

type ViewPreset = 'assembled' | 'exploded' | 'shield' | 'pipeline';
type FinishKey = 'titanium' | 'obsidian' | 'brass';

interface LayerSpec {
  id: string;
  label: string;
  detail: string;
  metric: string;
}

const LAYER_SPECS: LayerSpec[] = [
  {
    id: 'chassis',
    label: 'Anodized Chassis',
    detail: 'Local 16 GB laptop host · offline disk storage',
    metric: '₹0 / query cloud bill',
  },
  {
    id: 'heatsink',
    label: 'Compute Fin Array',
    detail: 'Ollama Q4_K_M thermal envelope (18 blades)',
    metric: '4.3 GB peak RAM',
  },
  {
    id: 'silicon',
    label: 'Qwen2.5-3B Silicon Die',
    detail: '3.09B params · 32K native context · 100% local',
    metric: '~2.5 GB GGUF weights',
  },
  {
    id: 'memory',
    label: 'Vani / Medhara Ring',
    detail: 'Hybrid BM25 + Vector RRF · 256-token chunks',
    metric: '68% → 88% accuracy',
  },
  {
    id: 'shield',
    label: 'DPDP Sovereign Shield',
    detail: 'Air-gapped campus perimeter · 0.42 abstention gate',
    metric: 'Up to ₹250 Cr risk cut',
  },
];

const FINISH_PALETTES: Record<
  FinishKey,
  { chassis: number; accent: number; trim: number; label: string }
> = {
  titanium: { chassis: 0x364152, accent: 0xf59e0b, trim: 0x94a3b8, label: 'Titanium' },
  obsidian: { chassis: 0x161c29, accent: 0x3b82f6, trim: 0x64748b, label: 'Obsidian' },
  brass: { chassis: 0x2c251d, accent: 0xeab308, trim: 0xb45309, label: 'Brass Lab' },
};

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createRoundedSquareShape(size: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const h = size / 2;
  const r = Math.min(radius, h * 0.45);
  s.moveTo(-h + r, -h);
  s.lineTo(h - r, -h);
  s.quadraticCurveTo(h, -h, h, -h + r);
  s.lineTo(h, h - r);
  s.quadraticCurveTo(h, h, h - r, h);
  s.lineTo(-h + r, h);
  s.quadraticCurveTo(-h, h, -h, h - r);
  s.lineTo(-h, -h + r);
  s.quadraticCurveTo(-h, -h, -h + r, -h);
  return s;
}

function createSiliconTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#09101d';
  ctx.fillRect(0, 0, size, size);

  // Micro circuit grid
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.25)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= size; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Gold bus traces radiating from center
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
  ctx.lineWidth = 2;
  for (let k = -4; k <= 4; k++) {
    const offset = k * 28;
    ctx.beginPath();
    ctx.moveTo(size / 2 + offset, 64);
    ctx.lineTo(size / 2 + offset, size - 64);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(64, size / 2 + offset);
    ctx.lineTo(size - 64, size / 2 + offset);
    ctx.stroke();
  }

  // Inner core frame
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(108, 108, size - 216, size - 216);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.strokeRect(114, 114, size - 228, size - 228);

  // Typography etched onto wafer
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('QWEN 2.5', size / 2, size / 2 - 36);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '600 26px "JetBrains Mono", monospace';
  ctx.fillText('3B · Q4_K_M', size / 2, size / 2 + 8);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 17px "JetBrains Mono", monospace';
  ctx.fillText('LOCAL · 32K CTX', size / 2, size / 2 + 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCitationCardTexture(line1: string, line2: string, accent: string): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c1526';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Subtle horizontal doc lines
  ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.fillRect(36, 154, w - 72, 10);
  ctx.fillRect(36, 178, w - 140, 10);
  ctx.fillRect(36, 202, w - 108, 10);

  ctx.fillStyle = accent;
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText(line1, 36, 66);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(line2, 36, 118);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0,0,0,0.72)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

export function EdgeCoreScene() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [preset, setPreset] = useState<ViewPreset>('assembled');
  const [explode, setExplode] = useState(0.18);
  const [finish, setFinish] = useState<FinishKey>('titanium');
  const [activeLayerId, setActiveLayerId] = useState<string>('silicon');
  const [hudOpen, setHudOpen] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  const targetExplodeRef = useRef(explode);
  const presetRef = useRef<ViewPreset>(preset);
  const finishRef = useRef<FinishKey>(finish);
  const cameraAnimatingRef = useRef(false);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const onSelectLayerRef = useRef<(id: string) => void>((id) => setActiveLayerId(id));

  targetExplodeRef.current = explode;
  presetRef.current = preset;
  finishRef.current = finish;

  const activeSpec = LAYER_SPECS.find((l) => l.id === activeLayerId) ?? LAYER_SPECS[2];

  const handlePreset = (next: ViewPreset) => {
    setPreset(next);
    if (next === 'assembled') {
      setExplode(0.12);
      setActiveLayerId('silicon');
    } else if (next === 'exploded') {
      setExplode(1.0);
      setActiveLayerId('memory');
    } else if (next === 'shield') {
      setExplode(0.45);
      setActiveLayerId('shield');
    } else {
      setExplode(0.75);
      setActiveLayerId('heatsink');
    }
    cameraAnimatingRef.current = true;
    requestRenderRef.current?.();
  };

  useEffect(() => {
    cameraAnimatingRef.current = false;
    requestRenderRef.current?.();
  }, [explode, finish]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070b14);
    scene.fog = new THREE.FogExp2(0x070b14, 0.042);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(6.4, 4.4, 7.2);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // 3-Point Warm / Cool Studio Rig
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.4);
    keyLight.position.set(6, 9, 5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -5;
      keyLight.shadow.camera.right = 5;
      keyLight.shadow.camera.top = 5;
      keyLight.shadow.camera.bottom = -5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x3b82f6, 1.5);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    // Subtle ground pedestal grid & contact shadow
    const gridHelper = new THREE.GridHelper(18, 24, 0x1e293b, 0x111a2e);
    gridHelper.position.y = -1.62;
    scene.add(gridHelper);

    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 6.8),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.6;
    scene.add(shadowPlane);

    // Shared PBR materials
    const chassisMat = new THREE.MeshPhysicalMaterial({
      color: FINISH_PALETTES.titanium.chassis,
      metalness: 0.85,
      roughness: 0.32,
      clearcoat: 0.25,
      clearcoatRoughness: 0.3,
    });
    const accentMetalMat = new THREE.MeshPhysicalMaterial({
      color: FINISH_PALETTES.titanium.accent,
      metalness: 0.92,
      roughness: 0.22,
      clearcoat: 0.4,
    });
    const trimMetalMat = new THREE.MeshStandardMaterial({
      color: FINISH_PALETTES.titanium.trim,
      metalness: 0.8,
      roughness: 0.38,
    });
    const darkMatteMat = new THREE.MeshStandardMaterial({
      color: 0x0d1526,
      metalness: 0.2,
      roughness: 0.72,
    });
    const glassRingMat = new THREE.MeshPhysicalMaterial({
      color: 0x60a5fa,
      metalness: 0.05,
      roughness: 0.12,
      transmission: isSoftwareGl ? 0 : 0.82,
      transparent: true,
      opacity: isSoftwareGl ? 0.38 : 0.92,
      ior: 1.55,
      thickness: 0.35,
      clearcoat: 1.0,
      depthWrite: false,
    });

    // Procedural Textures
    const siliconTex = createSiliconTexture();
    siliconTex.anisotropy = maxAniso;
    const card1Tex = createCitationCardTexture('48-PAGE CORPUS', 'AICTE AI & DS', '#3b82f6');
    card1Tex.anisotropy = maxAniso;
    const card2Tex = createCitationCardTexture('HYBRID RRF', '256t · Top-4', '#f59e0b');
    card2Tex.anisotropy = maxAniso;
    const card3Tex = createCitationCardTexture('GATE ≥ 0.42', '4% Hallucination', '#34d399');
    card3Tex.anisotropy = maxAniso;

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const clickableMeshes: THREE.Object3D[] = [];
    const registerPick = (obj: THREE.Object3D, layerId: string) => {
      obj.userData.layerId = layerId;
      obj.layers.enable(1);
      clickableMeshes.push(obj);
    };

    // 1. Base Chassis Plate (ExtrudeGeometry with bevel)
    const chassisGroup = new THREE.Group();
    const baseShape = createRoundedSquareShape(3.5, 0.38);
    const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 3,
    });
    baseGeo.rotateX(Math.PI / 2);
    baseGeo.center();
    const baseMesh = new THREE.Mesh(baseGeo, chassisMat);
    baseMesh.castShadow = !isSoftwareGl;
    baseMesh.receiveShadow = !isSoftwareGl;
    registerPick(baseMesh, 'chassis');
    chassisGroup.add(baseMesh);

    // 4 machined rubber corner feet
    const footGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.14, 16);
    const footOffsets: [number, number][] = [
      [-1.32, -1.32],
      [1.32, -1.32],
      [-1.32, 1.32],
      [1.32, 1.32],
    ];
    for (const [fx, fz] of footOffsets) {
      const foot = new THREE.Mesh(footGeo, darkMatteMat);
      foot.position.set(fx, -0.24, fz);
      chassisGroup.add(foot);
    }

    // Perimeter machined trim collar
    const collarGeo = new THREE.TorusGeometry(2.05, 0.035, 12, 64);
    collarGeo.rotateX(Math.PI / 2);
    const collar = new THREE.Mesh(collarGeo, trimMetalMat);
    collar.position.y = -0.02;
    chassisGroup.add(collar);
    rootGroup.add(chassisGroup);

    // 2. Machined Heatsink Fin Array (InstancedMesh - 18 cooling blades)
    const heatsinkGroup = new THREE.Group();
    const finGeo = new THREE.BoxGeometry(2.75, 0.34, 0.055);
    const finCount = 18;
    const finInst = new THREE.InstancedMesh(finGeo, trimMetalMat, finCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < finCount; i++) {
      const zPos = -1.19 + i * (2.38 / (finCount - 1));
      dummy.position.set(0, 0, zPos);
      dummy.updateMatrix();
      finInst.setMatrixAt(i, dummy.matrix);
    }
    finInst.computeBoundingSphere();
    finInst.castShadow = !isSoftwareGl;
    registerPick(finInst, 'heatsink');
    heatsinkGroup.add(finInst);

    const railGeo = new THREE.BoxGeometry(2.86, 0.12, 0.14);
    const railL = new THREE.Mesh(railGeo, accentMetalMat);
    railL.position.set(0, -0.11, -1.28);
    const railR = new THREE.Mesh(railGeo, accentMetalMat);
    railR.position.set(0, -0.11, 1.28);
    heatsinkGroup.add(railL, railR);
    rootGroup.add(heatsinkGroup);

    // 3. Central Silicon Die (Qwen2.5-3B-Instruct Q4_K_M)
    const siliconGroup = new THREE.Group();
    const substrateGeo = new THREE.ExtrudeGeometry(createRoundedSquareShape(2.25, 0.14), {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    substrateGeo.rotateX(Math.PI / 2);
    substrateGeo.center();
    const substrate = new THREE.Mesh(substrateGeo, darkMatteMat);
    substrate.castShadow = !isSoftwareGl;
    registerPick(substrate, 'silicon');
    siliconGroup.add(substrate);

    const dieTopGeo = new THREE.BoxGeometry(1.62, 0.08, 1.62);
    const dieTopMat = new THREE.MeshStandardMaterial({
      map: siliconTex,
      roughness: 0.25,
      metalness: 0.55,
      emissive: new THREE.Color(0x0b1f3f),
      emissiveIntensity: 0.35,
    });
    const dieTop = new THREE.Mesh(dieTopGeo, dieTopMat);
    dieTop.position.y = 0.095;
    registerPick(dieTop, 'silicon');
    siliconGroup.add(dieTop);

    // Corner gold standoffs / bolts
    const boltGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.18, 6);
    for (const [bx, bz] of [
      [-0.96, -0.96],
      [0.96, -0.96],
      [-0.96, 0.96],
      [0.96, 0.96],
    ] as [number, number][]) {
      const bolt = new THREE.Mesh(boltGeo, accentMetalMat);
      bolt.position.set(bx, 0.07, bz);
      siliconGroup.add(bolt);
    }
    rootGroup.add(siliconGroup);

    // 4. Floating Vani / Medhara Optical Memory Ring
    const memoryGroup = new THREE.Group();
    const opticalRingGeo = new THREE.TorusGeometry(1.58, 0.09, 24, 72);
    opticalRingGeo.rotateX(Math.PI / 2);
    const opticalRing = new THREE.Mesh(opticalRingGeo, glassRingMat);
    opticalRing.renderOrder = 2;
    registerPick(opticalRing, 'memory');
    memoryGroup.add(opticalRing);

    const innerTickRingGeo = new THREE.TorusGeometry(1.42, 0.022, 12, 64);
    innerTickRingGeo.rotateX(Math.PI / 2);
    const innerTickRing = new THREE.Mesh(innerTickRingGeo, accentMetalMat);
    memoryGroup.add(innerTickRing);

    // 12 precision optical index nodes around ring
    const nodeGeo = new THREE.OctahedronGeometry(0.075, 0);
    const nodeInst = new THREE.InstancedMesh(nodeGeo, accentMetalMat, 12);
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      dummy.position.set(Math.cos(angle) * 1.58, 0.11, Math.sin(angle) * 1.58);
      dummy.rotation.set(0, -angle, 0);
      dummy.updateMatrix();
      nodeInst.setMatrixAt(i, dummy.matrix);
    }
    nodeInst.computeBoundingSphere();
    memoryGroup.add(nodeInst);
    rootGroup.add(memoryGroup);

    // 5. Outer DPDP Sovereign Firewall Shield Ring (3 horizontal segmented arcs + 3 citation planes)
    const shieldGroup = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const arcGeo = new THREE.TorusGeometry(2.38, 0.055, 16, 48, Math.PI * 0.56);
      arcGeo.rotateX(Math.PI / 2);
      const arc = new THREE.Mesh(arcGeo, accentMetalMat);
      arc.rotation.y = (i * Math.PI * 2) / 3;
      registerPick(arc, 'shield');
      shieldGroup.add(arc);
    }

    // 3 orbiting grounded citation plaques
    const cardGeo = new THREE.BoxGeometry(1.18, 0.58, 0.035);
    const cardConfigs = [
      { tex: card1Tex, angle: 0.35, y: 0.15 },
      { tex: card2Tex, angle: 2.45, y: 0.32 },
      { tex: card3Tex, angle: 4.55, y: 0.02 },
    ];
    for (const cfg of cardConfigs) {
      const mat = new THREE.MeshStandardMaterial({
        map: cfg.tex,
        roughness: 0.35,
        metalness: 0.2,
        emissive: new THREE.Color(0x0b162c),
        emissiveIntensity: 0.25,
      });
      const plaque = new THREE.Mesh(cardGeo, mat);
      plaque.position.set(Math.cos(cfg.angle) * 2.58, cfg.y, Math.sin(cfg.angle) * 2.58);
      plaque.lookAt(0, cfg.y, 0);
      plaque.rotateY(Math.PI);
      registerPick(plaque, 'memory');
      shieldGroup.add(plaque);
    }
    rootGroup.add(shieldGroup);

    // Subtle vertical spine axis tube showing data flow between layers
    const spineGeo = new THREE.CylinderGeometry(0.025, 0.025, 2.2, 12);
    const spineMat = new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.35,
    });
    const spine = new THREE.Mesh(spineGeo, spineMat);
    spine.position.y = 0.25;
    rootGroup.add(spine);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 4.6;
    controls.maxDistance = 13.5;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, -0.35, 0);

    controls.addEventListener('start', () => {
      cameraAnimatingRef.current = false;
    });

    // Raycaster for layer selection
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const dx = Math.abs(e.clientX - pointerDownPos.x);
      const dy = Math.abs(e.clientY - pointerDownPos.y);
      if (dx > 6 || dy > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const lid = hits[0].object.userData.layerId as string | undefined;
        if (lid) onSelectLayerRef.current(lid);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let frameId = 0;
    let currentExplode = targetExplodeRef.current;
    let disposed = false;
    const startTimeMs = performance.now();
    let prevTimeMs = startTimeMs;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function applyCameraPresetTarget() {
      const p = presetRef.current;
      if (p === 'assembled') {
        _targetPos.set(6.4, 4.4, 7.2);
        _targetLook.set(0, -0.35, 0);
      } else if (p === 'exploded') {
        _targetPos.set(7.6, 4.8, 7.8);
        _targetLook.set(0, 0.15, 0);
      } else if (p === 'shield') {
        _targetPos.set(-6.4, 4.6, 6.4);
        _targetLook.set(0, -0.1, 0);
      } else {
        _targetPos.set(0.5, 6.2, 8.0);
        _targetLook.set(0, -0.05, 0);
      }
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min((now - prevTimeMs) / 1000, 0.05);
      const elapsed = (now - startTimeMs) / 1000;
      prevTimeMs = now;

      // Update finish palette smoothly
      const pal = FINISH_PALETTES[finishRef.current];
      chassisMat.color.lerp(new THREE.Color(pal.chassis), 0.14);
      accentMetalMat.color.lerp(new THREE.Color(pal.accent), 0.14);
      trimMetalMat.color.lerp(new THREE.Color(pal.trim), 0.14);

      // Damped exploded separation
      currentExplode = THREE.MathUtils.damp(currentExplode, targetExplodeRef.current, 6, delta);
      chassisGroup.position.y = THREE.MathUtils.lerp(-0.55, -1.12, currentExplode);
      heatsinkGroup.position.y = THREE.MathUtils.lerp(-0.22, -0.35, currentExplode);
      siliconGroup.position.y = THREE.MathUtils.lerp(0.08, 0.42, currentExplode);
      memoryGroup.position.y = THREE.MathUtils.lerp(0.45, 1.25, currentExplode);
      shieldGroup.position.y = THREE.MathUtils.lerp(0.28, 1.05, currentExplode);

      // Subtle living motion
      if (!isSoftwareGl) {
        memoryGroup.rotation.y = elapsed * 0.22;
        shieldGroup.rotation.y = -elapsed * 0.09;
        rootGroup.position.y = Math.sin(elapsed * 0.9) * 0.04;
      } else {
        memoryGroup.rotation.y = 0.45;
        shieldGroup.rotation.y = -0.22;
      }

      if (cameraAnimatingRef.current) {
        applyCameraPresetTarget();
        camera.position.lerp(_targetPos, 1 - Math.exp(-5 * delta));
        controls.target.lerp(_targetLook, 1 - Math.exp(-5 * delta));
        if (camera.position.distanceTo(_targetPos) < 0.05) {
          cameraAnimatingRef.current = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    requestRenderRef.current = () => {
      if (disposed) return;
      if (isSoftwareGl) {
        renderer.render(scene, camera);
      }
    };

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Kick off loop
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      envTex.dispose();
      siliconTex.dispose();
      card1Tex.dispose();
      card2Tex.dispose();
      card3Tex.dispose();
      shadowTex.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (contextLost) {
    return (
      <div className="relative h-[440px] sm:h-[520px] rounded-2xl border border-slate-800 bg-[#0C1322] flex flex-col items-center justify-center text-center p-8">
        <p className="font-mono text-xs text-amber-400">Edge Core · Offline Hardware Blueprint</p>
        <p className="mt-2 text-lg font-semibold text-white">Qwen2.5-3B-Instruct (3.09B · Q4_K_M)</p>
        <p className="mt-1 text-xs text-slate-400 max-w-sm">
          3D WebGL preview is unavailable on this browser context. All interactive RAG, benchmark,
          university scoring, and pitch tools remain fully active below.
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-[460px] sm:h-[540px] w-full rounded-2xl overflow-hidden border border-slate-800 bg-[#070B14]">
      {/* Dedicated WebGL Mount */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Minimal Top-Left Static Spec Caption */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-start justify-between gap-4">
        <div className="bg-[#0B1220]/90 border border-slate-700/70 rounded-lg px-3 py-2">
          <p className="text-[11px] font-mono text-amber-400">{activeSpec.label}</p>
          <p className="text-xs text-slate-200 mt-0.5">{activeSpec.detail}</p>
          <p className="text-[11px] font-mono tabular-nums text-emerald-400 mt-0.5">
            {activeSpec.metric}
          </p>
        </div>
        <span className="hidden sm:inline-block bg-[#0B1220]/85 border border-slate-700/70 rounded-md px-2.5 py-1 text-[11px] text-slate-300">
          Drag to orbit · Click layers
        </span>
      </div>

      {/* Collapsible Unified Bottom Control Dock (Zero backdrop-filter over WebGL) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[640px] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setHudOpen((o) => !o)}
          className="inline-flex items-center gap-1 px-3 py-1 rounded-t-md bg-[#0C1322] border border-b-0 border-slate-700/80 text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer"
        >
          {hudOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          {hudOpen ? 'Hide Controls' : 'Show Controls'}
        </button>

        {hudOpen && (
          <div className="w-full bg-[#0C1322]/95 border border-slate-700/80 rounded-xl px-3.5 py-2.5 flex flex-col gap-2.5 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-[#070B14] p-0.5 rounded-lg border border-slate-800">
                {(
                  [
                    { id: 'assembled', label: 'Assembled' },
                    { id: 'exploded', label: 'Exploded' },
                    { id: 'shield', label: 'Shield' },
                    { id: 'pipeline', label: 'Pipeline' },
                  ] as { id: ViewPreset; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handlePreset(item.id)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      preset === item.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                {(['titanium', 'obsidian', 'brass'] as FinishKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    title={FINISH_PALETTES[key].label}
                    onClick={() => setFinish(key)}
                    className={`w-5 h-5 rounded-full border cursor-pointer transition-transform ${
                      finish === key ? 'border-amber-400 scale-110' : 'border-slate-600'
                    }`}
                    style={{ backgroundColor: `#${FINISH_PALETTES[key].chassis.toString(16).padStart(6, '0')}` }}
                  />
                ))}
                <button
                  type="button"
                  aria-label="Reset 3D view"
                  onClick={() => handlePreset('assembled')}
                  className="ml-1 p-1 rounded border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <label htmlFor="edge-explode-slider" className="text-[11px] text-slate-400 whitespace-nowrap">
                Layer Separation
              </label>
              <input
                id="edge-explode-slider"
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={explode}
                onChange={(e) => setExplode(Number(e.target.value))}
                className="edge-slider flex-1"
              />
              <span className="text-[11px] font-mono tabular-nums text-amber-400 w-9 text-right">
                {Math.round(explode * 100)}%
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
