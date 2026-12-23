import { MAX_PAGE_SIZE, type PageInfo } from '@/api/types'

interface Page<T> {
  content?: T[]
  page?: PageInfo
}

/**
 * Mengambil semua halaman sebuah daftar dengan ukuran halaman terbesar kontrak. Dipakai untuk
 * data pendukung roster (penerbangan periode) yang harus lengkap agar tabel benar.
 */
export async function fetchAllPages<T>(
  load: (page: number, size: number) => Promise<Page<T>>,
  maxPages = 50,
): Promise<T[]> {
  const items: T[] = []
  for (let page = 0; page < maxPages; page += 1) {
    const result = await load(page, MAX_PAGE_SIZE)
    items.push(...(result.content ?? []))
    const totalPages = result.page?.totalPages ?? 1
    if (page + 1 >= totalPages) break
  }
  return items
}
