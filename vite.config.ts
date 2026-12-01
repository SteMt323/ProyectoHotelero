import { resolve } from 'node:path'
import { defineConfig } from 'vite'

const pages = [
  'index.html',
  'habitaciones/index.html',
  'habitaciones/jardin/index.html',
  'habitaciones/suite-terraza/index.html',
  'habitaciones/suite-bruma/index.html',
  'servicios/index.html',
  'promociones/index.html',
  'reservaciones/index.html',
  'contacto/index.html',
  '404.html',
]

export default defineConfig({
  appType: 'mpa',
  build: {
    rollupOptions: {
      input: pages.map((page) => resolve(import.meta.dirname, page)),
    },
  },
})
