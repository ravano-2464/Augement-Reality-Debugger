import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { WS_BASE_URL } from '../lib/config';
import type { AnalysisResult, ConnectionState, Detection } from '../types/debug';

interface RawAnalysisMessage {
  type: 'analysis';
  session_id: string;
  frame_id: string;
  detections: Detection[];
  metrics: {
    latency_ms: number;
    brightness: number;
    contrast: number;
    edge_density: number;
    dominant_axis: string;
    resolution: string;
  };
  engines: string[];
  created_at: string;
  received_at: string;
}

interface RawStatusMessage {
  type: 'status' | 'error';
  message: string;
}

const mapAnalysisMessage = (payload: RawAnalysisMessage): AnalysisResult => ({
  sessionId: payload.session_id,
  frameId: payload.frame_id,
  detections: payload.detections,
  metrics: {
    latencyMs: payload.metrics.latency_ms,
    brightness: payload.metrics.brightness,
    contrast: payload.metrics.contrast,
    edgeDensity: payload.metrics.edge_density,
    dominantAxis: payload.metrics.dominant_axis,
    resolution: payload.metrics.resolution,
  },
  engines: payload.engines,
  createdAt: payload.created_at,
  receivedAt: payload.received_at,
});

export const useDebugSocket = (sessionId: string | null) => {
  const socketRef = useRef<WebSocket | null>(null);
  const [socketPhase, setSocketPhase] = useState<'closed' | 'open' | 'error'>('closed');
  const [latestAnalysis, setLatestAnalysis] = useState<AnalysisResult | null>(null);
  const [socketError, setSocketError] = useState<string | null>(null);
  const [serverNote, setServerNote] = useState<string | null>(null);

  const handleMessage = useEffectEvent((event: MessageEvent<string>) => {
    try {
      const payload = JSON.parse(event.data) as RawAnalysisMessage | RawStatusMessage;

      if (payload.type === 'analysis') {
        setLatestAnalysis(mapAnalysisMessage(payload));
        setSocketError(null);
        return;
      }

      if (payload.type === 'error') {
        setSocketError(payload.message);
        return;
      }

      setServerNote(payload.message);
    } catch {
      setSocketError('Server mengirim payload yang tidak valid.');
    }
  });

  useEffect(() => {
    if (!sessionId) {
      return;
    }

    const socket = new WebSocket(`${WS_BASE_URL}/ws/debug/${sessionId}`);
    socketRef.current = socket;

    socket.onopen = () => {
      setSocketPhase('open');
      setSocketError(null);
    };

    socket.onmessage = handleMessage;

    socket.onerror = () => {
      setSocketPhase('error');
      setSocketError('WebSocket gagal tersambung ke backend.');
    };

    socket.onclose = (event) => {
      setSocketPhase(event.wasClean ? 'closed' : 'error');
    };

    return () => {
      socket.close(1000, 'component teardown');
      socketRef.current = null;
    };
  }, [sessionId]);

  const connectionState: ConnectionState =
    sessionId === null
      ? 'idle'
      : socketPhase === 'open'
        ? 'open'
        : socketPhase === 'error'
          ? 'error'
          : 'connecting';

  const sendFrame = (frameDataUrl: string) => {
    if (socketRef.current?.readyState !== WebSocket.OPEN) {
      return false;
    }

    socketRef.current.send(
      JSON.stringify({
        type: 'frame',
        frameId: crypto.randomUUID(),
        frameDataUrl,
        captureTs: new Date().toISOString(),
      }),
    );

    return true;
  };

  return {
    connectionState,
    latestAnalysis,
    sendFrame,
    socketError,
    serverNote,
  };
};
