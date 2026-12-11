import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ProvedorAutenticacao } from './infrastructure/auth/contexto-autenticacao.jsx'
import { App } from './app.jsx'
import './infrastructure/styles/tokens.css'
import './infrastructure/styles/global.css'
import 'leaflet/dist/leaflet.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ProvedorAutenticacao>
        <App />
      </ProvedorAutenticacao>
    </BrowserRouter>
  </StrictMode>,
)
