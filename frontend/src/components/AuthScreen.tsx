import { useState, type FormEvent } from 'react'
import { ArrowLeft, Droplets, LockKeyhole, Mail } from 'lucide-react'
import { supabaseClient } from '../lib/supabase'

const ALLOWED_DOMAINS = new Set(['gmail.com', 'outlook.com', 'hotmail.com', 'live.com', 'msn.com'])
function allowedEmail(value: string) {
  const email = value.trim().toLowerCase()
  const parts = email.split('@')
  return parts.length === 2 && parts[0].length > 0 && ALLOWED_DOMAINS.has(parts[1])
}

export default function AuthScreen({ onBack, onAuthenticated, initialMode = 'login', purpose = 'citizen' }: { onBack: () => void; onAuthenticated?: () => void; initialMode?: 'login' | 'signup'; purpose?: 'citizen' | 'admin' }) {
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault(); setError(''); setMessage('')
    if (!supabaseClient) { setError('Authentication is not configured. Check the frontend Supabase environment variables in Vercel.'); return }
    if (!allowedEmail(email)) { setError('Use a Gmail address or a Microsoft email address (Outlook, Hotmail, Live or MSN).'); return }
    if (mode !== 'reset' && password.length < 8) { setError('Password must be at least 8 characters.'); return }
    setBusy(true)
    try {
      if (mode === 'signup') {
        const { error: authError } = await supabaseClient.auth.signUp({ email: email.trim().toLowerCase(), password, options: { emailRedirectTo: `${window.location.origin}${purpose === 'admin' ? '/admin' : '/'}` } })
        if (authError) throw authError
        setMessage('Check your inbox to confirm your email, then sign in to submit reports.')
      } else if (mode === 'reset') {
        const { error: authError } = await supabaseClient.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${window.location.origin}${purpose === 'admin' ? '/admin' : '/'}` })
        if (authError) throw authError
        setMessage('If an account exists for that address, a password reset email is on its way.')
      } else {
        const { error: authError } = await supabaseClient.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
        if (authError) throw authError
        onAuthenticated?.()
      }
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not complete authentication. Please try again.') }
    finally { setBusy(false) }
  }

  const title = mode === 'login' ? 'Sign in' : mode === 'signup' ? 'Create an account' : 'Reset password'
  return <main className="auth-page">
    <button className="auth-back" onClick={onBack}><ArrowLeft size={16}/> Back to Paani Alert</button>
    <section className="auth-card">
      <div className="auth-brand"><span><Droplets size={21}/></span><b>paani<span>.</span>alert</b></div>
      <p className="auth-eyebrow">{purpose === 'admin' ? 'OPERATIONS ACCESS' : 'CITIZEN ACCOUNT'}</p>
      <h1>{title}</h1>
      <p className="auth-intro">{purpose === 'admin' ? 'Sign in to review and manage community water reports.' : 'Create an account or sign in before submitting a neighbourhood report.'}</p>
      <form onSubmit={submit} className="auth-form">
        <label>Email address<div><Mail size={16}/><input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@gmail.com" required/></div></label>
        {mode !== 'reset' && <label>Password<div><LockKeyhole size={16}/><input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" minLength={8} required/></div></label>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        {message && <p className="auth-message" role="status">{message}</p>}
        <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Please waitâ¦' : mode === 'login' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Send reset link'}</button>
      </form>
      <div className="auth-links">
        {mode === 'login' && <button onClick={() => { setMode('reset'); setError(''); setMessage('') }}>Forgot password?</button>}
        {mode === 'reset' && <button onClick={() => { setMode('login'); setError(''); setMessage('') }}>Back to sign in</button>}
      </div>
      {mode !== 'reset' && <p className="auth-switch">{mode === 'login' ? (purpose === 'admin' ? 'New to the console?' : 'New to Paani Alert?') : 'Already have an account?'} <button onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); setMessage('') }}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p>}
      <p className="auth-footnote">{purpose === 'admin' ? 'Gmail and Microsoft email domains only. Email confirmation is required. Admin access is granted separately to approved accounts.' : 'Gmail and Microsoft email domains only. Email confirmation is required. Your account lets you submit and follow community reports. Administration access is granted separately to approved accounts.'}</p>
    </section>
  </main>
}
