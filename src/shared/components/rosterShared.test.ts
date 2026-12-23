import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { makeViolation, uuid } from '@/test/factories'
import { mountShared } from '@/test/app'
import { bodyButton, clickBody, until } from '@/test/dom'
import LimitMeter from './LimitMeter.vue'
import ReasonDialog from './ReasonDialog.vue'
import VersionConflictDialog from './VersionConflictDialog.vue'
import ViolationItem from './ViolationItem.vue'
import ViolationList from './ViolationList.vue'

describe('LimitMeter', () => {
  it('exposes a meter role with values and colours by ratio only', () => {
    const wrapper = mountShared(LimitMeter, { props: { used: 27, limit: 30, unit: 'jam' } })
    const meter = wrapper.find('[role="meter"]')
    expect(meter.attributes('aria-valuenow')).toBe('27')
    expect(meter.attributes('aria-valuemax')).toBe('30')
    expect(wrapper.classes()).toContain('tone-warn')
  })

  it('caps the bar at 100 % when the limit is exceeded', () => {
    const wrapper = mountShared(LimitMeter, { props: { used: 31.5, limit: 30 } })
    expect(wrapper.classes()).toContain('tone-over')
    expect(wrapper.find('.fill').attributes('style')).toContain('width: 100%')
  })
})

describe('ViolationItem', () => {
  it('shows the API message unchanged, the code, rule and a meter', () => {
    const message = 'Jam terbang 7 hari 31,5 jam melewati batas 30 jam.'
    const wrapper = mountShared(ViolationItem, { props: { violation: makeViolation({ message }) } })
    expect(wrapper.text()).toContain(message)
    expect(wrapper.find('code').text()).toBe('FLIGHT_TIME_7D_EXCEEDED')
    expect(wrapper.text()).toContain('Aturan R05')
    expect(wrapper.find('[role="meter"]').exists()).toBe(true)
  })

  it('emits select only when interactive and related to a pairing', async () => {
    const violation = makeViolation()
    const passive = mountShared(ViolationItem, { props: { violation } })
    expect(passive.find('button').exists()).toBe(false)
    const wrapper = mountShared(ViolationItem, { props: { violation, interactive: true } })
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('select')?.[0]).toEqual([violation])
  })
})

describe('ViolationList', () => {
  const violations = [
    makeViolation({ severity: 'WARNING', code: 'COMPLEMENT_INCOMPLETE', crew: undefined }),
    makeViolation({
      severity: 'ERROR',
      crew: { id: uuid(2), employeeNo: 'AD-1002', fullName: 'Budi' },
    }),
  ]

  it('groups per crew with ERROR first and labels crew-less items', () => {
    const wrapper = mountShared(ViolationList, { props: { violations, groupable: true } })
    const titles = wrapper.findAll('[data-testid="violation-group"] h3').map((h) => h.text())
    expect(titles[0]).toContain('Budi (AD-1002)')
    expect(titles[1]).toContain('Tidak terkait kru tertentu')
    expect(wrapper.findAll('[data-testid="violation-item"]')).toHaveLength(2)
  })

  it('switches to grouping per code', async () => {
    const wrapper = mountShared(ViolationList, {
      props: { violations, groupable: true, grouping: 'code' },
    })
    const titles = wrapper.findAll('[data-testid="violation-group"] h3').map((h) => h.text())
    expect(titles[0]).toContain('FLIGHT_TIME_7D_EXCEEDED')
    expect(titles[1]).toContain('COMPLEMENT_INCOMPLETE')
  })

  it('shows an empty message', () => {
    const wrapper = mountShared(ViolationList, { props: { violations: [] } })
    expect(wrapper.text()).toContain('Tidak ada pelanggaran.')
  })
})

describe('ReasonDialog', () => {
  it('requires 5 to 200 characters and emits the trimmed reason', async () => {
    const wrapper = mountShared(ReasonDialog, {
      props: { visible: true, title: 'Buka kembali', confirmLabel: 'Buka kembali' },
    })
    await flushPromises()
    const textarea = document.body.querySelector('textarea')
    if (!textarea) throw new Error('textarea tidak ada')
    textarea.value = 'abc'
    textarea.dispatchEvent(new Event('input'))
    await clickBody('Buka kembali')
    await until(() => document.body.textContent?.includes('Alasan minimal 5 karakter.'))
    expect(wrapper.emitted('confirm')).toBeUndefined()

    textarea.value = '  Koreksi jadwal  '
    textarea.dispatchEvent(new Event('input'))
    await clickBody('Buka kembali')
    await until(() => wrapper.emitted('confirm'))
    expect(wrapper.emitted('confirm')?.[0]).toEqual(['Koreksi jadwal'])
  })
})

describe('VersionConflictDialog', () => {
  it('never saves by itself: it only emits the choice the user makes', async () => {
    const wrapper = mountShared(VersionConflictDialog, {
      props: { visible: true, canReapply: true },
    })
    await flushPromises()
    expect(wrapper.emitted('reload')).toBeUndefined()
    expect(wrapper.emitted('reapply')).toBeUndefined()
    await clickBody('Terapkan perubahan saya ke data terbaru')
    expect(wrapper.emitted('reapply')).toHaveLength(1)
    await clickBody('Muat ulang data')
    expect(wrapper.emitted('reload')).toHaveLength(1)
  })

  it('hides reapply when there is nothing to reapply', async () => {
    mountShared(VersionConflictDialog, { props: { visible: true, canReapply: false } })
    await flushPromises()
    expect(bodyButton('Terapkan perubahan saya ke data terbaru')).toBeUndefined()
    expect(bodyButton('Muat ulang data')).toBeDefined()
  })
})
