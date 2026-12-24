import { useEffect, useState } from 'react'
import { ArrowRight, Activity, CloudRain, Droplets, MapPinned, MessageCircle, Plus, ShieldCheck, Waves } from 'lucide-react'
import { listReports, type ApiReport } from '../lib/api'

type Props = { onNavigate: (view: 'Overview'|'Community'|'Live map'|'Weather'|'Reports'|'Tankers'|'About') => void; onReport: () => void; authenticated: boolean }

export default function CitizenHome({ onNavigate, onReport, authenticated }: Props) {
  const [reports, setReports] = useState<ApiReport[]>([])
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState(false)
  useEffect(() => {
    let active = true
    const load = () => listReports().then(rows => { if (active) { setReports(rows); setLoadError(false) } }).catch(() => { if (active) { setReports([]); setLoadError(true) } }).finally(() => { if (active) setLoaded(true) })
    void load()
    const timer = window.setInterval(load, 60000)
    return () => { active = false; window.clearInterval(timer) }
  }, [])
  const openCount = reports.filter(r => !['resolved','rejected'].includes(r.status)).length
  const urgentCount = reports.filter(r => r.severity === 'high' && !['resolved','rejected'].includes(r.status)).length
  const resolvedCount = reports.filter(r => r.status === 'resolved').length
  return <section className="citizen-home aab-citizen-home">
    <div className="citizen-home-hero aab-spotlight aab-grid-surface" onPointerMove={event => { const rect=event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty('--spot-x',`${event.clientX-rect.left}px`); event.currentTarget.style.setProperty('--spot-y',`${event.clientY-rect.top}px`) }}>
      <div className="citizen-home-copy">
        <span className="civic-eyebrow"><i/> AAB / KARACHI WATER & RAIN NETWORK</span>
        <h1>Know what’s<br/>happening <em>near you.</em></h1>
        <p>Water supply problems, flooded streets and neighbourhood updates — brought together so you can make better decisions and help your community respond.</p>
        <div className="citizen-home-actions"><button onClick={onReport}><Plus size={16}/> Report an issue <ArrowRight size={16}/></button><button className="citizen-home-secondary" onClick={() => onNavigate('Community')}><Activity size={16}/> Explore live reports</button></div>
        <small className="citizen-home-note"><ShieldCheck size={14}/> Community-submitted information. Review status is always visible.</small>
      </div>
      <div className="citizen-home-art" aria-label="Illustration of rain and flowing water in Karachi">
        <div className="home-art-sun"/><div className="home-art-cloud"><i/><i/><i/></div><div className="home-art-city"><span/><span/><span/><span/><span/></div><div className="home-art-rain"><i/><i/><i/><i/><i/><i/></div><div className="home-art-river"><i/><i/><i/></div><div className="home-art-drop"><Droplets size={28}/></div><span className="home-art-label">KARACHI / 24.86° N</span><span className="home-art-stamp">CITY WATER<br/>INTELLIGENCE</span>
      </div>
      <div className="aab-hero-index"><span>01 — 03</span><span>COMMUNITY / SIGNAL / RESPONSE</span></div>
    </div>

    <div className="aab-pulse-panel aab-spotlight" onPointerMove={event => { const rect=event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty('--spot-x',`${event.clientX-rect.left}px`); event.currentTarget.style.setProperty('--spot-y',`${event.clientY-rect.top}px`) }}>
      <div className="aab-pulse-intro"><span className="civic-eyebrow"><i/> LIVE CITY PULSE</span><strong>Karachi, at a glance.</strong><small>{loaded ? loadError ? 'Live report service is temporarily unavailable' : 'Live community submissions · refreshes every minute' : 'Connecting to community reports…'}</small></div>
      <div className="aab-pulse-metric"><span>OPEN REPORTS</span><strong>{loaded ? openCount : '—'}</strong><small>Awaiting or in progress</small></div>
      <div className="aab-pulse-metric urgent"><span>HIGH PRIORITY</span><strong>{loaded ? urgentCount : '—'}</strong><small>Needs closer attention</small></div>
      <div className="aab-pulse-metric resolved"><span>RESOLVED</span><strong>{loaded ? resolvedCount : '—'}</strong><small>Marked resolved</small></div>
    </div>
    {loaded && !loadError && reports.length === 0 && <p className="aab-no-live-data">No live submissions yet. The numbers above will update as residents begin reporting. Sample reports are never counted as real incidents.</p>}
    {loaded && loadError && <p className="aab-no-live-data">We couldn’t reach the live report service. Please try again shortly; these numbers are not a cached or estimated count.</p>}

    <div className="citizen-home-section-head aab-section-head"><div><span className="civic-eyebrow">YOUR CITY, YOUR NEXT STEP</span><h2>What do you need right now?</h2><p>Start with the information or action that helps you most.</p></div><span className="aab-section-side-note">BUILT AROUND RESIDENT NEEDS <ArrowRight size={14}/></span></div>
    <div className="citizen-action-grid aab-action-grid">
      <button className="citizen-action-card aab-spotlight" onPointerMove={event => { const rect=event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty('--spot-x',`${event.clientX-rect.left}px`); event.currentTarget.style.setProperty('--spot-y',`${event.clientY-rect.top}px`) }} onClick={() => onNavigate('Community')}><span className="citizen-action-icon"><MessageCircle size={21}/></span><span className="citizen-action-index">01 / COMMUNITY</span><strong>See what neighbours report</strong><small>Browse photos, updates and discussions from Karachi neighbourhoods.</small><span className="citizen-action-link">Open community feed <ArrowRight size={14}/></span></button>
      <button className="citizen-action-card aab-spotlight" onPointerMove={event => { const rect=event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty('--spot-x',`${event.clientX-rect.left}px`); event.currentTarget.style.setProperty('--spot-y',`${event.clientY-rect.top}px`) }} onClick={() => onNavigate('Live map')}><span className="citizen-action-icon"><MapPinned size={21}/></span><span className="citizen-action-index">02 / CITY MAP</span><strong>Understand the situation</strong><small>Explore reported water and rain problems by neighbourhood and status.</small><span className="citizen-action-link">View city map <ArrowRight size={14}/></span></button>
      <button className="citizen-action-card aab-spotlight" onPointerMove={event => { const rect=event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty('--spot-x',`${event.clientX-rect.left}px`); event.currentTarget.style.setProperty('--spot-y',`${event.clientY-rect.top}px`) }} onClick={() => onNavigate('Weather')}><span className="citizen-action-icon"><CloudRain size={21}/></span><span className="citizen-action-index">03 / WEATHER</span><strong>Check before you head out</strong><small>See current conditions and the upcoming rain outlook, separately from verified reports.</small><span className="citizen-action-link">Check forecast <ArrowRight size={14}/></span></button>
      <button className="citizen-action-card aab-spotlight" onPointerMove={event => { const rect=event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty('--spot-x',`${event.clientX-rect.left}px`); event.currentTarget.style.setProperty('--spot-y',`${event.clientY-rect.top}px`) }} onClick={() => onNavigate('Tankers')}><span className="citizen-action-icon"><Droplets size={21}/></span><span className="citizen-action-index">04 / WATER ACCESS</span><strong>Coordinate water access</strong><small>View neighbourhood tanker requests and organise shared demand.</small><span className="citizen-action-link">Open tanker queue <ArrowRight size={14}/></span></button>
    </div>
    <div className="aab-howto"><div><span className="civic-eyebrow">A BETTER REPORT HELPS EVERYONE</span><h3>Small details make a big difference.</h3></div><div className="aab-howto-step"><b>01</b><span><strong>Pin the right place</strong><small>Use your location or choose the street on the map.</small></span></div><div className="aab-howto-step"><b>02</b><span><strong>Add a clear photo</strong><small>Show the issue without exposing people or private details.</small></span></div><div className="aab-howto-step"><b>03</b><span><strong>Keep the community updated</strong><small>Comment when the situation changes or is resolved.</small></span></div></div>
    <div className="citizen-home-bottom"><div><Waves size={19}/><div><strong>Something wrong on your street?</strong><p>{authenticated ? 'Share the location and details so neighbours and response teams can see it.' : 'Create an account before submitting. Browsing reports and the map stays open.'}</p></div></div><button onClick={onReport}>Create a report <ArrowRight size={15}/></button></div>
  </section>
}
