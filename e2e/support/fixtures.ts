import { test as base, type BrowserContext, type Page } from '@playwright/test'

export interface FreshPageOptions {
  viewport?: { width: number; height: number }
}

export type FreshPage = (options?: FreshPageOptions) => Promise<Page>

/**
 * `freshPage` membuka halaman di konteks peramban sendiri (sesi terpisah per pengguna; axe juga
 * membutuhkan konteks). Semua konteks yang dibuat ditutup saat teardown, juga bila tes gagal,
 * sehingga tidak menumpuk di satu worker. Trace (dengan screencast) merekam konteks ini; video
 * dari `use.video` hanya untuk fixture `page` bawaan.
 */
export const test = base.extend<{ freshPage: FreshPage }>({
  freshPage: async ({ browser }, use) => {
    const contexts: BrowserContext[] = []
    await use(async (options = {}) => {
      const context = await browser.newContext(
        options.viewport ? { viewport: options.viewport } : {},
      )
      contexts.push(context)
      return context.newPage()
    })
    await Promise.all(contexts.map((context) => context.close()))
  },
})

export { expect } from '@playwright/test'
