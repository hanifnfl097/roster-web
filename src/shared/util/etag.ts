/** Nilai header If-Match dari versi sumber daya yang sedang ditampilkan (PRD 17). */
export function ifMatch(version: number): string {
  return `"${version}"`
}

/** Versi dari header ETag ("4" atau W/"4"); null bila tidak ada atau tidak terbaca. */
export function versionFromEtag(etag: string | null | undefined): number | null {
  if (!etag) return null
  const match = /^(?:W\/)?"(\d+)"$/.exec(etag.trim())
  return match ? Number(match[1]) : null
}
