import { createI18n } from 'vue-i18n'
import auth from './id/auth.json'
import common from './id/common.json'
import errors from './id/errors.json'
import nav from './id/nav.json'
import pages from './id/pages.json'
import roles from './id/roles.json'
import status from './id/status.json'

/** Satu locale `id`; semua kalimat antarmuka ada di berkas pesan (PRD frontend 18). */
export const messagesId = { auth, common, errors, nav, pages, roles, status }

export type MessageSchema = typeof messagesId

export function createAppI18n() {
  return createI18n<[MessageSchema], 'id', false>({
    legacy: false,
    locale: 'id',
    fallbackLocale: 'id',
    messages: { id: messagesId },
    missingWarn: false,
    fallbackWarn: false,
  })
}
