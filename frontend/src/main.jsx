import './install'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'sonner'

import { QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'

import { queryClient } from './api/queryClient'
import { AuthProvider } from './context/AuthProvider'

import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'

import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(

  <StrictMode>

    <QueryClientProvider client={queryClient}>

      <BrowserRouter>

        <AuthProvider>

          <App />

          <Toaster
            position="bottom-right"
            richColors
            closeButton
            duration={4000}
          />

        </AuthProvider>

      </BrowserRouter>

      {import.meta.env.DEV && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}

    </QueryClientProvider>

  </StrictMode>

)

// La instalación es opcional. Las operaciones siempre requieren red.
if (import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('/sw.js').catch(() => {
    console.warn('No se pudo habilitar la instalación de Credit Control.')
  })
}
