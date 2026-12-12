import { useState } from 'react'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, LinearProgress, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material'
import FlagOutlined from '@mui/icons-material/FlagOutlined'
import type { DailyPoint, ProfileData } from '../../data/progressTypes'
import { bodyGoalTrend } from '../../data/bodyGoalTrend'
import { todayISTString } from '../../utils/istTime'

type Mode = NonNullable<ProfileData['bodyGoalMode']>
type Goal = Pick<ProfileData, 'bodyGoalMode' | 'bodyGoalStartWeight' | 'goalWeight'>
const dateLabel = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })

export default function BodyGoalCard({ points, profile, onSave }: {
  points: DailyPoint[]; profile: ProfileData; onSave: (goal: Goal) => void
}) {
  const [editing, setEditing] = useState(false)
  const [mode, setMode] = useState<Mode>('fat-loss')
  const [target, setTarget] = useState('')
  const [error, setError] = useState('')
  const today = todayISTString()
  const goal = profile.goalWeight
  const latest = points.filter(point => point.date <= today && Number.isFinite(point.weight) && point.weight > 0).at(-1)
  const activeMode = profile.bodyGoalMode ?? (goal && latest && goal > latest.weight ? 'gain' : 'fat-loss')
  const gain = activeMode === 'gain'
  const trend = bodyGoalTrend(points, today, goal, gain)
  const current = trend.latest?.weight
  const start = profile.bodyGoalStartWeight
  const reached = trend.remaining != null && trend.remaining <= 0
  const percentage = start != null && current != null && goal != null && start !== goal
    ? Math.max(0, Math.min(100, Math.round(100 * (current - start) / (goal - start)))) : undefined
  const averages = trend.weeks.flatMap(week => week.average == null ? [] : [week.average])
  const min = averages.length ? Math.min(...averages) : 0
  const spread = averages.length ? Math.max(.3, Math.max(...averages) - min) : 1

  function editGoal() {
    setMode(activeMode)
    setTarget(goal ? String(goal) : '')
    setError('')
    setEditing(true)
  }

  function saveGoal() {
    const value = Number(target)
    if (!target.trim() || !Number.isFinite(value) || value <= 0) {
      setError('Enter a positive target weight in kilograms.')
      return
    }
    const sameGoal = value === goal && mode === activeMode
    if (!sameGoal && current != null && (mode === 'gain' ? value < current : value > current)) {
      setError(mode === 'gain' ? 'Choose a target at or above your latest weigh-in.' : 'Choose a target at or below your latest weigh-in.')
      return
    }
    onSave({ bodyGoalMode: mode, goalWeight: value, bodyGoalStartWeight: sameGoal ? (start ?? current) : current })
    setEditing(false)
  }

  const forecast = goal == null ? 'Set a weight goal to see an estimate.' :
    reached ? 'At your target weight' :
    !trend.fresh ? 'Log a recent weigh-in to update the forecast.' :
    trend.weeklyPace == null ? 'Add at least 3 weigh-ins spanning 7 days.' :
    trend.directedPace < -.05 ? 'Recent weight is trending away from the target.' :
    trend.directedPace < .05 ? 'Weight is steady. There is no clear arrival date.' :
    !trend.estimate ? 'At this pace, more than a year away.' :
    'Around ' + new Date(trend.estimate + 'T00:00:00Z').toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })

  return (
    <>
      <Paper component="section" sx={{ p: { xs: 1.75, sm: 2.5 }, borderRadius: '20px',
        backgroundImage: 'radial-gradient(ellipse at top right, rgba(109,133,231,.19), transparent 67%)' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1}>
          <Box>
            <Typography component="h2" variant="h6" fontWeight={750}>Body goal</Typography>
            {goal != null && <Typography variant="caption" color="primary.light">{gain ? 'Gain weight' : 'Fat loss'} · {goal} kg target</Typography>}
          </Box>
          <Button variant="outlined" startIcon={<FlagOutlined />} onClick={editGoal}>{goal != null ? 'Edit goal' : 'Set goal'}</Button>
        </Stack>
        <Stack spacing={.7} sx={{ mt: 1.5 }}>
          <Typography variant="caption" color="text.secondary">Estimated arrival</Typography>
          <Typography fontWeight={750} sx={{ fontSize: 'clamp(1rem, 4.6vw, 1.5rem)', lineHeight: 1.2 }}>{forecast}</Typography>
          {trend.weeklyPace != null && <Typography variant="body2" color="text.secondary">
            {trend.weeklyPace > 0 ? '+' : ''}{trend.weeklyPace.toFixed(2)} kg/week over the last 28 days
          </Typography>}
          {trend.remaining != null && trend.remaining > 0 && <Typography variant="body2">{trend.remaining.toFixed(1)} kg to target</Typography>}
          {percentage != null && <LinearProgress variant="determinate" value={percentage} aria-label="Goal progress"
            sx={{ height: 7, borderRadius: 10, mt: .6 }} />}
          {goal != null && <Typography variant="caption" color="text.secondary">
            Forecast assumes your recent pace continues.{gain ? '' : ' Fat Loss mode tracks scale weight as a proxy.'}
          </Typography>}
        </Stack>

        {averages.length >= 2 && <Box component="section" aria-label="Weekly average weight" sx={{ mt: 2, pt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
          <Typography variant="subtitle2" fontWeight={750}>Weekly average weight</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: .65, mt: .75 }}>
            {trend.weeks.map(({ date, average }) => <Stack key={date} spacing={.4} alignItems="center" justifyContent="flex-end">
              <Typography variant="caption" color="text.secondary">{average == null ? '—' : average.toFixed(1) + ' kg'}</Typography>
              <Box aria-hidden="true" sx={{ width: '72%', height: average == null ? 3 : 8 + 40 * (average - min) / spread,
                borderRadius: '6px 6px 2px 2px', background: 'linear-gradient(#aab6fa, #466d9a)' }} />
              <Typography variant="caption" color="text.secondary">{dateLabel.format(new Date(date + 'T00:00:00Z'))}</Typography>
            </Stack>)}
          </Box>
        </Box>}
      </Paper>

      <Dialog className="fit-form-dialog" open={editing} onClose={() => setEditing(false)} fullWidth maxWidth="xs">
        <form onSubmit={event => { event.preventDefault(); saveGoal() }}>
          <DialogTitle>Set your body goal</DialogTitle>
          <DialogContent><Stack spacing={2} sx={{ pt: 1 }}>
            <TextField select label="Mode" value={mode} onChange={event => { setMode(event.target.value as Mode); setError('') }}>
              <MenuItem value="gain">Gain weight</MenuItem>
              <MenuItem value="fat-loss">Fat loss</MenuItem>
            </TextField>
            <TextField label="Target weight (kg)" value={target} onChange={event => { setTarget(event.target.value); setError('') }}
              inputProps={{ inputMode: 'decimal' }} />
            {current != null && <Typography variant="body2" color="text.secondary">Latest weigh-in {current} kg</Typography>}
            {error && <Alert severity="error">{error}</Alert>}
          </Stack></DialogContent>
          <DialogActions><Button onClick={() => setEditing(false)}>Cancel</Button><Button variant="contained" type="submit">Save goal</Button></DialogActions>
        </form>
      </Dialog>
    </>
  )
}
