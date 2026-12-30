import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import '@fontsource/anton'
import '@fontsource/condiment'
import './index.css'
import App from './App.tsx'
import { store } from './app/store'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <TooltipProvider>
        <App />
        <Toaster theme="dark" position="top-right" richColors />
      </TooltipProvider>
    </Provider>
  </StrictMode>,
)
