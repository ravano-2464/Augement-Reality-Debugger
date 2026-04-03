export type ThemeMode = 'light' | 'dark';

export type ConnectionState = 'idle' | 'connecting' | 'open' | 'closed' | 'error';

export interface DetectionBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Detection {
  label: string;
  score: number;
  bounds: DetectionBounds;
  engine: string;
  detail?: string | null;
}

export interface AnalysisMetrics {
  latencyMs: number;
  brightness: number;
  contrast: number;
  edgeDensity: number;
  dominantAxis: string;
  resolution: string;
}

export interface AnalysisResult {
  sessionId: string;
  frameId: string;
  detections: Detection[];
  metrics: AnalysisMetrics;
  engines: string[];
  createdAt: string;
  receivedAt: string;
}

export interface DebugSession {
  id: string;
  label: string;
  createdAt: string;
}

export interface BackendCapabilities {
  status: string;
  availableEngines: string[];
  engineNotes: Record<string, string>;
  databaseReady: boolean;
  databaseMessage: string | null;
}
