import { createClient } from '@supabase/supabase-js'
import { AppError } from '../lib/http.js'

let publicClient
let serviceClient

export function supabase() {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) throw new AppError(503, 'SERVICE_UNAVAILABLE', 'Database is not configured')
  publicClient ??= createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  return publicClient
}

export function supabaseService() {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_SERVICE_ROLE_KEY } = process.env
  const key = SUPABASE_SECRET_KEY || SUPABASE_SERVICE_ROLE_KEY
  if (!SUPABASE_URL || !key) return null
  serviceClient ??= createClient(SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  return serviceClient
}
