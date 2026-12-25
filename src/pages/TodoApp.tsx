import dayjs from 'dayjs'
import { useSearchParams } from 'react-router-dom'
import { lazy, Suspense, useDeferredValue, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  Alert, Box, Button, ButtonBase, CircularProgress, IconButton,
  InputBase, Paper, Skeleton, Snackbar, Stack, TextField, Typography
} from '@mui/material'
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined'
import ViewAgendaOutlined from '@mui/icons-material/ViewAgendaOutlined'
import AddRounded from '@mui/icons-material/AddRounded'
import EmojiEventsRounded from '@mui/icons-material/EmojiEventsRounded'
import NotificationsNoneRounded from '@mui/icons-material/NotificationsNoneRounded'
import SyncStatus from '../components/SyncStatus'
import { useCelebration } from '../components/useCelebration'
import { useTodoStore } from '../components/hooks/useTodoStore'
import GroupListView from '../components/todoComponents/GroupListView'
import GroupFilter from '../components/todoComponents/GroupFilter'
import GroupModal from '../components/todoComponents/GroupModal'
import PremiumTaskCard from '../components/todoComponents/PremiumTaskCard'
import TaskEditorModal from '../components/todoComponents/TaskEditorModal'
import TodoTabs from '../components/todoComponents/TodoTabs'
import { Checklist, groupTasks, TaskSection } from '../components/todoComponents/TaskSection'
import { getTodoData, todoSync } from '../data/todoDataService'
import { initNotifications, needsPreciseReminders, openPreciseReminderSettings, rescheduleAllNotifications, supportsReminders } from '../engine/notificationService'
import { recalcStreak } from '../engine/routinePriorityEngine'
import type { Group, Routine, Todo } from '../types/todoModels'
import { routineTime } from '../utils/istTime'

const TodoMonthCalendar = lazy(() => import('../components/todoComponents/TodoMonthCalendar'))
const RoutineHeatmap = lazy(() => import('../components/todoComponents/RoutineHeatmap'))

type Editor = { initialDeadline?: string; mode: 'todo' | 'routine'; item: Todo | Routine | null }
const dateLabel = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })
const timeLabel = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' })
const priorityRank = { high: 0, medium: 1, low: 2 }

function ProgressSummary({ label, done, total, color, onClick }: {
  label: string; done: number; total: number; color: string; onClick: () => void
}) {
  const progress = total ? 100 * done / total : 0
  return (
    <ButtonBase onClick={onClick} aria-label={label + ": " + done + " of " + total + " complete"} sx={{
      gap: .5, minWidth: 0, borderRadius: '14px', justifyContent: 'space-evenly',
      '&:focus-visible': { outline: '2px solid ' + color }
    }}>
      <Box component="span" sx={{ display: 'grid', position: 'relative', placeItems: 'center', flexShrink: 0 }}>
        <CircularProgress aria-hidden variant="determinate" value={100} size={52} thickness={4} sx={{ color, opacity: .16 }} />
        <CircularProgress aria-hidden variant="determinate" value={progress} size={52} thickness={4} sx={{
          position: 'absolute', color, filter: 'drop-shadow(0 0 4px ' + color + '55)',
          '& circle': { strokeLinecap: 'round' },
          '@media (prefers-reduced-motion: reduce)': { '& circle': { transition: 'none' } }
        }} />
        <Typography component="span" fontSize={12} fontWeight={800} color={color} sx={{ position: 'absolute' }}>
          {Math.round(progress)}%
        </Typography>
      </Box>
      <Box component="span" sx={{ textAlign: 'left' }}>
        <Typography component="span" display="block" fontSize={13} color={color} fontWeight={600}>{label}</Typography>
        <Typography component="span" fontSize={{ xs: 25, sm: 28 }} lineHeight={1.2} fontWeight={800}>{done}
          <Typography component="span" variant="body2" color="text.secondary"> / {total}</Typography>
        </Typography>
      </Box>
    </ButtonBase>
  )
}

function TaskProgress({ done, left, filtered, onAdd }: {
  done: number; left: number; filtered: boolean; onAdd: () => void
}) {
  const total = done + left
  const complete = total > 0 && left === 0
  const percent = complete ? 100 : total ? Math.min(99, Math.round(100 * done / total)) : 0
  const color = complete ? '#ffda89' : '#87efcf'
  return (
    <Stack spacing={1} sx={{ gridColumn: '1 / -1', px: .5, py: .25 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} flexWrap="wrap">
        <Stack direction="row" alignItems="center" gap={1} role="status" aria-atomic="true">
          {complete && <EmojiEventsRounded sx={{ color, fontSize: 32 }} />}
          <Box>
            <Typography fontSize={13} fontWeight={650} color={color}>
              {complete ? (filtered ? 'All matches done!' : 'All tasks done!') : filtered ? 'Matching tasks' : 'All tasks'}
            </Typography>
            <Typography fontSize={28} fontWeight={800} lineHeight={1.2}>
              {percent}% <Box component="span" sx={{ fontSize: 14, fontWeight: 600 }}>done</Box>
            </Typography>
          </Box>
        </Stack>
        <Button variant="contained" startIcon={<AddRounded />} onClick={onAdd}
          sx={{ minHeight: 44, px: 1.5, background: 'linear-gradient(110deg,#9be6ff,#71d7eb)' }}>Task</Button>
      </Stack>
      <Box sx={{ height: 9, bgcolor: 'rgba(5,15,30,.55)', borderRadius: 8, overflow: 'hidden' }}>
        <Box sx={{
          height: '100%', width: total ? (100 * done / total) + '%' : 0, borderRadius: 'inherit',
          background: 'linear-gradient(90deg,#78dfff,#78efc9,' + color + ')',
          '@media (prefers-reduced-motion: no-preference)': { transition: 'width 380ms ease-out' }
        }} />
      </Box>

    </Stack>
  )
}

const views = ['Open', 'Overdue', 'Today', 'Done'] as const
type TaskView = typeof views[number]

function newTask(title: string, groupId: string, deadline: string | null = null): Todo {
  return {
    id: crypto.randomUUID(), title, priority: 'medium', groupIds: groupId ? [groupId] : [],
    deadline, createdAt: new Date().toISOString(), completedAt: null, status: 'pending'
  }
}

function QuickTask({ today, groups, onAdd }: { today: string; groups: Group[]; onAdd: (task: Todo) => void }) {
  const [groupId, setGroupId] = useState('')
  const [title, setTitle] = useState('')
  const [deadline, setDeadline] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  return <Paper component="form" sx={{ p: .75 }} onSubmit={event => {
    event.preventDefault()
    if (!title.trim()) return
    onAdd(newTask(title.trim(), groups.some(g => g.id === groupId) ? groupId : '', deadline))
    setTitle('')
    setDeadline(null)
    input.current?.focus()
  }}>
    <Stack direction="row" alignItems="center" gap={.5}>
      <InputBase placeholder="Quick add a task…" inputRef={input} value={title}
        inputProps={{ 'aria-label': 'New task', enterKeyHint: 'done' }}
        onChange={event => setTitle(event.target.value)} sx={{ flex: 1, minWidth: 0, pl: 1, height: 46 }} />
      <Button type="submit" variant="contained" aria-label="Add task" disabled={!title.trim()}
        sx={{ minWidth: 46, height: 46, p: 0 }}><AddRounded /></Button>
    </Stack>
    {title.trim() && groups.length > 0 && <TextField select fullWidth value={groupId}
      SelectProps={{ native: true }} inputProps={{ 'aria-label': 'Task group' }}
      sx={{ '& select': { minHeight: '44px', py: 0 } }}
      onChange={event => setGroupId(event.target.value)}>
      <option value="">Ungrouped</option>
      {groups.map(group => <option key={group.id} value={group.id}>{group.name}</option>)}
    </TextField>}
    {title.trim() && <Stack direction="row">
      {[null, today, dayjs(today).add(1, 'day').format('YYYY-MM-DD')].map((date, index) =>
        <Button key={index} aria-pressed={deadline === date} onClick={() => setDeadline(date)}
          sx={{ flex: 1, minWidth: 0, minHeight: 44, px: .25, fontSize: 13,
            bgcolor: deadline === date ? 'action.selected' : undefined,
            color: deadline === date ? 'primary.main' : 'text.secondary' }}>
          {['No date', 'Today', 'Tomorrow'][index]}
        </Button>)}
    </Stack>}
  </Paper>
}

function ItemList({ title, empty, children, action, calendar }: {
  title: ReactNode; empty: string; children: ReactNode[]; action?: ReactNode; calendar?: ReactNode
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
  const { celebrate, feedback } = useCelebration()
  const { loading, loadError, retryLoad, routines, todos, groups, setRoutineStatus, toggleTodo, saveDb, todayStr } = useTodoStore()
  const [params, setParams] = useSearchParams()
  const requestedTab = Number(params.get('tab'))
  const tab = Number.isInteger(requestedTab) && requestedTab >= 0 && requestedTab <= 4 ? requestedTab : 0
  const [showTaskCalendar, setShowTaskCalendar] = useState(false)
  const [showRoutineCalendar, setShowRoutineCalendar] = useState(false)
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
  const openRoutines = routines.filter(r => r.completedToday !== todayStr && r.missedOn !== todayStr).sort((a, b) =>
    (routineTime(todayStr, a.completeByTime) || Infinity) - (routineTime(todayStr, b.completeByTime) || Infinity) ||
    priorityRank[a.priority] - priorityRank[b.priority])
  const missedRoutines = routines.filter(r => r.missedOn === todayStr)
  const doneRoutines = routines.filter(r => r.completedToday === todayStr)
  // Keep cleared overdue tasks in today's total until the next day.
  const completedDue = todos.filter(task => task.status === 'completed' && task.deadline &&
    (task.deadline === todayStr || (task.deadline < todayStr && task.completedAt &&
      dayjs(task.completedAt).format('YYYY-MM-DD') === todayStr))).length
  const overdueCount = dueTasks.filter(task => task.deadline! < todayStr).length
  const doneTasks = useMemo(() => todos.filter(t => t.status === 'completed')
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '')), [todos])
  const query = deferredSearch.trim().toLowerCase()
  const matches = (item: Routine | Todo) => (item.title.toLowerCase().includes(query) ||
    ('status' in item && item.subtasks?.some(step => step.title.toLowerCase().includes(query)))) &&
    (!selectedGroups.length || item.groupIds?.some(id => selectedGroups.includes(id)))

  const filteredTasks = tab === 1 ? pending.filter(matches) : []
  const filteredDone = tab === 1 ? doneTasks.filter(matches) : []
  const filtering = Boolean(deferredSearch.trim() || selectedGroups.length)
  const filteredRoutines = tab === 2 ? [...openRoutines, ...missedRoutines, ...doneRoutines].filter(matches) : []
  const [view, setView] = useState<TaskView>('Open')
  const lists = {
    Open: filteredTasks,
    Overdue: filteredTasks.filter(t => t.deadline && t.deadline < todayStr),
    Today: filteredTasks.filter(t => t.deadline === todayStr),
    Done: filteredDone
  }
  const listLength = tab === 1 ? lists[view].length : tab === 2 ? filteredRoutines.length : doneTasks.length

  function changeTab(next: number) {
    setVisibleRows(25)
    if (next === tab) return
    const updated = new URLSearchParams(params)
    if (next === 0) updated.delete('tab')
    else updated.set('tab', String(next))
    setParams(updated)
  }

  function openList(next: 1 | 2) {
    setSearch('')
    setSelectedGroups([])
    setView('Open')
    changeTab(next)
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
      setReminderMessage('Routine reminders enabled. Overdue tasks alert daily at 9 AM IST.')
    } catch {
      setReminderMessage('Could not schedule reminders. Try again.')
    } finally {
      setRemindersBusy(false)
    }
  }

  function toggleTask(task: Todo) {
    toggleTodo(task)
    if (task.status === 'completed') return
    if (pending.length === 1) return celebrate('All tasks done!', true)
    if (tab === 1) {
      const left = filteredTasks.length - 1
      if (!left) return celebrate('All matching tasks done!', true)
      return celebrate(left === 1 ? 'Just one left!' : left + ' tasks left')
    }
    const cleared = dueTasks.length === 1 && dueTasks[0].id === task.id
    celebrate(cleared ? 'All due tasks complete!' : 'Task complete', cleared)
  }

  function taskRow(task: Todo) {
    const done = task.status === 'completed'
    const overdue = !done && Boolean(task.deadline && task.deadline < todayStr)
    const due = task.deadline ? Date.parse(task.deadline + 'T00:00:00+05:30') : NaN
    const meta = done ? 'Completed' : overdue ? 'Overdue' : task.deadline === todayStr ? 'Due today' :
      Number.isFinite(due) ? 'Due ' + dateLabel.format(due) : 'No deadline'
    return <PremiumTaskCard key={task.id} title={task.title} done={done} meta={meta} groups={tab === 1 ? [] : groups}
      groupIds={task.groupIds} isOverdue={overdue}
      onToggle={() => toggleTask(task)} onEdit={() => setEditor({ mode: 'todo', item: task })}>
      {tab === 1 && <Checklist task={task} query={query} onSave={saveItem} />}
    </PremiumTaskCard>
  }

  function updateRoutineHistory(id: string, history: string[]) {
    saveDb(routines.map(r => r.id === id ? {
      ...r, history, missedOn: history.includes(todayStr) ? null : r.missedOn,
      completedToday: history.includes(todayStr) ? todayStr : null, streak: recalcStreak(history)
    } : r), todos)
  }

  function routineRow(routine: Routine) {
    const due = routineTime(todayStr, routine.completeByTime)
    const done = routine.completedToday === todayStr
    const missed = routine.missedOn === todayStr
    const scheduled = Number.isFinite(due)
    const overdue = !done && !missed && scheduled && due < now
    return <PremiumTaskCard key={routine.id} title={routine.title} done={done}
      missed={missed} meta={missed ? "Not done" : scheduled ? (overdue ? 'Overdue · ' : '') + timeLabel.format(due) : 'Anytime'}
      groups={groups} groupIds={routine.groupIds} isOverdue={overdue}
      isUrgent={!done && !missed && scheduled && due >= now && due - now <= 900_000}
      streak={routine.trackStreak ? routine.streak?.current : undefined} routine={routine}
      onToggle={() => {
        setRoutineStatus(routine, done ? "pending" : "done")
        if (done) return
        const allDone = doneRoutines.length + 1 === routines.length
        const streak = routine.trackStreak ? recalcStreak([...(routine.history ?? []), todayStr]).current : 0
        if (allDone) celebrate('All routines complete!', true)
        else if (streak > 1) celebrate(streak + '-day streak!', streak % 7 === 0)
        else celebrate('Routine complete')
      }}
      onMiss={() => setRoutineStatus(routine, missed ? "pending" : "missed")}
      onEdit={() => setEditor({ mode: 'routine', item: routine })}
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
          <Paper sx={{
            p: 1.25, borderRadius: '24px', display: 'grid', gap: 1,
            gridTemplateColumns: 'repeat(2, minmax(0,1fr))',
            background: 'radial-gradient(ellipse at top left, #25507088, transparent 62%), radial-gradient(ellipse at bottom right, #16615c66, transparent 68%), #152338',
            borderColor: '#a1dbfa30'
          }}>
            {tab === 1 ? <><TaskProgress done={filteredDone.length} left={filteredTasks.length}
              filtered={filtering} onAdd={() => setEditor({ mode: 'todo', item: null })} />
              <Box sx={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: .5 }}>
                {views.map((key, i) => <ButtonBase key={key} aria-pressed={view === key}
                  onClick={() => { setView(key); setVisibleRows(25) }}
                  sx={{ flexDirection: 'column', py: .75, borderRadius: '14px',
                    bgcolor: view === key ? '#91e5ff20' : 'transparent',
                    border: '1px solid', borderColor: view === key ? '#91e5ff80' : 'transparent' }}>
                  <Typography fontSize={22} fontWeight={800} color={['#91e5ff','#ffa5ab','#ffda89','#87efcf'][i]}>
                    {lists[key].length}
                  </Typography>
                  <Typography fontSize={12} fontWeight={600}>{key}</Typography>
                </ButtonBase>)}
              </Box>
            </> : <>
            <ProgressSummary label="Tasks due" done={completedDue} total={completedDue + dueTasks.length}
              color="#91e5ff" onClick={() => openList(1)} />
            <ProgressSummary label="Routines" done={doneRoutines.length} total={routines.length}
              color="#78efc9" onClick={() => openList(2)} />
            <Button variant="contained" startIcon={<AddRounded />} sx={{ minHeight: 44, background: 'linear-gradient(110deg,#9be6ff,#71d7eb)' }}
              onClick={() => setEditor({ mode: 'todo', item: null })}>Task</Button>
            <Button variant="contained" startIcon={<AddRounded />} sx={{ minHeight: 44, background: 'linear-gradient(110deg,#91edd5,#63d7b4)' }}
              onClick={() => setEditor({ mode: 'routine', item: null })}>Routine</Button>
            </>}
            <Box sx={{ gridColumn: '1 / -1', textAlign: 'center', lineHeight: 1, '&:empty': { display: 'none' } }}>
              <SyncStatus source={todoSync} hideSynced />
            </Box>
          </Paper>

          <TodoTabs tab={tab} onChange={changeTab} />

          {tab === 0 && <>
            <ItemList title={showTaskCalendar ? 'Task calendar' : <>
              {dueTasks.length} due
              {overdueCount > 0 && <Box component="span" sx={{
                ml: 1, px: .75, py: .4, bgcolor: '#ff526425', color: '#ff939a', borderRadius: '8px',
                fontSize: 12, fontWeight: 700, verticalAlign: 'middle', whiteSpace: 'nowrap'
              }}>{overdueCount} overdue</Box>}
            </>} empty="You're caught up on due tasks."
              action={<Stack direction="row" gap={.5}>
                {supportsReminders() && <IconButton aria-label="Enable reminders" disabled={remindersBusy}
                  onClick={enableReminders} sx={{ width: 44, height: 44 }}><NotificationsNoneRounded /></IconButton>}
                <CalendarToggle section="Tasks" active={showTaskCalendar} onClick={() => setShowTaskCalendar(value => !value)} />
              </Stack>}
              calendar={showTaskCalendar ? <Suspense fallback={<Skeleton variant="rounded" height={140} />}>
                <TodoMonthCalendar todos={todos} groups={groups} onToggleTodo={toggleTask}
                  onEditTodo={item => setEditor({ mode: 'todo', item })} onAddTodo={initialDeadline => setEditor({ mode: 'todo', item: null, initialDeadline })} />
              </Suspense> : undefined}>
              {showTaskCalendar ? [] : dueTasks.slice(0, 5).map(taskRow)}
            </ItemList>
            {!showTaskCalendar && dueTasks.length > 5 && <Button onClick={() => openList(1)}>See all tasks</Button>}
            <ItemList title="Routines left today" empty={routines.length ? 'No routines left today.' : 'Add a routine to get started.'}
              action={<CalendarToggle section="Routines" active={showRoutineCalendar} onClick={() => setShowRoutineCalendar(value => !value)} />}
              calendar={showRoutineCalendar ? <Paper sx={{ p: 1.5 }}>
                <Suspense fallback={<Skeleton variant="rounded" height={140} />}>
                  <RoutineHeatmap routines={routines} />
                </Suspense>
              </Paper> : undefined}>
              {showRoutineCalendar ? [] : openRoutines.slice(0, 5).map(routineRow)}
            </ItemList>
            {!showRoutineCalendar && openRoutines.length > 5 && <Button onClick={() => openList(2)}>See all routines</Button>}
          </>}

          {(tab === 1 || tab === 2) && <>
            {tab === 1 && <QuickTask today={todayStr} groups={groups} onAdd={task => {
              saveItem(task)
              openList(1)
              celebrate('Task added')
            }} />}
            <Stack direction="row" gap={1}>
              <TextField type="search" label={tab === 1 ? 'Search tasks' : 'Search routines'}
                value={search} onChange={e => setSearch(e.target.value)}
                sx={{ flex: 1, minWidth: 0, '& .MuiOutlinedInput-root': { height: 50 },
                  '& .MuiInputLabel-root:not(.MuiInputLabel-shrink)': { transform: 'translate(14px, 13px)' } }} />
              {groups.length > 0 && <GroupFilter groups={groups} selected={selectedGroups} onApply={setSelectedGroups} />}
            </Stack>
            {tab === 1 ? <>
              {!listLength && <Paper sx={{ p: 2 }}>{filtering ? 'No matching tasks.' : {
                Open: filteredDone.length ? 'All tasks complete.' : 'Add your first task above.',
                Overdue: 'No overdue tasks.', Today: 'Nothing due today.', Done: 'No completed tasks yet.'
              }[view]}</Paper>}
              {groupTasks(lists[view], groups, selectedGroups).map(section =>
                <TaskSection key={section.id} name={section.name} tasks={section.tasks} renderTask={taskRow}
                  onAdd={view === 'Open' || view === 'Today' ? title => {
                    saveItem(newTask(title, section.id, view === 'Today' ? todayStr : null))
                    setSearch('')
                    celebrate('Task added')
                  } : undefined} />)}
            </> : <ItemList title="Daily routines" empty="No matching routines.">{filteredRoutines.slice(0, visibleRows).map(routineRow)}</ItemList>}
          </>}

          {tab === 3 && <>
            <ItemList title="Routines completed today" empty="No routines completed today.">{doneRoutines.map(routineRow)}</ItemList>
            <ItemList title="Completed tasks" empty="No tasks completed yet.">{doneTasks.slice(0, visibleRows).map(taskRow)}</ItemList>
          </>}

          {tab >= 2 && tab <= 3 && listLength > visibleRows && <Button onClick={() => setVisibleRows(count => count + 25)}>Show more</Button>}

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

      {editor && <TaskEditorModal open mode={editor.mode} item={editor.item} initialDeadline={editor.initialDeadline} groups={groups}
        onClose={() => setEditor(null)} onSave={saveItem} onDelete={id => {
          if (editor.mode === 'routine') saveDb(routines.filter(r => r.id !== id), todos)
          else saveDb(routines, todos.filter(t => t.id !== id))
          setEditor(null)
        }} />}
      <GroupModal open={groupModalOpen} onClose={() => setGroupModalOpen(false)} onSave={(item: Group) => {
        saveDb(routines, todos, [...groups, item])
        setGroupModalOpen(false)
      }} />
      {feedback}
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
