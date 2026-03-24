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
