import { describe, expect, it } from 'vitest'
import { mountShared } from '@/test/app'
import SeverityBadge from './SeverityBadge.vue'
import StatusBadge from './StatusBadge.vue'

describe('StatusBadge', () => {
  it('shows the Indonesian label, an icon and the tone', () => {
    const wrapper = mountShared(StatusBadge, {
      props: { kind: 'swap', value: 'PENDING_SCHEDULER' },
    })
    expect(wrapper.text()).toBe('Menunggu scheduler')
    expect(wrapper.find('i').exists()).toBe(true)
    expect(wrapper.classes()).toContain('tone-info')
  })

  it('falls back for unknown values', () => {
    const wrapper = mountShared(StatusBadge, { props: { kind: 'period', value: 'LATER' } })
    expect(wrapper.text()).toBe('Tidak dikenal')
  })
})

describe('SeverityBadge', () => {
  it('uses text and icon, not only colour', () => {
    const error = mountShared(SeverityBadge, { props: { severity: 'ERROR' } })
    expect(error.text()).toBe('Galat')
    expect(error.find('i.pi-times-circle').exists()).toBe(true)
    const warning = mountShared(SeverityBadge, { props: { severity: 'WARNING' } })
    expect(warning.text()).toBe('Peringatan')
    expect(warning.find('i.pi-exclamation-triangle').exists()).toBe(true)
  })
})
