import { useEffect, useState } from 'react'
import { ArrowUpRight, Droplets, MapPin, Plus, ShieldCheck } from 'lucide-react'
import { listReports, type ApiReport } from '../lib/api'

type View = 'Overview' | 'Live map' | 'Reports' | 'Insights'
type Props = { onNavigate: (view: View) => void; onReport: () => void }

export default function OverviewDashboard({ onNavigate, onReport }: Props) {
  const [reports, setReports] = useState<ApiReport[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    listReports(controller.signal).then(setReports).catch(err => {
      if (!(err instanceof Error && err.name === 'AbortError')) setError('Reports are temporarily unavailable.')
    }).finally(() => setLoading(false))
    return () => controller.abort()
  }, [])
  const open = reports.filter(r => !['resolved', 'rejected'].includes(r.status))
  const high = open.filter(r => r.severity === 'high').length
  const verified = reports.filter(r => r.status === 'verified').length
  const recent = [...reports].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 4)
  return <div className="overview-clean">
    <section className="overview-waterline"><div><span className="overview-kicker"><Droplets size={14}/> WATER REPORTS · KARACHI</span><h2>Know what’s happening<br/><em>in your neighbourhood.</em></h2><p>Community reports and rainfall context in one place. Every report stays unverified until reviewed.</p><div className="overview-actions"><button className="overview-primary" onClick={() => onNavigate('Live map')}>Open live map <ArrowUpRight size={16}/></button><button className="overview-secondary" onClick={onReport}><Plus size={16}/> Report an issue</button></div></div><div className="overview-water-mark"><span/><span/><span/></div></section>
    <section className="overview-counts"><article><span>Open reports</span><strong>{loading ? '—' : open.length}</strong></article><article><span>High severity</span><strong className="count-high">{loading ? '—' : high}</strong></article><article><span>Verified</span><strong>{loading ? '—' : verified}</strong></article></section>
    <section className="overview-recent"><div className="overview-section-head"><div><h3>Recent reports</h3><p>Latest community submissions</p></div><button onClick={() => onNavigate('Reports')}>All reports <ArrowUpRight size={14}/></button></div>
      {error ? <p className="overview-empty">{error}</p> : loading ? <p className="overview-empty">Loading reports…</p> : recent.length === 0 ? <div className="overview-empty"><Droplets size={22}/><b>No community reports yet</b><span>When someone reports a water issue, it will appear here.</span></div> : <div className="overview-report-list">{recent.map(report => <article key={report.id}><span className={`overview-severity ${report.severity}`}/><div><b>{report.area}</b><p>{report.type.replaceAll('_', ' ')} · {report.description}</p></div><small>{new Date(report.created_at).toLocaleDateString('en-PK', { day: 'numeric', month: 'short' })}</small></article>)}</div>}
    </section>
    <div className="overview-foot"><span><MapPin size={14}/> Karachi, Pakistan</span><span><ShieldCheck size={14}/> Community reports are not official alerts</span></div>
  </div>
}
