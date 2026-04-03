import { API_BASE_URL } from './config';
import type { BackendCapabilities, DebugSession } from '../types/debug';

const jsonHeaders = {
  'Content-Type': 'application/json',
};

const extractError = async (response: Response) => {
  try {
    const payload = (await response.json()) as { detail?: string };
    return payload.detail ?? `Request gagal dengan status ${response.status}`;
  } catch {
    return `Request gagal dengan status ${response.status}`;
  }
};

export const createSession = async (label: string) => {
  const response = await fetch(`${API_BASE_URL}/api/sessions`, {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify({ label }),
  });

  if (!response.ok) {
    throw new Error(await extractError(response));
  }

  const payload = (await response.json()) as {
    id: string;
    label: string;
    created_at: string;
  };

  return {
    id: payload.id,
    label: payload.label,
    createdAt: payload.created_at,
  } satisfies DebugSession;
};

export const fetchCapabilities = async () => {
  const response = await fetch(`${API_BASE_URL}/api/capabilities`);

  if (!response.ok) {
    throw new Error(await extractError(response));
  }

  const payload = (await response.json()) as {
    status: string;
    available_engines: string[];
    engine_notes: Record<string, string>;
    database_ready: boolean;
    database_message: string | null;
  };

  return {
    status: payload.status,
    availableEngines: payload.available_engines,
    engineNotes: payload.engine_notes,
    databaseReady: payload.database_ready,
    databaseMessage: payload.database_message,
  } satisfies BackendCapabilities;
};
