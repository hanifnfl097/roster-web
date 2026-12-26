/**
 * Kode singkat pairing untuk sel yang sempit (Papan kru, kalender bulanan kru): bagian sesudah
 * awalan periode (P2701-014 → 014, P2701-T1-6 → T1-6). Awalan periode sudah tersirat dari bulan
 * yang sedang ditampilkan; kode lengkap tetap dipakai di label aksesibel dan rincian.
 */
export function shortPairingCode(code: string): string {
  const dash = code.indexOf('-')
  return dash >= 0 && dash < code.length - 1 ? code.slice(dash + 1) : code
}
