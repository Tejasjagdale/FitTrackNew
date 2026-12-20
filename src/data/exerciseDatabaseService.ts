import { webStorage } from './webStorage'
export const source = 'https://wger.de/api/v2/exerciseinfo/'
const key = 'fittrack.exercises.v1'
type Credit = { license: number; license_author: string; author_history: string[] }
type Entry = {
  id: number
  translations: (Credit & { language: number; name: string; description: string })[]
  category: { name: string }
  equipment: { name: string }[]
  muscles: { name_en: string; name: string }[]
  videos: (Credit & { video: string; codec: string })[]
  images: (Credit & { image: string; thumbnails?: { small: string }; is_main: boolean })[]
}

function credit(item: Credit) {
  return { license: item.license, author: item.license_author || item.author_history?.join(', ') || 'wger contributors' }
}

function normalize(item: Entry) {
  const english = item.translations.find(t => t.language === 2)
  if (!english?.name.trim()) return
  const video = item.videos.find(v => v.codec === 'h264') ?? item.videos[0]
  const image = item.images.find(i => i.is_main) ?? item.images[0]
  const decoder = document.createElement('textarea')
  decoder.innerHTML = (english.description || '').replace(/<\/(p|li|div)>|<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '')
  return {
    id: item.id, name: english.name.trim(), ...credit(english),
    steps: decoder.value.split(/\n+/).map(line => line.trim()).filter(Boolean),
    category: item.category.name,
    muscles: item.muscles.map(m => m.name_en || m.name),
    equipment: item.equipment.map(e => e.name),
    video: video && { url: video.video, ...credit(video) },
    image: image && { url: image.image, thumb: image.thumbnails?.small || image.image, ...credit(image) }
  }
}

export type Exercise = NonNullable<ReturnType<typeof normalize>>
let memory: Exercise[] = []
let refreshedAt = 0

export function cachedExercises(): Exercise[] {
  if (memory.length) return memory
  try {
    const data = JSON.parse(webStorage()?.getItem(key) || '[]')
    if (Array.isArray(data)) {
      memory = data
      refreshedAt = Number(webStorage()?.getItem(key + '.time')) || 0
    }
  } catch { /* Storage may be disabled. */ }
  return memory
}

// Show partial results on first load, but only cache a complete catalog.
export async function loadExercises(signal: AbortSignal, publish: (items: Exercise[]) => void, force = false) {
  if (!force && memory.length && Date.now() - refreshedAt < 6 * 60 * 60 * 1000) return
  const results = new Map<number, Exercise>()
  let offset = 0
  while (!signal.aborted) {
    const controller = new AbortController()
    const cancel = () => controller.abort()
    signal.addEventListener('abort', cancel)
    const timeout = window.setTimeout(cancel, 20000)
    try {
      const response = await fetch(source + '?limit=200&language=2&offset=' + offset, { signal: controller.signal })
      if (!response.ok) throw Error('Exercise request failed')
      const page = await response.json()
      if (signal.aborted) return
      if (!page.results?.length) throw Error('Empty response')
      for (const record of page.results) {
        const exercise = normalize(record)
        if (exercise) results.set(exercise.id, exercise)
      }
      offset += page.results.length
      if (!memory.length) publish([...results.values()])
      if (!page.next || offset >= page.count) break
    } finally {
      clearTimeout(timeout)
      signal.removeEventListener('abort', cancel)
    }
  }
  if (!results.size) throw Error('No English exercises')
  memory = [...results.values()]
  publish(memory)
  refreshedAt = Date.now()
  try {
    webStorage()?.setItem(key, JSON.stringify(memory))
    webStorage()?.setItem(key + '.time', String(refreshedAt))
  } catch { /* Use memory only. */ }
}
