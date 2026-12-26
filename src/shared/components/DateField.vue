<script setup lang="ts">
import DatePicker from 'primevue/datepicker'
import { computed, useAttrs } from 'vue'
import { useI18n } from 'vue-i18n'
import { isoDateToPickerDate, pickerDateToIsoDate } from '@/shared/util/time'

/**
 * Pemilih tanggal (ADR 0002 butir 69): DatePicker PrimeVue dengan v-model string YYYY-MM-DD atau
 * '' seperti input tanggal bawaan, sehingga skema form, query string, dan API tidak berubah.
 * Tampil dd/mm/yyyy dengan kalender berbahasa Indonesia (locale PrimeVue). Atribut dari slot
 * FormField (`id`, `aria-*`) diteruskan ke elemen input; selebihnya (mis. `onBlur` vee-validate)
 * ke DatePicker. Escape saat kalender terbuka hanya menutup kalender (bawaan DatePicker).
 */
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{ invalid?: boolean; disabled?: boolean; fluid?: boolean }>(),
  { invalid: false, disabled: false, fluid: false },
)
const model = defineModel<string>({ default: '' })
const attrs = useAttrs()
const { t } = useI18n()

// Lebar alami isian (karakter). Isian DatePicker memakai `width: 1%` dalam root inline-flex, jadi di
// baris filter lebarnya mengikuti `size` (bawaan 20, terlalu lebar untuk dd/mm/yyyy); di grid
// dialog root direntangkan sehingga isian tetap penuh.
const INPUT_SIZE = 10

const date = computed(() => isoDateToPickerDate(model.value))
const inputId = computed(() => (typeof attrs.id === 'string' ? attrs.id : undefined))
const inputAttrs = computed(() =>
  Object.fromEntries(Object.entries(attrs).filter(([key]) => key.startsWith('aria-'))),
)
const pickerAttrs = computed(() =>
  Object.fromEntries(
    Object.entries(attrs).filter(([key]) => key !== 'id' && !key.startsWith('aria-')),
  ),
)

function onUpdate(value: unknown): void {
  model.value = value instanceof Date ? pickerDateToIsoDate(value) : ''
}

/** DatePicker tidak memperbarui model saat isian dikosongkan; kosong berarti tanpa tanggal. */
function onInput(event: Event): void {
  if ((event.target as HTMLInputElement).value.trim() === '') model.value = ''
}
</script>

<template>
  <DatePicker
    v-bind="pickerAttrs"
    :model-value="date"
    :input-id="inputId"
    :invalid="props.invalid"
    :disabled="props.disabled"
    :fluid="props.fluid"
    date-format="dd/mm/yy"
    :placeholder="t('forms.datePlaceholder')"
    show-icon
    icon-display="input"
    :pt="{ pcInputText: { root: { ...inputAttrs, size: INPUT_SIZE } } }"
    @update:model-value="onUpdate"
    @input="onInput"
  />
</template>
