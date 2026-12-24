import React, { lazy, Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
const AdminPage = lazy(() => import('./components/AdminPage'))
import './styles/global.css'
import './styles/minimal-water.css'
import './styles/citizen-quality.css'
import './styles/experience-polish.css'
import './styles/report-experience.css'

const path = window.location.pathname
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {path.startsWith('/admin') ? <Suspense fallback={<div className="aab-page-loading">Loading operations portal…</div>}><AdminPage /></Suspense> : <App />}
  </React.StrictMode>,
)
