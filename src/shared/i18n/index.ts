import { createI18n } from 'vue-i18n'
import audit from './id/audit.json'
import auth from './id/auth.json'
import common from './id/common.json'
import dialogs from './id/dialogs.json'
import domain from './id/domain.json'
import errors from './id/errors.json'
import users from './id/users.json'
import reference from './id/reference.json'
import forms from './id/forms.json'
import flights from './id/flights.json'
import crew from './id/crew.json'
import leave from './id/leave.json'
import me from './id/me.json'
import nav from './id/nav.json'
import notifications from './id/notifications.json'
import pages from './id/pages.json'
import reports from './id/reports.json'
import periods from './id/periods.json'
import roles from './id/roles.json'
import rosterUi from './id/rosterUi.json'
import solver from './id/solver.json'
import status from './id/status.json'
import swaps from './id/swaps.json'
import violations from './id/violations.json'

/** Satu locale `id`; semua kalimat antarmuka ada di berkas pesan (PRD frontend 18). */
export const messagesId = {
  audit,
  auth,
  common,
  dialogs,
  domain,
  errors,
  users,
  reference,
  forms,
  flights,
  crew,
  leave,
  me,
  nav,
  notifications,
  pages,
  reports,
  periods,
  roles,
  rosterUi,
  solver,
  status,
  swaps,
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
