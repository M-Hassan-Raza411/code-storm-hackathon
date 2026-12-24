import { z } from 'zod'
import { AppError } from '../lib/http.js'
import { parse } from '../lib/validate.js'

const triageSchema = z.object({
  suggested_type: z.enum(['waterlogging', 'water_shortage', 'drain_blockage', 'pipe_leak', 'open_manhole']),
  suggested_severity: z.enum(['low', 'medium', 'high']),
  confidence: z.number().min(0).max(1),
  summary: z.string().min(4).max(280),
  actionable_advice: z.string().min(4).max(320),
})

const unavailable = () =>
  new AppError(502, 'AI_UNAVAILABLE', 'AI triage service is unavailable, please try again')

function fallbackTriage({ type, severity, description }) {
  const lower = (description || '').toLowerCase()
  const inferredType =
    type ||
    (lower.includes('manhole') ? 'open_manhole' : lower.includes('leak') || lower.includes('pipe') ? 'pipe_leak' : lower.includes('drain') || lower.includes('gutter') || lower.includes('sewer') || lower.includes('choke')
      ? 'drain_blockage'
      : lower.includes('shortage') || lower.includes('supply') || lower.includes('pipeline') || lower.includes('dry')
        ? 'water_shortage'
        : 'waterlogging')

  const inferredSeverity =
    severity ||
    (lower.includes('flood') || lower.includes('knee') || lower.includes('waist') || lower.includes('urgent')
      ? 'high'
      : lower.includes('moderate') || lower.includes('slow')
        ? 'medium'
        : 'low')

  return {
    suggested_type: inferredType,
    suggested_severity: inferredSeverity,
    confidence: 0.65,
    summary: `Community ${inferredType.replace('_', ' ')} report logged with ${inferredSeverity} severity.`,
    actionable_advice: 'Avoid standing water near live electrical lines and verify nearby drainage clearance.',
  }
}

// Returns model output validated against a zod schema.
export async function generateStructuredResult(prompt, schema, fallbackData = null) {
  const { GEMINI_API_KEY, GEMINI_MODEL } = process.env
  if (!GEMINI_API_KEY) {
    if (fallbackData) return parse(schema, fallbackData)
    throw new AppError(503, 'SERVICE_UNAVAILABLE', 'AI is not configured')
  }

  const model = GEMINI_MODEL || 'gemini-2.5-flash'
  let output
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': GEMINI_API_KEY,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
        signal: AbortSignal.timeout(15000),
      },
    )
    if (!res.ok) throw new Error(`Gemini responded ${res.status}`)
    const json = await res.json()
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text
    if (!rawText) throw new Error('Empty Gemini response')
    output = JSON.parse(rawText)
  } catch (err) {
    console.error('Gemini error:', err?.message || err)
    if (fallbackData) return parse(schema, fallbackData)
    throw unavailable()
  }

  try {
    return parse(schema, output)
  } catch {
    if (fallbackData) return parse(schema, fallbackData)
    throw unavailable()
  }
}

export async function analyzeReportWithGemini(payload) {
  const prompt = [
    'You are PaaniAlert AI triage for urban water and drainage incidents.',
    'Analyze the report and return strict JSON matching:',
    '{"suggested_type":"waterlogging|water_shortage|drain_blockage|pipe_leak|open_manhole","suggested_severity":"low|medium|high","confidence":0.0..1.0,"summary":"concise 1-sentence summary","actionable_advice":"short practical guidance"}',
    `Input report: ${JSON.stringify(payload)}`,
  ].join('\n')

  return generateStructuredResult(prompt, triageSchema, fallbackTriage(payload))
}


const visionSchema = z.object({
  suggested_type: z.enum(['waterlogging','water_shortage','drain_blockage','pipe_leak','open_manhole']),
  urgency_score: z.number().int().min(1).max(10),
  suggested_severity: z.enum(['low','medium','high']),
  confidence: z.number().min(0).max(1),
  summary: z.string().min(4).max(280),
  relevant: z.boolean(),
  spam: z.boolean(),
  duplicate_hint: z.boolean(),
})

export async function analyzeReportPhoto(photo, description = '') {
  const { GEMINI_API_KEY, GEMINI_MODEL } = process.env
  if (!GEMINI_API_KEY) return null
  const model = GEMINI_MODEL || 'gemini-2.5-flash'
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
    body: JSON.stringify({ contents: [{ parts: [
      { text: `Assess this Karachi civic water/drainage report image. User description: ${description}. Return JSON only: suggested_type (waterlogging|water_shortage|drain_blockage|pipe_leak|open_manhole), urgency_score integer 1-10, suggested_severity low|medium|high, confidence 0-1, summary one sentence, relevant boolean, spam boolean, duplicate_hint boolean. Do not infer exact location from the image. If image is unrelated or unclear, relevant=false.` },
      { inline_data: { mime_type: photo.mimeType, data: photo.buffer.toString('base64') } },
    ] }], generationConfig: { responseMimeType: 'application/json' } }), signal: AbortSignal.timeout(18000),
  })
  if (!response.ok) throw new AppError(502, 'AI_VISION_FAILED', 'Photo triage is temporarily unavailable')
  const body = await response.json(); const raw = body?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!raw) throw new AppError(502, 'AI_VISION_FAILED', 'Photo triage returned no result')
  return parse(visionSchema, JSON.parse(raw))
}
