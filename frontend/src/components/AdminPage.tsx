import { useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { Check, Droplets, LogOut, RefreshCw, ShieldCheck, ImagePlus, Moon, Sun } from 'lucide-react'
import AuthScreen from './AuthScreen'
import { apiRequest, setApiAccessToken, uploadFixProof, type ApiReport } from '../lib/api'
import { supabaseClient } from '../lib/supabase'

const severityRank: Record<ApiReport['severity'], number> = { high: 0, medium: 1, low: 2 }
const issueLabels: Record<ApiReport['type'], string> = {
  waterlogging: 'Flooded street', water_shortage: 'Water shortage', drain_blockage: 'Drainage blockage', pipe_leak: 'Pipe leak', open_manhole: 'Open manhole',
}

export default function AdminPage() {
  const [session, setSession] = useState<Session | null>(null)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => localStorage.getItem('paani-theme') === 'dark' ? 'dark' : 'light')
  const [authLoading, setAuthLoading] = useState(true)
  const [adminState, setAdminState] = useState<'checking' | 'allowed' | 'denied' | 'signed-out' | 'config-error'>('checking')
  const [reports, setReports] = useState<ApiReport[]>([])
  const [tankerRequests, setTankerRequests] = useState<any[]>([])
  const [tankerSaving, setTankerSaving] = useState<string|null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [savingId, setSavingId] = useState<string | null>(null)

  useEffect(() => {
    localStorage.setItem('paani-theme', theme)
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    if (!supabaseClient) { setAdminState('config-error'); setAuthLoading(false); return }
    supabaseClient.auth.getSession().then(({ data }) => { setSession(data.session); setAuthLoading(false) })
    const { data: { subscription } } = supabaseClient.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession); setAuthLoading(false)
    })
    return () => subscription.unsubscribe()
  }, [])

  async function loadReports() {
    setLoading(true); setError('')
    try {
      const data = await apiRequest<{ reports: ApiReport[] }>('/api/admin/reports')
      setReports(data.reports || [])
      const tankers = await apiRequest<{requests:any[]}>('/api/admin/reports/tankers'); setTankerRequests(tankers.requests || [])
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not load reports.') }
    finally { setLoading(false) }
  }

  useEffect(() => {
    if (authLoading) return
    if (!session) { setApiAccessToken(null); setAdminState('signed-out'); return }
    setApiAccessToken(session.access_token)
    let active = true
    setAdminState('checking')
    apiRequest<{ user: { id: string; email: string } }>('/api/admin/me')
      .then(() => { if (active) { setAdminState('allowed'); void loadReports() } })
      .catch(() => { if (active) setAdminState('denied') })
    return () => { active = false }
  }, [session, authLoading])

  useEffect(() => {
    if (adminState !== 'allowed') return
    const timer = window.setInterval(() => void loadReports(), 30000)
    return () => window.clearInterval(timer)
  }, [adminState])

  const rankedReports = useMemo(() => reports
    .filter(report => (filter === 'all' || report.status === filter) && (!query.trim() || `${report.area} ${report.description} ${report.type}`.toLowerCase().includes(query.trim().toLowerCase())))
    .sort((a, b) => severityRank[a.severity] - severityRank[b.severity] || ((b.urgency_score || 0) + (b.upvote_count || 0) * 0.5) - ((a.urgency_score || 0) + (a.upvote_count || 0) * 0.5) || new Date(a.created_at).getTime() - new Date(b.created_at).getTime()), [reports, filter, query])

  async function updateReport(report: ApiReport, changes: { status?: ApiReport['status']; severity?: ApiReport['severity']; moderation_note?: string }) {
    setSavingId(report.id); setError('')
    try {
      const result = await apiRequest<{ report: ApiReport }>(`/api/admin/reports/${report.id}`, { method: 'PATCH', body: JSON.stringify(changes) })
      setReports(current => current.map(item => item.id === report.id ? result.report : item))
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not update this report.') }
    finally { setSavingId(null) }
  }

  async function updateTanker(id:string, changes:Record<string,unknown>) { setTankerSaving(id); try { const result=await apiRequest<{request:any}>(`/api/admin/reports/tankers/${id}`,{method:'PATCH',body:JSON.stringify(changes)});setTankerRequests(rows=>rows.map(row=>row.id===id?result.request:row)) } catch(err) { setError(err instanceof Error?err.message:'Could not update tanker request') } finally { setTankerSaving(null) } }

  async function addFixProof(report: ApiReport, file?: File) {
    if (!file) return
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 8*1024*1024) { setError('Choose a JPG, PNG or WebP photo under 8 MB.'); return }
    const base64Data = await new Promise<string>((resolve,reject)=>{ const reader=new FileReader(); reader.onload=()=>resolve(String(reader.result||'').split(',')[1]||''); reader.onerror=()=>reject(new Error('Could not read photo')); reader.readAsDataURL(file) })
    try { await uploadFixProof(report.id,{fileName:file.name,mimeType:file.type as 'image/jpeg'|'image/png'|'image/webp',base64Data}); setError(''); await loadReports() } catch(err) { setError(err instanceof Error?err.message:'Could not upload proof of fix') }
  }

  async function signOut() {
    if (supabaseClient) await supabaseClient.auth.signOut()
    setApiAccessToken(null); setReports([]); setAdminState('signed-out')
  }

  if (authLoading || adminState === 'checking') return <main className="admin-gate"><div className="admin-gate-mark"><Droplets size={22}/></div><p>Checking access...</p></main>
  if (adminState === 'config-error') return <main className="admin-gate"><h1>Authentication setup required</h1><p>Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to the frontend Vercel project, then redeploy.</p><a href="/">Back to AAB</a></main>
  if (adminState === 'signed-out') return <AuthScreen purpose="admin" onBack={() => window.location.assign('/')}/>
  if (adminState === 'denied') return <main className="admin-gate"><div className="admin-gate-mark"><ShieldCheck size={22}/></div><h1>Admin access not granted</h1><p>Your account is signed in, but its email is not on the server-side ADMIN_EMAILS allowlist.</p><button onClick={() => void signOut()}>Sign out</button><a href="/">Back to AAB</a></main>

  const counts = {
    high: reports.filter(r => r.severity === 'high' && !['resolved', 'rejected'].includes(r.status)).length,
    open: reports.filter(r => !['resolved', 'rejected'].includes(r.status)).length,
    verified: reports.filter(r => r.status === 'verified').length,
  }

  return <main className="admin-page">
    <header className="admin-header"><a href="/" className="admin-brand"><span><Droplets size={20}/></span><b>aab<span>.</span></b></a><div className="admin-header-right"><span className="admin-account">{session?.user.email}</span><button className="civic-theme-toggle" onClick={() => setTheme(value => value === 'light' ? 'dark' : 'light')} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>{theme === 'light' ? <Moon size={16}/> : <Sun size={16}/>}</button><button onClick={() => void signOut()}><LogOut size={15}/> Sign out</button></div></header>
    <section className="admin-content">
      <div className="admin-heading"><div><p className="admin-eyebrow">KARACHI · OPERATIONS</p><h1>Report review</h1><p>Review incoming water reports. Highest severity appears first.</p></div><button className="admin-refresh" onClick={() => void loadReports()} disabled={loading}><RefreshCw size={15} className={loading ? 'spin' : ''}/> Refresh</button></div>
      <div className="admin-metrics"><article><span>Open reports</span><strong>{counts.open}</strong></article><article><span>High severity</span><strong className="metric-high">{counts.high}</strong></article><article><span>Verified</span><strong>{counts.verified}</strong></article></div>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <section className="admin-list-panel admin-tanker-panel"><div className="admin-list-heading"><div><h2>Tanker dispatch</h2><p>{tankerRequests.length} requests · update assignment and arrival details</p></div></div>{tankerRequests.length===0?<p className="admin-empty">No tanker requests yet.</p>:tankerRequests.map(item=><article className="admin-tanker-row" key={item.id}><div><b>{item.neighborhood}</b><small>{item.capacity_gallons} gallons · queue #{item.queue_position||'—'}{item.group_code?` · group ${item.group_code}`:''}</small></div><label>Status<select value={item.status} disabled={tankerSaving===item.id} onChange={e=>void updateTanker(item.id,{status:e.target.value})}>{['queued','assigned','en_route','arrived','completed','cancelled'].map(s=><option key={s}>{s}</option>)}</select></label><label>Driver<input defaultValue={item.driver_name||''} placeholder="Driver name" onBlur={e=>{if(e.target.value!== (item.driver_name||''))void updateTanker(item.id,{driver_name:e.target.value||null})}}/></label><label>Truck no.<input defaultValue={item.truck_number||''} placeholder="Truck number" onBlur={e=>{if(e.target.value!== (item.truck_number||''))void updateTanker(item.id,{truck_number:e.target.value||null})}}/></label><label>ETA<input type="datetime-local" defaultValue={item.estimated_arrival?new Date(item.estimated_arrival).toISOString().slice(0,16):''} onBlur={e=>{if(e.target.value)void updateTanker(item.id,{estimated_arrival:new Date(e.target.value).toISOString()})}}/></label>{tankerSaving===item.id&&<small>Saving…</small>}</article>)}</section>
      <section className="admin-list-panel">
        <div className="admin-list-heading"><div><h2>Community reports</h2><p>{rankedReports.length} shown · High / medium / low</p></div><div className="admin-list-tools"><input aria-label="Search reports" placeholder="Search area or issue..." value={query} onChange={e => setQuery(e.target.value)}/><select value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filter reports by status"><option value="all">All statuses</option><option value="submitted">New</option><option value="under_review">Under review</option><option value="verified">Verified</option><option value="resolved">Resolved</option><option value="rejected">Rejected</option></select></div></div>
        {loading && reports.length === 0 ? <p className="admin-empty">Loading reports...</p> : rankedReports.length === 0 ? <div className="admin-empty"><Droplets size={24}/><b>No reports to review</b><span>New community submissions will appear here.</span></div> : <div className="admin-report-list">{rankedReports.map(report => <article className="admin-report" key={report.id}>
          <div className="admin-report-main"><div className="admin-report-top"><span className={`admin-severity ${report.severity}`}>{report.severity}</span><span className="admin-report-type">{issueLabels[report.type]}</span><span className="admin-report-date">{new Date(report.created_at).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' })}</span></div><h3>{report.area}</h3><p>{report.description}</p><div className="admin-report-meta"><span>{report.latitude.toFixed(4)}, {report.longitude.toFixed(4)}</span><span>{report.source}</span><span>{report.status.replace('_', ' ')}</span><span>{report.upvote_count || 0} community votes</span></div>
            {report.ai_flag && <p className='admin-ai-flag'>Review flag · {report.ai_flag.replace('_',' ')}</p>}{report.duplicate_of && <p className='admin-ai-flag'>Possible duplicate of {report.duplicate_of.slice(0,8)}</p>}{report.urgency_score && <p className='admin-urgency-score'>AI urgency · {report.urgency_score}/10</p>}{report.ai_summary && <div className="admin-ai-note"><span>AI TRIAGE · ADVISORY</span><p>{report.ai_summary}</p><small>{report.ai_category ? `Suggested: ${issueLabels[report.ai_category as ApiReport['type']] || report.ai_category}` : 'No category suggestion'}{typeof report.ai_confidence === 'number' ? ` · ${Math.round(report.ai_confidence * 100)}% confidence` : ''}. Human review required.</small></div>}
            {report.media?.map(photo => photo.signed_url ? <a className="admin-evidence" key={photo.id} href={photo.signed_url} target="_blank" rel="noreferrer"><img src={photo.signed_url} alt="Community-submitted evidence"/><span>Open submitted photo</span></a> : null)}
            <label className="admin-note-field">Internal review note<textarea key={`${report.id}-${report.moderation_note || ''}`} defaultValue={report.moderation_note || ''} placeholder="Add a verification note or field update..." maxLength={1000} onBlur={e => { const value = e.currentTarget.value.trim(); if (value !== (report.moderation_note || '')) void updateReport(report, { moderation_note: value }) }}/></label>
            {report.status === 'resolved' && <label className='admin-proof-upload'><ImagePlus size={14}/> Add after-fix photo<input type='file' accept='image/jpeg,image/png,image/webp' onChange={e=>{void addFixProof(report,e.target.files?.[0]);e.currentTarget.value=''}}/></label>}
            {report.history?.length ? <details className="admin-history"><summary>Status history · {report.history.length}</summary>{report.history.map(item => <p key={item.id}><b>{item.to_status.replace('_', ' ')}</b><span>{new Date(item.created_at).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' })}</span>{item.note && <small>{item.note}</small>}</p>)}</details> : null}
          </div>
          <div className="admin-report-controls"><label>Severity<select value={report.severity} disabled={savingId === report.id} onChange={e => void updateReport(report, { severity: e.target.value as ApiReport['severity'] })}><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></label><label>Status<select value={report.status} disabled={savingId === report.id} onChange={e => void updateReport(report, { status: e.target.value as ApiReport['status'] })}><option value="submitted">New</option><option value="under_review">Under review</option><option value="verified">Verified</option><option value="resolved">Resolved</option><option value="rejected">Rejected</option></select></label>{savingId === report.id && <small>Saving...</small>}{report.status === 'submitted' && <button className="admin-quick-action" disabled={savingId === report.id} onClick={() => void updateReport(report, { status: 'under_review' })}>Start review</button>}{report.status === 'under_review' && <button className="admin-quick-action" disabled={savingId === report.id} onClick={() => void updateReport(report, { status: 'verified' })}>Verify report</button>}
          </div>
        </article>)}</div>}
      </section>
      <p className="admin-note"><Check size={14}/> Status changes are recorded in the report history. AI suggestions never verify a report automatically.</p>
    </section>
  </main>
}
