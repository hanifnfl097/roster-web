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
    // Cincin fokus kolom isian: bawaan Aura width 0 (hanya warna garis 1 px yang berubah). Dibuat
    // sama dengan outline global base.css, 2 px warna primer (WCAG 2.4.7; audit UI v1.1.1).
    formField: {
      focusRing: {
        width: '2px',
        style: 'solid',
        color: '{primary.color}',
        offset: '2px',
        shadow: 'none',
      },
    },
    colorScheme: {
      light: {
        primary: {
          color: '{blue.700}',
          contrastColor: '#ffffff',
          hoverColor: '{blue.800}',
          activeColor: '{blue.900}',
        },
        // Garis kolom isian Aura (surface.300) hanya 1,48:1 di atas putih; batas komponen butuh
        // 3:1 (WCAG 1.4.11). surface.500 = 4,76:1. Juga berlaku untuk Select, Textarea, Checkbox.
        formField: {
          borderColor: '{surface.500}',
          hoverBorderColor: '{surface.600}',
        },
      },
    },
  },
  // surface.500 di atas surface.100 hanya 4,3:1; WCAG AA butuh 4,5:1 (axe di T2).
  components: {
    // Merah Aura (red.500) hanya 3,8:1 di atas putih; tombol bahaya memakai red.700 (axe di T6).
    button: {
      colorScheme: {
        light: {
          root: {
            danger: {
              background: '{red.700}',
              hoverBackground: '{red.800}',
              activeBackground: '{red.900}',
              borderColor: '{red.700}',
              hoverBorderColor: '{red.800}',
              activeBorderColor: '{red.900}',
            },
          },
          outlined: {
            secondary: { color: '{surface.600}' },
            danger: { color: '{red.700}', borderColor: '{red.300}' },
          },
          text: { danger: { color: '{red.700}' } },
        },
      },
    },
    togglebutton: {
      colorScheme: {
        light: { root: { color: '{surface.600}' }, icon: { color: '{surface.600}' } },
      },
    },
    // Teks Toast dan Message Aura (warna .600 di atas latar .50) di bawah 4,5:1 untuk hijau dan
    // kuning (axe di T6 dan Demo); warna teks digelapkan, latar tetap.
    toast: {
      colorScheme: {
        light: {
          info: { color: '{blue.700}' },
          success: { color: '{green.800}' },
          warn: { color: '{yellow.800}' },
          error: { color: '{red.700}' },
        },
      },
    },
    message: {
      colorScheme: {
        light: {
          info: { color: '{blue.700}' },
          success: { color: '{green.800}' },
          warn: { color: '{yellow.800}' },
          error: { color: '{red.700}' },
        },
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
