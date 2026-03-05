const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/api\/?$/, '') || '';

export function getProfileImageUrl(path) {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${API_BASE}${path}`;
}
