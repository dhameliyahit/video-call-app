const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

function randomChunk(len) {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return out;
}

export function generateRoomId(prefix = 'zm') {
  return `${prefix}-${randomChunk(4)}-${randomChunk(4)}`;
}

export function sanitizeRoomInput(value) {
  if (!value) return '';
  // Extract ?room= from a full pasted invite URL if needed
  try {
    if (value.includes('http://') || value.includes('https://')) {
      const parsed = new URL(value.trim());
      const q = parsed.searchParams.get('room');
      if (q) value = q;
    }
  } catch {
    // Fall back to direct sanitization
  }
  return value.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '').slice(0, 48);
}

export function buildInviteUrl(roomId) {
  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('room', roomId);
  return url.toString();
}
