import { describe, expect, it } from 'vitest'
import { ApiError } from '@/api/errors'
import { mountShared } from '@/test/app'
import EmptyState from './EmptyState.vue'
import ErrorState from './ErrorState.vue'
import LoadingSkeleton from './LoadingSkeleton.vue'

describe('EmptyState', () => {
  it('explains the empty state and renders actions', () => {
    const wrapper = mountShared(EmptyState, {
      props: { title: 'Belum ada periode', body: 'Buat periode pertama.' },
      slots: { actions: '<button>Buat periode</button>' },
    })
    expect(wrapper.find('h2').text()).toBe('Belum ada periode')
    expect(wrapper.text()).toContain('Buat periode pertama.')
    expect(wrapper.find('button').text()).toBe('Buat periode')
  })
})

describe('ErrorState', () => {
  it('shows a client message and the request id, and emits retry', async () => {
    const error = new ApiError({
      status: 500,
      code: 'INTERNAL_ERROR',
      message: 'x',
      requestId: 'req-42',
    })
    const wrapper = mountShared(ErrorState, { props: { error } })
    expect(wrapper.attributes('role')).toBe('alert')
    expect(wrapper.text()).toContain('Terjadi kesalahan di server.')
    expect(wrapper.text()).toContain('Kode rujukan: req-42')
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('retry')).toHaveLength(1)
  })

  it('shows the API message for state errors and a generic text for unknown errors', () => {
    const state = new ApiError({
      status: 409,
      code: 'PERIOD_NOT_EDITABLE',
      message: 'Periode sudah terbit.',
    })
    expect(mountShared(ErrorState, { props: { error: state } }).text()).toContain(
      'Periode sudah terbit.',
    )
    const plain = mountShared(ErrorState, { props: { error: new Error('boom'), retryable: false } })
    expect(plain.text()).toContain('Terjadi kesalahan tak terduga.')
    expect(plain.find('button').exists()).toBe(false)
  })

  it('shows not found and network messages from the message file', () => {
    const notFound = new ApiError({ status: 404, code: 'NOT_FOUND', message: '' })
    expect(mountShared(ErrorState, { props: { error: notFound } }).text()).toContain(
      'tidak ditemukan',
    )
    const network = ApiError.network(new TypeError('x'))
    expect(mountShared(ErrorState, { props: { error: network } }).text()).toContain(
      'Tidak dapat menghubungi server',
    )
  })
})

describe('LoadingSkeleton', () => {
  it('announces loading and renders the requested rows', () => {
    const wrapper = mountShared(LoadingSkeleton, { props: { rows: 4 } })
    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.text()).toContain('Memuat')
    expect(wrapper.findAll('.row')).toHaveLength(4)
  })
})
