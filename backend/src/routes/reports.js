import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import { supabase } from '../integrations/supabase.js'
import { AppError, ok } from '../lib/http.js'
import { parse } from '../lib/validate.js'

const type = z.enum(['waterlogging', 'water_shortage', 'drain_blockage'])
const status = z.enum(['submitted', 'under_review', 'verified', 'resolved'])

const listQuery = z.object({
  type: type.optional(),
  status: status.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
})

const newReport = z.object({
  type,
  area: z.string().trim().min(2).max(90),
  description: z.string().trim().min(5).max(500),
  latitude: z.number().min(24.5, 'must be within Karachi').max(25.7, 'must be within Karachi'),
  longitude: z.number().min(66.5, 'must be within Karachi').max(67.8, 'must be within Karachi'),
  severity: z.enum(['low', 'medium', 'high']),
})

const COLUMNS = 'id,type,area:area_label,description,latitude,longitude,severity,status,source,createdAt:created_at'

const tooMany = () => new AppError(429, 'RATE_LIMITED', 'Too many reports, please try again shortly')

// Per instance only: the database trigger is the shared backstop.
const createLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res, next) => next(tooMany()),
})

function dbError(error) {
  if (error.message === 'rate_limited') return tooMany()
  console.error('Database error', error.code, error.message)
  return new AppError(502, 'DATABASE_UNAVAILABLE', 'Reports are unavailable right now')
}

export const reports = Router()

reports.get('/', async (req, res) => {
  const filters = parse(listQuery, req.query)
  let query = supabase()
    .from('reports')
    .select(COLUMNS)
    .neq('status', 'rejected')
    .order('created_at', { ascending: false })
    .limit(filters.limit)
  if (filters.type) query = query.eq('type', filters.type)
  if (filters.status) query = query.eq('status', filters.status)
  const { data, error } = await query
  if (error) throw dbError(error)
  return ok(res, { reports: data })
})

reports.post('/', createLimit, async (req, res) => {
  const { area, ...input } = parse(newReport, req.body)
  const { data, error } = await supabase()
    .from('reports')
    .insert({ ...input, area_label: area })
    .select(COLUMNS)
    .single()
  if (error) throw dbError(error)
  return ok(res, { report: data }, 201)
})
