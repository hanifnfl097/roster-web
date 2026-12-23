import { setupServer } from 'msw/node'

/** Satu server MSW untuk semua tes; tes menambah penangan lewat server.use(). */
export const server = setupServer()
