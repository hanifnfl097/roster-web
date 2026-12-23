/**
 * Mengunduh Blob lewat tautan objek sementara yang dicabut sesudah dipakai (PRD frontend 16).
 * Dipakai untuk berkas yang butuh header Bearer, sehingga tidak bisa berupa tautan langsung.
 */
export function downloadBlob(blob: Blob, fileName: string, doc: Document = document): void {
  const url = URL.createObjectURL(blob)
  try {
    const link = doc.createElement('a')
    link.href = url
    link.download = fileName
    link.rel = 'noopener'
    link.style.display = 'none'
    doc.body.appendChild(link)
    link.click()
    link.remove()
  } finally {
    URL.revokeObjectURL(url)
  }
}
