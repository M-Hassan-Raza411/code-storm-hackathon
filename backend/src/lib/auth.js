import { supabase } from '../integrations/supabase.js'
import { AppError } from './http.js'

export async function requireAuth(req, res, next) {
  const token = req.get('authorization')?.match(/^Bearer (.+)$/i)?.[1]
  if (!token) throw new AppError(401, 'UNAUTHORIZED', 'Sign in required')
  const { data, error } = await supabase().auth.getUser(token)
  if (error || !data.user) throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired session')
  req.user = data.user
  next()
}
