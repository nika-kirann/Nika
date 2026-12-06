// Remove control characters, HTML-significant characters and zero-width characters.
const STRIP_RE = new RegExp('[\\u0000-\\u001F\\u007F-\\u009F<>`\\u200B-\\u200F\\u2028-\\u202E\\u2060-\\u206F\\uFEFF]', 'g');

export function cleanText(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value
    .normalize('NFKC')
    .replace(STRIP_RE, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

const USERNAME_RE = /^[\p{L}\p{N}][\p{L}\p{N} _.\-]{1,15}$/u;

/** Returns a clean username or null when it is not acceptable. */
export function sanitizeUsername(value) {
  const name = cleanText(value, 16);
  if (!USERNAME_RE.test(name)) return null;
  return name;
}
