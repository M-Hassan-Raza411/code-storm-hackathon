import { useEffect, useState } from 'react'
import { Activity, ArrowUpRight, Bell, ChevronDown, CircleHelp, Command, FileWarning, Gauge, MapPin, Menu, Search, ShieldCheck, Waves, X } from 'lucide-react'
import MapPanel from './components/MapPanel'
import OverviewDashboard from './components/OverviewDashboard'
import './styles/paani.css'
import './styles/product-polish.css'

type View = 'Overview' | 'Live map' | 'Reports' | 'Insights'
const navItems = [
  { label: 'Overview' as const, icon: Gauge, shortcut: 'G O' },
  { label: 'Live map' as const, icon: MapPin, shortcut: 'G M' },
  { label: 'Reports' as const, icon: FileWarning, shortcut: 'G R' },
  { label: 'Insights' as const, icon: Activity, shortcut: 'G I' },
]

function BrandMark({ size = 21 }: { size?: number }) {
  return <span className="brand-symbol"><Waves size={size} strokeWidth={2.2} /></span>
}

function CommandPalette({ open, onClose, onNavigate, onReport }: { open: boolean; onClose: () => void; onNavigate: (view: View) => void; onReport: () => void }) {
  const [query, setQuery] = useState('')
  useEffect(() => { if (open) setQuery('') }, [open])
  if (!open) return null
  const actions = [
    { label: 'Go to overview', detail: 'Dashboard and city pulse', icon: Gauge, run: () => onNavigate('Overview') },
    { label: 'Open live map', detail: 'Explore Karachi locations', icon: MapPin, run: () => onNavigate('Live map') },
    { label: 'Browse reports', detail: 'Community-submitted observations', icon: FileWarning, run: () => onNavigate('Reports') },
    { label: 'View insights', detail: 'Understand the signals', icon: Activity, run: () => onNavigate('Insights') },
    { label: 'Report a water issue', detail: 'Add a neighbourhood observation', icon: Plus, run: onReport },
  ].filter(item => `${item.label} ${item.detail}`.toLowerCase().includes(query.toLowerCase()))
  return <div className="command-backdrop" role="presentation" onMouseDown={onClose}>
    <section className="command-dialog" role="dialog" aria-modal="true" aria-label="Quick navigation" onMouseDown={event => event.stopPropagation()}>
      <div className="command-search"><Search size={18}/><input autoFocus value={query} onChange={event => setQuery(event.target.value)} placeholder="Where would you like to go?"/><kbd>ESC</kbd><button onClick={onClose} aria-label="Close command palette"><X size={16}/></button></div>
      <div className="command-caption">QUICK ACTIONS</div>
      <div className="command-results">{actions.map(item => <button key={item.label} onClick={() => { item.run(); onClose() }}><span className="command-icon"><item.icon size={17}/></span><span><b>{item.label}</b><small>{item.detail}</small></span><ArrowUpRight size={15}/></button>)}{actions.length === 0 && <p className="command-empty">No matching action. Try another search.</p>}</div>
      <div className="command-footer"><span><Command size={12}/> Quick navigation</span><span>PAANI ALERT · KARACHI</span></div>
    </section>
  </div>
}

function App() {
  const [active, setActive] = useState<View>('Overview')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setPaletteOpen(value => !value) }
      if (event.key === '/' && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLTextAreaElement)) { event.preventDefault(); setPaletteOpen(true) }
      if (event.key === 'Escape') setPaletteOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  function navigate(view: View) { setActive(view); setMobileOpen(false) }
  function reportIssue() { navigate('Reports') }
  const title = active === 'Overview' ? 'Karachi water watch' : active === 'Live map' ? 'Incident map' : active === 'Reports' ? 'Community reports' : 'City insights'

  return <div className="paani-shell">
    <aside className={`paani-sidebar ${mobileOpen ? 'is-open' : ''}`}>
      <button className="paani-brand" onClick={() => navigate('Overview')} aria-label="Paani Alert home"><BrandMark/><span><strong>paani<span>.</span>alert</strong><small>KARACHI · CIVIC INTELLIGENCE</small></span></button>
      <div className="workspace-chip"><span className="workspace-avatar">K</span><span><b>Karachi Region</b><small>Community network</small></span><ChevronDown size={15}/></div>
      <div className="nav-caption">MONITOR</div>
      <nav className="paani-nav" aria-label="Main navigation">{navItems.map(({ label, icon: Icon }) => <button key={label} className={active === label ? 'active' : ''} onClick={() => navigate(label)} aria-current={active === label ? 'page' : undefined}><Icon size={17}/><span>{label}</span>{label === 'Reports' && <i>↗</i>}</button>)}</nav>
      <div className="sidebar-note"><span className="note-icon"><ShieldCheck size={17}/></span><b>Trust, by design.</b><p>Community observations are clearly labelled. Forecasts provide context, not street-level certainty.</p><div className="note-rule"><span/></div><small>TRANSPARENCY BEFORE ALERTS</small></div>
      <div className="sidebar-bottomline"><span className="sidebar-status-dot"/> DATA SOURCES OPERATIONAL</div>
      <button className="user-profile" onClick={() => navigate('Insights')}><span className="user-avatar">HR</span><span><b>Project team</b><small>CodeStorm · Karachi</small></span><CircleHelp size={16}/></button>
    </aside>
    {mobileOpen && <button className="sidebar-scrim" aria-label="Close menu" onClick={() => setMobileOpen(false)}/>}
    <main className="paani-main">
      <header className="paani-topbar"><div className="crumbs"><button className="mobile-toggle" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20}/></button><span>Karachi Region</span><b>/</b><strong>{active}</strong></div>
        <div className="topbar-actions"><button className="top-search" onClick={() => setPaletteOpen(true)}><Search size={15}/><span>Search or jump to…</span><kbd>⌘ K</kbd></button><span className="topbar-divider"/><span className="system-indicator"><i/> SERVICES AVAILABLE</span><button className="topbar-help" onClick={() => navigate('Insights')} aria-label="About Paani Alert"><Bell size={16}/></button></div>
      </header>
      <div className="paani-content">
        <div className="page-top"><div><div className="overline"><span/> CODESTORM 2026 <b>·</b> WATER & RAIN</div><h1>{title}<span>.</span></h1><p>{active === 'Overview' ? 'A clearer picture of water conditions, one neighbourhood at a time.' : active === 'Live map' ? 'Explore reported water issues and weather context across the city.' : active === 'Reports' ? 'See what the community is reporting and add a local observation.' : 'Understand the patterns and context behind local water signals.'}</p></div><button className="report-cta" onClick={reportIssue}><Plus size={17}/> Report an issue</button></div>
        {active === 'Overview' && <OverviewDashboard onNavigate={navigate} onReport={reportIssue}/>}
        {(active === 'Live map' || active === 'Reports') && <MapPanel initialMode={active === 'Reports' ? 'reports' : 'map'}/>}
        {active === 'Insights' && <section className="insights-page"><div className="insight-banner"><span className="section-eyebrow">READ THE SIGNALS</span><h2>Weather is context.<br/><em>People are the ground truth.</em></h2><p>Forecasts indicate rainfall potential, while community reports describe what residents are seeing. Paani Alert keeps those sources separate so the picture stays honest.</p><div className="insight-banner-art"><svg viewBox="0 0 360 160" role="img" aria-label="Illustration of rain clouds above a city"><path d="M10 125 65 86l42 24 55-59 58 49 48-35 82 60v35H10Z" fill="#9db9a4" opacity=".35"/><path d="M32 130V75h40v55m12 0V49h54v81m18 0V84h44v46m14 0V64h55v66m15 0V90h44v40" fill="#dcebe1" stroke="#71968a" strokeWidth="2"/><path d="M0 135q35-12 70 0t70 0 70 0 70 0 80 0" fill="none" stroke="#8ebbb0" strokeWidth="4" strokeLinecap="round"/><path d="M92 18v17m24-8v16m115-25v16m24-7v15" stroke="#6f9e9a" strokeWidth="3" strokeLinecap="round"/></svg></div></div><div className="insight-cards"><article><CloudRainIcon/><b>Forecast context</b><p>Rain probability and precipitation from Open-Meteo. Not a street-level flood prediction.</p></article><article><MapPin size={20}/><b>Neighbourhood reports</b><p>Location-tagged observations, clearly marked as community-submitted and awaiting verification.</p></article><article><ShieldCheck size={20}/><b>Trust & verification</b><p>Moderation, duplicate detection, status history and source timestamps are part of the planned verification workflow.</p></article></div><div className="insight-method"><span className="section-eyebrow">HOW TO READ PAANI ALERT</span><div><b>01 · Observe</b><p>Residents submit a location and a description of what they see.</p></div><div><b>02 · Add context</b><p>Weather and map data help explain surrounding conditions.</p></div><div><b>03 · Verify</b><p>Reports should be checked before they are treated as confirmed incidents.</p></div></div></section>}
        <footer className="paani-footer"><span><Waves size={13}/> PAANI ALERT <i/> MADE FOR KARACHI</span><span>COMMUNITY SIGNALS · OPEN DATA · CLEAR CONTEXT</span></footer>
      </div>
    </main>
    <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} onNavigate={navigate} onReport={reportIssue}/>
  </div>
}
function CloudRainIcon() { return <span className="insight-icon"><Activity size={20}/></span> }
export default App
