import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Clock3, Droplets, Filter, MapPin, RefreshCw, Search, CloudRain, Waves } from 'lucide-react'
import { listReports, type ApiReport } from '../lib/api'
import { DEMO_REPORTS } from '../lib/demoReports'

type Props = { onNavigate: (view: 'Home' | 'Live map' | 'Weather' | 'Reports' | 'Tankers' | 'About') => void }
type FeedFilter = 'All problems' | 'Water supply' | 'Rain & drainage'

const waterTypes = new Set<ApiReport['type']>(['pipe_leak', 'water_shortage'])
const rainTypes = new Set<ApiReport['type']>(['waterlogging', 'drain_blockage', 'open_manhole'])
const issueName: Record<ApiReport['type'], string> = {
  pipe_leak: 'Pipe leak', water_shortage: 'Water shortage', waterlogging: 'Flooded street',
  drain_blockage: 'Drainage blockage', open_manhole: 'Open manhole',
}
const statusName: Record<ApiReport['status'], string> = {
  submitted: 'Awaiting review', under_review: 'Under review', verified: 'Verified', resolved: 'Resolved', rejected: 'Closed',
}
const timeAgo = (value: string) => {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000))
  if (!Number.isFinite(mins)) return 'Recently'
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  if (mins < 1440) return `${Math.floor(mins / 60)}h ago`
  return `${Math.floor(mins / 1440)}d ago`
}

export default function HomeFeed({ onNavigate }: Props) {
  const [reports, setReports] = useState<ApiReport[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<FeedFilter>('All problems')
  const [area, setArea] = useState('All Karachi')
  const [query, setQuery] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [usingDemo, setUsingDemo] = useState(false)

  async function refresh() {
    setRefreshing(true)
    try { const rows = await listReports(); setUsingDemo(rows.length === 0); setReports(rows.length ? rows : DEMO_REPORTS); setError('') }
    catch (err) { setUsingDemo(true); setReports(DEMO_REPORTS); setError(err instanceof Error ? err.message : 'Could not load reports.') }
    finally { setLoading(false); setRefreshing(false) }
  }

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => void refresh(), 45000)
    return () => window.clearInterval(timer)
  }, [])

  const areas = useMemo(() => Array.from(new Set(reports.map(r => r.area.trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b)), [reports])
  const visible = useMemo(() => reports.filter(report => {
    const categoryMatch = filter === 'All problems' || (filter === 'Water supply' ? waterTypes.has(report.type) : rainTypes.has(report.type))
    const areaMatch = area === 'All Karachi' || report.area === area
    const searchMatch = !query.trim() || `${report.area} ${report.description} ${issueName[report.type]}`.toLowerCase().includes(query.toLowerCase())
    return categoryMatch && areaMatch && searchMatch && report.status !== 'rejected'
  }).sort((a, b) => {
    const rank = { high: 0, medium: 1, low: 2 }
    return rank[a.severity] - rank[b.severity] || new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  }), [reports, filter, area, query])

  const grouped = useMemo(() => {
    const groups = new Map<string, ApiReport[]>()
    visible.forEach(report => groups.set(report.area, [...(groups.get(report.area) || []), report]))
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [visible])

  const openCount = reports.filter(r => !['resolved', 'rejected'].includes(r.status)).length
  const waterCount = reports.filter(r => waterTypes.has(r.type) && r.status !== 'rejected').length
  const rainCount = reports.filter(r => rainTypes.has(r.type) && r.status !== 'rejected').length

  return <section className="home-feed">
    <div className="feed-welcome">
      <div><span className="civic-eyebrow"><i/> KARACHI · COMMUNITY WATCH</span><h1>Your city.<br/><em>Your neighbourhood.</em></h1><p>Water and rain problems reported by people across Karachi. Explore what is happening near you.</p>
        <div className="feed-hero-actions"><button onClick={() => onNavigate('Reports')}><span><MapPin size={16}/></span> Report a problem <ArrowRight size={15}/></button><button className="feed-map-link" onClick={() => onNavigate('Live map')}>Explore live map <ArrowRight size={15}/></button><button className="feed-weather-link" onClick={() => onNavigate('Weather')}><CloudRain size={15}/> Check Karachi weather</button></div>
      </div>
      <div className="feed-water-art" aria-hidden="true"><div className="feed-art-sun"/><div className="feed-art-cloud"/><div className="feed-art-buildings"><i/><i/><i/><i/></div><div className="feed-art-water"><span/><span/><span/></div><div className="feed-art-drop"><Droplets size={34}/></div><small>WATER · WEATHER · PEOPLE</small></div>
    </div>

    <div className="feed-stats">
      <article><span>Reports across Karachi</span><b>{loading ? '—' : reports.length}</b><small>Community submissions</small></article>
      <article><span>Still open</span><b>{loading ? '—' : openCount}</b><small>Awaiting resolution</small></article>
      <article><span>Water supply</span><b>{loading ? '—' : waterCount}</b><small>Leaks and shortages</small></article>
      <article><span>Rain & drainage</span><b>{loading ? '—' : rainCount}</b><small>Flooding and blockages</small></article>
    </div>

    {usingDemo && <div className="demo-data-banner"><span>DEMO DATA</span> These are sample scenarios for the prototype, not live or verified incidents.</div>}

    <div className="feed-section-heading"><div><span className="civic-eyebrow">THE CITY FEED</span><h2>Problems by neighbourhood.</h2><p>Reports are grouped by the area residents selected when submitting them.</p></div><button className="feed-refresh" onClick={() => void refresh()} disabled={refreshing}><RefreshCw size={15} className={refreshing ? 'spin' : ''}/> Refresh</button></div>

    <div className="feed-controls">
      <div className="feed-tabs" role="group" aria-label="Filter report type">
        {(['All problems', 'Water supply', 'Rain & drainage'] as FeedFilter[]).map(item => <button key={item} className={filter === item ? 'selected' : ''} onClick={() => setFilter(item)}>{item === 'Water supply' ? <Droplets size={15}/> : item === 'Rain & drainage' ? <CloudRain size={15}/> : <Waves size={15}/>} {item}</button>)}
      </div>
      <div className="feed-search"><Search size={15}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search area or problem"/></div>
      <label className="feed-area-filter"><Filter size={14}/><select value={area} onChange={e => setArea(e.target.value)}><option>All Karachi</option>{areas.map(item => <option key={item}>{item}</option>)}</select></label>
    </div>

    {error && <div className="feed-error">{error} <button onClick={() => void refresh()}>Try again</button></div>}
    {loading ? <div className="feed-empty"><RefreshCw className="spin"/><b>Loading neighbourhood reports</b><span>Connecting to the city feed…</span></div> :
      grouped.length === 0 ? <div className="feed-empty"><Waves size={30}/><b>{reports.length === 0 ? 'No reports have been submitted yet.' : 'No matching reports.'}</b><span>{reports.length === 0 ? 'When residents report water or rain problems, they will appear here under their Karachi area.' : 'Try a different category, area or search term.'}</span>{reports.length === 0 && <button onClick={() => onNavigate('Reports')}>Be the first to report <ArrowRight size={15}/></button>}</div> :
      <div className="feed-area-groups">{grouped.map(([areaName, rows]) => <section className="feed-area-group" key={areaName}>
        <header><div><MapPin size={16}/><h3>{areaName}</h3><span>{rows.length} {rows.length === 1 ? 'report' : 'reports'}</span></div><button onClick={() => { setArea(areaName); onNavigate('Live map') }}>View on map <ArrowRight size={14}/></button></header>
        <div className="feed-report-grid">{rows.map(report => <article className="feed-report-card" key={report.id}>
          {report.media?.find(m => m.signed_url)?.signed_url && <img className="feed-report-image" src={report.media.find(m => m.signed_url)?.signed_url || ''} alt="Resident submitted evidence"/>}
          <div className="feed-card-top"><span className={`feed-severity severity-${report.severity}`}>{report.severity} priority</span>{report.source === 'demo' && <span className="feed-demo-tag">SAMPLE</span>}<span className="feed-report-time"><Clock3 size={12}/> {timeAgo(report.created_at)}</span></div>
          <h4>{issueName[report.type]}</h4><p>{report.description}</p>
          <div className="feed-card-bottom"><span className={`feed-status status-${report.status}`}>{statusName[report.status]}</span><span>{report.upvote_count || 0} nearby voices</span></div>
        </article>)}</div>
      </section>)}</div>
    }
  </section>
}
