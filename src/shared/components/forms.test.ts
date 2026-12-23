import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { mountShared } from '@/test/app'
import ConfirmDialog from './ConfirmDialog.vue'
import { expectDefined } from '@/test/expectDefined'
import FormField from './FormField.vue'

describe('FormField', () => {
  it('links label, control, help and error with ARIA attributes', () => {
    const wrapper = mountShared(FormField, {
      props: {
        label: 'Nama',
        inputId: 'name',
        error: 'Wajib diisi',
        help: 'Nama lengkap',
        required: true,
      },
      slots: { default: `<template #default="{ attrs }"><input v-bind="attrs" /></template>` },
    })
    const input = wrapper.find('input')
    expect(wrapper.find('label').attributes('for')).toBe('name')
    expect(input.attributes('id')).toBe('name')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.attributes('aria-required')).toBe('true')
    expect(input.attributes('aria-describedby')).toBe('name-error name-help')
    expect(wrapper.find('#name-error').text()).toBe('Wajib diisi')
  })

  it('omits error attributes when valid', () => {
    const wrapper = mountShared(FormField, {
      props: { label: 'Nama', inputId: 'name' },
      slots: { default: `<template #default="{ attrs }"><input v-bind="attrs" /></template>` },
    })
    expect(wrapper.find('input').attributes('aria-invalid')).toBeUndefined()
    expect(wrapper.find('input').attributes('aria-describedby')).toBeUndefined()
  })
})

describe('ConfirmDialog', () => {
  const Host = defineComponent({
    setup() {
      const visible = ref(true)
      const confirmed = ref(0)
      return () => [
        h('span', { id: 'confirmed' }, String(confirmed.value)),
        h(
          ConfirmDialog,
          {
            visible: visible.value,
            'onUpdate:visible': (value: boolean) => (visible.value = value),
            title: 'Hapus penugasan',
            confirmLabel: 'Hapus',
            danger: true,
            onConfirm: () => (confirmed.value += 1),
          },
          () => 'Kru A akan dilepas dari P2701-014.',
        ),
      ]
    },
  })

  it('uses a named action and emits confirm', async () => {
    const wrapper = mountShared(Host)
    await flushPromises()
    const dialog = document.body.querySelector('[role="dialog"]')
    expect(dialog?.textContent).toContain('Hapus penugasan')
    expect(dialog?.textContent).toContain('Kru A akan dilepas')
    const buttons = Array.from(
      document.body.querySelectorAll<HTMLButtonElement>('[role="dialog"] button'),
    )
    const confirm = buttons.find((b) => b.textContent?.trim() === 'Hapus')
    expect(buttons.some((b) => b.textContent?.trim() === 'Batal')).toBe(true)
    expectDefined(confirm, 'tombol Hapus').click()
    await flushPromises()
    expect(wrapper.find('#confirmed').text()).toBe('1')
  })

  it('closes on cancel', async () => {
    mountShared(Host)
    await flushPromises()
    const cancel = Array.from(
      document.body.querySelectorAll<HTMLButtonElement>('[role="dialog"] button'),
    ).find((b) => b.textContent?.trim() === 'Batal')
    expectDefined(cancel, 'tombol Batal').click()
    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve, 400))
    expect(document.body.querySelector('[role="dialog"]')).toBeNull()
  })
})
