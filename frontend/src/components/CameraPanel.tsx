import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { ConnectionState, Detection } from '../types/debug';
import { DetectionOverlay } from './DetectionOverlay';
import { StatusBadge } from './StatusBadge';

interface CameraPanelProps {
  detections: Detection[];
  connectionState: ConnectionState;
  onFrameCapture: (frameDataUrl: string) => boolean;
}

type CameraState = 'idle' | 'requesting' | 'ready' | 'blocked';

const captureTargetWidth = 640;

export const CameraPanel = ({ detections, connectionState, onFrameCapture }: CameraPanelProps) => {
  const cameraSupported =
    typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraState, setCameraState] = useState<CameraState>(
    cameraSupported ? 'requesting' : 'blocked',
  );
  const [cameraError, setCameraError] = useState<string | null>(
    cameraSupported ? null : 'Browser ini tidak mendukung akses kamera.',
  );
  const [videoLabel, setVideoLabel] = useState('No camera');
  const [resolution, setResolution] = useState('Awaiting stream');
  const [captureEnabled, setCaptureEnabled] = useState(true);

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraState('blocked');
      setCameraError('Browser ini tidak mendukung akses kamera.');
      return;
    }

    setCameraState('requesting');
    setCameraError(null);
    stopStream();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: { ideal: 'environment' },
        },
      });

      streamRef.current = stream;

      const video = videoRef.current;
      if (!video) {
        return;
      }

      video.srcObject = stream;
      await video.play();

      const [track] = stream.getVideoTracks();
      const settings = track.getSettings();
      const nextWidth = settings.width ?? video.videoWidth;
      const nextHeight = settings.height ?? video.videoHeight;

      setVideoLabel(track.label || 'Camera stream ready');
      setResolution(nextWidth && nextHeight ? `${nextWidth}x${nextHeight}` : 'Streaming active');
      setCameraState('ready');
    } catch (error) {
      setCameraState('blocked');
      setCameraError(
        error instanceof Error ? error.message : 'Izin kamera ditolak atau device tidak tersedia.',
      );
    }
  };

  const captureFrame = useEffectEvent(() => {
    if (!captureEnabled || connectionState !== 'open') {
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      return;
    }

    const scale = Math.min(1, captureTargetWidth / Math.max(video.videoWidth, 1));
    const width = Math.max(320, Math.round(video.videoWidth * scale));
    const height = Math.max(180, Math.round(video.videoHeight * scale));

    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');
    if (!context) {
      return;
    }

    context.drawImage(video, 0, 0, width, height);
    onFrameCapture(canvas.toDataURL('image/jpeg', 0.72));
  });

  useEffect(() => {
    if (!cameraSupported) {
      return;
    }

    let isActive = true;

    const initializeCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: { ideal: 'environment' },
          },
        });

        if (!isActive) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        const video = videoRef.current;
        if (!video) {
          return;
        }

        video.srcObject = stream;
        await video.play();

        const [track] = stream.getVideoTracks();
        const settings = track.getSettings();
        const nextWidth = settings.width ?? video.videoWidth;
        const nextHeight = settings.height ?? video.videoHeight;

        setVideoLabel(track.label || 'Camera stream ready');
        setResolution(nextWidth && nextHeight ? `${nextWidth}x${nextHeight}` : 'Streaming active');
        setCameraState('ready');
      } catch (error) {
        if (!isActive) {
          return;
        }

        setCameraState('blocked');
        setCameraError(
          error instanceof Error
            ? error.message
            : 'Izin kamera ditolak atau device tidak tersedia.',
        );
      }
    };

    void initializeCamera();

    return () => {
      isActive = false;
      stopStream();
    };
  }, [cameraSupported]);

  useEffect(() => {
    if (cameraState !== 'ready' || !captureEnabled || connectionState !== 'open') {
      return;
    }

    captureFrame();
    const intervalId = window.setInterval(captureFrame, 900);
    return () => window.clearInterval(intervalId);
  }, [cameraState, captureEnabled, connectionState]);

  return (
    <section className="panel-shell p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-700 dark:text-cyan-300">
            Live capture
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950 dark:text-white">
            Kamera + overlay deteksi
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={cameraState === 'ready' ? 'success' : 'warning'}>
            camera {cameraState}
          </StatusBadge>
          <StatusBadge tone={connectionState === 'open' ? 'accent' : 'neutral'}>
            socket {connectionState}
          </StatusBadge>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-[2rem] border border-white/40 bg-slate-950 shadow-glow">
        <video
          ref={videoRef}
          className="aspect-[4/3] w-full object-cover opacity-95"
          muted
          playsInline
          autoPlay
        />
        <div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(15,23,42,0.18),transparent_60%)]" />
        <div className="absolute inset-0 bg-grid bg-[size:42px_42px] opacity-10 mix-blend-screen" />
        <DetectionOverlay detections={detections} />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void startCamera()}
          className="rounded-full border border-slate-300/80 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:-translate-y-0.5 hover:border-cyan-300 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100"
        >
          Refresh camera
        </button>
        <button
          type="button"
          onClick={() => setCaptureEnabled((currentState) => !currentState)}
          className="rounded-full border border-slate-300/80 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:-translate-y-0.5 hover:border-cyan-300 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100"
        >
          {captureEnabled ? 'Pause stream' : 'Resume stream'}
        </button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-4 dark:border-slate-800/80 dark:bg-slate-950/50">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Device</p>
          <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
            {videoLabel}
          </p>
        </div>
        <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-4 dark:border-slate-800/80 dark:bg-slate-950/50">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Resolution</p>
          <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
            {resolution}
          </p>
        </div>
        <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-4 dark:border-slate-800/80 dark:bg-slate-950/50">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Detections</p>
          <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
            {detections.length} target aktif
          </p>
        </div>
      </div>

      {cameraError ? (
        <p className="mt-4 rounded-2xl border border-rose-300/50 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:border-rose-400/20 dark:text-rose-200">
          {cameraError}
        </p>
      ) : null}

      <canvas ref={canvasRef} className="hidden" />
    </section>
  );
};
