import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { supabase, supabaseService } from '../integrations/supabase.js'
import { analyzeReportWithGemini, analyzeReportPhoto } from '../integrations/ai.js'
import { AppError, ok } from '../lib/http.js'
import { parse } from '../lib/validate.js'
import { requireAuth, requireAdmin } from '../lib/auth.js'

const reportTypeEnum = z.enum(['waterlogging', 'water_shortage', 'drain_blockage', 'pipe_leak', 'open_manhole'])
const reportStatusEnum = z.enum(['submitted', 'under_review', 'verified', 'resolved', 'rejected'])
const severityEnum = z.enum(['low', 'medium', 'high'])

const listQuerySchema = z.object({
  type: reportTypeEnum.optional(),
  status: reportStatusEnum.optional(),
  severity: severityEnum.optional(),
  q: z.string().trim().max(120).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
})

const photoPayloadSchema = z
  .object({
    fileName: z.string().trim().min(1).max(120).optional(),
    mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
    base64Data: z.string().min(16).max(12_000_000),
  })
  .optional()

const newReportSchema = z.object({
  type: reportTypeEnum,
  area: z.string().trim().min(2, 'Area label must be at least 2 characters').max(120),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  severity: severityEnum.default('medium'),
  water_depth: z.enum(['ankle','knee','submerged']).optional(),
  photo: photoPayloadSchema,
})

const triageBodySchema = z.object({
  type: reportTypeEnum.optional(),
  area: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(5).max(2000),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  severity: severityEnum.optional(),
})

const REPORT_COLUMNS =
  'id,type,area:area_label,description,latitude,longitude,severity,status,source,ai_category,ai_summary,ai_confidence,urgency_score,water_depth,upvote_count,duplicate_of,created_at:created_at,updated_at,verified_at,resolved_at'

const tooMany = () => new AppError(429, 'RATE_LIMITED', 'Too many reports submitted, please try again shortly')

const createLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, _res, next) => next(tooMany()),
})

function dbError(error) {
  if (error?.message === 'rate_limited') return tooMany()
  console.error('Database error:', error?.code, error?.message)
  return new AppError(502, 'DATABASE_ERROR', 'Unable to complete database operation')
}

function decodePhotoPayload(photo) {
  if (!photo) return null
  const cleaned = photo.base64Data.replace(/^data:image\/(jpeg|jpg|webp|png);base64,/i, '').replace(/\s/g, '')
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned) || cleaned.length % 4 === 1) {
    throw new AppError(400, 'INVALID_PHOTO', 'Photo data is not valid base64')
  }
  const buffer = Buffer.from(cleaned, 'base64')
  if (!buffer.length || buffer.length > 8 * 1024 * 1024) {
    throw new AppError(400, 'INVALID_PHOTO', 'Photo must be between 1 byte and 8 MB')
  }
  const isJpeg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  const isPng = buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  const isWebp = buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP'
  const signatureMatches = photo.mimeType === 'image/jpeg' ? isJpeg : photo.mimeType === 'image/png' ? isPng : isWebp
  if (!signatureMatches) throw new AppError(400, 'INVALID_PHOTO', 'Photo contents do not match the selected image type')
  const extMap = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
  return {
    buffer,
    mimeType: photo.mimeType,
    ext: extMap[photo.mimeType] || 'jpg',
    byteSize: buffer.length,
  }
}

async function attachPhotoToReport(reportId, photo, photoStage = 'before_fix') {
  const decoded = decodePhotoPayload(photo)
  if (!decoded) return null
  const writer = supabaseService() || supabase()
  const objectPath = `${reportId}/${randomUUID()}.${decoded.ext}`

  const { error: uploadErr } = await writer.storage
    .from('report-photos')
    .upload(objectPath, decoded.buffer, {
      contentType: decoded.mimeType,
      upsert: false,
    })

  if (uploadErr) {
    console.error('Storage upload error:', uploadErr.message)
    throw new AppError(502, 'STORAGE_UPLOAD_FAILED', 'Failed to upload report photo')
  }

  const { data: mediaRow, error: mediaErr } = await writer
    .from('report_media')
    .insert({
      report_id: reportId,
      bucket: 'report-photos',
      object_path: objectPath,
      mime_type: decoded.mimeType,
      byte_size: decoded.byteSize,
      photo_stage: photoStage,
    })
    .select('id,report_id,bucket,object_path,mime_type,byte_size,created_at')
    .single()

  if (mediaErr) {
    await writer.storage.from('report-photos').remove([objectPath])
    console.error('report_media insert error:', mediaErr.message)
    throw new AppError(502, 'MEDIA_RECORD_FAILED', 'Failed to record report media')
  }

  // The private bucket grants SELECT to the public client for community evidence;
  // prefer the service client when configured, otherwise sign under the same RLS policy.
  const { data: signed, error: signErr } = await writer.storage
    .from('report-photos')
    .createSignedUrl(objectPath, 60 * 60)
  if (signErr) console.warn('Photo signed URL unavailable:', signErr.message)
  const signedUrl = signed?.signedUrl || null

  return { ...mediaRow, signed_url: signedUrl }
}

export const reports = Router()

const voteSchema = z.object({ voter_key: z.string().min(16).max(100) })
const waterCheckSchema = z.object({ voter_key: z.string().min(16).max(100), condition: z.enum(['still_flooded','receding','clear']) })

function summarizeWaterChecks(rows = []) {
  const summary = { still_flooded: 0, receding: 0, clear: 0, total: rows.length, last_checked_at: null }
  for (const row of rows) { if (row.condition in summary) summary[row.condition] += 1; if (!summary.last_checked_at || row.checked_at > summary.last_checked_at) summary.last_checked_at = row.checked_at }
  return summary
}

const tankerSchema = z.object({ requester_name: z.string().trim().min(2).max(100), phone: z.string().trim().min(7).max(30), neighborhood: z.string().trim().min(2).max(120), latitude: z.coerce.number().min(-90).max(90).nullable().optional(), longitude: z.coerce.number().min(-180).max(180).nullable().optional(), capacity_gallons: z.union([z.literal(1000), z.literal(2000)]), group_order: z.boolean().default(false), group_code: z.string().trim().max(20).optional(), group_size: z.coerce.number().int().min(1).max(20).default(1) })
const proofSchema = z.object({ photo: photoPayloadSchema })

reports.post('/:id/confirm', createLimit, async (req, res, next) => {
  try {
    const id = parse(z.string().uuid(), req.params.id)
    const { voter_key, condition } = parse(waterCheckSchema, req.body)
    const { data: report, error: reportError } = await supabase().from('reports').select('id,type,status').eq('id', id).single()
    if (reportError || !report || report.type !== 'waterlogging' || ['resolved','rejected'].includes(report.status)) throw new AppError(404, 'REPORT_NOT_ACTIVE', 'This waterlogging report is no longer accepting community checks')
    const writer = supabaseService() || supabase()
    const { error } = await writer.from('report_water_checks').upsert({ report_id: id, voter_key, condition, checked_at: new Date().toISOString() }, { onConflict: 'report_id,voter_key' })
    if (error) throw dbError(error)
    const { data: rows, error: readError } = await writer.from('report_water_checks').select('condition,checked_at').eq('report_id', id)
    if (readError) throw dbError(readError)
    return ok(res, { confirmations: summarizeWaterChecks(rows || []), your_condition: condition })
  } catch (err) { next(err) }
})

reports.post('/:id/vote', createLimit, async (req, res, next) => {
  try {
    const id = parse(z.string().uuid(), req.params.id)
    const { voter_key } = parse(voteSchema, req.body)
    const { data: report, error: reportError } = await supabase().from('reports').select('id,status').eq('id', id).single()
    if (reportError || !report || ['resolved','rejected'].includes(report.status)) throw new AppError(404, 'REPORT_NOT_ACTIVE', 'This report is no longer accepting votes')
    const { error } = await supabase().from('report_votes').insert({ report_id: id, voter_key })
    if (error?.code === '23505') throw new AppError(409, 'ALREADY_VOTED', 'You have already supported this report')
    if (error) throw dbError(error)
    const { data } = await supabase().from('reports').select('upvote_count').eq('id', id).single()
    return ok(res, { upvote_count: data?.upvote_count || 0 })
  } catch (err) { next(err) }
})

const commentSchema = z.object({ body: z.string().trim().min(2, 'Comment is too short').max(1000, 'Comment is too long') })

reports.get('/:id/comments', async (req, res, next) => {
  try {
    const id = parse(z.string().uuid('Invalid report ID'), req.params.id)
    const { data: report, error: reportError } = await supabase().from('reports').select('id,status').eq('id', id).neq('status', 'rejected').maybeSingle()
    if (reportError || !report) throw new AppError(404, 'REPORT_NOT_FOUND', 'Report not found')
    const reader = supabaseService() || supabase()
    const { data, error } = await reader.from('report_comments').select('id,report_id,author_name,body,created_at').eq('report_id', id).order('created_at', { ascending: true }).limit(100)
    if (error) throw dbError(error)
    return ok(res, { comments: data || [] })
  } catch (err) { next(err) }
})

reports.post('/:id/comments', requireAuth, createLimit, async (req, res, next) => {
  try {
    const id = parse(z.string().uuid('Invalid report ID'), req.params.id)
    const { body } = parse(commentSchema, req.body)
    const { data: report, error: reportError } = await supabase().from('reports').select('id,status').eq('id', id).neq('status', 'rejected').maybeSingle()
    if (reportError || !report) throw new AppError(404, 'REPORT_NOT_FOUND', 'Report not found')
    if (report.status === 'resolved') throw new AppError(409, 'REPORT_CLOSED', 'This report is resolved and no longer accepts comments')
    const metadata = req.user.user_metadata || {}
    const displayName = String(metadata.full_name || metadata.name || metadata.display_name || '').trim().slice(0, 60)
    const authorName = displayName.length >= 2 ? displayName : 'Karachi resident'
    const writer = supabaseService() || supabase()
    const { data, error } = await writer.from('report_comments').insert({ report_id: id, author_id: req.user.id, author_name: authorName, body }).select('id,report_id,author_name,body,created_at').single()
    if (error) throw dbError(error)
    return ok(res, { comment: data }, 201)
  } catch (err) { next(err) }
})

reports.post('/:id/proof', requireAdmin, createLimit, async (req, res, next) => {
  try {
    const id = parse(z.string().uuid(), req.params.id)
    const { photo } = parse(proofSchema, req.body)
    const { data: report, error } = await supabase().from('reports').select('id,status').eq('id', id).single()
    if (error || !report) throw new AppError(404, 'REPORT_NOT_FOUND', 'Report not found')
    if (report.status !== 'resolved') throw new AppError(409, 'REPORT_NOT_FIXED', 'A report must be marked Fixed before after-photo evidence can be added')
    const media = await attachPhotoToReport(id, photo, 'after_fix')
    return ok(res, { media }, 201)
  } catch (err) { next(err) }
})

reports.get('/tankers', async (_req, res, next) => {
  try {
    const { data, error } = await supabase().from('tanker_requests').select('id,neighborhood,latitude,longitude,capacity_gallons,group_code,group_size,status,queue_position,estimated_arrival,driver_name,truck_number,created_at').not('status','eq','cancelled').order('created_at').limit(100)
    if (error) throw dbError(error)
    return ok(res, { requests: data || [] })
  } catch (err) { next(err) }
})

reports.post('/tankers', createLimit, async (req, res, next) => {
  try {
    const input = parse(tankerSchema, req.body)
    const groupCode = input.group_order ? (input.group_code || `KHI-${Math.random().toString(36).slice(2,7).toUpperCase()}`) : null
    const { data, error } = await supabase().from('tanker_requests').insert({ ...input, group_code: groupCode }).select('id,neighborhood,latitude,longitude,capacity_gallons,group_code,group_size,status,queue_position,estimated_arrival,driver_name,truck_number,created_at').single()
    if (error) throw dbError(error)
    return ok(res, { request: data }, 201)
  } catch (err) { next(err) }
})


reports.get('/', async (req, res, next) => {
  try {
    const filters = parse(listQuerySchema, req.query)
    let query = supabase()
      .from('reports')
      .select(REPORT_COLUMNS)
      .neq('status', 'rejected')
      .order('created_at', { ascending: false })
      .limit(filters.limit)

    if (filters.type) query = query.eq('type', filters.type)
    if (filters.status) query = query.eq('status', filters.status)
    if (filters.severity) query = query.eq('severity', filters.severity)
    if (filters.q) {
      const escaped = filters.q.replace(/[%_,]/g, '')
      if (escaped) {
        query = query.or(`area_label.ilike.%${escaped}%,description.ilike.%${escaped}%`)
      }
    }

    const { data, error } = await query
    if (error) throw dbError(error)

    const reportIds = (data || []).map((r) => r.id)
    const mediaByReport = new Map()
    const historyByReport = new Map()
    const checksByReport = new Map()
    if (reportIds.length > 0) {
      const reader = supabaseService() || supabase()
      const [{ data: historyRows, error: historyError }, { data: checkRows, error: checkError }] = await Promise.all([
        reader.from('report_status_history').select('id,report_id,from_status,to_status,note,created_at').in('report_id', reportIds).order('created_at', { ascending: true }),
        reader.from('report_water_checks').select('report_id,condition,checked_at').in('report_id', reportIds),
      ])
      if (historyError) console.warn('Public report timeline lookup failed:', historyError.message)
      if (checkError) console.warn('Community water check lookup failed:', checkError.message)
      for (const item of historyRows || []) { const rows = historyByReport.get(item.report_id) || []; rows.push(item); historyByReport.set(item.report_id, rows) }
      for (const item of checkRows || []) { const rows = checksByReport.get(item.report_id) || []; rows.push(item); checksByReport.set(item.report_id, rows) }
    }
    if (reportIds.length > 0) {
      const { data: mediaRows } = await supabase()
        .from('report_media')
        .select('id,report_id,bucket,object_path,mime_type,byte_size,created_at')
        .in('report_id', reportIds)

      const signer = supabaseService() || supabase()
      for (const m of mediaRows || []) {
        let signedUrl = null
        if (signer) {
          const { data: signed } = await signer.storage
            .from(m.bucket || 'report-photos')
            .createSignedUrl(m.object_path, 60 * 60)
          signedUrl = signed?.signedUrl || null
        }
        const existing = mediaByReport.get(m.report_id) || []
        existing.push({ ...m, signed_url: signedUrl })
        mediaByReport.set(m.report_id, existing)
      }
    }

    const enriched = (data || []).map((r) => ({
      ...r,
      media: mediaByReport.get(r.id) || [],
      history: historyByReport.get(r.id) || [],
      confirmations: summarizeWaterChecks(checksByReport.get(r.id) || []),
    }))

    return ok(res, { reports: enriched })
  } catch (err) {
    return next(err)
  }
})

reports.get('/:id', async (req, res, next) => {
  try {
    const id = parse(z.string().uuid('Invalid report ID'), req.params.id)
    const { data, error } = await supabase()
      .from('reports')
      .select(REPORT_COLUMNS)
      .eq('id', id)
      .neq('status', 'rejected')
      .single()

    if (error || !data) {
      throw new AppError(404, 'REPORT_NOT_FOUND', 'Report not found')
    }

    const { data: mediaRows } = await supabase()
      .from('report_media')
      .select('id,report_id,bucket,object_path,mime_type,byte_size,created_at')
      .eq('report_id', id)

    const { data: historyRows } = await supabase()
      .from('report_status_history')
      .select('id,report_id,from_status,to_status,note,created_at')
      .eq('report_id', id)
      .order('created_at', { ascending: true })
    const { data: checkRows } = await (supabaseService() || supabase())
      .from('report_water_checks').select('condition,checked_at').eq('report_id', id)

    const signer = supabaseService() || supabase()
    const media = []
    for (const m of mediaRows || []) {
      let signedUrl = null
      if (signer) {
        const { data: signed } = await signer.storage
          .from(m.bucket || 'report-photos')
          .createSignedUrl(m.object_path, 60 * 60)
        signedUrl = signed?.signedUrl || null
      }
      media.push({ ...m, signed_url: signedUrl })
    }

    return ok(res, {
      report: {
        ...data,
        media,
        history: historyRows || [],
        confirmations: summarizeWaterChecks(checkRows || []),
      },
    })
  } catch (err) {
    return next(err)
  }
})

reports.post('/triage', requireAuth, createLimit, async (req, res, next) => {
  try {
    const input = parse(triageBodySchema, req.body)
    const triage = await analyzeReportWithGemini(input)
    return ok(res, { triage })
  } catch (err) {
    return next(err)
  }
})

reports.post('/', requireAuth, createLimit, async (req, res, next) => {
  try {
    const { area, photo, ...input } = parse(newReportSchema, req.body)
    const decodedPhoto = decodePhotoPayload(photo)
    let vision = null
    if (decodedPhoto) { try { vision = await analyzeReportPhoto(decodedPhoto, input.description) } catch (err) { console.warn('Photo analysis unavailable:', err?.message) } }

    let aiFields = {
      ai_category: null,
      ai_summary: null,
      ai_confidence: null,
      urgency_score: null,
    }

    try {
      const triage = await analyzeReportWithGemini({
        type: input.type,
        area,
        description: input.description,
        latitude: input.latitude,
        longitude: input.longitude,
        severity: input.severity,
      })
      aiFields = {
        ai_category: vision?.suggested_type || triage.suggested_type,
        ai_summary: vision?.summary || triage.summary,
        ai_confidence: triage.confidence,
        urgency_score: vision?.urgency_score || (triage.suggested_severity === 'high' ? 8 : triage.suggested_severity === 'medium' ? 5 : 2),
      }
    } catch (aiErr) {
      console.warn('AI triage skipped during report creation:', aiErr?.code || aiErr?.message)
    }

    let duplicateOf = null
    const { data: nearby } = await supabase().from('reports').select('id,latitude,longitude,created_at').gte('created_at', new Date(Date.now()-24*60*60*1000).toISOString()).limit(300)
    if (nearby?.length) { const lat = input.latitude, lng = input.longitude; const found = nearby.find(row => { const dx=(row.latitude-lat)*111320, dy=(row.longitude-lng)*111320*Math.cos(lat*Math.PI/180); return Math.sqrt(dx*dx+dy*dy)<120 }); if (found) duplicateOf = found.id }

    const { data, error } = await supabase()
      .from('reports')
      .insert({
        ...input,
        area_label: area,
        ...aiFields,
        ...(vision?.spam ? { ai_flag: 'spam' } : vision?.relevant === false ? { ai_flag: 'irrelevant' } : vision?.duplicate_hint || duplicateOf ? { ai_flag: 'possible_duplicate' } : {}),
        ...(vision?.suggested_type && vision.confidence >= 0.75 ? { type: vision.suggested_type } : {}),
        duplicate_of: duplicateOf,
      })
      .select(REPORT_COLUMNS)
      .single()

    if (error) throw dbError(error)

    let mediaItem = null
    let photoUploadError = false
    if (decodedPhoto) {
      try {
        mediaItem = await attachPhotoToReport(data.id, photo)
      } catch (photoErr) {
        photoUploadError = true
        console.warn('Report saved without its photo:', photoErr?.code || photoErr?.message)
      }
    }

    return ok(
      res,
      {
        report: { ...data, media: mediaItem ? [mediaItem] : [] },
        photoUploadError,
      },
      201,
    )
  } catch (err) {
    return next(err)
  }
})
