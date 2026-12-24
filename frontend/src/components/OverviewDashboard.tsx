import { ArrowUpRight, CloudRain, Droplets, MapPin, Plus, ShieldCheck, Waves, Wind, Compass } from 'lucide-react'

type View = 'Overview' | 'Live map' | 'Reports' | 'Insights'
type Props = { onNavigate: (view: View) => void; onReport: () => void }

function KarachiIllustration() {
  return <svg className="karachi-illustration" viewBox="0 0 620 380" role="img" aria-labelledby="karachi-art-title">
    <title id="karachi-art-title">Karachi-inspired skyline beneath a rain cloud, with a water level signal</title>
    <defs><linearGradient id="hero-sky" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#d9e9dc"/><stop offset="1" stopColor="#a9c7b9"/></linearGradient><linearGradient id="hero-water" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#8dbdb2"/><stop offset="1" stopColor="#477e78"/></linearGradient><linearGradient id="hero-glass" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f6f5e9"/><stop offset="1" stopColor="#b9d1c3"/></linearGradient></defs>
    <circle cx="458" cy="95" r="76" fill="#eff4df" opacity=".7"/><path d="M0 250 55 207l53 27 64-65 54 52 61-82 64 51 52-37 63 49 57-31 97 70v130H0Z" fill="#769b8b" opacity=".23"/>
    <g stroke="#52796c" strokeWidth="2" fill="url(#hero-glass)"><path d="M36 255V146h67v109M116 255V96h78v159M207 255V171h58v84M278 255V123h88v132M380 255V163h64v92M457 255V110h77v145M548 255v-73h48v73"/><path d="M151 96 155 72h9l4 24" fill="none"/><path d="M475 110 495 78l20 32" fill="none"/></g>
    <g fill="#6c9585" opacity=".65"><path d="M49 165h13v16H49zm28 0h13v16H77zm-28 31h13v16H49zm28 0h13v16H77zM132 118h15v18h-15zm31 0h15v18h-15zm-31 35h15v18h-15zm31 0h15v18h-15zm133-8h16v18h-16zm34 0h16v18h-16zm-34 35h16v18h-16zm34 0h16v18h-16zm155-44h14v18h-14zm29 0h14v18h-14zm-29 34h14v18h-14zm29 0h14v18h-14z"/></g>
    <g transform="translate(380 42)"><path d="M-57 37c-18 0-29-12-29-27 0-14 11-25 26-26 8-22 42-25 55-5 19-5 37 9 37 28 0 17-14 30-32 30Z" fill="#f7f8ef" stroke="#8fb2a1" strokeWidth="2"/><path d="m-47 53-8 18m37-18-8 18m38-18-8 18" stroke="#5d9690" strokeWidth="4" strokeLinecap="round"/></g>
    <path d="M0 259q52-17 105 0t105 0 105 0 105 0 105 0 95 0v121H0Z" fill="url(#hero-water)" opacity=".82"/><path d="M0 290q52-14 105 0t105 0 105 0 105 0 105 0 95 0M0 330q52-14 105 0t105 0 105 0 105 0 105 0 95 0" fill="none" stroke="#dcefe3" strokeWidth="3" opacity=".7"/>
    <g transform="translate(486 280)"><circle r="34" fill="#f7f8ed" stroke="#719b89" strokeWidth="3"/><path d="M0-19v19l14 9" fill="none" stroke="#315f54" strokeWidth="4" strokeLinecap="round"/><circle r="4" fill="#315f54"/></g>
    <g transform="translate(110 292)"><circle r="23" fill="#f7f8ed" stroke="#a6c8b7" strokeWidth="2"/><path d="M0-11v22M-11 0H11" stroke="#477f71" strokeWidth="3" strokeLinecap="round"/></g>
  </svg>
}

function RainSignalGraphic() {
  return <svg viewBox="0 0 440 126" role="img" aria-label="Decorative rainfall and water-level trend illustration" className="rain-signal-graphic"><defs><linearGradient id="signal-fill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#8fb9a7" stopOpacity=".32"/><stop offset="1" stopColor="#8fb9a7" stopOpacity="0"/></linearGradient></defs><path d="M0 88C38 78 47 96 83 76S133 51 166 68s52 5 82-15 54 3 82-12 68-7 110-29v114H0Z" fill="url(#signal-fill)"/><path d="M0 88C38 78 47 96 83 76S133 51 166 68s52 5 82-15 54 3 82-12 68-7 110-29" fill="none" stroke="#4e8977" strokeWidth="3" strokeLinecap="round"/><path d="M0 108h440" stroke="#dbe5dc" strokeWidth="1" strokeDasharray="4 6"/><circle cx="330" cy="41" r="5" fill="#fff" stroke="#4e8977" strokeWidth="3"/></svg>
}

const sampleSignals = [
  { area: 'Gulshan-e-Iqbal', issue: 'Waterlogging', level: 'High', age: 'Illustrative example', tone: 'high' },
  { area: 'North Nazimabad', issue: 'Drain blockage', level: 'Medium', age: 'Illustrative example', tone: 'medium' },
  { area: 'DHA Phase 2', issue: 'Water supply', level: 'Low', age: 'Illustrative example', tone: 'low' },
]

export default function OverviewDashboard({ onNavigate, onReport }: Props) {
  return <div className="overview-dashboard">
    <section className="hero-card hero-card-v2">
      <div className="hero-copy"><div className="hero-label"><span/> A MORE INFORMED KARACHI</div><h2>See the signal.<br/><em>Understand the city.</em></h2><p>Neighbourhood observations, rainfall context and location intelligence — brought together to help Karachi make better-informed decisions.</p><div className="hero-actions"><button className="hero-primary" onClick={() => onNavigate('Live map')}>Explore the live map <ArrowUpRight size={16}/></button><button className="hero-secondary" onClick={onReport}><Plus size={15}/> Share an observation</button></div><div className="hero-trust"><ShieldCheck size={14}/> Community observations are labelled separately from official alerts.</div></div>
      <KarachiIllustration/><div className="hero-index">PAANI <i/> 01</div><div className="hero-coordinate">24°51' N&nbsp; 67°00' E</div>
    </section>

    <section className="stats-row stats-row-v2" aria-label="Platform status">
      <article><span className="stat-icon aqua"><Droplets size={17}/></span><div><small>COMMUNITY SIGNALS</small><strong>03</strong><em>Illustrative demo only</em></div><span className="stat-corner">01</span></article>
      <article><span className="stat-icon amber"><CloudRain size={17}/></span><div><small>WEATHER CONTEXT</small><strong>Live feed</strong><em>Open-Meteo · Karachi</em></div><span className="stat-corner"><ArrowUpRight size={13}/></span></article>
      <article><span className="stat-icon mint"><MapPin size={17}/></span><div><small>MAP COVERAGE</small><strong>Citywide</strong><em>OpenStreetMap base</em></div><span className="stat-corner"><Compass size={13}/></span></article>
      <article><span className="stat-icon lilac"><ShieldCheck size={17}/></span><div><small>TRUST STATUS</small><strong>Transparent</strong><em>Demo data clearly marked</em></div><span className="stat-corner"><ShieldCheck size={13}/></span></article>
    </section>

    <div className="section-head section-head-v2"><div><span className="section-eyebrow">CITY PULSE / SAMPLE VIEW</span><h3>Signals worth paying attention to</h3><p>Illustrative locations show how community observations will appear once connected to the backend.</p></div><button onClick={() => onNavigate('Reports')}>Explore reports <ArrowUpRight size={14}/></button></div>
    <section className="overview-grid overview-grid-v2">
      <div className="reports-card reports-card-v2"><div className="card-top"><div><span className="section-eyebrow">NEIGHBOURHOOD WATCH</span><h3>Recent observations</h3></div><span className="demo-pill">SAMPLE DATA</span></div>
        <div className="signal-list">{sampleSignals.map((signal, index) => <button className="signal-row" key={signal.area} onClick={() => onNavigate('Live map')}><span className={`severity-dot ${signal.tone}`}/><span className="signal-index">0{index + 1}</span><span className="signal-main"><b>{signal.issue}</b><small>{signal.area}</small><em>{signal.age}</em></span><span className={`severity-tag ${signal.tone}`}>{signal.level}</span><ArrowUpRight className="signal-arrow" size={14}/></button>)}</div>
        <button className="view-reports" onClick={() => onNavigate('Reports')}>View all community reports <ArrowUpRight size={14}/></button>
      </div>
      <div className="rain-context-card"><div className="rain-card-top"><span className="section-eyebrow">WEATHER INTELLIGENCE</span><span className="weather-live"><i/> LIVE SOURCE</span></div><div className="rain-card-title"><div><h3>Rainfall, in context.</h3><p>Forecast signals are not flood confirmations.</p></div><span className="rain-card-icon"><CloudRain size={20}/></span></div><RainSignalGraphic/><div className="rain-card-foot"><span><Wind size={14}/> Forecast data</span><button onClick={() => onNavigate('Live map')}>Open live conditions <ArrowUpRight size={13}/></button></div></div>
    </section>

    <section className="district-section"><div className="section-head section-head-v2"><div><span className="section-eyebrow">EXPLORE THE REGION</span><h3>Start with a neighbourhood</h3></div><button onClick={() => onNavigate('Live map')}>Open full map <ArrowUpRight size={14}/></button></div><div className="district-grid">{[{name:'Gulshan-e-Iqbal',code:'EAST / KARACHI',detail:'Explore local signals',n:'01'},{name:'North Nazimabad',code:'CENTRAL / KARACHI',detail:'Explore local signals',n:'02'},{name:'DHA Phase 2',code:'SOUTH / KARACHI',detail:'Explore local signals',n:'03'}].map(area => <button className="district-card" key={area.name} onClick={() => onNavigate('Live map')}><span className="district-code">{area.code}</span><b>{area.name}</b><span className="district-bottom"><small>{area.detail}</small><span>{area.n} <ArrowUpRight size={13}/></span></span><span className="district-orbit"/></button>)}</div></section>

    <section className="how-it-works"><div className="how-intro"><span className="section-eyebrow">A BETTER WAY TO SEE THE PROBLEM</span><h3>Local knowledge.<br/><em>Clearer decisions.</em></h3><p>One shared picture of what people report and what the weather models suggest — without mixing the two.</p><button onClick={() => onNavigate('Insights')}>How Paani Alert works <ArrowUpRight size={14}/></button></div><div className="how-step"><span>01</span><div className="how-step-icon"><MapPin size={19}/></div><b>Observe</b><p>Residents share what is happening and where.</p></div><div className="how-step"><span>02</span><div className="how-step-icon"><Waves size={19}/></div><b>Add context</b><p>Map and weather data help explain the situation.</p></div><div className="how-step"><span>03</span><div className="how-step-icon"><ShieldCheck size={19}/></div><b>Verify</b><p>Reports remain unverified until reviewed.</p></div></section>

    <div className="overview-bottom-cta"><div><span className="section-eyebrow">YOUR NEIGHBOURHOOD MATTERS</span><h3>Notice something? Make it visible.</h3><p>A precise location and a clear description help build a more useful picture.</p></div><button onClick={onReport}><Plus size={16}/> Submit an observation <ArrowUpRight size={14}/></button><div className="cta-watermark"><Droplets size={88}/></div></div>
  </div>
}
