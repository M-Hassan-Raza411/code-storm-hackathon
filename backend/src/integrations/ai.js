import { AppError } from '../lib/http.js'
import { parse } from '../lib/validate.js'

const unavailable = () => new AppError(502, 'AI_UNAVAILABLE', 'AI service is unavailable, please try again')

// Returns model output validated against a zod schema. Describe the JSON shape in the prompt.
export async function generateStructuredResult(prompt, schema) {
  const { GEMINI_API_KEY, GEMINI_MODEL } = process.env
  if (!GEMINI_API_KEY || !GEMINI_MODEL) {
    throw new AppError(503, 'SERVICE_UNAVAILABLE', 'AI is not configured')
  }
  let output
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
        signal: AbortSignal.timeout(15000),
      },
    )
    if (!res.ok) throw new Error(`Gemini responded ${res.status}`)
    const json = await res.json()
    output = JSON.parse(json.candidates[0].content.parts[0].text)
  } catch (err) {
    console.error(err.message)
    throw unavailable()
  }
  try {
    return parse(schema, output)
  } catch {
    throw unavailable()
  }
}
