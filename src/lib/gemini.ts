import type { EventData } from "./db"

const MODEL = "gemini-2.5-flash"
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`

const PROMPT = `Analyze this flyer/poster image and extract event information. Return ONLY a JSON object with these fields:

{
  "event_name": "name of the event or null",
  "date": "date as written on the flyer or null",
  "venue": "venue/location name and address or null",
  "description": "1-2 sentence description or null",
  "confidence": "high" or "medium" or "low"
}

Rules:
- Extract only what is clearly visible on the flyer
- Do not invent or guess values — use null if not present
- For venue, include street address if visible
- Confidence: high = most fields clearly readable, medium = some ambiguity, low = hard to read
- Return ONLY the JSON object, no markdown fences or extra text`

type Extraction = {
  event_name: string | null
  date: string | null
  venue: string | null
  description: string | null
  confidence: "high" | "medium" | "low"
}

export function getApiKey(): string | null {
  return import.meta.env.VITE_GEMINI_API_KEY || null
}

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ""
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

export async function extractFromImage(
  imageData: ArrayBuffer,
  mimeType: string
): Promise<Omit<EventData, "location">> {
  const apiKey = getApiKey()
  if (!apiKey) throw new Error("Gemini API key not set — add VITE_GEMINI_API_KEY to .env")

  const res = await fetch(`${API_URL}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{
        parts: [
          { inlineData: { mimeType, data: toBase64(imageData) } },
          { text: PROMPT },
        ],
      }],
      generationConfig: { temperature: 0.1, maxOutputTokens: 500 },
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Gemini ${res.status}: ${err}`)
  }

  const data = await res.json()

  // Gemini 2.5 may return thinking + text parts — grab the last text part
  const parts = data.candidates?.[0]?.content?.parts ?? []
  const text = [...parts]
    .reverse()
    .find((p: { text?: string }) => p.text)
    ?.text?.trim() ?? ""

  // Extract JSON object from response (handles markdown fences, surrounding text)
  const match = text.match(/\{[\s\S]*\}/)
  if (!match) throw new Error("No JSON found in Gemini response")

  const parsed: Extraction = JSON.parse(match[0])

  return {
    event_name: parsed.event_name ?? null,
    date: parsed.date ?? null,
    venue: parsed.venue ?? null,
    description: parsed.description ?? null,
    confidence: parsed.confidence ?? "low",
  }
}
