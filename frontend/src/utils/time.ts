export interface Time12h {
  hour: string
  minute: string
  period: 'AM' | 'PM'
}

/** Parses either "09:00 AM" or 24-hour "18:00" into 12-hour parts. */
export function parseTo12h(raw?: string, fallback: Time12h = { hour: '09', minute: '00', period: 'AM' }): Time12h {
  if (!raw) return fallback
  const trimmed = raw.trim().toUpperCase()
  const ampmMatch = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/)
  if (ampmMatch) {
    const h = Math.min(12, Math.max(1, parseInt(ampmMatch[1], 10)))
    return {
      hour: String(h).padStart(2, '0'),
      minute: ampmMatch[2],
      period: ampmMatch[3] as 'AM' | 'PM',
    }
  }
  const h24Match = trimmed.match(/^(\d{1,2}):(\d{2})$/)
  if (h24Match) {
    const h24 = parseInt(h24Match[1], 10)
    const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM'
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12
    return {
      hour: String(h12).padStart(2, '0'),
      minute: h24Match[2],
      period,
    }
  }
  return fallback
}

export function format12h(t: Time12h): string {
  return `${t.hour}:${t.minute} ${t.period}`
}

export function formatDisplayTime(raw?: string): string {
  if (!raw) return ''
  return format12h(parseTo12h(raw))
}
