/**
 * Nilai ?redirect= hanya dipakai bila berupa jalur internal: diawali satu "/", bukan "//",
 * tanpa garis miring terbalik, skema, atau karakter kontrol (cegah pengalihan terbuka).
 */
export function safeRedirect(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > 2000) return null
  if (!raw.startsWith('/') || raw.startsWith('//')) return null
  if (raw.includes('\\')) return null
  if (/[\u0000-\u001f\u007f]/.test(raw)) return null
  if (/^\/[^/?#]*:/.test(raw)) return null
  if (raw === '/login' || raw.startsWith('/login?') || raw.startsWith('/login#')) return null
  return raw
}
