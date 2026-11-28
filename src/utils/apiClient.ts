const API_BASE_STORAGE_KEY = 'bcs-man-api-base-url';
const BUILD_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();

function normalizeBaseUrl(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

export function getApiBaseUrl(): string {
  try {
    const saved = typeof localStorage !== 'undefined'
      ? localStorage.getItem(API_BASE_STORAGE_KEY)
      : null;
    return normalizeBaseUrl(saved || BUILD_API_BASE_URL);
  } catch {
    return normalizeBaseUrl(BUILD_API_BASE_URL);
  }
}

export function setApiBaseUrl(value: string): void {
  const normalized = normalizeBaseUrl(value);
  if (normalized) {
    const parsed = new URL(normalized);
    const isLocalDevelopment = ['localhost', '127.0.0.1'].includes(parsed.hostname);
    if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLocalDevelopment)) {
      throw new Error('API server URL অবশ্যই HTTPS হতে হবে। শুধু localhost development-এ HTTP চলবে।');
    }
  }

  try {
    if (typeof localStorage !== 'undefined') {
      if (normalized) localStorage.setItem(API_BASE_STORAGE_KEY, normalized);
      else localStorage.removeItem(API_BASE_STORAGE_KEY);
    }
  } catch {
    throw new Error('এই ডিভাইসে API server address সংরক্ষণ করা যায়নি।');
  }
}

export function apiUrl(path: string): string {
  const base = getApiBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : '/' + path;
  return base ? new URL(normalizedPath, base + '/').toString() : normalizedPath;
}

export function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const url = apiUrl(path);
  const target = new URL(url, typeof window !== 'undefined' ? window.location.href : 'http://localhost');
  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : target.origin;
  const isCrossOrigin = target.origin !== currentOrigin;
  return fetch(url, {
    ...init,
    credentials: init.credentials || (isCrossOrigin ? 'include' : 'same-origin'),
  });
}
