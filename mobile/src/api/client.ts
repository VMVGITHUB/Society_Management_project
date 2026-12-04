import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

// ─────────────────────────────────────────────────────────────────────────────
// Server URL configuration
//
// FOR EXPO GO (local testing):
//   The app auto-detects your dev machine IP via Expo Constants.
//   Just run: npx expo start --lan
//   If it doesn't work, set MANUAL_URL below to your machine's IP:
//   e.g.  const MANUAL_URL = 'http://192.168.1.100:5000';
//
// FOR PRODUCTION BUILD:
//   Set MANUAL_URL to your public server URL:
//   e.g.  const MANUAL_URL = 'https://api.yoursociety.com';
// ─────────────────────────────────────────────────────────────────────────────

const MANUAL_URL = '';   // ← set this if auto-detect fails (without trailing slash)

function getBaseUrl(): string {
  if (MANUAL_URL) return MANUAL_URL;
  // In Expo Go, the debuggerHost has the dev machine IP
  const host = Constants.expoConfig?.hostUri
    ?? (Constants as any).manifest?.debuggerHost
    ?? (Constants as any).manifest2?.extra?.expoGo?.debuggerHost;
  if (host) {
    const ip = host.split(':')[0];
    return `http://${ip}:5000`;   // ← port 5000 = Flask (or 80 if through nginx)
  }
  return 'http://localhost:5000';
}

export const BASE_URL = getBaseUrl();
const API_URL = `${BASE_URL}/api`;

let _token: string | null = null;

export async function loadToken(): Promise<string | null> {
  _token = await AsyncStorage.getItem('sp_token');
  return _token;
}

export function setToken(t: string | null) {
  _token = t;
  if (t) AsyncStorage.setItem('sp_token', t);
  else AsyncStorage.removeItem('sp_token');
}

export function getToken() { return _token; }

export class ApiError extends Error {
  status: number;
  constructor(msg: string, status: number) { super(msg); this.status = status; }
}

async function request<T = any>(
  method: string, path: string, body?: object
): Promise<{ success: boolean; message: string; data: T; meta?: any }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (_token) headers['Authorization'] = `Bearer ${_token}`;
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method, headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    if (!json.success) throw new ApiError(json.message || 'Request failed', res.status);
    return json;
  } catch (e: any) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(e.message ?? 'Network error — check server IP', 0);
  }
}

export const api = {
  get:    <T = any>(path: string) => request<T>('GET', path),
  post:   <T = any>(path: string, body: object) => request<T>('POST', path, body),
  put:    <T = any>(path: string, body: object) => request<T>('PUT', path, body),
  delete: <T = any>(path: string) => request<T>('DELETE', path),
};

export const rupees = (n: number | string) =>
  '₹' + parseFloat(String(n || 0)).toLocaleString('en-IN', { minimumFractionDigits: 0 });

export const timeAgo = (ts?: string) => {
  if (!ts) return '—';
  const s = (Date.now() - new Date(ts).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
};

export const fmtDate = (d?: string) => d?.slice(0, 10) ?? '—';
