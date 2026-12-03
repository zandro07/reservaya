import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

// Configuración de Vite
// - base: en GitHub Pages la app vive en /nombre-del-repo/ (lo define el flujo de CI/CD con VITE_BASE)
// - manualChunks: separa las librerías en archivos propios que el navegador guarda en caché
//   entre versiones (si solo cambia el código de la app, no se vuelven a descargar)
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  define: {
    'import.meta.env.VITE_APP_VERSION': JSON.stringify(version),
  },
  build: {
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          animaciones: ['framer-motion'],
          firebase: ['firebase/app', 'firebase/firestore'],
        },
      },
    },
  },
})
