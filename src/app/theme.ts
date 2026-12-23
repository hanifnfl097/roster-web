import { definePreset } from '@primeuix/themes'
import Aura from '@primeuix/themes/aura'

/** Tema Aura dengan satu warna aksen; tokens.css membaca warna yang sama (PRD frontend 9). */
export const RosterPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '{blue.50}',
      100: '{blue.100}',
      200: '{blue.200}',
      300: '{blue.300}',
      400: '{blue.400}',
      500: '{blue.500}',
      600: '{blue.600}',
      700: '{blue.700}',
      800: '{blue.800}',
      900: '{blue.900}',
      950: '{blue.950}',
    },
    colorScheme: {
      light: {
        primary: {
          color: '{blue.700}',
          contrastColor: '#ffffff',
          hoverColor: '{blue.800}',
          activeColor: '{blue.900}',
        },
      },
    },
  },
  // surface.500 di atas surface.100 hanya 4,3:1; WCAG AA butuh 4,5:1 (axe di T2).
  components: {
    button: {
      colorScheme: { light: { outlined: { secondary: { color: '{surface.600}' } } } },
    },
    togglebutton: {
      colorScheme: {
        light: { root: { color: '{surface.600}' }, icon: { color: '{surface.600}' } },
      },
    },
  },
})

export const themeOptions = {
  preset: RosterPreset,
  options: { darkModeSelector: false as const, cssLayer: false as const },
}

/** Teks bawaan komponen PrimeVue (label aria, pesan kosong) dalam bahasa Indonesia. */
export { default as primevueLocale } from '@/shared/i18n/primevue-id.json'
