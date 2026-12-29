import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from '@frontend/app/App'
import '@frontend/fonts.css'
import '@frontend/styles.css'
import '@frontend/accessibility.css'
import '@frontend/readability.css'
import '@frontend/whatsapp.css'
import { DatabaseBootstrap } from '@frontend/app/DatabaseBootstrap'
import { PwaUpdateProvider } from '@frontend/app/PwaUpdateProvider'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Elemento raiz do app não foi encontrado.')
const root = ReactDOM.createRoot(rootElement)

root.render(<PwaUpdateProvider><DatabaseBootstrap><React.StrictMode><BrowserRouter><App /></BrowserRouter></React.StrictMode></DatabaseBootstrap></PwaUpdateProvider>)
