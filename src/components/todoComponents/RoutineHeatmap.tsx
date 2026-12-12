import { Box, Stack, Typography, IconButton } from '@mui/material'
import { alpha } from '@mui/material/styles'
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded'
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded'
import { useMemo, useState } from 'react'
import type { Routine } from '../../types/todoModels'
import { nowIST, todayISTString } from '../../utils/istTime'

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const monthFormat = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' })
const colors = ['#8194aa', '#eeb377', '#8fdfea', '#7be6b7']

function completionLevel(percent: number) {
  return percent === 0 ? 0 : percent < 50 ? 1 : percent < 100 ? 2 : 3
}

export default function RoutineCalendarGrid({ routines }: { routines: Routine[] }) {
  const today = todayISTString()
  const [cursor, setCursor] = useState(nowIST)
  const [selectedDate, setSelectedDate] = useState(today)
  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const days = new Date(year, month + 1, 0).getDate()

  const history = useMemo(() => {
    const map = new Map<string, string[]>()
    for (const routine of routines) {
      const dates = new Set(routine.history ?? [])
      if (routine.completedToday) dates.add(routine.completedToday)
      for (const date of dates) {
        const titles = map.get(date) ?? []
        titles.push(routine.title)
        map.set(date, titles)
      }
    }
    return map
  }, [routines])

  const prefix = year + '-' + String(month + 1).padStart(2, '0') + '-'
  const cells = Array.from({ length: days }, (_, i) => {
    const date = prefix + String(i + 1).padStart(2, '0')
    const done = history.get(date)?.length ?? 0
    return { date, day: i + 1, done, percent: routines.length ? Math.round(100 * done / routines.length) : 0 }
  })
  const elapsed = cells.filter(cell => cell.date <= today)
  const target = elapsed.length * routines.length
  const doneTotal = elapsed.reduce((total, cell) => total + cell.done, 0)
  const monthPercent = target ? Math.round(100 * doneTotal / target) : null
  const selected = cells.find(cell => cell.date === selectedDate)

  return (
    <Stack spacing={1.5}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
        <Box>
          <Typography component="h3" fontWeight={800}>{monthFormat.format(cursor)}</Typography>
          <Typography variant="caption" color="text.secondary">Routine completion</Typography>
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

      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ p: 1.25, borderRadius: '12px',
        border: '1px solid rgba(143,223,234,.24)', bgcolor: 'rgba(143,223,234,.075)' }}>
        <Typography fontWeight={800} variant="h5" color="primary.light">{monthPercent == null ? '—' : monthPercent + '%'}</Typography>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" fontWeight={700}>Monthly completion</Typography>
          <Typography variant="caption" color="text.secondary">
            {target ? doneTotal + ' of ' + target + ' check-ins · current routine list' : 'No elapsed days with routines'}
          </Typography>
        </Box>
      </Stack>

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7,minmax(0,1fr))', gap: .5 }}>
        {weekdays.map(day => <Typography key={day} variant="caption" color="text.secondary" textAlign="center">{day}</Typography>)}
        {Array.from({ length: firstDay }, (_, i) => <Box key={'empty-' + i} />)}
        {cells.map(cell => {
          const future = cell.date > today
          const color = colors[completionLevel(cell.percent)]
          const active = selectedDate === cell.date
          return <Box key={cell.date} component="button" type="button" disabled={future}
            aria-current={cell.date === today ? 'date' : undefined}
            aria-pressed={active}
            aria-label={cell.date + (future ? ', upcoming' : ', ' + cell.done + ' of ' + routines.length + ' routines complete')}
            onClick={() => setSelectedDate(cell.date)}
            sx={{
              display: 'grid', alignContent: 'center', justifyItems: 'center', minWidth: 0, minHeight: 48, p: .25,
              fontFamily: 'inherit', borderRadius: '8px', cursor: future ? 'default' : 'pointer',
              border: '1px solid', borderColor: active ? color : alpha(color, cell.date === today ? .6 : .17),
              color: future ? 'text.secondary' : 'text.primary', bgcolor: alpha(color, future ? .025 : active ? .20 : .095),
              '&:focus-visible': { outline: '2px solid #8fdfea', outlineOffset: -2 }
            }}>
            <Typography component="span" sx={{ fontSize: '.8rem', fontWeight: 750 }}>{cell.day}</Typography>
            {!future && routines.length > 0 && <Typography component="span" sx={{ fontSize: '.67rem', color, fontWeight: 800 }}>{cell.percent}%</Typography>}
          </Box>
        })}
      </Box>

      <Stack direction="row" flexWrap="wrap" gap={1}>
        {['0%', '1–49%', '50–99%', '100%'].map((label, i) => (
          <Stack key={label} direction="row" alignItems="center" gap={.45}>
            <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: colors[i] }} />
            <Typography variant="caption" color="text.secondary">{label}</Typography>
          </Stack>
        ))}
      </Stack>

      {selected && <Box sx={{ pt: 1, borderTop: '1px solid', borderColor: 'divider' }}>
        <Typography variant="body2" fontWeight={750}>{selected.day} {monthFormat.format(cursor)} · {selected.done}/{routines.length} done</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
          {history.get(selected.date)?.join(', ') || 'No routines checked off.'}
        </Typography>
      </Box>}
    </Stack>
  )
}
