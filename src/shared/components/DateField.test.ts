import { flushPromises } from '@vue/test-utils'
import Dialog from 'primevue/dialog'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { mountShared, type TestWrapper } from '@/test/app'
import { until } from '@/test/dom'
import { expectDefined } from '@/test/expectDefined'
import { input } from '@/test/forms'
import DateField from './DateField.vue'

let mounted: TestWrapper | null = null

afterEach(() => {
  mounted?.unmount()
  mounted = null
  document.body.innerHTML = ''
})

/** DateField dengan v-model nyata; `aria` meniru atribut yang diberikan slot FormField. */
function mountField(initial: string, aria: Record<string, string> = {}) {
  const value = ref(initial)
  const Host = defineComponent(
    () => () =>
      h(DateField, {
        id: 'date',
        ...aria,
        modelValue: value.value,
        'onUpdate:modelValue': (next: string) => {
          value.value = next
        },
      }),
  )
  mounted = mountShared(Host)
  return value
}

function field(): HTMLInputElement {
  return expectDefined(document.body.querySelector<HTMLInputElement>('#date'), '#date')
}

function panel(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>('.p-datepicker-panel')
}

describe('DateField', () => {
  it('shows a YYYY-MM-DD value as dd/mm/yyyy with an Indonesian placeholder', async () => {
    mountField('2027-06-14')
    await flushPromises()
    expect(field().value).toBe('14/06/2027')

    mounted?.unmount()
    mountField('')
    await flushPromises()
    expect(field().value).toBe('')
    expect(field().placeholder).toBe('hh/bb/tttt')
  })

  it('emits YYYY-MM-DD when a date is typed and an empty string when cleared', async () => {
    const value = mountField('2027-06-14')
    await flushPromises()
    input('date', '05/07/2027')
    await flushPromises()
    expect(value.value).toBe('2027-07-05')

    input('date', '')
    await flushPromises()
    expect(value.value).toBe('')
  })

  it('emits YYYY-MM-DD when a day is picked in the calendar panel', async () => {
    const value = mountField('2027-06-14')
    await flushPromises()
    field().click()
    await until(() => panel())
    const day = [
      ...expectDefined(panel()).querySelectorAll<HTMLElement>('[data-pc-section="day"]'),
    ].find((cell) => cell.textContent?.trim() === '20')
    expectDefined(day, 'hari 20').click()
    await flushPromises()
    expect(value.value).toBe('2027-06-20')
  })

  it('names the calendar in Indonesian, starting on Monday', async () => {
    mountField('2027-06-14')
    await flushPromises()
    field().click()
    await until(() => panel())
    const text = expectDefined(panel()).textContent ?? ''
    expect(text).toContain('Juni')
    expect(text).toContain('2027')
    const weekdays = [...expectDefined(panel()).querySelectorAll('thead th')].map((th) =>
      th.textContent?.trim(),
    )
    expect(weekdays[0]).toBe('Sn')
  })

  it('puts the FormField ARIA attributes and the id on the text input', async () => {
    mountField('', {
      'aria-describedby': 'date-error date-help',
      'aria-invalid': 'true',
      'aria-required': 'true',
    })
    await flushPromises()
    expect(field().getAttribute('aria-describedby')).toBe('date-error date-help')
    expect(field().getAttribute('aria-invalid')).toBe('true')
    expect(field().getAttribute('aria-required')).toBe('true')
  })

  it('closes only the calendar on Escape, not the dialog around it', async () => {
    const open = ref(true)
    const value = ref('2027-06-14')
    const Host = defineComponent(
      () => () =>
        h(
          Dialog,
          {
            visible: open.value,
            'onUpdate:visible': (next: boolean) => {
              open.value = next
            },
            modal: true,
            header: 'Ajukan cuti',
          },
          () =>
            h(DateField, {
              id: 'date',
              modelValue: value.value,
              'onUpdate:modelValue': (next: string) => {
                value.value = next
              },
            }),
        ),
    )
    // Dialog memasang listener Escape di hook transisi `enter`; stub transisi bawaan test-utils
    // melewatkannya, jadi transisi dibiarkan nyata agar Escape benar-benar diuji.
    mounted = mountShared(Host, { global: { stubs: { transition: false } } })
    await flushPromises()
    field().click()
    await until(() => panel())

    const escape = () =>
      new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true })
    field().dispatchEvent(escape())
    await flushPromises()
    await until(() => !panel())
    expect(open.value).toBe(true)

    // Escape dari dalam panel (sel hari yang berfokus) juga hanya menutup kalender.
    field().click()
    await until(() => panel())
    const cell = expectDefined(
      expectDefined(panel()).querySelector<HTMLElement>('[data-pc-section="day"]'),
      'sel hari',
    )
    cell.dispatchEvent(escape())
    await flushPromises()
    await until(() => !panel())
    expect(open.value).toBe(true)

    // Dengan kalender tertutup, Escape kembali menutup dialog seperti biasa.
    field().dispatchEvent(escape())
    await flushPromises()
    expect(open.value).toBe(false)
  })
})
