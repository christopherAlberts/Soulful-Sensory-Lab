const base = (import.meta.env.VITE_API_URL || '').trim();
const API = base ? (base.endsWith('/api') ? base : `${base.replace(/\/$/, '')}/api`) : '/api';

function getToken(): string | null {
  return localStorage.getItem('token');
}

export async function api<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API}${path}`, { ...options, headers });

  const text = await res.text();

  if (res.status === 401) {
    localStorage.removeItem('token');
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }

  if (res.status === 403) {
    let errMsg = 'Access denied';
    try {
      if (text?.trim().startsWith('{')) {
        const err = JSON.parse(text);
        errMsg = err.error || errMsg;
      } else if (text?.includes('<!DOCTYPE') || text?.includes('<html')) {
        errMsg = 'Request blocked (possibly by Cloudflare). Check WAF rules for your domain.';
      }
    } catch { /* ignore */ }
    if (errMsg.toLowerCase().includes('permission') || errMsg.toLowerCase().includes('insufficient')) {
      window.location.href = '/dashboard';
    }
    throw new Error(errMsg);
  }

  if (!res.ok) {
    if (res.status === 413) {
      throw new Error('Request body is too large for the server.');
    }
    let errMsg = res.statusText;
    try {
      if (text && text.trim().startsWith('{')) {
        const err = JSON.parse(text);
        const validation =
          Array.isArray(err.errors) && err.errors.length > 0
            ? err.errors.map((e: { msg?: string; path?: string }) => e.msg || String(e.path || '')).join('; ')
            : '';
        errMsg = err.error || err.message || validation || errMsg;
      }
    } catch {
      if (text && text.includes('<!DOCTYPE')) errMsg = `Request failed (${res.status})`;
    }
    throw new Error(errMsg || 'Request failed');
  }

  try {
    return text ? JSON.parse(text) : ({} as T);
  } catch {
    throw new Error('Invalid response from server');
  }
}

/** POST multipart/form-data (do not set Content-Type; boundary is set automatically). */
export async function apiForm<T>(path: string, formData: FormData): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API}${path}`, { method: 'POST', body: formData, headers });

  const text = await res.text();

  if (res.status === 401) {
    localStorage.removeItem('token');
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }

  if (res.status === 403) {
    let errMsg = 'Access denied';
    try {
      if (text?.trim().startsWith('{')) {
        const err = JSON.parse(text);
        errMsg = err.error || errMsg;
      }
    } catch { /* ignore */ }
    if (errMsg.toLowerCase().includes('permission') || errMsg.toLowerCase().includes('insufficient')) {
      window.location.href = '/dashboard';
    }
    throw new Error(errMsg);
  }

  if (!res.ok) {
    if (res.status === 413) {
      throw new Error('File is too large to upload (over ~15 MB). Try a smaller original or ask your admin to raise the limit.');
    }
    let errMsg = res.statusText;
    try {
      if (text && text.trim().startsWith('{')) {
        const err = JSON.parse(text);
        errMsg = err.error || err.message || errMsg;
      }
    } catch {
      /* ignore */
    }
    throw new Error(errMsg || 'Request failed');
  }

  try {
    return text ? JSON.parse(text) : ({} as T);
  } catch {
    throw new Error('Invalid response from server');
  }
}

/** Fetch staff profile image with Bearer auth (for display via blob: URLs). */
export async function fetchStaffProfileImageBlob(signal?: AbortSignal): Promise<Blob | null> {
  const token = getToken();
  if (!token) return null;
  const res = await fetch(`${API}/users/profile-image`, {
    method: 'GET',
    cache: 'no-store',
    signal,
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 404) return null;
  if (res.status === 401) {
    localStorage.removeItem('token');
    window.location.href = '/login';
    return null;
  }
  if (res.status === 403) return null;
  if (!res.ok) return null;
  return res.blob();
}

/**
 * Public URL for a path stored in the DB (e.g. /api/uploads/profiles/...).
 * Prefer same-origin relative URLs when the UI is served behind /api (nginx, Vite proxy) so we
 * avoid broken localhost hosts in Docker builds and mixed-content (http image on https page).
 */
export function resolveApiAssetUrl(storedPath: string | null | undefined): string | null {
  if (!storedPath) return null;
  if (storedPath.startsWith('http')) return storedPath;

  const envBase = (import.meta.env.VITE_API_URL || '').trim();
  if (!envBase || typeof window === 'undefined') return storedPath;

  const apiRoot = envBase.endsWith('/api') ? envBase : `${envBase.replace(/\/$/, '')}/api`;
  let apiOrigin: string;
  try {
    apiOrigin = new URL(apiRoot, window.location.href).origin;
  } catch {
    return storedPath;
  }

  if (apiOrigin === window.location.origin) return storedPath;

  const pageOnLocalhost =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  const apiOnLocalhost =
    apiOrigin.includes('://localhost') || apiOrigin.includes('127.0.0.1');
  if (apiOnLocalhost && !pageOnLocalhost) return storedPath;

  let assetOrigin = envBase.endsWith('/api') ? envBase.slice(0, -4) : envBase.replace(/\/$/, '');
  if (!assetOrigin.startsWith('http')) return storedPath;

  let full = `${assetOrigin}${storedPath}`;
  if (window.location.protocol === 'https:' && full.startsWith('http://')) {
    full = `https://${full.slice('http://'.length)}`;
  }
  return full;
}

export async function apiBlob(path: string): Promise<Blob> {
  const token = getToken();
  const res = await fetch(`${API}${path.startsWith('/') ? path : '/' + path}`, {
    cache: 'no-store',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    let msg = 'Download failed';
    try {
      const text = await res.text();
      if (text?.trim().startsWith('{')) {
        const err = JSON.parse(text);
        msg = err.error || err.message || msg;
      }
    } catch { /* ignore */ }
    throw new Error(msg);
  }
  return res.blob();
}
