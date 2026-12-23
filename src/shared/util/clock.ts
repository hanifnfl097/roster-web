/**
 * Satu-satunya sumber jam sistem. Tes mengganti jam lewat setClockForTests agar tidak
 * bergantung pada jam mesin.
 */
let override: (() => Date) | null = null

export function now(): Date {
  return override ? override() : new Date()
}

export function setClockForTests(source: (() => Date) | null): void {
  override = source
}
