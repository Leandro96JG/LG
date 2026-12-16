'use client';

import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useWebGLSupport } from '@/hooks/useWebGLSupport';

function createRoundedPlateGeometry(
  width: number,
  height: number,
  radius: number,
  depth: number,
): THREE.ExtrudeGeometry {
  const w = width / 2;
  const h = height / 2;
  const r = Math.min(radius, w * 0.45, h * 0.45);

  const shape = new THREE.Shape();
  shape.moveTo(-w + r, -h);
  shape.lineTo(w - r, -h);
  shape.quadraticCurveTo(w, -h, w, -h + r);
  shape.lineTo(w, h - r);
  shape.quadraticCurveTo(w, h, w - r, h);
  shape.lineTo(-w + r, h);
  shape.quadraticCurveTo(-w, h, -w, h - r);
  shape.lineTo(-w, -h + r);
  shape.quadraticCurveTo(-w, -h, -w + r, -h);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.022,
    bevelSegments: 4,
    curveSegments: 16,
  });
  geom.center();
  geom.computeVertexNormals();
  return geom;
}

function createCodePlateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#192029';
    ctx.fillRect(0, 0, 768, 512);

    // Subtle top bar
    ctx.fillStyle = '#232C38';
    ctx.fillRect(0, 0, 768, 48);

    const dots = ['#FA5A00', '#505A66', '#505A66'];
    dots.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(34 + i * 22, 24, 6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Stylized clean code & architecture blocks
    const rows = [
      { x: 42, y: 92, w: 180, color: '#FA5A00' },
      { x: 238, y: 92, w: 120, color: '#505A66' },
      { x: 74, y: 136, w: 290, color: '#394452' },
      { x: 74, y: 176, w: 210, color: '#8C95A2' },
      { x: 108, y: 216, w: 340, color: '#394452' },
      { x: 108, y: 256, w: 240, color: '#FA5A00' },
      { x: 74, y: 296, w: 150, color: '#505A66' },
      { x: 42, y: 344, w: 120, color: '#8C95A2' },
      { x: 42, y: 394, w: 260, color: '#2B3542' },
    ];

    rows.forEach((r) => {
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.roundRect(r.x, r.y, r.w, 16, 6);
      ctx.fill();
    });

    // Right status metric panel
    ctx.strokeStyle = '#313C4A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(500, 92, 224, 340, 14);
    ctx.stroke();

    ctx.fillStyle = '#FA5A00';
    ctx.beginPath();
    ctx.roundRect(528, 126, 92, 26, 8);
    ctx.fill();

    ctx.fillStyle = '#2B3542';
    ctx.beginPath();
    ctx.roundRect(528, 180, 168, 72, 10);
    ctx.fill();

    ctx.fillStyle = '#394452';
    ctx.beginPath();
    ctx.roundRect(528, 274, 168, 124, 10);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createWebInterfaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#FCFCFA';
    ctx.fillRect(0, 0, 768, 512);

    // Header chrome
    ctx.fillStyle = '#F2F1EC';
    ctx.fillRect(0, 0, 768, 54);
    ctx.strokeStyle = '#E2E5EA';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 54);
    ctx.lineTo(768, 54);
    ctx.stroke();

    ['#FA5A00', '#CBD2DA', '#CBD2DA'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(34 + i * 20, 27, 6, 0, Math.PI * 2);
      ctx.fill();
    });

    // URL pill
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(120, 14, 340, 26, 13);
    ctx.fill();

    // Hero block inside web frame
    ctx.fillStyle = '#1E252E';
    ctx.beginPath();
    ctx.roundRect(44, 88, 240, 26, 8);
    ctx.fill();

    ctx.fillStyle = '#FA5A00';
    ctx.beginPath();
    ctx.roundRect(44, 128, 160, 18, 6);
    ctx.fill();

    ctx.fillStyle = '#E4E7EC';
    ctx.beginPath();
    ctx.roundRect(44, 164, 300, 14, 5);
    ctx.fill();

    // CTA pill
    ctx.fillStyle = '#FA5A00';
    ctx.beginPath();
    ctx.roundRect(44, 206, 132, 34, 10);
    ctx.fill();

    // Bento cards row
    const cardX = [44, 276, 508];
    cardX.forEach((x, idx) => {
      ctx.fillStyle = idx === 1 ? '#1E252E' : '#F4F3EE';
      ctx.strokeStyle = '#E2E5EA';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, 280, 212, 184, 14);
      ctx.fill();
      if (idx !== 1) ctx.stroke();

      ctx.fillStyle = idx === 1 ? '#FA5A00' : '#D8DCE2';
      ctx.beginPath();
      ctx.roundRect(x + 22, 304, 72, 16, 6);
      ctx.fill();

      ctx.fillStyle = idx === 1 ? '#36414F' : '#E6E4DD';
      ctx.beginPath();
      ctx.roundRect(x + 22, 340, 168, 92, 10);
      ctx.fill();
    });
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createMobileAppTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 384, 768);

    // Dynamic notch bar
    ctx.fillStyle = '#1E252E';
    ctx.beginPath();
    ctx.roundRect(128, 22, 128, 22, 11);
    ctx.fill();

    // Orange feature card
    ctx.fillStyle = '#FA5A00';
    ctx.beginPath();
    ctx.roundRect(28, 82, 328, 176, 22);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(54, 118, 148, 22, 8);
    ctx.fill();
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.roundRect(54, 156, 212, 14, 6);
    ctx.fill();
    ctx.globalAlpha = 1;

    // App interactive list cards
    [292, 412, 532].forEach((y, i) => {
      ctx.fillStyle = '#F5F4F0';
      ctx.beginPath();
      ctx.roundRect(28, y, 328, 96, 18);
      ctx.fill();

      ctx.fillStyle = i === 0 ? '#1E252E' : '#D8DCE2';
      ctx.beginPath();
      ctx.roundRect(50, y + 26, 44, 44, 12);
      ctx.fill();

      ctx.fillStyle = '#1E252E';
      ctx.beginPath();
      ctx.roundRect(112, y + 30, 156, 16, 6);
      ctx.fill();

      ctx.fillStyle = '#B8C0CA';
      ctx.beginPath();
      ctx.roundRect(112, y + 58, 108, 12, 5);
      ctx.fill();
    });

    // Bottom navigation pill
    ctx.fillStyle = '#1E252E';
    ctx.beginPath();
    ctx.roundRect(68, 678, 248, 46, 23);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function ArchitecturalDevRig({
  pointerRef,
  scrollProgressRef,
}: {
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  scrollProgressRef: React.MutableRefObject<number>;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const backLayerRef = useRef<THREE.Group>(null);
  const webLayerRef = useRef<THREE.Group>(null);
  const mobileLayerRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const accentRingRef = useRef<THREE.Mesh>(null);
  const orbitNodesRef = useRef<THREE.Group>(null);

  const geometries = useMemo(
    () => ({
      backPlate: createRoundedPlateGeometry(2.15, 1.44, 0.14, 0.055),
      backScreen: new THREE.PlaneGeometry(1.98, 1.3),
      webPlate: createRoundedPlateGeometry(2.26, 1.5, 0.15, 0.065),
      webScreen: new THREE.PlaneGeometry(2.1, 1.36),
      mobileBody: createRoundedPlateGeometry(0.84, 1.58, 0.14, 0.07),
      mobileScreen: new THREE.PlaneGeometry(0.73, 1.45),
      outerRing: new THREE.TorusGeometry(1.78, 0.011, 16, 96),
      accentRing: new THREE.TorusGeometry(1.48, 0.013, 16, 84),
      nodeSphere: new THREE.SphereGeometry(0.052, 16, 16),
    }),
    [],
  );

  const textures = useMemo(
    () => ({
      code: createCodePlateTexture(),
      web: createWebInterfaceTexture(),
      mobile: createMobileAppTexture(),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(textures).forEach((t) => t.dispose());
    };
  }, [geometries, textures]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const damp = 1 - Math.exp(-delta * 5);
    const px = pointerRef.current.x;
    const py = pointerRef.current.y;
    const scrollP = scrollProgressRef.current;

    if (rootRef.current) {
      const targetRotY = -0.26 + px * 0.2 + scrollP * 0.34 + Math.sin(t * 0.4) * 0.035;
      const targetRotX = 0.12 - py * 0.13 + scrollP * 0.08 + Math.cos(t * 0.35) * 0.025;
      rootRef.current.rotation.y += (targetRotY - rootRef.current.rotation.y) * damp;
      rootRef.current.rotation.x += (targetRotX - rootRef.current.rotation.x) * damp;
      rootRef.current.position.y = Math.sin(t * 0.65) * 0.06;
    }

    // Parallax depth separation between software, web and mobile layers
    if (backLayerRef.current) {
      backLayerRef.current.position.x += (-0.52 - px * 0.07 - backLayerRef.current.position.x) * damp;
      backLayerRef.current.position.y += (0.36 - py * 0.05 - backLayerRef.current.position.y) * damp;
      backLayerRef.current.position.z += (-0.58 - scrollP * 0.45 - backLayerRef.current.position.z) * damp;
    }

    if (webLayerRef.current) {
      webLayerRef.current.position.x += (0.04 + px * 0.03 - webLayerRef.current.position.x) * damp;
      webLayerRef.current.position.y += (-0.04 + py * 0.03 - webLayerRef.current.position.y) * damp;
    }

    if (mobileLayerRef.current) {
      mobileLayerRef.current.position.x += (0.86 + px * 0.1 - mobileLayerRef.current.position.x) * damp;
      mobileLayerRef.current.position.y += (-0.3 + py * 0.08 - mobileLayerRef.current.position.y) * damp;
      mobileLayerRef.current.position.z += (0.62 + scrollP * 0.45 - mobileLayerRef.current.position.z) * damp;
    }

    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = t * 0.14 + scrollP * 0.8;
    }

    if (accentRingRef.current) {
      accentRingRef.current.rotation.z = -t * 0.2 - scrollP * 1.1;
    }

    if (orbitNodesRef.current) {
      orbitNodesRef.current.rotation.z = t * 0.24;
    }
  });

  return (
    <group ref={rootRef} position={[-0.08, 0.02, 0]} scale={0.92} rotation={[0.12, -0.26, -0.04]}>
      {/* Layer 1: Software / Backend Code Plate */}
      <group ref={backLayerRef} position={[-0.52, 0.36, -0.58]} rotation={[0.04, 0.12, -0.08]}>
        <mesh geometry={geometries.backPlate}>
          <meshStandardMaterial color="#1E252E" roughness={0.42} metalness={0.22} />
        </mesh>
        <mesh geometry={geometries.backScreen} position={[0, 0, 0.052]}>
          <meshBasicMaterial map={textures.code} />
        </mesh>
      </group>

      {/* Layer 2: Web & E-Commerce Satin Glass Plate */}
      <group ref={webLayerRef} position={[0.04, -0.04, 0.08]} rotation={[-0.02, -0.04, 0.03]}>
        <mesh geometry={geometries.webPlate}>
          <meshPhysicalMaterial
            color="#FFFFFF"
            roughness={0.16}
            metalness={0.05}
            clearcoat={0.85}
            clearcoatRoughness={0.14}
          />
        </mesh>
        <mesh geometry={geometries.webScreen} position={[0, 0, 0.057]}>
          <meshBasicMaterial map={textures.web} />
        </mesh>
      </group>

      {/* Layer 3: Mobile / Android Device */}
      <group ref={mobileLayerRef} position={[0.86, -0.3, 0.62]} rotation={[-0.06, -0.18, 0.08]}>
        <mesh geometry={geometries.mobileBody}>
          <meshStandardMaterial color="#1E252E" roughness={0.26} metalness={0.38} />
        </mesh>
        <mesh geometry={geometries.mobileScreen} position={[0, 0, 0.06]}>
          <meshBasicMaterial map={textures.mobile} />
        </mesh>
      </group>

      {/* Orbital Precision Rings */}
      <mesh ref={outerRingRef} geometry={geometries.outerRing} rotation={[1.05, 0.35, 0]}>
        <meshStandardMaterial color="#8C95A2" roughness={0.3} metalness={0.65} transparent opacity={0.45} />
      </mesh>

      <mesh ref={accentRingRef} geometry={geometries.accentRing} rotation={[-0.85, 0.42, 0.5]}>
        <meshStandardMaterial color="#FA5A00" roughness={0.25} metalness={0.35} transparent opacity={0.75} />
      </mesh>

      {/* Orbiting Technical Nodes */}
      <group ref={orbitNodesRef} rotation={[1.05, 0.35, 0]}>
        <mesh geometry={geometries.nodeSphere} position={[1.78, 0, 0]}>
          <meshStandardMaterial color="#FA5A00" emissive="#FA5A00" emissiveIntensity={0.35} />
        </mesh>
        <mesh geometry={geometries.nodeSphere} position={[-0.89, 1.54, 0]}>
          <meshStandardMaterial color="#1E252E" roughness={0.25} metalness={0.5} />
        </mesh>
        <mesh geometry={geometries.nodeSphere} position={[-0.89, -1.54, 0]}>
          <meshStandardMaterial color="#FFFFFF" roughness={0.2} metalness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Architectural 3D sculpture representing Web, Software & Mobile engineering.
 * Reacts smoothly to pointer parallax and hero scroll while pausing WebGL off-screen.
 */
export function HeroVinylScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const scrollProgressRef = useRef<number>(0);
  const [inView, setInView] = useState(true);
  const [isDesktop, setIsDesktop] = useState(false);
  const reducedMotion = useReducedMotion();
  const webglSupported = useWebGLSupport();

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const show3D = isDesktop && !reducedMotion && webglSupported === true;

  useEffect(() => {
    if (!show3D) return;
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { threshold: 0.05 },
    );
    observer.observe(el);

    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: -(e.clientY / window.innerHeight) * 2 + 1,
      };
    };

    const onScroll = () => {
      const h = Math.max(window.innerHeight, 1);
      scrollProgressRef.current = Math.max(0, Math.min(1, window.scrollY / h));
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    return () => {
      observer.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, [show3D]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="relative w-full h-[290px] sm:h-[340px] lg:h-[460px] select-none pointer-events-none"
    >
      {show3D ? (
        <Canvas
          frameloop={inView ? 'always' : 'never'}
          dpr={[1, 1.75]}
          camera={{ position: [0, 0, 5.75], fov: 36 }}
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        >
          <ambientLight intensity={1.25} />
          <hemisphereLight args={['#FFFDF9', '#DCE2EA', 0.85]} />
          <directionalLight position={[4.5, 6, 5]} intensity={1.7} color="#FFFDF9" />
          <directionalLight position={[-4.5, -2, 3]} intensity={0.75} color="#CBD5E1" />
          <pointLight position={[2.2, -1.5, 2.8]} intensity={1.1} color="#FA5A00" distance={7} />
          <ArchitecturalDevRig
            pointerRef={pointerRef}
            scrollProgressRef={scrollProgressRef}
          />
        </Canvas>
      ) : (
        /* Lightweight layered vector composition for mobile & reduced-motion */
        <div className="w-full h-full flex items-center justify-center">
          <svg viewBox="0 0 380 300" className="w-full max-w-[350px] h-auto drop-shadow-md" fill="none">
            <ellipse cx="190" cy="150" rx="150" ry="72" transform="rotate(-14 190 150)" stroke="#FA5A00" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="6 6" />
            <rect x="46" y="42" width="186" height="128" rx="14" fill="#1E252E" />
            <rect x="64" y="68" width="90" height="10" rx="4" fill="#FA5A00" />
            <rect x="64" y="88" width="132" height="8" rx="4" fill="#505A66" />
            <rect x="92" y="76" width="196" height="136" rx="14" fill="#FFFFFF" stroke="#D8DCE2" strokeWidth="1.5" />
            <rect x="112" y="98" width="110" height="12" rx="4" fill="#1E252E" />
            <rect x="112" y="122" width="152" height="58" rx="8" fill="#F4F3EE" />
            <rect x="248" y="102" width="76" height="142" rx="14" fill="#1E252E" />
            <rect x="255" y="112" width="62" height="122" rx="9" fill="#FFFFFF" />
            <rect x="263" y="124" width="46" height="32" rx="6" fill="#FA5A00" />
          </svg>
        </div>
      )}
    </div>
  );
}
