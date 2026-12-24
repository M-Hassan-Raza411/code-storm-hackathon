import { useState } from 'react'
import {
  Activity, ArrowUpRight, Bell, ChevronDown, CircleHelp, CloudRain,
  Droplets, FileWarning, Gauge, Layers3, MapPin, Menu, Plus, Search,
  ShieldCheck, Waves, X, Zap,
} from 'lucide-react'
import MapPanel from './components/MapPanel'
import './styles/paani.css'

type View = 'Overview' | 'Live map' | 'Reports' | 'Insights'

const nav: { label: View; icon: typeof Gauge }[] = [
  { label: 'Overview', icon: Gauge },
  { label: 'Live map', icon: MapPin },
  { label: 'Reports', icon: FileWarning },
  { label: 'Insights', icon: Activity },
]

const demoReports = [
  { area: 'Gulshan-e-Iqbal', issue: 'Waterlogging', time: '12 min ago', level: 'High' },
  { area: 'North Nazimabad', issue: 'Drain blockage', time: '28 min ago', level: 'Medium' },
  { area: 'DHA Phase 2', issue: 'Water shortage', time: '46 min ago', level: 'Low' },
]

function FloodIllustration() {
  return (
    <svg className="flood-illustration" viewBox="0 0 440 280" role="img" aria-label="Illustration of a city street, rainfall and water level monitoring">
      <defs>
        <linearGradient id="water" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#9BD7D1" stopOpacity=".8"/><stop offset="1" stopColor="#397F80" stopOpacity=".35"/></linearGradient>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#D8E9DF"/><stop offset="1" stopColor="#A7C9BD"/></linearGradient>
      </defs>
      <circle cx="325" cy="78" r="76" fill="#D6E9DC" opacity=".55"/>
      <path d="M0 185 50 153 96 168 151 127 205 158 264 119 318 154 370 125 440 162V280H0Z" fill="#789D91" opacity=".3"/>
      <path d="M20 180V91h64v89M93 180V61h76v119M179 180v-75h54v75M247 180V84h75v96M335 180v-54h64v54" fill="url(#sky)" stroke="#587B70" strokeWidth="2"/>
      <path d="M35 111h12v15H35zm24 0h12v15H59zm48-30h13v17h-13zm25 0h13v17h-13zm-25 30h13v17h-13zm25 0h13v17h-13zm68 10h12v16h-12zm21 0h12v16h-12zm44-21h14v18h-14zm26 0h14v18h-14zm-26 29h14v18h-14zm26 0h14v18h-14zm65 3h12v15h-12zm23 0h12v15h-12z" fill="#628A7C" opacity=".65"/>
      <path d="M0 187c42-13 76 13 116 0s75-12 114 0 76 13 114 0 64-10 96 0v93H0Z" fill="url(#water)"/>
      <path d="M0 212c43-10 76 10 117 0s77-10 114 0 76 10 114 0 64-8 95 0M0 244c43-10 76 10 117 0s77-10 114 0 76 10 114 0 64-8 95 0" fill="none" stroke="#E3F4E9" strokeWidth="2" opacity=".7"/>
      <path d="M284 0v38m28-25v34m-64-18v22m-190-38v27" stroke="#5E9A9A" strokeWidth="3" strokeLinecap="round" opacity=".75"/>
      <g transform="translate(295 50)"><circle r="28" fill="#F3F8EF" stroke="#8CB6A5" strokeWidth="2"/><path d="M0-13v13l10 7" fill="none" stroke="#477E73" strokeWidth="3" strokeLinecap="round"/><circle r="3" fill="#477E73"/></g>
      <g transform="translate(86 200)"><circle r="19" fill="#F5F8ED" stroke="#B6D1B9" strokeWidth="2"/><path d="M0-9v18M-9 0H9" stroke="#538A79" strokeWidth="2.5" strokeLinecap="round"/></g>
    </svg>
  )
}

function App() {
  const [active, setActive] = useState<View>('Overview')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [showSearch, setShowSearch] = useState(false)

  const title = active === 'Overview' ? 'Karachi water watch' : active === 'Live map' ? 'Incident map' : active === 'Reports' ? 'Community reports' : 'City insights'

  return (
    <div className="paani-shell">
      <aside className={`paani-sidebar ${mobileOpen ? 'is-open' : ''}`}>
        <a className="paani-brand" href="#home" onClick={(e) => { e.preventDefault(); setActive('Overview') }}>
          <span className="brand-symbol"><Waves size={22} strokeWidth={2.4}/></span>
          <span><strong>paani<span>.</span>alert</strong><small>KARACHI · CIVIC INTELLIGENCE</small></span>
        </a>
        <div className="workspace-chip"><span className="workspace-avatar">K</span><span><b>Karachi Region</b><small>Community network</small></span><ChevronDown size={15}/></div>
        <div className="nav-caption">MONITOR</div>
        <nav className="paani-nav">
          {nav.map(({ label, icon: Icon }) => <button key={label} className={active === label ? 'active' : ''} onClick={() => { setActive(label); setMobileOpen(false) }}><Icon size={17}/><span>{label}</span>{label === 'Reports' && <i>03</i>}</button>)}
        </nav>
        <div className="sidebar-note">
          <span className="note-icon"><ShieldCheck size={17}/></span>
          <b>Community-powered.</b>
          <p>Reports help neighbours understand local conditions. Verify critical information before acting.</p>
          <div className="note-rule"><span/></div>
          <small>TRUST STARTS WITH TRANSPARENCY</small>
        </div>
        <button className="user-profile" onClick={() => setActive('Insights')}><span className="user-avatar">HR</span><span><b>Project team</b><small>CodeStorm 2026</small></span><CircleHelp size={16}/></button>
      </aside>
      {mobileOpen && <button className="sidebar-scrim" aria-label="Close menu" onClick={() => setMobileOpen(false)}/>}
      <main className="paani-main">
        <header className="paani-topbar">
          <div className="crumbs"><button className="mobile-toggle" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20}/></button><span>Karachi Region</span><b>/</b><strong>{active}</strong></div>
          <div className="topbar-actions">
            <button className="top-search" onClick={() => setShowSearch(!showSearch)}><Search size={15}/><span>Search area</span><kbd>/</kbd></button>
            <span className="topbar-divider"/>
            <span className="system-indicator"><i/> SYSTEM ONLINE</span>
          </div>
          {showSearch && <form className="global-search" onSubmit={(e) => { e.preventDefault(); setActive('Live map'); setShowSearch(false) }}><Search size={16}/><input autoFocus placeholder="Search an area in Karachi…" value={search} onChange={(e) => setSearch(e.target.value)}/><button type="button" onClick={() => setShowSearch(false)}><X size={15}/></button><small>Open the live map to search and zoom to a location.</small></form>}
        </header>
        <div className="paani-content">
          <div className="page-top">
            <div><div className="overline"><span/> CODESTORM 2026 <b>·</b> WATER & RAIN</div><h1>{title}<span>.</span></h1><p>{active === 'Overview' ? 'A clearer picture of water conditions, one neighbourhood at a time.' : active === 'Live map' ? 'Explore reported water issues and weather context across the city.' : active === 'Reports' ? 'See what the community is reporting and add a local observation.' : 'Understand patterns and weather context behind local water reports.'}</p></div>
            <button className="report-cta" onClick={() => setActive('Live map')}><Plus size={17}/> Report an issue</button>
          </div>
          {active === 'Overview' && <>
            <section className="hero-card">
              <div className="hero-copy"><div className="hero-label"><span/> A MORE INFORMED KARACHI</div><h2>When water rises,<br/><em>every minute matters.</em></h2><p>Paani Alert brings neighbourhood reports, rainfall context and location intelligence into one place — helping people make better-informed decisions.</p><button onClick={() => setActive('Live map')}>Explore the live map <ArrowUpRight size={16}/></button><div className="hero-trust"><ShieldCheck size={14}/> Community reports are labelled and never presented as official alerts.</div></div>
              <FloodIllustration/>
              <div className="hero-index">01 <i/> 04</div>
            </section>
            <section className="stats-row">
              <article><span className="stat-icon aqua"><Droplets size={17}/></span><div><small>COMMUNITY REPORTS</small><strong>03</strong><em>Illustrative demo data</em></div></article>
              <article><span className="stat-icon amber"><CloudRain size={17}/></span><div><small>WEATHER CONTEXT</small><strong>Live</strong><em>Open-Meteo · Karachi</em></div></article>
              <article><span className="stat-icon mint"><MapPin size={17}/></span><div><small>AREAS IN VIEW</small><strong>03</strong><em>Sample locations only</em></div></article>
              <article><span className="stat-icon lilac"><Zap size={17}/></span><div><small>REPORT STATUS</small><strong>Session demo</strong><em>Backend connection pending</em></div></article>
            </section>
            <div className="section-head"><div><span className="section-eyebrow">CITY PULSE</span><h3>What’s happening around the city</h3></div><button onClick={() => setActive('Reports')}>View all reports <ArrowUpRight size={14}/></button></div>
            <section className="overview-grid">
              <div className="reports-card"><div className="card-top"><div><span className="section-eyebrow">LATEST OBSERVATIONS</span><h3>Neighbourhood reports</h3></div><span className="demo-pill">DEMO DATA</span></div>
                {demoReports.map((r) => <div className="report-row" key={r.area}><span className={`severity-dot ${r.level.toLowerCase()}`}/><div><b>{r.issue}</b><small>{r.area} · {r.time}</small></div><span className={`severity-tag ${r.level.toLowerCase()}`}>{r.level}</span></div>)}
                <button className="view-reports" onClick={() => setActive('Reports')}>Browse community reports <ArrowUpRight size={14}/></button>
              </div>
              <div className="why-card"><div className="why-art"><Waves size={28}/><span/><span/></div><span className="section-eyebrow">BUILT FOR THE GROUND REALITY</span><h3>Local signals.<br/>Clearer decisions.</h3><p>Bring resident observations and rainfall forecasts together without confusing model data with verified incidents.</p><div className="why-foot"><span><ShieldCheck size={14}/> Transparent by design</span><span>PAANI / 01</span></div></div>
            </section>
            <div className="map-preview"><div><span className="section-eyebrow">EXPLORE KARACHI</span><h3>See the city, not just the numbers.</h3><p>Browse the map, search neighbourhoods and inspect clearly labelled demo incidents.</p></div><button onClick={() => setActive('Live map')}>Open incident map <ArrowUpRight size={15}/></button></div>
          </>}
          {(active === 'Live map' || active === 'Reports') && <MapPanel initialMode={active === 'Reports' ? 'reports' : 'map'}/>}
          {active === 'Insights' && <section className="insights-page"><div className="insight-banner"><span className="section-eyebrow">READ THE SIGNALS</span><h2>Weather is context.<br/><em>People are the ground truth.</em></h2><p>Forecasts can indicate rainfall potential, while community reports describe what residents are seeing. Paani Alert keeps those sources separate so the picture stays honest.</p><FloodIllustration/></div><div className="insight-cards"><article><CloudRain size={20}/><b>Forecast context</b><p>Rain probability and precipitation from Open-Meteo. Not a street-level flood prediction.</p></article><article><MapPin size={20}/><b>Neighbourhood reports</b><p>Location-tagged observations, clearly marked as community submitted and awaiting verification.</p></article><article><ShieldCheck size={20}/><b>Trust & verification</b><p>Future backend workflow: moderation, duplicate detection, status history and source timestamps.</p></article></div></section>}
          <footer className="paani-footer"><span><Waves size={13}/> PAANI ALERT <i/> MADE FOR KARACHI</span><span>COMMUNITY SIGNALS · OPEN DATA · CLEAR CONTEXT</span></footer>
        </div>
      </main>
    </div>
  )
}

export default App
