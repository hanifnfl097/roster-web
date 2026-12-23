import { defineStore } from 'pinia'
import { ref } from 'vue'

/** Preferensi UI saja (bukan token); disimpan di localStorage hanya saat pengguna mengubahnya. */
export const SIDEBAR_KEY = 'roster.ui.sidebarCollapsed'

function readCollapsed(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_KEY) === 'true'
  } catch {
    return false
  }
}

export const useUiStore = defineStore('ui', () => {
  const sidebarCollapsed = ref(readCollapsed())

  function toggleSidebar(): void {
    sidebarCollapsed.value = !sidebarCollapsed.value
    try {
      window.localStorage.setItem(SIDEBAR_KEY, String(sidebarCollapsed.value))
    } catch {
      // Penyimpanan bisa ditolak peramban; preferensi tetap berlaku di memori.
    }
  }

  return { sidebarCollapsed, toggleSidebar }
})
