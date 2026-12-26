import { watchEffect } from 'vue'
import type { SessionStore } from '@/shared/session'

/**
 * Menandai `<html data-role>` dengan peran yang sedang masuk (ADR 0002 butir 68). Penanda di
 * `<html>`, bukan di shell, agar Dialog, Drawer, dan overlay PrimeVue yang dirender ke `body` ikut
 * memakai ukuran teks peran itu: `html[data-role='crew']` menaikkan teks dasar menjadi 16 px.
 */
export function syncDocumentRole(store: SessionStore): void {
  watchEffect(() => {
    const root = document.documentElement
    if (store.role) root.dataset.role = store.role.toLowerCase()
    else delete root.dataset.role
  })
}
