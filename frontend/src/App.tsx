import { useDeferredValue, useEffect, useState } from 'react';
import { CameraPanel } from './components/CameraPanel';
import { DiagnosticsScene } from './components/DiagnosticsScene';
import { StatusBadge } from './components/StatusBadge';
import { ThemeToggle } from './components/ThemeToggle';
import { useDebugSocket } from './hooks/useDebugSocket';
import { useTheme } from './hooks/useTheme';
import { createSession, fetchCapabilities } from './lib/api';
import type { BackendCapabilities, DebugSession } from './types/debug';

const runtimeChips = [
  'React',
  'Tailwind CSS',
  'Three.js / WebXR',
  'FastAPI',
  'OpenCV',
  'PostgreSQL',
];

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [session, setSession] = useState<DebugSession | null>(null);
  const [capabilities, setCapabilities] = useState<BackendCapabilities | null>(null);
  const [bootstrapState, setBootstrapState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [bootstrapNonce, setBootstrapNonce] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const bootstrap = async () => {
      setBootstrapState('loading');
      setBootstrapError(null);

      const [sessionResult, capabilityResult] = await Promise.allSettled([
        createSession('browser-ar-debugger'),
        fetchCapabilities(),
      ]);

      if (!isMounted) {
        return;
      }

      if (capabilityResult.status === 'fulfilled') {
        setCapabilities(capabilityResult.value);
      }

      if (sessionResult.status === 'fulfilled') {
        const nextSession = sessionResult.value;
        setSession(nextSession);
      }

      if (sessionResult.status === 'fulfilled' && capabilityResult.status === 'fulfilled') {
        setBootstrapState('ready');
      } else {
        setBootstrapState('error');
        const sessionMessage =
          sessionResult.status === 'rejected'
            ? sessionResult.reason instanceof Error
              ? sessionResult.reason.message
              : 'Session backend gagal dibuat.'
            : null;
        const capabilityMessage =
          capabilityResult.status === 'rejected'
            ? capabilityResult.reason instanceof Error
              ? capabilityResult.reason.message
              : 'Capability backend tidak bisa diambil.'
            : null;

        setBootstrapError(sessionMessage ?? capabilityMessage);
      }
    };

    void bootstrap();

    return () => {
      isMounted = false;
    };
  }, [bootstrapNonce]);

  const { connectionState, latestAnalysis, sendFrame, socketError, serverNote } = useDebugSocket(
    session?.id ?? null,
  );

  const deferredDetections = useDeferredValue(latestAnalysis?.detections ?? []);
  const metrics = latestAnalysis?.metrics ?? null;
  const engines = latestAnalysis?.engines?.length
    ? latestAnalysis.engines
    : (capabilities?.availableEngines ?? []);

  return (
    <div className="relative min-h-screen overflow-hidden px-4 py-5 sm:px-6 lg:px-10">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,rgba(8,145,178,0.16),transparent_28%),radial-gradient(circle_at_90%_10%,rgba(249,115,22,0.16),transparent_22%),linear-gradient(180deg,var(--app-shell)_0%,var(--app-bg)_48%,var(--app-shell)_100%)]" />
      <div className="absolute inset-0 -z-10 bg-grid bg-[size:44px_44px] opacity-[0.14]" />

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <header className="panel-shell px-5 py-6 sm:px-7">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-3xl">
              <p className="font-mono text-xs uppercase tracking-[0.34em] text-cyan-700 dark:text-cyan-300">
                Augmented Reality Debugger
              </p>
              <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-5xl">
                Visualisasi anomaly stream untuk inspeksi AR, CV, dan debugging real-time.
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base">
                Frontend menangkap feed kamera, mengirim frame melalui WebSocket, lalu backend
                FastAPI + OpenCV menganalisis dan mengembalikan anotasi untuk overlay 2D serta
                proyeksi 3D berbasis Three.js/WebXR.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {runtimeChips.map((chip) => (
                  <StatusBadge key={chip} tone="accent">
                    {chip}
                  </StatusBadge>
                ))}
              </div>
            </div>

            <div className="flex flex-col items-start gap-3 lg:items-end">
              <ThemeToggle theme={theme} onToggle={toggleTheme} />
              <div className="flex flex-wrap gap-2">
                <StatusBadge tone={bootstrapState === 'ready' ? 'success' : 'warning'}>
                  app {bootstrapState}
                </StatusBadge>
                <StatusBadge tone={connectionState === 'open' ? 'success' : 'neutral'}>
                  ws {connectionState}
                </StatusBadge>
                <StatusBadge tone={capabilities?.databaseReady === false ? 'warning' : 'neutral'}>
                  db {capabilities?.databaseReady === false ? 'pending' : 'ready'}
                </StatusBadge>
              </div>
              <button
                type="button"
                onClick={() => setBootstrapNonce((currentState) => currentState + 1)}
                className="rounded-full border border-slate-300/80 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:-translate-y-0.5 hover:border-cyan-300 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100"
              >
                Reconnect stack
              </button>
            </div>
          </div>

          {bootstrapError ? (
            <p className="mt-5 rounded-3xl border border-rose-300/50 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:border-rose-400/20 dark:text-rose-200">
              {bootstrapError}
            </p>
          ) : null}

          {socketError ? (
            <p className="mt-4 rounded-3xl border border-amber-300/50 bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:border-amber-400/20 dark:text-amber-200">
              {socketError}
            </p>
          ) : null}

          {serverNote ? (
            <p className="mt-4 rounded-3xl border border-cyan-300/40 bg-cyan-500/10 px-4 py-3 text-sm text-cyan-800 dark:border-cyan-400/20 dark:text-cyan-100">
              {serverNote}
            </p>
          ) : null}
        </header>

        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <CameraPanel
            detections={deferredDetections}
            connectionState={connectionState}
            onFrameCapture={sendFrame}
          />
          <DiagnosticsScene
            detections={deferredDetections}
            metrics={metrics}
            connectionState={connectionState}
            theme={theme}
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="panel-shell p-5 sm:p-6">
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-cyan-700 dark:text-cyan-300">
              Active engines
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-950 dark:text-white">
              Pipeline backend
            </h2>
            <div className="mt-5 flex flex-wrap gap-2">
              {engines.length > 0 ? (
                engines.map((engine) => (
                  <StatusBadge key={engine} tone={engine === 'custom_cv' ? 'success' : 'accent'}>
                    {engine}
                  </StatusBadge>
                ))
              ) : (
                <StatusBadge tone="warning">backend offline</StatusBadge>
              )}
            </div>
            <div className="mt-5 space-y-3 text-sm text-slate-600 dark:text-slate-300">
              {capabilities ? (
                Object.entries(capabilities.engineNotes).map(([engine, note]) => (
                  <div
                    key={engine}
                    className="rounded-3xl border border-slate-200/70 bg-white/70 px-4 py-3 dark:border-slate-800/80 dark:bg-slate-950/50"
                  >
                    <p className="font-medium text-slate-900 dark:text-slate-100">{engine}</p>
                    <p className="mt-1">{note}</p>
                  </div>
                ))
              ) : (
                <p>Belum ada informasi capability dari backend.</p>
              )}
            </div>
          </section>

          <section className="panel-shell p-5 sm:p-6">
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-cyan-700 dark:text-cyan-300">
              Frame metrics
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-950 dark:text-white">
              Telemetri analisis
            </h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-4 dark:border-slate-800/80 dark:bg-slate-950/50">
                <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Latency</p>
                <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
                  {metrics ? `${metrics.latencyMs.toFixed(0)} ms` : '--'}
                </p>
              </div>
              <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-4 dark:border-slate-800/80 dark:bg-slate-950/50">
                <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Brightness</p>
                <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
                  {metrics ? metrics.brightness.toFixed(3) : '--'}
                </p>
              </div>
              <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-4 dark:border-slate-800/80 dark:bg-slate-950/50">
                <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Contrast</p>
                <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
                  {metrics ? metrics.contrast.toFixed(3) : '--'}
                </p>
              </div>
              <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-4 dark:border-slate-800/80 dark:bg-slate-950/50">
                <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Dominant axis</p>
                <p className="mt-2 text-2xl font-semibold capitalize text-slate-900 dark:text-slate-100">
                  {metrics?.dominantAxis ?? '--'}
                </p>
              </div>
            </div>
            <p className="mt-5 text-sm text-slate-600 dark:text-slate-300">
              {metrics
                ? `Resolusi analisis saat ini ${metrics.resolution} dengan edge density ${metrics.edgeDensity.toFixed(3)}.`
                : 'Belum ada frame yang dianalisis. Aktifkan kamera dan pastikan backend tersambung.'}
            </p>
          </section>

          <section className="panel-shell p-5 sm:p-6">
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-cyan-700 dark:text-cyan-300">
              Detection feed
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-950 dark:text-white">
              Annotated targets
            </h2>
            <div className="mt-5 space-y-3">
              {deferredDetections.length > 0 ? (
                deferredDetections.map((detection, index) => (
                  <div
                    key={`${detection.label}-${index}`}
                    className="rounded-3xl border border-slate-200/70 bg-white/80 px-4 py-4 dark:border-slate-800/80 dark:bg-slate-950/50"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {detection.label}
                        </p>
                        <p className="mt-1 text-xs uppercase tracking-[0.22em] text-slate-500">
                          {detection.engine}
                        </p>
                      </div>
                      <StatusBadge tone="accent">{Math.round(detection.score * 100)}%</StatusBadge>
                    </div>
                    <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                      Bounds {detection.bounds.x.toFixed(2)}, {detection.bounds.y.toFixed(2)} |{' '}
                      {detection.bounds.width.toFixed(2)} x {detection.bounds.height.toFixed(2)}
                    </p>
                    {detection.detail ? (
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                        {detection.detail}
                      </p>
                    ) : null}
                  </div>
                ))
              ) : (
                <div className="rounded-3xl border border-dashed border-slate-300/80 px-4 py-8 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
                  Belum ada objek yang ditandai. Saat stream aktif, backend akan mengirim bounding
                  box dan skor confidence ke panel ini.
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
