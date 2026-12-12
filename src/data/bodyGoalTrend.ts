import type { DailyPoint } from './progressTypes'

const dayMs = 86_400_000
const parseDay = (date: string) => Date.parse(date + 'T00:00:00Z') / dayMs

export function bodyGoalTrend(points: DailyPoint[], today: string, target?: number, gain = false) {
  const todayDay = parseDay(today)
  const data = points.map(point => ({ ...point, day: parseDay(point.date) }))
    .filter(point => Number.isFinite(point.day) && point.day <= todayDay && Number.isFinite(point.weight) && point.weight > 0)
    .sort((a, b) => a.day - b.day)
  const latest = data.at(-1)
  const recent = data.filter(point => point.day > todayDay - 28)
  const weeks = Array.from({ length: 4 }, (_, index) => {
    const end = todayDay - (3 - index) * 7
    const entries = recent.filter(point => point.day > end - 7 && point.day <= end)
    return {
      date: new Date(end * dayMs).toISOString().slice(0, 10),
      average: entries.length ? entries.reduce((sum, point) => sum + point.weight, 0) / entries.length : undefined
    }
  })

  let weeklyPace: number | undefined
  const last = recent.at(-1)
  if (recent.length >= 3 && last && last.day - recent[0].day >= 7) {
    const meanDay = recent.reduce((sum, point) => sum + point.day, 0) / recent.length
    const meanWeight = recent.reduce((sum, point) => sum + point.weight, 0) / recent.length
    const variance = recent.reduce((sum, point) => sum + (point.day - meanDay) ** 2, 0)
    const covariance = recent.reduce((sum, point) => sum + (point.day - meanDay) * (point.weight - meanWeight), 0)
    weeklyPace = covariance / variance * 7
  }

  const remaining = latest && target != null ? (target - latest.weight) * (gain ? 1 : -1) : undefined
  const directedPace = weeklyPace == null ? 0 : weeklyPace * (gain ? 1 : -1)
  const daysLeft = remaining != null && remaining > 0 && directedPace >= .05
    ? Math.ceil(remaining / directedPace * 7) : undefined
  const fresh = Boolean(latest && todayDay - latest.day <= 14)
  const estimate = fresh && daysLeft != null && daysLeft <= 365
    ? new Date((todayDay + daysLeft) * dayMs).toISOString().slice(0, 10) : undefined

  return { latest, weeks, weeklyPace, directedPace, remaining, estimate, fresh }
}
