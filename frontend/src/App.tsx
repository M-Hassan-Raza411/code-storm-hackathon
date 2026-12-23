import { useEffect, useMemo, useState } from 'react'
import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import {
  Activity, ArrowDownRight, ArrowUpRight, Bell, Check, ChevronDown,
  CircleHelp, Command, Compass, FileText, Gauge, Layers3, MapPinned,
  Menu, Plus, Search, Settings2, ShieldCheck, Sparkles, X, Zap,
} from 'lucide-react'

type NavItem = { label: string; icon: typeof Gauge; section: string }

const navItems: NavItem[] = [
  { label: 'Overview', icon: Gauge, section: 'WORKSPACE' },
  { label: 'Reports', icon: FileText, section: 'WORKSPACE' },
  { label: 'Live map', icon: MapPinned, section: 'WORKSPACE' },
  { label: 'Insights', icon: Activity, section: 'WORKSPACE' },
  { label: 'Integrations', icon: Layers3, section: 'SYSTEM' },
  { label: 'Settings', icon: Settings2, section: 'SYSTEM' },
]

const setupItems = [
  { number: '01', title: 'Define the challenge', detail: 'Add the official problem statement and success criteria.', icon: Compass },
  { number: '02', title: 'Connect your data', detail: 'Choose the data sources and services your solution needs.', icon: Layers3 },
  { number: '03', title: 'Shape the experience', detail: 'Enable only the workflows that solve the problem.', icon: Sparkles },
]

function WeatherSnapshot() {
  const [weather, setWeather] = useState<{ temperature: number; humidity: number; wind: number; label: string } | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    const controller = new AbortController()
    fetch('https://api.open-meteo.com/v1/forecast?latitude=24.8607&longitude=67.0011&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=Asia%2FKarachi', { signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error('Weather unavailable'); return response.json() })
      .then((data) => {
        const code = data.current.weather_code as number
        const label = code === 0 ? 'Clear sky' : code < 3 ? 'Partly cloudy' : code < 50 ? 'Cloudy' : code < 70 ? 'Rain nearby' : code < 80 ? 'Snow' : 'Showers'
        setWeather({ temperature: data.current.temperature_2m, humidity: data.current.relative_humidity_2m, wind: data.current.wind_speed_10m, label })
        setStatus('ready')
      })
      .catch((error) => { if (error.name !== 'AbortError') setStatus('error') })
    return () => controller.abort()
  }, [])

  return <aside className="map-weather-card">
    <div className="map-panel-kicker">LIVE CONDITIONS <span className={status === 'ready' ? 'api-live-dot' : 'api-muted-dot'} /></div>
    <div className="weather-place">Karachi, Pakistan</div>
    {status === 'loading' && <p className="weather-state">Fetching current conditions…</p>}
    {status === 'error' && <p className="weather-state">Live weather is temporarily unavailable.</p>}
    {weather && <>
      <div className="weather-temperature">{Math.round(weather.temperature)}°<span>{weather.label}</span></div>
      <div className="weather-details"><span><small>HUMIDITY</small><strong>{weather.humidity}%</strong></span><span><small>WIND</small><strong>{weather.wind} km/h</strong></span></div>
    </>}
    <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="weather-credit">Weather by Open-Meteo ↗</a>
  </aside>
}

function MapWorkspace() {
  return <section className="map-workspace">
    <div className="map-intro"><div><span className="section-kicker">GEOSPATIAL FOUNDATION</span><h2>Explore the map.</h2><p>A real, interactive map layer is ready for challenge-specific locations and datasets.</p></div><span className="map-source"><span /> OPENSTREETMAP</span></div>
    <div className="map-layout">
      <div className="map-frame">
        <MapContainer center={[24.8607, 67.0011]} zoom={11} scrollWheelZoom className="leaflet-map">
          <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <CircleMarker center={[24.8607, 67.0011]} radius={9} pathOptions={{ color: '#c8f169', fillColor: '#c8f169', fillOpacity: 0.9, weight: 3 }}>
            <Popup>Karachi map centre · Demo reference point</Popup>
          </CircleMarker>
        </MapContainer>
        <div className="map-overlay-label"><span /> INTERACTIVE MAP <small>DRAG · ZOOM · EXPLORE</small></div>
      </div>
      <WeatherSnapshot />
    </div>
    <p className="map-disclaimer">Map tiles © OpenStreetMap contributors. The centre marker is illustrative; challenge data will supply real locations when available.</p>
  </section>
}

function App() {
  const [active, setActive] = useState('Overview')
  const [searchOpen, setSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [notice, setNotice] = useState(false)
  const [query, setQuery] = useState('')

  const filteredNav = useMemo(
    () => navItems.filter((item) => item.label.toLowerCase().includes(query.toLowerCase())),
    [query],
  )

  const pageTitle = active === 'Overview' ? 'Your command centre' : active
  const PageIcon = navItems.find((item) => item.label === active)?.icon ?? Gauge

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <a className="brand" href="#" onClick={() => setActive('Overview')}>
          <span className="brand-mark"><Command size={18} strokeWidth={2.2} /></span>
          <span className="brand-copy"><strong>fieldwork<span>.</span></strong><small>CODESTORM WORKSPACE</small></span>
        </a>
        <button className="workspace-switcher">
          <span className="workspace-avatar">C</span>
          <span className="workspace-name"><strong>CodeStorm 2026</strong><small>Personal workspace</small></span>
          <ChevronDown size={15} />
        </button>
        <div className="side-label">YOUR WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navItems.filter((item) => item.section === 'WORKSPACE').map((item) => {
            const Icon = item.icon
            return <button key={item.label} className={`nav-item ${active === item.label ? 'active' : ''}`} onClick={() => { setActive(item.label); setMenuOpen(false) }}><Icon size={17} /><span>{item.label}</span>{item.label === 'Reports' && <span className="nav-count">0</span>}</button>
          })}
        </nav>
        <div className="side-label system-label">CONFIGURATION</div>
        <nav className="main-nav" aria-label="Configuration">
          {navItems.filter((item) => item.section === 'SYSTEM').map((item) => {
            const Icon = item.icon
            return <button key={item.label} className={`nav-item ${active === item.label ? 'active' : ''}`} onClick={() => { setActive(item.label); setMenuOpen(false) }}><Icon size={17} /><span>{item.label}</span></button>
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="readiness-card">
            <div className="readiness-icon"><ShieldCheck size={17} /></div>
            <strong>Built to adapt.</strong>
            <p>Your workspace is ready. The product takes shape when the challenge is announced.</p>
            <div className="readiness-track"><span /></div>
            <small>FOUNDATION READY <b>01 / 03</b></small>
          </div>
          <button className="profile-row" onClick={() => setActive('Settings')}>
            <span className="profile-avatar">HR</span><span><strong>Project lead</strong><small>CodeStorm team</small></span><ChevronDown size={14} />
          </button>
        </div>
      </aside>
      {menuOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs"><button className="mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Open navigation"><Menu size={19} /></button><span>Workspace</span><span className="crumb-slash">/</span><strong>{active}</strong></div>
          <div className="top-actions">
            <button className="search-trigger" onClick={() => setSearchOpen(!searchOpen)}><Search size={15} /><span>Search</span><kbd>⌘ K</kbd></button>
            <button className={`icon-button ${notice ? 'notice-active' : ''}`} aria-label="Notifications" onClick={() => setNotice(!notice)}><Bell size={17} /><i /></button>
            <span className="top-divider" />
            <button className="help-button" onClick={() => setActive('Settings')}><CircleHelp size={16} /><span>Help</span></button>
          </div>
        </header>
        {searchOpen && <div className="search-panel"><Search size={17} /><input autoFocus placeholder="Search workspace..." value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Escape') { setSearchOpen(false); setQuery('') } }} /><button onClick={() => { setSearchOpen(false); setQuery('') }}><X size={16} /></button><div className="search-results">{filteredNav.map((item) => <button key={item.label} onClick={() => { setActive(item.label); setSearchOpen(false); setQuery('') }}><item.icon size={15} />{item.label}<ArrowUpRight size={13} /></button>)}</div></div>}
        {notice && <div className="notice-popover"><strong>You're all caught up.</strong><p>Workspace notifications will appear here.</p></div>}
        <div className="content-wrap">
          <div className="page-heading">
            <div><div className="eyebrow"><span className="eyebrow-dot" /> CODESTORM / 2026</div><h1>{pageTitle}<span className="heading-period">.</span></h1><p className="page-subtitle">{active === 'Overview' ? 'A clear view of what’s ready, what’s next, and what needs your attention.' : `Your ${active.toLowerCase()} workspace. Modules can be tailored to the official challenge.`}</p></div>
            <div className="heading-actions"><span className="live-status"><span /> SYSTEM READY</span><button className="primary-button" onClick={() => setActive('Settings')}><Plus size={16} /> Configure workspace</button></div>
          </div>
          {active === 'Overview' ? (
            <>
              <section className="briefing-banner">
                <div className="banner-orb orb-one" /><div className="banner-orb orb-two" />
                <div className="banner-content"><div className="banner-kicker"><Sparkles size={14} /> THE STARTING POINT</div><h2>The challenge is the brief.<br /><em>Everything else is preparation.</em></h2><p>We’ve set up the foundation. Once the official problem is revealed, this workspace can become the product it needs to be — without rebuilding from scratch.</p><button className="banner-link" onClick={() => setActive('Settings')}>Explore the foundation <ArrowUpRight size={15} /></button></div>
                <div className="banner-stamp"><span>CS</span><small>BUILD<br />WITH<br />PURPOSE</small></div>
              </section>
              <section className="metrics-grid" aria-label="Workspace status">
                <article className="metric-card"><div className="metric-top"><span>CHALLENGE STATUS</span><span className="metric-icon violet"><Compass size={16} /></span></div><div className="metric-value metric-text">Awaiting brief</div><div className="metric-foot"><span className="metric-muted">Official track not announced</span></div></article>
                <article className="metric-card"><div className="metric-top"><span>ACTIVE MODULES</span><span className="metric-icon blue"><Layers3 size={16} /></span></div><div className="metric-value">00</div><div className="metric-foot"><span className="metric-muted">Ready to be configured</span></div></article>
                <article className="metric-card"><div className="metric-top"><span>DATA CONNECTIONS</span><span className="metric-icon green"><Zap size={16} /></span></div><div className="metric-value">00</div><div className="metric-foot"><span className="metric-muted">No external services required yet</span></div></article>
                <article className="metric-card"><div className="metric-top"><span>BUILD READINESS</span><span className="metric-icon amber"><Activity size={16} /></span></div><div className="metric-value">01<span className="metric-denom"> / 03</span></div><div className="metric-foot"><span className="metric-positive"><ArrowUpRight size={13} /> Foundation in place</span></div></article>
              </section>
              <div className="section-heading"><div><span className="section-kicker">YOUR NEXT MOVES</span><h3>Start with the essentials</h3><p>Three decisions turn this foundation into a focused product.</p></div><button className="text-action" onClick={() => setActive('Settings')}>View setup <ArrowUpRight size={14} /></button></div>
              <section className="setup-grid">
                {setupItems.map((item) => { const Icon = item.icon; return <button className="setup-card" key={item.number} onClick={() => setActive(item.number === '02' ? 'Integrations' : 'Settings')}><div className="setup-card-top"><span>{item.number}</span><Icon size={18} /></div><h4>{item.title}</h4><p>{item.detail}</p><div className="setup-card-bottom"><span>OPEN STEP</span><ArrowUpRight size={15} /></div></button> })}
              </section>
              <section className="bottom-grid">
                <article className="activity-panel"><div className="panel-heading"><div><span className="section-kicker">ACTIVITY</span><h3>Recent activity</h3></div><button className="quiet-button">All activity <ArrowUpRight size={13} /></button></div><div className="empty-activity"><span className="empty-icon"><Activity size={18} /></span><div><strong>A clean slate.</strong><p>Project updates, reports, and team actions will show up here.</p></div><span className="empty-time">—</span></div></article>
                <article className="stack-panel"><div className="panel-heading"><div><span className="section-kicker">FOUNDATION</span><h3>Under the hood</h3></div><span className="stack-status"><Check size={12} /> READY</span></div><div className="stack-list"><div><span className="stack-symbol react-symbol">R</span><span><strong>React + TypeScript</strong><small>Frontend foundation</small></span><Check size={15} /></div><div><span className="stack-symbol api-symbol"><Zap size={15} /></span><span><strong>API layer</strong><small>Backend-independent client</small></span><Check size={15} /></div><div><span className="stack-symbol deploy-symbol"><Command size={15} /></span><span><strong>Deployment-ready</strong><small>Vercel configuration</small></span><Check size={15} /></div></div></article>
              </section>
            </>
          ) : active === 'Live map' ? (
            <MapWorkspace />
          ) : (
            <section className="module-placeholder"><div className="module-icon"><PageIcon size={24} /></div><span className="section-kicker">CONFIGURABLE MODULE</span><h2>{active} will take shape here.</h2><p>This area is intentionally unopinionated until the official challenge is announced. We’ll add only the workflows, data, and interactions the problem actually requires.</p><button className="primary-button" onClick={() => setActive('Overview')}>Back to overview <ArrowDownRight size={15} /></button></section>
          )}
          <footer className="app-footer"><span><span className="footer-mark">✳</span> Made for the work that matters.</span><span>CODESTORM 2026 <i /> FOUNDATION V0.1</span></footer>
        </div>
      </main>
    </div>
  )
}

export default App
