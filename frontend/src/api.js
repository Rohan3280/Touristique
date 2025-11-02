const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || ''

function profileKey(userId, name) {
  return userId ? `profile:${userId}:${name}` : `profile.${name}`
}

function normalizePreferences(prefs) {
  const map = { historical: 'heritage' }
  return (prefs || [])
    .map(p => String(p || '').toLowerCase())
    .map(p => map[p] || p)
}

export function buildPlanRequestFromProfile(userId) {
  try {
    const k = (n) => profileKey(userId, n)
    const interests = JSON.parse(localStorage.getItem(k('interests')) || '[]')
    const duration = Number(localStorage.getItem(k('durationDays')) || 2)
    const budget = Number(localStorage.getItem(k('budget')) || 15000)
    const start_city = localStorage.getItem(k('start_city')) || 'Delhi'
    return {
      preferences: normalizePreferences(interests),
      duration: Number.isFinite(duration) && duration > 0 ? duration : 2,
      budget: Number.isFinite(budget) && budget >= 0 ? budget : 15000,
      start_city,
    }
  } catch {
    return { preferences: [], duration: 2, budget: 15000, start_city: 'Delhi' }
  }
}

export async function planTrip(payload) {
  if (!API_BASE_URL) {
    console.error('API_BASE_URL not set!')
    throw new Error('API base URL not configured')
  }
  const url = new URL('/plan', API_BASE_URL)
  console.log('Calling API:', url.toString(), 'with payload:', payload)
  try {
    const res = await fetch(url.toString(), {
      method: 'POST',
      headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) {
      const text = await res.text()
      console.error('API error response:', res.status, text)
      throw new Error(`API error ${res.status}: ${text}`)
    }
    const data = await res.json()
    console.log('API response received:', data)
    return data
  } catch (error) {
    console.error('API fetch error:', error)
    throw error
  }
}

export async function askQuestion(question, userId) {
  if (!API_BASE_URL) return { answer: '' }
  const k = (n) => profileKey(userId, n)
  let preferences = []
  let start_city = 'Delhi'
  try {
    preferences = normalizePreferences(JSON.parse(localStorage.getItem(k('interests')) || '[]'))
    start_city = localStorage.getItem(k('start_city')) || 'Delhi'
  } catch {}
  const url = new URL('/ask', API_BASE_URL)
  const res = await fetch(url.toString(), {
    method: 'POST',
    headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, preferences, start_city }),
  })
  if (!res.ok) throw new Error(`API error ${res.status}`)
  return res.json()
}

export async function identifyLandmark(imageBase64, userId) {
  if (!API_BASE_URL) {
    throw new Error('API base URL not configured')
  }
  const k = (n) => profileKey(userId, n)
  let preferences = []
  try {
    preferences = normalizePreferences(JSON.parse(localStorage.getItem(k('interests')) || '[]'))
  } catch {}
  const url = new URL('/identify-landmark', API_BASE_URL)
  const res = await fetch(url.toString(), {
    method: 'POST',
    headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ image_base64: imageBase64, preferences }),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`API error ${res.status}: ${text}`)
  }
  return res.json()
}

export async function saveTrip(userId, planData) {
  if (!API_BASE_URL) {
    throw new Error('API base URL not configured')
  }
  const url = new URL('/save-trip', API_BASE_URL)
  const res = await fetch(url.toString(), {
    method: 'POST',
    headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_id: userId, plan_data: planData }),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`API error ${res.status}: ${text}`)
  }
  return res.json()
}

export async function getTrips(userId) {
  if (!API_BASE_URL) {
    return { success: false, trips: [] }
  }
  const url = new URL(`/trips/${userId}`, API_BASE_URL)
  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    })
    if (!res.ok) {
      return { success: false, trips: [] }
    }
    return res.json()
  } catch (error) {
    console.error('Error fetching trips:', error)
    return { success: false, trips: [] }
  }
}

export async function deleteTrip(tripId) {
  if (!API_BASE_URL) {
    throw new Error('API base URL not configured')
  }
  const url = new URL(`/trips/${tripId}`, API_BASE_URL)
  const res = await fetch(url.toString(), {
    method: 'DELETE',
    headers: { 'Accept': 'application/json' },
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`API error ${res.status}: ${text}`)
  }
  return res.json()
}

