const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
const DEFAULT_LOCALITY = "Ithaca, NY"

// Nominatim requires max 1 request per second
let lastRequestTime = 0

async function throttle() {
  const now = Date.now()
  const elapsed = now - lastRequestTime
  if (elapsed < 1100) {
    await new Promise((r) => setTimeout(r, 1100 - elapsed))
  }
  lastRequestTime = Date.now()
}

export async function geocodeVenue(
  venue: string,
  locality: string = DEFAULT_LOCALITY
): Promise<{ lat: number; lng: number } | null> {
  if (!venue) return null

  await throttle()

  const query = `${venue}, ${locality}`
  const params = new URLSearchParams({
    q: query,
    format: "json",
    limit: "1",
  })

  try {
    const response = await fetch(`${NOMINATIM_URL}?${params}`, {
      headers: {
        "User-Agent": "OURS-Bulletin-Board/0.1 (community project)",
      },
    })

    if (!response.ok) return null

    const results = await response.json()
    if (results.length === 0) return null

    return {
      lat: parseFloat(results[0].lat),
      lng: parseFloat(results[0].lon),
    }
  } catch {
    return null
  }
}
