const USER_AGENT = import.meta.env.VITE_DISCOGS_USER_AGENT as string
const BASE_URL = 'https://api.discogs.com'

async function discogsGet(path: string) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'User-Agent': USER_AGENT },
  })
  if (!res.ok) throw new Error(`Discogs error: ${res.status}`)
  return res.json()
}

export async function searchByBarcode(barcode: string) {
  const data = await discogsGet(`/database/search?barcode=${barcode}&type=release`)
  return data.results?.[0] ?? null
}

export async function searchByQuery(query: string) {
  const data = await discogsGet(`/database/search?q=${encodeURIComponent(query)}&type=release`)
  return data.results ?? []
}
