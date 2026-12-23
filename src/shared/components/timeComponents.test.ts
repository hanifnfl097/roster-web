import { describe, expect, it } from 'vitest'
import { mountShared } from '@/test/app'
import DateText from './DateText.vue'
import DurationText from './DurationText.vue'
import TimeText from './TimeText.vue'

describe('TimeText', () => {
  it('shows WIB time with the ISO value for machines', () => {
    const wrapper = mountShared(TimeText, { props: { value: '2027-02-01T22:30:00Z' } })
    expect(wrapper.text()).toBe('05:30')
    expect(wrapper.find('time').attributes('datetime')).toBe('2027-02-01T22:30:00Z')
  })

  it('adds +1 when the time falls on the next WIB day', () => {
    const wrapper = mountShared(TimeText, {
      props: { value: '2027-02-01T18:30:00Z', relativeTo: '2027-02-01T14:00:00Z' },
    })
    expect(wrapper.text()).toBe('01:30+1')
  })

  it('can show date and time', () => {
    const wrapper = mountShared(TimeText, {
      props: { value: '2027-01-31T17:30:00Z', mode: 'datetime' },
    })
    expect(wrapper.text()).toBe('1 Feb 2027 00:30')
  })
})

describe('DateText', () => {
  it.each([
    ['date', '1 Feb 2027'],
    ['day', 'Sen, 1 Feb'],
    ['month', 'Februari 2027'],
  ] as const)('formats %s', (format, expected) => {
    const wrapper = mountShared(DateText, { props: { value: '2027-02-01', format } })
    expect(wrapper.text()).toBe(expected)
    expect(wrapper.find('time').attributes('datetime')).toBe('2027-02-01')
  })
})

describe('DurationText', () => {
  it('shows hours and minutes with an ISO duration', () => {
    const wrapper = mountShared(DurationText, { props: { minutes: 450 } })
    expect(wrapper.text()).toBe('7 j 30 m')
    expect(wrapper.find('time').attributes('datetime')).toBe('PT7H30M')
  })
})
