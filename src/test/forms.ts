/** Mengisi input (termasuk di dialog teleport) lewat id, lalu memicu event input dan change. */
export function input(id: string, value: string): void {
  const el = document.body.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)
  if (!el) throw new Error(`#${id} tidak ada`)
  el.value = value
  el.dispatchEvent(new Event('input'))
  el.dispatchEvent(new Event('change'))
}

/** Teks seluruh body, termasuk dialog teleport. */
export function bodyText(): string {
  return document.body.textContent ?? ''
}

/** Memilih opsi PrimeVue Select: buka lewat id kombobox, lalu klik opsi bertuliskan label. */
export async function chooseOption(id: string, label: string): Promise<void> {
  const box = document.body.querySelector<HTMLElement>(`#${id}`)
  if (!box) throw new Error(`#${id} tidak ada`)
  box.click()
  await new Promise((resolve) => setTimeout(resolve, 0))
  const option = [...document.body.querySelectorAll<HTMLElement>('[role="option"]')].find((o) =>
    o.textContent?.includes(label),
  )
  if (!option) throw new Error(`Opsi ${label} tidak ada`)
  // Opsi PrimeVue Select dipilih pada mousedown, bukan click.
  option.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
  await new Promise((resolve) => setTimeout(resolve, 0))
}
