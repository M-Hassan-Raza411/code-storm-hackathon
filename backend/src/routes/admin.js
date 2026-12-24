import { Router } from 'express'
import { z } from 'zod'
import { supabaseService } from '../integrations/supabase.js'
import { AppError, ok } from '../lib/http.js'
import { requireAdmin } from '../lib/auth.js'
import { parse } from '../lib/validate.js'

const statusSchema = z.enum(['submitted', 'under_review', 'verified', 'resolved', 'rejected'])
const severitySchema = z.enum(['low', 'medium', 'high'])
const updateSchema = z.object({ status: statusSchema.optional(), severity: severitySchema.optional(), moderation_note: z.string().trim().max(1000).optional() }).refine(value => Object.keys(value).length > 0, 'At least one field is required')
const columns = 'id,type,area:area_label,description,latitude,longitude,severity,status,source,ai_category,ai_summary,ai_confidence,ai_flag,urgency_score,water_depth,upvote_count,duplicate_of,moderation_note,created_at,updated_at,verified_at,resolved_at'

function adminDb() {
  const client = supabaseService()
  if (!client) throw new AppError(503, 'ADMIN_DATABASE_NOT_CONFIGURED', 'Set SUPABASE_SECRET_KEY on the backend Vercel project to enable moderation')
  return client
}

export const admin = Router()
admin.use(requireAdmin)


admin.get('/tankers', async (_req, res, next) => {
  try {
    const { data, error } = await adminDb().from('tanker_requests').select('*').order('created_at').limit(200)
    if (error) throw new AppError(502, 'TANKER_QUEUE_FAILED', 'Could not load tanker requests')
    return ok(res, { requests: data || [] })
  } catch (err) { next(err) }
})

admin.patch('/tankers/:id', async (req, res, next) => {
  try {
    const id = parse(z.string().uuid(), req.params.id)
    const input = parse(z.object({ status: z.enum(['queued','assigned','en_route','arrived','completed','cancelled']).optional(), estimated_arrival: z.string().datetime().nullable().optional(), driver_name: z.string().trim().max(100).nullable().optional(), truck_number: z.string().trim().max(40).nullable().optional(), queue_position: z.number().int().positive().nullable().optional() }).refine(v => Object.keys(v).length > 0), req.body)
    const { data, error } = await adminDb().from('tanker_requests').update({ ...input, updated_at: new Date().toISOString() }).eq('id', id).select('*').single()
    if (error || !data) throw new AppError(404, 'TANKER_NOT_FOUND', 'Tanker request not found')
    return ok(res, { request: data })
  } catch (err) { next(err) }
})

admin.get('/reports/tankers', async (_req, res, next) => {
  try {
    const { data, error } = await adminDb().from('tanker_requests').select('*').order('created_at').limit(200)
    if (error) throw new AppError(502, 'TANKER_QUEUE_FAILED', 'Could not load tanker requests')
    return ok(res, { requests: data || [] })
  } catch (err) { next(err) }
})

admin.patch('/reports/tankers/:id', async (req, res, next) => {
  try {
    const id = parse(z.string().uuid(), req.params.id)
    const input = parse(z.object({ status: z.enum(['queued','assigned','en_route','arrived','completed','cancelled']).optional(), estimated_arrival: z.string().datetime().nullable().optional(), driver_name: z.string().trim().max(100).nullable().optional(), truck_number: z.string().trim().max(40).nullable().optional(), queue_position: z.number().int().positive().nullable().optional() }).refine(v => Object.keys(v).length > 0), req.body)
    const { data, error } = await adminDb().from('tanker_requests').update({ ...input, updated_at: new Date().toISOString() }).eq('id', id).select('*').single()
    if (error || !data) throw new AppError(404, 'TANKER_NOT_FOUND', 'Tanker request not found')
    return ok(res, { request: data })
  } catch (err) { next(err) }
})

admin.get('/me', (req, res) => ok(res, { user: { id: req.user.id, email: req.user.email } }))

admin.get('/reports', async (_req, res, next) => {
  try {
    const db = adminDb()
    const { data, error } = await db.from('reports').select(columns).order('created_at', { ascending: false }).limit(100)
    if (error) throw new AppError(502, 'ADMIN_REPORTS_FAILED', 'Could not load reports for moderation')
    const ids = (data || []).map(row => row.id)
    const mediaByReport = new Map()
    const historyByReport = new Map()
    if (ids.length) {
      const [{ data: mediaRows, error: mediaError }, { data: historyRows, error: historyError }] = await Promise.all([
        db.from('report_media').select('id,report_id,bucket,object_path,mime_type,byte_size,photo_stage').in('report_id', ids),
        db.from('report_status_history').select('id,report_id,from_status,to_status,note,created_at,changed_by').in('report_id', ids).order('created_at', { ascending: false }),
      ])
      if (mediaError) console.warn('Admin media lookup failed:', mediaError.message)
      if (historyError) console.warn('Admin history lookup failed:', historyError.message)
      for (const media of mediaRows || []) {
        const { data: signed } = await db.storage.from(media.bucket || 'report-photos').createSignedUrl(media.object_path, 60 * 60)
        const rows = mediaByReport.get(media.report_id) || []
        rows.push({ id: media.id, mime_type: media.mime_type, byte_size: media.byte_size, signed_url: signed?.signedUrl || null })
        mediaByReport.set(media.report_id, rows)
      }
      for (const item of historyRows || []) {
        const rows = historyByReport.get(item.report_id) || []
        rows.push(item)
        historyByReport.set(item.report_id, rows)
      }
    }
    return ok(res, { reports: (data || []).map(row => ({ ...row, media: mediaByReport.get(row.id) || [], history: historyByReport.get(row.id) || [] })) })
  } catch (error) { next(error) }
})

admin.patch('/reports/:id', async (req, res, next) => {
  try {
    const id = parse(z.string().uuid('Invalid report ID'), req.params.id)
    const changes = parse(updateSchema, req.body)
    const db = adminDb()
    const { data: current, error: readError } = await db.from('reports').select('id,status,severity').eq('id', id).single()
    if (readError || !current) throw new AppError(404, 'REPORT_NOT_FOUND', 'Report not found')
    const update = { ...changes, updated_at: new Date().toISOString() }
    if (changes.status === 'verified') update.verified_at = new Date().toISOString()
    if (changes.status === 'resolved') update.resolved_at = new Date().toISOString()
    const { data, error } = await db.from('reports').update(update).eq('id', id).select(columns).single()
    if (error) throw new AppError(502, 'REPORT_UPDATE_FAILED', 'Could not update this report')
    if (changes.status && changes.status !== current.status) {
      const { error: historyError } = await db.from('report_status_history').insert({
        report_id: id, from_status: current.status, to_status: changes.status,
        changed_by: req.user.id, note: changes.moderation_note || 'Updated by an authorised administrator',
      })
      if (historyError) console.warn('Admin status history insert failed:', historyError.message)
    }
    return ok(res, { report: { ...data, media: [] } })
  } catch (error) { next(error) }
})
