export async function hashPasscode(passcode) {
  const trimmed = (passcode || '').trim();
  if (!trimmed) return '';
  const data = new TextEncoder().encode(`zeromeet:${trimmed}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
