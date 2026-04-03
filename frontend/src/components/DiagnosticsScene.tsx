import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { ARButton } from 'three/examples/jsm/webxr/ARButton.js';
import type { AnalysisMetrics, ConnectionState, Detection, ThemeMode } from '../types/debug';
import { StatusBadge } from './StatusBadge';

interface DiagnosticsSceneProps {
  detections: Detection[];
  metrics: AnalysisMetrics | null;
  connectionState: ConnectionState;
  theme: ThemeMode;
}

const disposeObject = (object: THREE.Object3D) => {
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }

    if (Array.isArray(mesh.material)) {
      mesh.material.forEach((material) => material.dispose());
    } else if (mesh.material) {
      mesh.material.dispose();
    }
  });
};

export const DiagnosticsScene = ({
  detections,
  metrics,
  connectionState,
  theme,
}: DiagnosticsSceneProps) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const markerGroupRef = useRef<THREE.Group | null>(null);
  const orbitRef = useRef<THREE.Mesh | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) {
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 50);
    camera.position.set(0, 1.3, 2.8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.xr.enabled = true;
    mount.appendChild(renderer.domElement);

    const resize = () => {
      const width = mount.clientWidth;
      const height = mount.clientHeight;
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.3);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
    keyLight.position.set(3, 5, 4);
    const fillLight = new THREE.PointLight(0x22d3ee, 18, 20);
    fillLight.position.set(-2.4, 1.4, 1.6);

    const ground = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.5, 64),
      new THREE.MeshBasicMaterial({
        color: theme === 'dark' ? 0x22d3ee : 0x0f766e,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
      }),
    );
    ground.rotation.x = Math.PI / 2;
    ground.position.y = -0.42;

    const orbit = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.32, 0.11, 128, 24),
      new THREE.MeshStandardMaterial({
        color: theme === 'dark' ? 0xf97316 : 0x0891b2,
        roughness: 0.25,
        metalness: 0.45,
      }),
    );
    orbit.position.set(0, 0.55, -0.4);
    orbitRef.current = orbit;

    const grid = new THREE.GridHelper(4.8, 16, 0x155e75, 0x334155);
    grid.position.y = -0.42;

    const markerGroup = new THREE.Group();
    markerGroupRef.current = markerGroup;

    scene.add(ambientLight, keyLight, fillLight, ground, orbit, grid, markerGroup);

    let xrButton: HTMLElement | null = null;
    if ('xr' in navigator) {
      xrButton = ARButton.createButton(renderer, {
        optionalFeatures: ['dom-overlay'],
        domOverlay: { root: mount },
      });

      xrButton.className =
        'absolute bottom-4 left-4 rounded-full border border-white/50 bg-slate-950/75 px-4 py-2 text-xs uppercase tracking-[0.28em] text-white backdrop-blur';
      mount.appendChild(xrButton);
    }

    resize();
    window.addEventListener('resize', resize);

    renderer.setAnimationLoop(() => {
      orbit.rotation.x += 0.003;
      orbit.rotation.y += 0.006;
      markerGroup.rotation.y += 0.0025;

      renderer.render(scene, camera);
    });

    return () => {
      renderer.setAnimationLoop(null);
      window.removeEventListener('resize', resize);
      disposeObject(scene);
      renderer.dispose();
      xrButton?.remove();
      renderer.domElement.remove();
    };
  }, [theme]);

  useEffect(() => {
    const markerGroup = markerGroupRef.current;
    if (!markerGroup) {
      return;
    }

    while (markerGroup.children.length > 0) {
      const child = markerGroup.children[0];
      disposeObject(child);
      markerGroup.remove(child);
    }

    const palette =
      theme === 'dark'
        ? [0x22d3ee, 0xf97316, 0xa3e635, 0xfacc15]
        : [0x0f766e, 0xea580c, 0x2563eb, 0x16a34a];

    if (detections.length === 0) {
      for (let index = 0; index < 3; index += 1) {
        const beacon = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.12 + index * 0.03, 0),
          new THREE.MeshStandardMaterial({
            color: palette[index],
            transparent: true,
            opacity: 0.6,
            roughness: 0.3,
          }),
        );

        beacon.position.set(-0.7 + index * 0.7, 0.25 + index * 0.15, -0.8 - index * 0.15);
        markerGroup.add(beacon);
      }

      return;
    }

    detections.slice(0, 6).forEach((detection, index) => {
      const width = 0.24 + detection.bounds.width * 1.25;
      const height = 0.14 + detection.bounds.height * 0.9;
      const depth = 0.06 + detection.score * 0.22;
      const color = palette[index % palette.length];

      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, depth),
        new THREE.MeshStandardMaterial({
          color,
          transparent: true,
          opacity: 0.78,
          roughness: 0.25,
          metalness: 0.35,
        }),
      );

      mesh.position.set(
        (detection.bounds.x - 0.5) * 1.85,
        (0.48 - detection.bounds.y) * 1.15,
        -0.4 - index * 0.22,
      );
      mesh.rotation.y = index * 0.25;

      const halo = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(width * 1.06, height * 1.08, depth * 1.12)),
        new THREE.LineBasicMaterial({ color }),
      );

      halo.position.copy(mesh.position);
      halo.rotation.copy(mesh.rotation);

      markerGroup.add(mesh);
      markerGroup.add(halo);
    });
  }, [detections, theme]);

  useEffect(() => {
    const orbit = orbitRef.current;
    if (!orbit) {
      return;
    }

    orbit.scale.setScalar(metrics ? 1 + metrics.edgeDensity * 2.4 : 1);
  }, [metrics]);

  return (
    <section className="panel-shell p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-700 dark:text-cyan-300">
            WebXR diagnostics
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950 dark:text-white">
            3D anomaly field
          </h2>
        </div>
        <StatusBadge tone={connectionState === 'open' ? 'success' : 'warning'}>
          {connectionState === 'open' ? 'stream synced' : 'awaiting stream'}
        </StatusBadge>
      </div>

      <div className="relative h-[28rem] overflow-hidden rounded-[2rem] border border-white/40 bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.18),transparent_38%),linear-gradient(180deg,rgba(255,255,255,0.7),rgba(232,244,255,0.2))] shadow-glow dark:bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.2),transparent_34%),linear-gradient(180deg,rgba(15,23,42,0.92),rgba(2,6,23,0.75))]">
        <div ref={mountRef} className="h-full w-full" />
        <div className="pointer-events-none absolute right-4 top-4 max-w-xs rounded-3xl border border-white/30 bg-white/70 px-4 py-3 backdrop-blur dark:border-white/10 dark:bg-slate-950/45">
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">
            XR status
          </p>
          <p className="mt-2 text-sm text-slate-700 dark:text-slate-200">
            {connectionState === 'open'
              ? 'Deteksi terbaru diproyeksikan sebagai volume 3D untuk inspeksi cepat.'
              : 'Hubungkan backend dan aktifkan kamera untuk memulai stream ke scene XR.'}
          </p>
          {metrics ? (
            <p className="mt-3 font-mono text-xs text-slate-500 dark:text-slate-400">
              edge density {metrics.edgeDensity.toFixed(3)} | latency {metrics.latencyMs.toFixed(0)}
              ms
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
};
