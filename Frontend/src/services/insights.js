import { useEffect, useState } from 'react'
import { chatRequest } from './chat'

export const EMOTION_COLORS = {
  Happy: '#f59e0b',
  Neutral: '#94a3b8',
  Stressed: '#f97316',
  Anxious: '#a855f7',
  Sad: '#3b82f6',
  Angry: '#ef4444',
  Distressed: '#be123c',
}

export function useInsights() {
  const [state, setState] = useState({ loading: true, error: '', consent: null, entries: [] })

  useEffect(() => {
    let active = true
    chatRequest('/insights').then(
      (data) => { if (active) setState({ loading: false, error: '', consent: data.consent, entries: data.entries }) },
      (err) => { if (active) setState({ loading: false, error: err.message, consent: null, entries: [] }) },
    )
    return () => { active = false }
  }, [])

  return state
}

export function dayKey(date) {
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function countBy(items, getKey) {
  const counts = {}
  for (const item of items) {
    const key = getKey(item)
    if (key) counts[key] = (counts[key] ?? 0) + 1
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1])
}

export function lastDays(count) {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date()
    d.setHours(12, 0, 0, 0)
    d.setDate(d.getDate() - (count - 1 - i))
    return d
  })
}
