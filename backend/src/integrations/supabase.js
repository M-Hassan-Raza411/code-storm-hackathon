import { createClient } from '@supabase/supabase-js'
import { AppError } from '../lib/http.js'

let client

// Privileged client: bypasses Row Level Security, so check ownership in every route.
export function supabase() {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
    throw new AppError(503, 'SERVICE_UNAVAILABLE', 'Database is not configured')
  }
  client ??= createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  return client
}
