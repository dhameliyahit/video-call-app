const rawBase = (import.meta.env.VITE_SIGNALING_URL || '').trim().replace(/\/+$/, '');

export function getApiUrl(path) {
  if (!rawBase) return path;
  return `${rawBase}${path}`;
}

export function getWsUrl() {
  if (rawBase) {
    const wsBase = rawBase.replace(/^http:\/\//i, 'ws://').replace(/^https:\/\//i, 'wss://');
    return `${wsBase}/ws`;
  }
  const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${wsProto}//${window.location.host}/ws`;
}
