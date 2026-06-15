const API_BASE = import.meta.env.VITE_API_BASE || '/api'

export async function fetchVideos(params = {}) {
  const qs = new URLSearchParams()
  if (params.platform) qs.set('platform', params.platform)
  if (params.tag) qs.set('tag', params.tag)
  if (params.search) qs.set('search', params.search)
  if (params.page) qs.set('page', params.page)
  if (params.limit) qs.set('limit', params.limit)
  
  const res = await fetch(`${API_BASE}/videos?${qs}`)
  return res.json()
}

export async function fetchVideo(id) {
  const res = await fetch(`${API_BASE}/videos/${id}`)
  return res.json()
}

export async function createVideo(data) {
  const res = await fetch(`${API_BASE}/videos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  return res.json()
}

export async function deleteVideo(id) {
  const res = await fetch(`${API_BASE}/videos/${id}`, { method: 'DELETE' })
  return res.json()
}

export async function bulkDeleteVideos(ids) {
  const res = await fetch(`${API_BASE}/videos/bulk-delete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids })
  })
  return res.json()
}

export async function fetchCreators(params = {}) {
  const qs = new URLSearchParams()
  if (params.platform) qs.set('platform', params.platform)
  if (params.search) qs.set('search', params.search)
  
  const res = await fetch(`${API_BASE}/creators?${qs}`)
  return res.json()
}

export async function createCreator(data) {
  const res = await fetch(`${API_BASE}/creators`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  return res.json()
}

export async function deleteCreator(id) {
  const res = await fetch(`${API_BASE}/creators/${id}`, { method: 'DELETE' })
  return res.json()
}

export async function fetchStats() {
  const res = await fetch(`${API_BASE}/stats`)
  return res.json()
}

export async function grabSync() {
  const res = await fetch(`${API_BASE}/grab/sync`, { method: 'POST' })
  return res.json()
}

export async function grabStatus() {
  const res = await fetch(`${API_BASE}/grab/status`)
  return res.json()
}

export async function grabLogs() {
  const res = await fetch(`${API_BASE}/grab/logs`)
  return res.json()
}
