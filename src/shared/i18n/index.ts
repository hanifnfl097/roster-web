import { createI18n } from 'vue-i18n'
import auth from './id/auth.json'
import common from './id/common.json'
import dialogs from './id/dialogs.json'
import domain from './id/domain.json'
import errors from './id/errors.json'
import me from './id/me.json'
import nav from './id/nav.json'
import notifications from './id/notifications.json'
import pages from './id/pages.json'
import periods from './id/periods.json'
import roles from './id/roles.json'
import rosterUi from './id/rosterUi.json'
import status from './id/status.json'
import violations from './id/violations.json'

/** Satu locale `id`; semua kalimat antarmuka ada di berkas pesan (PRD frontend 18). */
export const messagesId = {
  auth,
  common,
  dialogs,
  domain,
  errors,
  me,
  nav,
  notifications,
  pages,
  periods,
  roles,
  rosterUi,
  status,
  violations,
}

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
