import { createClient } from '@supabase/supabase-js'
import { AppError } from '../lib/http.js'

let client

// Uses the publishable key, so Row Level Security always applies.
export function supabase() {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    throw new AppError(503, 'SERVICE_UNAVAILABLE', 'Database is not configured')
  }
  client ??= createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  return client
}
