import process from 'node:process'
import { validarProduccion } from './validarProduccion.js'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ command, mode }) => {
  if (command === 'build') validarProduccion(loadEnv(mode, process.cwd(), 'VITE_'))
  return {
    devtools: { apply: 'serve' },
    plugins: [react(), tailwindcss()],
  }
})
