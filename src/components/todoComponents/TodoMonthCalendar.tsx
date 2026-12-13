import { useMemo, useState } from 'react'
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton,
  LinearProgress, Paper, Stack, Typography
} from '@mui/material'
import { alpha } from '@mui/material/styles'
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded'
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded'
import AddRounded from '@mui/icons-material/AddRounded'
import CloseRounded from '@mui/icons-material/CloseRounded'
import type { Todo, Group } from '../../types/todoModels'
import { nowIST, todayISTString } from '../../utils/istTime'
import PremiumTaskCard from './PremiumTaskCard'

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const monthFormat = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' })
const dayFormat = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const colors = { Overdue: '#ff707b', Pending: '#8fdfea', Complete: '#7be6b7' }

interface Props {
  todos: Todo[]
  groups: Group[]
  onToggleTodo: (task: Todo) => void
  onEditTodo: (task: Todo) => void
  onAddTodo: (date: string) => void
}

export default function TodoMonthCalendar({ todos, groups, onToggleTodo, onEditTodo, onAddTodo }: Props) {
  const today = todayISTString()
  const [cursor, setCursor] = useState(nowIST)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const days = new Date(year, month + 1, 0).getDate()
  const prefix = year + '-' + String(month + 1).padStart(2, '0') + '-'

  const byDate = useMemo(() => {
    const map = new Map<string, Todo[]>()
    for (const task of todos) {
      if (!task.deadline) continue
      const list = map.get(task.deadline) ?? []
      list.push(task)
      map.set(task.deadline, list)
    }
    return map
  }, [todos])

  const cells = Array.from({ length: days }, (_, i) => {
    const date = prefix + String(i + 1).padStart(2, '0')
    const tasks = byDate.get(date) ?? []
    const done = tasks.filter(task => task.status === 'completed').length
    const status = done === tasks.length ? 'Complete' : date < today ? 'Overdue' : 'Pending'
    return { date, day: i + 1, tasks, done, status } as const
  })
  const total = cells.reduce((sum, cell) => sum + cell.tasks.length, 0)
  const completed = cells.reduce((sum, cell) => sum + cell.done, 0)
  const percent = total ? Math.round(100 * completed / total) : 0
  const selected = cells.find(cell => cell.date === selectedDate)
  const close = () => setSelectedDate(null)

  return (
    <Paper sx={{ p: 1.5 }}>
      <Stack spacing={1.5}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Box>
            <Typography component="h3" fontWeight={800} aria-live="polite">{monthFormat.format(cursor)}</Typography>
            <Typography variant="caption" color="text.secondary">Task deadlines</Typography>
          </Box>
          <Stack direction="row">
            <IconButton aria-label="Previous month" sx={{ width: 44, height: 44 }} onClick={() => setCursor(new Date(year, month - 1, 1))}>
              <ChevronLeftRounded />
            </IconButton>
            <IconButton aria-label="Next month" sx={{ width: 44, height: 44 }} onClick={() => setCursor(new Date(year, month + 1, 1))}>
              <ChevronRightRounded />
            </IconButton>
          </Stack>
        </Stack>

        <Stack direction="row" alignItems="center" spacing={1.5} sx={{
          p: 1.25, borderRadius: '12px', border: '1px solid #8fdfea3d', bgcolor: '#8fdfea13'
        }}>
          <Typography fontWeight={800} variant="h5" color="primary.light">{total ? percent + '%' : '\u2014'}</Typography>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" fontWeight={700}>
              {total ? completed + ' of ' + total + ' tasks complete' : 'No deadlines this month'}
            </Typography>
            <LinearProgress aria-label="Monthly task completion" variant="determinate" value={percent}
              sx={{ mt: .75, height: 5, borderRadius: 4, bgcolor: '#8fdfea24',
                '& .MuiLinearProgress-bar': { borderRadius: 4, background: 'linear-gradient(90deg,#8fdfea,#7be6b7)' } }} />
          </Box>
        </Stack>

        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7,minmax(0,1fr))', gap: .5 }}>
          {weekdays.map(day => <Typography key={day} variant="caption" color="text.secondary" textAlign="center">{day}</Typography>)}
          {cells.map(({ date, day, tasks, done, status }) => {
            const current = date === today
            const color = tasks.length ? colors[status] : '#8194aa'
            const label = tasks.length ? done + ' of ' + tasks.length + ' complete, ' + status : 'No tasks'
            return (
              <Box key={date} component="button" type="button" aria-current={current ? 'date' : undefined}
                aria-label={date + ', ' + label} aria-haspopup="dialog" onClick={() => setSelectedDate(date)}
                sx={{
                  gridColumnStart: day === 1 ? firstDay + 1 : undefined,
                  display: 'grid', alignContent: 'center', justifyItems: 'center', minWidth: 0, minHeight: 48, p: .25,
                  fontFamily: 'inherit', borderRadius: '9px', cursor: 'pointer',
                  border: '1px solid', borderColor: current ? 'primary.main' : alpha(color, tasks.length ? .35 : .13),
                  bgcolor: alpha(color, tasks.length ? .14 : .055), color: current ? 'primary.light' : 'text.primary',
                  boxShadow: current ? 'inset 0 0 12px #8fdfea26' : undefined,
                  '&:active': { bgcolor: alpha(color, .28) },
                  '&:focus-visible': { outline: '2px solid #8fdfea', outlineOffset: -2 }
                }}>
                <Typography component="span" fontSize={13} fontWeight={750}>{day}</Typography>
                {tasks.length > 0 && <Typography component="span" fontSize={11} color={color} fontWeight={800}>
                  {done}/{tasks.length}
                </Typography>}
              </Box>
            )
          })}
        </Box>
        <Stack direction="row" flexWrap="wrap" gap={1.5}>
          {Object.entries(colors).map(([label, color]) => (
            <Stack key={label} direction="row" alignItems="center" gap={.5}>
              <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: color }} />
              <Typography variant="caption" color="text.secondary">{label}</Typography>
            </Stack>
          ))}
        </Stack>
      </Stack>

      <Dialog open={Boolean(selected)} onClose={close} aria-labelledby="task-day-title">
        {selected && <>
          <DialogTitle id="task-day-title" sx={{ px: 2, py: .5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            {dayFormat.format(new Date(year, month, selected.day))}
            <IconButton aria-label="Close day" onClick={close} sx={{ width: 44, height: 44 }}><CloseRounded /></IconButton>
          </DialogTitle>
          <DialogContent sx={{ px: 1.5, py: 1 }}>
            <Stack spacing={1}>
              {selected.tasks.length === 0 && <Typography color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>No tasks due</Typography>}
              {selected.tasks.map(task => (
                <PremiumTaskCard key={task.id} title={task.title} done={task.status === 'completed'}
                  groups={groups} groupIds={task.groupIds} isOverdue={task.status !== 'completed' && selected.date < today}
                  onToggle={() => onToggleTodo(task)} onEdit={() => onEditTodo(task)} variant="calendar" />
              ))}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button fullWidth variant="contained" startIcon={<AddRounded />} onClick={() => onAddTodo(selected.date)}>Add task</Button>
          </DialogActions>
        </>}
      </Dialog>
    </Paper>
  )
}
