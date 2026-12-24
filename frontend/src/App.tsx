import { lazy, Suspense, useEffect, useState } from 'react'
import { ArrowRight, CloudRain, Droplets, Menu, Moon, Plus, ShieldCheck, Sun, Waves, X } from 'lucide-react'
const LandingPage = lazy(() => import('./components/LandingPage'))
const CitizenHome = lazy(() => import('./components/CitizenHome'))
const CommunityFeed = lazy(() => import('./components/CommunityFeed'))
const MapPanel = lazy(() => import('./components/MapPanel'))
const TankerQueue = lazy(() => import('./components/TankerQueue'))
const WeatherCheck = lazy(() => import('./components/WeatherCheck'))
const AuthScreen = lazy(() => import('./components/AuthScreen'))
const FAQPage = lazy(() => import('./components/FAQPage'))
import { supabaseClient } from './lib/supabase'
import { setApiAccessToken } from './lib/api'
import './styles/paani.css'
import './styles/product-polish.css'
import './styles/civic-redesign.css'
import './styles/theme-and-illustrations.css'
import './styles/community-feed.css'
import './styles/aceternity-civic.css'
import './styles/report-experience.css'

type View = 'Overview' | 'Community' | 'Live map' | 'Weather' | 'Reports' | 'Tankers' | 'About' | 'FAQ'
type Language = 'en' | 'ur'
type Theme = 'light' | 'dark'

export default function App() {
  const [entered, setEntered] = useState(false)
  const [view, setView] = useState<View>('Overview')
  const [language, setLanguage] = useState<Language>(() => localStorage.getItem('paani-language') === 'ur' ? 'ur' : 'en')
  const [theme, setTheme] = useState<Theme>(() => localStorage.getItem('paani-theme') === 'dark' ? 'dark' : 'light')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [authenticated, setAuthenticated] = useState(false)
  const [showAuth, setShowAuth] = useState(false)
  const [authReturnView, setAuthReturnView] = useState<View>('Community')

  useEffect(() => {
    localStorage.setItem('paani-language', language)
    document.documentElement.lang = language
    document.documentElement.dir = language === 'ur' ? 'rtl' : 'ltr'
  }, [language])
  useEffect(() => {
    localStorage.setItem('paani-theme', theme)
    document.documentElement.dataset.theme = theme
  }, [theme])
  useEffect(() => {
    if (!supabaseClient) return
    let active = true
    supabaseClient.auth.getSession().then(({ data }) => {
      if (!active) return
      setAuthenticated(Boolean(data.session))
      setApiAccessToken(data.session?.access_token ?? null)
    })
    const { data: { subscription } } = supabaseClient.auth.onAuthStateChange((_event, session) => {
      setAuthenticated(Boolean(session))
      setApiAccessToken(session?.access_token ?? null)
    })
    return () => { active = false; subscription.unsubscribe() }
  }, [])

  function navigate(next: View) {
    setView(next)
    setMobileOpen(false)
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  function requestReport() {
    setMobileOpen(false)
    if (!authenticated) { setAuthReturnView('Reports'); setView('Reports'); setShowAuth(true); return }
    navigate('Reports')
  }
  function requestAuth() { setAuthReturnView('Community'); setShowAuth(true); setMobileOpen(false) }
  function toggleTheme() { setTheme(value => value === 'light' ? 'dark' : 'light') }

  if (!entered) return <Suspense fallback={<div className="aab-page-loading">Preparing AAB…</div>}><LandingPage onCitizen={() => { setEntered(true); setView('Overview') }} onFaq={() => { setEntered(true); setView('FAQ') }} theme={theme} onToggleTheme={toggleTheme}/></Suspense>
  if (showAuth) return <Suspense fallback={<div className="aab-page-loading">Loading sign-in…</div>}><AuthScreen initialMode="signup" onBack={() => { setShowAuth(false); navigate(authReturnView) }} onAuthenticated={() => { setAuthenticated(true); setShowAuth(false); navigate(authReturnView) }}/></Suspense>

  const navItems: View[] = ['Overview', 'Community', 'Reports', 'Live map', 'Weather', 'Tankers', 'FAQ', 'About']

  return <div className="civic-app">
    <a className="aab-skip-link" href="#aab-main">Skip to content</a>
    <header className="civic-header">
      <button className="civic-brand" onClick={() => navigate('Overview')} aria-label="AAB home"><span className="civic-brand-mark"><Droplets size={21} strokeWidth={2.2}/></span><span><b>aab<span>.</span></b><small>KARACHI WATER & RAIN NETWORK</small></span></button>
      <button className="civic-mobile-menu" onClick={() => setMobileOpen(v => !v)} aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={mobileOpen} aria-controls="aab-primary-nav">{mobileOpen ? <X/> : <Menu/>}</button>
      <nav id="aab-primary-nav" className={mobileOpen ? 'civic-nav is-open' : 'civic-nav'} aria-label="Citizen navigation">
        {navItems.map(item => <button key={item} className={view === item ? 'active' : ''} aria-current={view === item ? 'page' : undefined} onClick={() => navigate(item)}>{item === 'Community' ? 'Community feed' : item === 'Reports' ? 'Report issue' : item}</button>)}
        <button className="civic-language" onClick={() => setLanguage(v => v === 'en' ? 'ur' : 'en')}>{language === 'en' ? 'اردو' : 'English'}</button>
        <button className="civic-theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>{theme === 'light' ? <Moon size={16}/> : <Sun size={16}/>}</button>
        <button className="civic-report-button" onClick={requestReport}><Plus size={16}/> Report an issue</button>
      </nav>
    </header>
    <main id="aab-main" className="civic-main" key={view}>
      {view === 'Overview' && <Suspense fallback={<div className="aab-page-loading">Loading your city overview…</div>}><CitizenHome onNavigate={navigate} onReport={requestReport} authenticated={authenticated}/></Suspense>}
      {view === 'Community' && <Suspense fallback={<div className="aab-page-loading">Loading community reports…</div>}><CommunityFeed onNavigate={navigate} onRequireAuth={requestAuth} authenticated={authenticated}/></Suspense>}
      {view === 'Live map' && <Suspense fallback={<div className="aab-page-loading">Loading the city map…</div>}><MapPanel initialMode="map" language={language} isAuthenticated={authenticated} onRequireAuth={requestReport} showWeather={false}/></Suspense>}
      {view === 'Reports' && <Suspense fallback={<div className="aab-page-loading">Preparing the report form…</div>}><MapPanel initialMode="reports" language={language} isAuthenticated={authenticated} onRequireAuth={requestReport} showWeather={false}/></Suspense>}
      {view === 'Weather' && <Suspense fallback={<div className="aab-page-loading">Loading weather…</div>}><WeatherCheck onReportIssue={requestReport}/></Suspense>}
      {view === 'Tankers' && <Suspense fallback={<div className="aab-page-loading">Loading tanker requests…</div>}><TankerQueue/></Suspense>}
      {view === 'FAQ' && <Suspense fallback={<div className="aab-page-loading">Loading help centre…</div>}><FAQPage onNavigate={navigate}/></Suspense>}
      {view === 'About' && <section className="civic-about"><span className="civic-eyebrow">WHY AAB EXISTS</span><h1>One city. Two water realities.</h1><p>From an empty tap to a flooded street, water problems affect Karachi in different ways. AAB gives residents one place to report what they see and helps local teams understand where attention is needed.</p><div className="civic-about-grid"><article><Droplets/><h3>Water supply</h3><p>Leaks, shortages and damaged water infrastructure.</p></article><article><CloudRain/><h3>Rain & drainage</h3><p>Waterlogged streets, blocked drains and open manholes.</p></article><article><ShieldCheck/><h3>Clear status</h3><p>Community reports remain labelled as unverified until reviewed.</p></article></div></section>}
    </main>
    <footer className="civic-footer"><span><Waves size={14}/> AAB · KARACHI</span><span>COMMUNITY REPORTS ARE NOT OFFICIAL EMERGENCY ALERTS</span><div><button onClick={() => navigate('FAQ')}>Help & FAQs</button><button onClick={() => { setEntered(false); setView('Overview') }}>Back to start <ArrowRight size={13}/></button></div></footer>
  </div>
}
