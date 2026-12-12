import { lazy, Suspense, useDeferredValue, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import {
  Alert, Box, Button, IconButton,
  MenuItem, Paper, Skeleton, Snackbar, Stack, TextField, Typography
} from '@mui/material'
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined'
import ViewAgendaOutlined from '@mui/icons-material/ViewAgendaOutlined'
import AddRounded from '@mui/icons-material/AddRounded'
import NotificationsNoneRounded from '@mui/icons-material/NotificationsNoneRounded'
import SyncStatus from '../components/SyncStatus'
import { useTodoStore } from '../components/hooks/useTodoStore'
import GroupListView from '../components/todoComponents/GroupListView'
import GroupModal from '../components/todoComponents/GroupModal'
import PremiumTaskCard from '../components/todoComponents/PremiumTaskCard'
import TaskEditorModal from '../components/todoComponents/TaskEditorModal'
import TodoTabs from '../components/todoComponents/TodoTabs'
import { getTodoData, todoSync } from '../data/todoDataService'
import { initNotifications, needsPreciseReminders, openPreciseReminderSettings, rescheduleAllNotifications, supportsReminders } from '../engine/notificationService'
import { recalcStreak } from '../engine/routinePriorityEngine'
import type { Group, Routine, Todo } from '../types/todoModels'
import { routineTime } from '../utils/istTime'

const TodoMonthCalendar = lazy(() => import('../components/todoComponents/TodoMonthCalendar'))
const RoutineMonthCalendar = lazy(() => import('../components/todoComponents/RoutineMonthCalendar'))

type Editor = { mode: 'todo' | 'routine'; item: Todo | Routine | null }
const dateLabel = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })
const timeLabel = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' })
const priorityRank = { high: 0, medium: 1, low: 2 }

function ItemList({ title, empty, children, action, calendar }: {
  title: string; empty: string; children: ReactNode[]; action?: ReactNode; calendar?: ReactNode
}) {
  return (
    <Stack spacing={1} component="section">
      <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1}>
        <Typography component="h2" variant="h6" fontWeight={750}>{title}</Typography>
        {action}
      </Stack>
      {calendar ?? (children.length ? children : <Paper sx={{ p: 2 }}><Typography color="text.secondary">{empty}</Typography></Paper>)}
    </Stack>
  )
}

function CalendarToggle({ section, active, onClick }: { section: string; active: boolean; onClick: () => void }) {
  const label = section + ' calendar'
  return <IconButton aria-label={label} title={active ? 'Show ' + section.toLowerCase() + ' cards' : 'Show ' + label.toLowerCase()}
    aria-pressed={active} onClick={onClick} sx={{ width: 44, height: 44, borderRadius: '10px',
      bgcolor: active ? 'action.selected' : 'background.paper', color: active ? 'primary.main' : 'text.secondary' }}>
    {active ? <ViewAgendaOutlined /> : <CalendarMonthOutlined />}
  </IconButton>
}

export default function TodoApp() {
  const { loading, loadError, retryLoad, routines, todos, groups, toggleRoutine, toggleTodo, saveDb, todayStr } = useTodoStore()
  const [tab, setTab] = useState(0)
  const [showTaskCalendar, setShowTaskCalendar] = useState(false)
  const [showRoutineCalendar, setShowRoutineCalendar] = useState(false)
  const [calendarRoutineId, setCalendarRoutineId] = useState('')
  const calendarRoutine = routines.find(routine => routine.id === calendarRoutineId) ?? routines[0]
  const [editor, setEditor] = useState<Editor | null>(null)
  const [groupModalOpen, setGroupModalOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [visibleRows, setVisibleRows] = useState(25)
  const deferredSearch = useDeferredValue(search)
  const [selectedGroups, setSelectedGroups] = useState<string[]>([])
  const [remindersBusy, setRemindersBusy] = useState(false)
  const [reminderMessage, setReminderMessage] = useState('')
  const [needsExactPermission, setNeedsExactPermission] = useState(false)

  const now = Date.now()
  const pending = useMemo(() => todos.filter(t => t.status !== 'completed').sort((a, b) =>
    (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999') || priorityRank[a.priority] - priorityRank[b.priority]), [todos])
  const dueTasks = pending.filter(t => t.deadline && t.deadline <= todayStr)
  const openRoutines = routines.filter(r => r.completedToday !== todayStr).sort((a, b) =>
    (routineTime(todayStr, a.completeByTime) || Infinity) - (routineTime(todayStr, b.completeByTime) || Infinity) ||
    priorityRank[a.priority] - priorityRank[b.priority])
  const doneRoutines = routines.filter(r => r.completedToday === todayStr)
  const doneTasks = useMemo(() => todos.filter(t => t.status === 'completed')
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '')), [todos])
  const matches = (item: Routine | Todo) => item.title.toLowerCase().includes(deferredSearch.trim().toLowerCase()) &&
    (!selectedGroups.length || item.groupIds?.some(id => selectedGroups.includes(id)))

  const filteredTasks = tab === 1 ? pending.filter(matches) : []
  const filteredRoutines = tab === 2 ? [...openRoutines, ...doneRoutines].filter(matches) : []
  const listLength = tab === 1 ? filteredTasks.length : tab === 2 ? filteredRoutines.length : doneTasks.length

  function changeTab(next: number) {
    setVisibleRows(25)
    setTab(next)
  }

  function saveItem(item: Routine | Todo) {
    if ('status' in item) {
      saveDb(routines, todos.some(t => t.id === item.id) ? todos.map(t => t.id === item.id ? item : t) : [...todos, item])
    } else {
      saveDb(routines.some(r => r.id === item.id) ? routines.map(r => r.id === item.id ? item : r) : [...routines, item], todos)
    }
    setEditor(null)
  }

  async function enableReminders() {
    setRemindersBusy(true)
    try {
      if (!await initNotifications()) {
        setReminderMessage('Allow notifications in Android settings to receive reminders.')
        return
      }
      const latest = getTodoData()
      await rescheduleAllNotifications(latest.routines, latest.todos)
      setNeedsExactPermission(await needsPreciseReminders())
      setReminderMessage('Daily reminders enabled.')
    } catch {
      setReminderMessage('Could not schedule reminders. Try again.')
    } finally {
      setRemindersBusy(false)
    }
  }

  function taskRow(task: Todo) {
    const done = task.status === 'completed'
    const overdue = !done && Boolean(task.deadline && task.deadline < todayStr)
    const due = task.deadline ? Date.parse(task.deadline + 'T00:00:00+05:30') : NaN
    const meta = done ? 'Completed' : overdue ? 'Overdue' : task.deadline === todayStr ? 'Due today' :
      Number.isFinite(due) ? 'Due ' + dateLabel.format(due) : 'No deadline'
    return <PremiumTaskCard key={task.id} title={task.title} done={done} meta={meta} groups={groups}
      groupIds={task.groupIds} isOverdue={overdue}
      onToggle={() => toggleTodo(task)} onEdit={() => setEditor({ mode: 'todo', item: task })} />
  }

  function updateRoutineHistory(id: string, history: string[]) {
    saveDb(routines.map(r => r.id === id ? {
      ...r, history, completedToday: history.includes(todayStr) ? todayStr : null, streak: recalcStreak(history)
    } : r), todos)
  }

  function routineRow(routine: Routine) {
    const due = routineTime(todayStr, routine.completeByTime)
    const done = routine.completedToday === todayStr
    const scheduled = Number.isFinite(due)
    const overdue = !done && scheduled && due < now
    return <PremiumTaskCard key={routine.id} title={routine.title} done={done}
      meta={scheduled ? (overdue ? 'Overdue · ' : '') + timeLabel.format(due) : 'Anytime'}
      groups={groups} groupIds={routine.groupIds} isOverdue={overdue}
      isUrgent={!done && scheduled && due >= now && due - now <= 900_000}
      streak={routine.trackStreak ? routine.streak?.current : undefined} routine={routine}
      onToggle={() => toggleRoutine(routine)} onEdit={() => setEditor({ mode: 'routine', item: routine })}
      onRoutineHistoryChange={updateRoutineHistory} />
  }

  return (
    <Stack spacing={2} sx={{ maxWidth: 760, mx: 'auto' }}>
      {loading ? <Skeleton variant="rounded" height={230} /> : loadError ? (
        <Alert severity="error" action={<Button color="inherit" onClick={retryLoad}>Retry</Button>}>
          Could not load Planner. Check your connection and GitHub configuration.
        </Alert>
      ) : (
        <>
          <Paper sx={{ p: 2, borderRadius: 2, backgroundImage: 'radial-gradient(ellipse at top right, rgba(77,209,215,.19), transparent 70%)' }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1.5} sx={{ mb: 1.5 }}>
              <Box>
                <Typography variant="body2" color="text.secondary">Tasks due</Typography>
                <Typography variant="h4" fontWeight={800}>{dueTasks.length}</Typography>
              </Box>
              <Box>
                <Typography variant="body2" color="text.secondary">Routines done</Typography>
                <Typography variant="h4" fontWeight={800}>{doneRoutines.length}<Typography component="span" color="text.secondary"> / {routines.length}</Typography></Typography>
              </Box>
              <Stack direction="row" alignItems="center" gap={0.5}>
                <SyncStatus source={todoSync} />
                {supportsReminders() && <IconButton aria-label="Enable reminders" disabled={remindersBusy}
                  onClick={enableReminders} sx={{ width: 44, height: 44 }}><NotificationsNoneRounded /></IconButton>}
              </Stack>
            </Stack>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
              <Button variant="contained" startIcon={<AddRounded />} onClick={() => setEditor({ mode: 'todo', item: null })}>Task</Button>
              <Button variant="outlined" startIcon={<AddRounded />} onClick={() => setEditor({ mode: 'routine', item: null })}>Routine</Button>
            </Box>
          </Paper>

          <TodoTabs tab={tab} onChange={changeTab} />

          {tab === 0 && <>
            <ItemList title="Due today or overdue" empty="You're caught up on due tasks."
              action={<CalendarToggle section="Tasks" active={showTaskCalendar} onClick={() => setShowTaskCalendar(value => !value)} />}
              calendar={showTaskCalendar ? <Suspense fallback={<Skeleton variant="rounded" height={140} />}>
                <TodoMonthCalendar todos={todos} groups={groups} onToggleTodo={toggleTodo}
                  onEditTodo={item => setEditor({ mode: 'todo', item })} onAddTodo={() => setEditor({ mode: 'todo', item: null })} />
              </Suspense> : undefined}>
              {showTaskCalendar ? [] : dueTasks.slice(0, 5).map(taskRow)}
            </ItemList>
            {!showTaskCalendar && dueTasks.length > 5 && <Button onClick={() => { setSearch(''); setSelectedGroups([]); changeTab(1) }}>See all tasks</Button>}
            <ItemList title="Routines left today" empty={routines.length ? 'All routines complete for today.' : 'Add a routine to get started.'}
              action={<CalendarToggle section="Routines" active={showRoutineCalendar} onClick={() => setShowRoutineCalendar(value => !value)} />}
              calendar={showRoutineCalendar ? calendarRoutine ? <Paper sx={{ p: 1.5 }}>
                <TextField select fullWidth label="Routine" value={calendarRoutine.id} onChange={e => setCalendarRoutineId(e.target.value)} sx={{ mb: 1 }}>
                  {routines.map(routine => <MenuItem key={routine.id} value={routine.id}>{routine.title}</MenuItem>)}
                </TextField>
                <Suspense fallback={<Skeleton variant="rounded" height={140} />}>
                  <RoutineMonthCalendar key={calendarRoutine.id} routine={calendarRoutine} onToggleDate={date => {
                    const history = calendarRoutine.history ?? []
                    updateRoutineHistory(calendarRoutine.id, history.includes(date) ? history.filter(day => day !== date) : [...history, date])
                  }} />
                </Suspense>
              </Paper> : <Paper sx={{ p: 2 }}>Add a routine to view its calendar.</Paper> : undefined}>
              {showRoutineCalendar ? [] : openRoutines.slice(0, 5).map(routineRow)}
            </ItemList>
            {!showRoutineCalendar && openRoutines.length > 5 && <Button onClick={() => { setSearch(''); setSelectedGroups([]); changeTab(2) }}>See all routines</Button>}
          </>}

          {(tab === 1 || tab === 2) && <>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
              <TextField fullWidth label={tab === 1 ? 'Search tasks' : 'Search routines'} value={search} onChange={e => setSearch(e.target.value)} />
              {groups.length > 0 && <TextField select label="Groups" value={selectedGroups}
                SelectProps={{ multiple: true, renderValue: value => (value as string[])
                  .map(id => groups.find(item => item.id === id)?.name).filter(Boolean).join(', ') }}
                onChange={e => setSelectedGroups(Array.isArray(e.target.value) ? e.target.value : e.target.value.split(',').filter(Boolean))}
                sx={{ minWidth: 140 }}>
                {groups.map(item => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
              </TextField>}
            </Stack>
            {tab === 1
              ? <ItemList title="Open tasks" empty="No matching tasks.">{filteredTasks.slice(0, visibleRows).map(taskRow)}</ItemList>
              : <ItemList title="Daily routines" empty="No matching routines.">{filteredRoutines.slice(0, visibleRows).map(routineRow)}</ItemList>}
          </>}

          {tab === 3 && <>
            <ItemList title="Routines completed today" empty="No routines completed today.">{doneRoutines.map(routineRow)}</ItemList>
            <ItemList title="Completed tasks" empty="No tasks completed yet.">{doneTasks.slice(0, visibleRows).map(taskRow)}</ItemList>
          </>}

          {tab >= 1 && tab <= 3 && listLength > visibleRows && <Button onClick={() => setVisibleRows(count => count + 25)}>Show more</Button>}

          {tab === 4 && <Stack spacing={1}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography component="h2" variant="h6" fontWeight={750}>Groups</Typography>
              <Button variant="outlined" startIcon={<AddRounded />} onClick={() => setGroupModalOpen(true)}>New group</Button>
            </Stack>
            <GroupListView groups={groups} onDelete={id => {
              setSelectedGroups(previous => previous.filter(value => value !== id))
              const removeGroup = <T extends Routine | Todo>(item: T) => ({
                ...item, groupIds: item.groupIds?.filter(value => value !== id) ?? []
              })
              saveDb(routines.map(removeGroup), todos.map(removeGroup), groups.filter(item => item.id !== id))
            }} />
          </Stack>}
        </>
      )}

      {editor && <TaskEditorModal open mode={editor.mode} item={editor.item} groups={groups}
        onClose={() => setEditor(null)} onSave={saveItem} onDelete={id => {
          if (editor.mode === 'routine') saveDb(routines.filter(r => r.id !== id), todos)
          else saveDb(routines, todos.filter(t => t.id !== id))
          setEditor(null)
        }} />}
      <GroupModal open={groupModalOpen} onClose={() => setGroupModalOpen(false)} onSave={(item: Group) => {
        saveDb(routines, todos, [...groups, item])
        setGroupModalOpen(false)
      }} />
      <Snackbar open={Boolean(reminderMessage)} message={reminderMessage} autoHideDuration={needsExactPermission ? 10000 : 5000}
        onClose={() => { setReminderMessage(''); setNeedsExactPermission(false) }}
        action={needsExactPermission && (
          <Button color="primary" onClick={async () => {
            setNeedsExactPermission(false)
            try {
              const allowed = await openPreciseReminderSettings()
              setReminderMessage(allowed ? 'Precise reminders enabled.' : 'Daily reminders enabled. Android may delay delivery.')
            } catch {
              setReminderMessage('Daily reminders enabled. Allow Alarms & reminders in Android settings for precise timing.')
            }
          }}>Precise timing</Button>
        )} />
    </Stack>
  )
}
