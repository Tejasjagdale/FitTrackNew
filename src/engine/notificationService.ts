import { Capacitor, registerPlugin } from '@capacitor/core'
import type { PluginListenerHandle } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import type { Routine, Todo } from '../types/todoModels'
import { routineTime } from '../utils/istTime'

const dayMs = 86_400_000
const algorithmDate = '2000-01-01'
const dayStart = Date.parse(algorithmDate + 'T00:00:00+05:30')
const defaultMinute = 9 * 60

interface ReminderItem {
  id: string
  title: string
  deadlineDay?: number
  minute: number
  routine: boolean
  skipDay?: number
}

interface NativeReminders {
  replace(options: { items: ReminderItem[] }): Promise<void>
  refresh(): Promise<void>
  consumeLaunch(): Promise<{ openPlanner: boolean }>
  addListener(eventName: 'openPlanner', listener: () => void): Promise<PluginListenerHandle>
}

export const plannerReminders = registerPlugin<NativeReminders>('PlannerReminders')
export const supportsReminders = () => Capacitor.getPlatform() === 'android'

function dateDay(date?: string | null) {
  const parsed = date ? Date.parse(date + 'T00:00:00Z') / dayMs : 0
  return Number.isFinite(parsed) ? parsed : 0
}

export function buildReminderItems(routines: Routine[], todos: Todo[]): ReminderItem[] {
  return [
    ...routines.map(routine => {
      const due = routineTime(algorithmDate, routine.completeByTime)
      return {
        id: 'routine:' + routine.id, title: routine.title, routine: true,
        minute: Number.isFinite(due) ? (due - dayStart) / 60_000 : defaultMinute,
        skipDay: dateDay(routine.completedToday ?? routine.missedOn)
      }
    }),
    ...todos.filter(todo => todo.status !== 'completed' && dateDay(todo.deadline) > 0).map(todo => ({
      id: 'task:' + todo.id, title: todo.title, deadlineDay: dateDay(todo.deadline),
      minute: defaultMinute, routine: false
    }))
  ]
}

export async function initNotifications(): Promise<boolean> {
  if (!supportsReminders()) return false
  return (await LocalNotifications.requestPermissions()).display === 'granted'
}

export async function needsPreciseReminders() {
  return supportsReminders() && (await LocalNotifications.checkExactNotificationSetting()).exact_alarm !== 'granted'
}

export async function openPreciseReminderSettings() {
  const result = await LocalNotifications.changeExactNotificationSetting()
  await plannerReminders.refresh()
  return result.exact_alarm === 'granted'
}

let queue = Promise.resolve()
let migratedLegacy = false

export function rescheduleAllNotifications(routines: Routine[], todos: Todo[]) {
  if (!supportsReminders()) return Promise.resolve()
  const update = queue.then(async () => {
    await plannerReminders.replace({ items: buildReminderItems(routines, todos) })
    if ((await LocalNotifications.checkPermissions()).display !== 'granted') return
    if (!migratedLegacy) {
      const pending = await LocalNotifications.getPending()
      const old = pending.notifications.filter(({ id }) => id >= 100_000)
      if (old.length) await LocalNotifications.cancel({ notifications: old.map(({ id }) => ({ id })) })
      migratedLegacy = true
    }
  })
  queue = update.catch(() => {})
  return update
}
