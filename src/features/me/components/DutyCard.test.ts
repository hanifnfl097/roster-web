import { afterEach, describe, expect, it } from 'vitest'
import { mountShared } from '@/test/app'
import type { AgendaDuty } from '../model/buildAgenda'
import DutyCard from './DutyCard.vue'

const duty = (crewmates: AgendaDuty['crewmates']): AgendaDuty => ({
  key: 'p-1',
  assignmentId: null,
  periodId: null,
  pairingId: 'p',
  pairingCode: 'P2702-001',
  position: 'CAPTAIN',
  dutyNo: 1,
  report: '2027-02-10T01:00:00Z',
  release: '2027-02-10T05:00:00Z',
  releaseDayOffset: 0,
  fdpMinutes: 240,
  flightMinutes: 180,
  route: 'CGK → SUB → CGK',
  legs: [],
  crewmates,
})

afterEach(() => {
  document.body.innerHTML = ''
})

describe('DutyCard crewmates', () => {
  it('lists the crewmates under a visible heading', () => {
    const wrapper = mountShared(DutyCard, {
      props: {
        duty: duty([
          { position: 'FLIGHT_ATTENDANT', employeeNo: 'AD-1301', fullName: 'Sari Nainggolan' },
        ]),
      },
    })
    expect(wrapper.text()).toContain('Rekan bertugas')
    const list = wrapper.find('ul[aria-label="Rekan bertugas"]')
    expect(list.findAll('li')).toHaveLength(1)
    expect(list.text()).toContain('Pramugari/a')
    expect(list.text()).toContain('Sari Nainggolan')
    expect(list.text()).toContain('AD-1301')
  })

  it('hides the section when the pairing has no crewmates', () => {
    const wrapper = mountShared(DutyCard, { props: { duty: duty([]) } })
    expect(wrapper.text()).not.toContain('Rekan bertugas')
    expect(wrapper.find('ul[aria-label="Rekan bertugas"]').exists()).toBe(false)
  })
})
