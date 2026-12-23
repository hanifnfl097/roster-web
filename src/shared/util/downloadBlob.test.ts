import { afterEach, describe, expect, it, vi } from 'vitest'
import { downloadBlob } from './downloadBlob'

describe('downloadBlob', () => {
  afterEach(() => vi.restoreAllMocks())

  it('clicks a temporary link with the file name and revokes the object URL', () => {
    const create = vi.fn(() => 'blob:fake')
    const revoke = vi.fn()
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke })
    const clicked: HTMLAnchorElement[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push(this)
    })

    downloadBlob(new Blob(['BEGIN:VCALENDAR'], { type: 'text/calendar' }), 'jadwal-2027-02.ics')

    expect(clicked).toHaveLength(1)
    expect(clicked[0]?.download).toBe('jadwal-2027-02.ics')
    expect(clicked[0]?.href).toBe('blob:fake')
    expect(clicked[0]?.isConnected).toBe(false)
    expect(revoke).toHaveBeenCalledWith('blob:fake')
  })
})
