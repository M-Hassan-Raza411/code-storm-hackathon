import { supabase } from '../integrations/supabase.js'
import { AppError } from './http.js'

const ALLOWED_EMAIL_DOMAINS = new Set(['gmail.com', 'outlook.com', 'hotmail.com', 'live.com', 'msn.com'])

function allowedAccount(user) {
  const email = String(user?.email || '').trim().toLowerCase()
  const parts = email.split('@')
  if (parts.length !== 2 || !parts[0] || !ALLOWED_EMAIL_DOMAINS.has(parts[1])) return false
  return Boolean(user.email_confirmed_at)
}

async function authenticate(req) {
  const token = req.get('authorization')?.match(/^Bearer (.+)$/i)?.[1]
  if (!token) throw new AppError(401, 'UNAUTHORIZED', 'Sign in required')
  const { data, error } = await supabase().auth.getUser(token)
  if (error || !data?.user) throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired session')
  if (!allowedAccount(data.user)) throw new AppError(403, 'EMAIL_DOMAIN_NOT_ALLOWED', 'Use a confirmed Gmail or Microsoft email address')
  return data.user
}

export async function requireAuth(req, _res, next) {
  try { req.user = await authenticate(req); next() }
  catch (error) { next(error) }
}

export async function requireAdmin(req, _res, next) {
  try {
    const user = await authenticate(req)
    const admins = String(process.env.ADMIN_EMAILS || '').split(',').map(value => value.trim().toLowerCase()).filter(Boolean)
    if (!admins.length) throw new AppError(503, 'ADMIN_NOT_CONFIGURED', 'Admin access has not been configured on the server')
    if (!admins.includes(String(user.email || '').trim().toLowerCase())) throw new AppError(403, 'ADMIN_REQUIRED', 'This account is not authorised for admin access')
    req.user = user
    next()
  } catch (error) { next(error) }
}
