import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { ScoredUniversity } from '../../utils/universities';

interface IndiaCampusMap3DProps {
  universities: ScoredUniversity[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

const FIT_COLORS: Record<ScoredUniversity['productFit'], number> = {
  'Coding Pro AI Campus': 0x3b82f6,
  'AI CoE + PlantoOS Lab': 0xf59e0b,
  'Coding Pro Placement Suite': 0x34d399,
};

// Simplified accurate mainland India polygon (lng, lat) for architectural 3D relief
const INDIA_OUTLINE_LNG_LAT: [number, number][] = [
  [68.2, 23.8], [69.0, 22.3], [70.5, 20.8], [72.6, 21.4], [72.8, 19.1],
  [73.3, 16.5], [74.5, 14.2], [75.0, 12.6], [76.2, 9.9], [77.5, 8.1],
  [79.2, 9.3], [79.9, 10.6], [80.3, 13.1], [80.4, 15.6], [82.2, 16.9],
  [84.9, 19.1], [86.8, 20.7], [88.2, 21.7], [89.0, 22.4], [88.5, 25.0],
  [89.9, 25.8], [91.8, 25.1], [93.2, 23.1], [94.8, 24.8], [96.2, 27.6],
  [94.4, 28.1], [91.6, 27.8], [88.6, 27.4], [87.0, 26.5], [84.2, 27.2],
  [81.1, 28.6], [78.9, 30.8], [77.4, 32.8], [76.6, 35.1], [74.3, 35.4],
  [73.8, 33.4], [74.4, 31.2], [72.4, 29.5], [70.1, 27.4], [69.5, 25.4],
];

// Geographic bounds projection -> centered 3D map coordinates
function projectLngLat(lng: number, lat: number): [number, number] {
  const x = (lng - 79.5) * 0.31;
  const z = -(lat - 21.5) * 0.32;
  return [x, z];
}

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

function createMapGridTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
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
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

export function IndiaCampusMap3D({
  universities,
  selectedId,
  onSelect,
}: IndiaCampusMap3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const universitiesRef = useRef(universities);
  const selectedIdRef = useRef(selectedId);
  const onSelectRef = useRef(onSelect);
  const towerTargetsRef = useRef<Map<number, { mesh: THREE.Mesh; ring: THREE.Mesh; score: number; rank: number; fit: ScoredUniversity['productFit'] }>>(new Map());
  const arcsGroupRef = useRef<THREE.Group | null>(null);

  universitiesRef.current = universities;
  selectedIdRef.current = selectedId;
  onSelectRef.current = onSelect;

  const activeUni =
    universities.find((u) => u.id === (hoveredId ?? selectedId)) ?? universities[0];

  // Sync live weighted score updates into the 3D tower targets without tearing down WebGL
  useEffect(() => {
    const targets = towerTargetsRef.current;
    for (const u of universities) {
      const entry = targets.get(u.id);
      if (entry) {
        entry.score = u.weightedScore;
        entry.rank = u.rank;
        entry.fit = u.productFit;
      }
    }

    // Rebuild Top 5 connection arcs cleanly when weights change
    const arcsGroup = arcsGroupRef.current;
    if (arcsGroup) {
      while (arcsGroup.children.length > 0) {
        const child = arcsGroup.children[0];
        arcsGroup.remove(child);
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          if (child.material instanceof THREE.Material) child.material.dispose();
        }
      }
      const top5 = universities.slice(0, 5);
      for (let i = 0; i < top5.length - 1; i++) {
        const a = top5[i];
        const b = top5[i + 1];
        const [ax, az] = projectLngLat(a.lng, a.lat);
        const [bx, bz] = projectLngLat(b.lng, b.lat);
        const midX = (ax + bx) / 2;
        const midZ = (az + bz) / 2;
        const dist = Math.hypot(bx - ax, bz - az);
        const midY = 1.6 + Math.min(1.6, dist * 0.25);

        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(ax, Math.max(0.4, (a.weightedScore / 100) * 2.15), az),
          new THREE.Vector3(midX, midY, midZ),
          new THREE.Vector3(bx, Math.max(0.4, (b.weightedScore / 100) * 2.15), bz)
        );
        const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.024, 8, false);
        const tubeMat = new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.45,
        });
        arcsGroup.add(new THREE.Mesh(tubeGeo, tubeMat));
      }
    }
  }, [universities]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 720;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070b14);
    scene.fog = new THREE.FogExp2(0x070b14, 0.032);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(1.6, 8.8, 10.2);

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
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    scene.add(new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 1.0));
    const key = new THREE.DirectionalLight(0xfff1d6, 2.2);
    key.position.set(8, 12, 8);
    if (!isSoftwareGl) key.castShadow = true;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x3b82f6, 1.2);
    rim.position.set(-8, 6, -8);
    scene.add(rim);

    // Subtle studio floor grid
    const grid = new THREE.GridHelper(26, 26, 0x1e293b, 0x0f172a);
    grid.position.y = -0.32;
    scene.add(grid);

    // Extruded architectural 3D relief of India
    const shape = new THREE.Shape();
    INDIA_OUTLINE_LNG_LAT.forEach(([lng, lat], idx) => {
      const [px, pz] = projectLngLat(lng, lat);
      // Shape uses (x, -z) before rotateX(-PI/2) so +z points South
      if (idx === 0) shape.moveTo(px, -pz);
      else shape.lineTo(px, -pz);
    });
    shape.closePath();

    const mapTex = createMapGridTexture();
    mapTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const mapGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 2,
    });
    mapGeo.rotateX(-Math.PI / 2);

    const mapMat = new THREE.MeshPhysicalMaterial({
      color: 0x18253d,
      map: mapTex,
      roughness: 0.55,
      metalness: 0.45,
      clearcoat: 0.2,
    });
    const mapMesh = new THREE.Mesh(mapGeo, mapMat);
    mapMesh.position.y = -0.24;
    mapMesh.receiveShadow = !isSoftwareGl;
    scene.add(mapMesh);

    // Outline rim glow wireframe
    const edges = new THREE.EdgesGeometry(mapGeo, 25);
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.45,
    });
    const outline = new THREE.LineSegments(edges, lineMat);
    outline.position.y = -0.24;
    scene.add(outline);

    // University towers (slightly jitter identical city clusters so each campus is individually clickable)
    const towerGeo = new THREE.BoxGeometry(0.24, 1, 0.24);
    towerGeo.translate(0, 0.5, 0);
    const ringGeo = new THREE.RingGeometry(0.18, 0.28, 24);
    ringGeo.rotateX(-Math.PI / 2);

    const pickables: THREE.Object3D[] = [];
    const targetsMap = towerTargetsRef.current;
    targetsMap.clear();

    const cityCounts = new Map<string, number>();

    for (const u of universitiesRef.current) {
      const [baseX, baseZ] = projectLngLat(u.lng, u.lat);
      const bucket = `${Math.round(baseX * 3)}_${Math.round(baseZ * 3)}`;
      const count = cityCounts.get(bucket) ?? 0;
      cityCounts.set(bucket, count + 1);
      const angle = count * 1.45;
      const spread = count === 0 ? 0 : 0.24 + count * 0.06;
      const x = baseX + Math.cos(angle) * spread;
      const z = baseZ + Math.sin(angle) * spread;

      const mat = new THREE.MeshStandardMaterial({
        color: FIT_COLORS[u.productFit],
        roughness: 0.28,
        metalness: 0.65,
        emissive: new THREE.Color(FIT_COLORS[u.productFit]),
        emissiveIntensity: u.rank <= 5 ? 0.35 : 0.08,
      });

      const tower = new THREE.Mesh(towerGeo, mat);
      tower.position.set(x, 0.04, z);
      tower.scale.y = Math.max(0.25, (u.weightedScore / 100) * 2.15);
      tower.castShadow = !isSoftwareGl;
      tower.userData.uniId = u.id;
      tower.layers.enable(1);
      scene.add(tower);
      pickables.push(tower);

      const ringMat = new THREE.MeshBasicMaterial({
        color: u.rank <= 5 ? 0xf59e0b : 0x475569,
        transparent: true,
        opacity: u.rank <= 5 ? 0.85 : 0.25,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(x, 0.055, z);
      scene.add(ring);

      targetsMap.set(u.id, {
        mesh: tower,
        ring,
        score: u.weightedScore,
        rank: u.rank,
        fit: u.productFit,
      });
    }

    // Arcs group for Top 5 flagship network
    const arcsGroup = new THREE.Group();
    scene.add(arcsGroup);
    arcsGroupRef.current = arcsGroup;

    // Seed initial Top 5 arcs
    const initialTop5 = universitiesRef.current.slice(0, 5);
    for (let i = 0; i < initialTop5.length - 1; i++) {
      const a = initialTop5[i];
      const b = initialTop5[i + 1];
      const [ax, az] = projectLngLat(a.lng, a.lat);
      const [bx, bz] = projectLngLat(b.lng, b.lat);
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(ax, Math.max(0.4, (a.weightedScore / 100) * 2.15), az),
        new THREE.Vector3((ax + bx) / 2, 2.2, (az + bz) / 2),
        new THREE.Vector3(bx, Math.max(0.4, (b.weightedScore / 100) * 2.15), bz)
      );
      const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.024, 8, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.45,
      });
      arcsGroup.add(new THREE.Mesh(tubeGeo, tubeMat));
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 5.5;
    controls.maxDistance = 19;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.target.set(0.3, 0.25, 0.5);

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let lastMove = 0;

    const onPointerMove = (e: PointerEvent) => {
      const now = Date.now();
      if (now - lastMove < 50) return;
      lastMove = now;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length > 0) {
        const uid = hits[0].object.userData.uniId as number;
        setHoveredId(uid);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        setHoveredId(null);
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onClick = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length > 0) {
        const uid = hits[0].object.userData.uniId as number;
        onSelectRef.current(uid);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('click', onClick);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    let disposed = false;
    let frameId = 0;
    let prevTimeMs = performance.now();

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

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min((now - prevTimeMs) / 1000, 0.05);
      prevTimeMs = now;

      // Smoothly damp tower heights & highlight active/top-5 campuses
      targetsMap.forEach((entry, uid) => {
        const targetH = Math.max(0.28, Math.pow(entry.score / 100, 1.8) * 2.45);
        entry.mesh.scale.y = THREE.MathUtils.damp(entry.mesh.scale.y, targetH, 7, delta);
        const isSelected = uid === selectedIdRef.current;
        const isTop5 = entry.rank <= 5;
        const targetScaleXZ = isSelected ? 1.45 : isTop5 ? 1.18 : 0.92;
        entry.mesh.scale.x = THREE.MathUtils.damp(entry.mesh.scale.x, targetScaleXZ, 8, delta);
        entry.mesh.scale.z = entry.mesh.scale.x;

        const mat = entry.mesh.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = isSelected ? 0.85 : isTop5 ? 0.35 : 0.06;

        const rMat = entry.ring.material as THREE.MeshBasicMaterial;
        rMat.color.setHex(isSelected ? 0xffffff : isTop5 ? 0xf59e0b : 0x475569);
        rMat.opacity = isSelected ? 0.95 : isTop5 ? 0.78 : 0.22;
      });

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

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

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('click', onClick);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      envTex.dispose();
      mapTex.dispose();
      towerGeo.dispose();
      ringGeo.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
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
    return null;
  }

  return (
    <div className="relative h-[400px] sm:h-[440px] w-full rounded-2xl overflow-hidden border border-slate-800 bg-[#070B14]">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Minimal Top-Left Legend */}
      <div className="pointer-events-none absolute top-4 left-4 bg-[#0C1322]/90 border border-slate-700/70 rounded-lg px-3 py-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" />
          Coding Pro AI Campus
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
          AI CoE + PlantoOS Lab
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" />
          Placement Suite
        </span>
      </div>

      {/* Bottom Selected Campus Dock */}
      {activeUni && (
        <div className="absolute bottom-3 left-3 right-3 sm:left-4 sm:right-auto sm:max-w-[520px] bg-[#0C1322]/95 border border-slate-700/80 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-mono text-amber-400">
              Rank #{activeUni.rank} · {activeUni.nirfBand}
            </p>
            <p className="text-sm font-semibold text-white truncate">{activeUni.name}</p>
            <p className="text-xs text-slate-400 truncate">
              {activeUni.city}, {activeUni.state} · ~{activeUni.approxStudents.toLocaleString('en-IN')} students · {activeUni.productFit}
            </p>
          </div>
          <div className="sm:text-right shrink-0">
            <p className="text-lg font-mono tabular-nums font-bold text-amber-400">
              {activeUni.weightedScore.toFixed(1)}
            </p>
            <p className="text-[11px] text-slate-400">Fit Score</p>
          </div>
        </div>
      )}
    </div>
  );
}
