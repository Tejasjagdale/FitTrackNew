import { webStorage } from './webStorage'

export function createAutoSync(key: string, write: (data: unknown, message: string) => Promise<unknown>) {
  type Entry = { json: string; message: string }
  type Status = 'synced' | 'syncing' | 'pending'
  let pending: Entry | undefined
  try {
    pending = JSON.parse(webStorage()?.getItem(key) ?? 'null') ?? undefined
  } catch {
    // Local storage may be unavailable in private browsing.
  }

  let status: Status = pending ? 'pending' : 'synced'
  let active: Promise<void> | undefined
  let retry: ReturnType<typeof setTimeout> | undefined
  let storeAvailable = false
  const listeners = new Set<() => void>()

  function notify(next: Status) {
    status = next
    listeners.forEach(listener => listener())
  }

  function persist() {
    try {
      const storage = webStorage()
      if (!storage) return
      if (pending) storage.setItem(key, JSON.stringify(pending))
      else storage.removeItem(key)
      storeAvailable = true
    } catch {
      storeAvailable = false
    }
  }

  function flush(): Promise<void> {
    if (active) return active
    if (!pending) return Promise.resolve()
    clearTimeout(retry)
    active = Promise.resolve().then(async () => {
      notify('syncing')
      while (pending) {
        const entry = pending
        await write(JSON.parse(entry.json), entry.message)
        if (pending === entry) {
          pending = undefined
          persist()
        }
      }
      notify('synced')
    }).catch(error => {
      notify('pending')
      retry = setTimeout(resume, 30_000)
      throw error
    }).finally(() => {
      active = undefined
    })
    return active
  }

  function resume() { void flush().catch(() => {}) }
  window.addEventListener('online', resume)
  if (pending) retry = setTimeout(resume, 0)

  return {
    submit(data: unknown, message: string) {
      pending = { json: JSON.stringify(data), message }
      persist()
      return flush()
    },
    getPending: () => pending ? JSON.parse(pending.json) : undefined,
    getStatus: () => status === 'pending' && !storeAvailable ? 'memory-only' : status,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    }
  }
}
