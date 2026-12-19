import SyncStatus from '../components/SyncStatus'
// src/pages/ProgressDashboardPage.tsx
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import {
  Container,
  Box,
  Typography,
  Stack,
  Button,
  Alert,
  Paper,
  Skeleton,
  Tab,
  Tabs,
  TextField,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material'

import {
  loadProgressData,
  getProgressData,
  progressSync,
  setProgressData,
  syncProgressToGitHub
} from '../data/progressDataService'


import {
  ProfileData,
  MeasurementsEntry,
  ProgressDataFile,
  DailyPoint,
  WorkoutLogEntry,
} from '../data/progressTypes'

import {
  sortedDates,
  computeBMI
} from '../data/progressUtils'

import { AddWeightDialog } from '../components/progressComponents/AddWeightDialog'
import { useCelebration } from '../components/useCelebration'
import { AddMeasurementDialog } from '../components/progressComponents/AddMeasurementDialog'
import { MetricChartCard } from '../components/progressComponents/MetricChartCard'
import MonitorWeightOutlined from '@mui/icons-material/MonitorWeightOutlined'
import StraightenRounded from '@mui/icons-material/StraightenRounded'

const NutritionTracker = lazy(() => import('./NutritionTracker'))
const ProgressHistoryGrid = lazy(() => import('../components/progressComponents/ProgressHistoryGrid'))

import { useSearchParams } from 'react-router-dom'
import MacroBreakdown from '../components/progressComponents/MacroBreakdown'
import BodyGoalCard from '../components/progressComponents/BodyGoalCard'
import HistoryRounded from '@mui/icons-material/HistoryRounded'

const dateLabel = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const readableDate = (date: string) => {
  const parsed = new Date(date)
  return Number.isNaN(parsed.getTime()) ? date : dateLabel.format(parsed)
}
const metricLabel = (key: string) => ({
  weight: 'Weight', bodyFat: 'Body fat', fatFreeMass: 'Fat-free mass'
}[key] ?? key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, char => char.toUpperCase()))
const metricUnit = (key: string) => key === 'bodyFat' ? '%' : ['weight', 'fatFreeMass'].includes(key) ? 'kg' : 'in'


export default function ProgressDashboardPage() {
  const [profile, setProfile] = useState<ProfileData>({})
  const [dailyWeight, setDailyWeight] = useState<Record<string, number>>({})
  const [measurements, setMeasurements] =
    useState<Record<string, MeasurementsEntry>>({})
  const [workouts, setWorkouts] = useState<WorkoutLogEntry[]>([])
  const { celebrate, feedback } = useCelebration()
  const [weightDialogOpen, setWeightDialogOpen] = useState(false)
  const [editingWeightDate, setEditingWeightDate] = useState<string | undefined>()

  const [measurementDialogOpen, setMeasurementDialogOpen] = useState(false)
  const [editingMeasurementDate, setEditingMeasurementDate] =
    useState<string | undefined>()


  const [selectedGraph, setSelectedGraph] = useState('weight')
  const [params, setParams] = useSearchParams()
  const section = params.get('view') === 'meals' ? 'meals' : 'overview'
  const [historyOpen, setHistoryOpen] = useState(false)
  const [nutrition, setNutrition] = useState<ProgressDataFile['nutritionTracker']>({})
  function selectSection(view: string) {
    setNutrition(getProgressData().nutritionTracker ?? {})
    setParams(view === 'meals' ? { view } : {})
  }
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  /* ---------------------------------------
     LOAD PROGRESS DATA
  ---------------------------------------- */
  useEffect(() => {
    let cancelled = false

    const run = async () => {
      setLoading(true)
      setLoadError(null)
      try {
        const data = (await loadProgressData()) as ProgressDataFile
        if (cancelled) return

        setProfile(data.profile || {})
        setDailyWeight(data.dailyWeight || {})
        setMeasurements(data.measurements || {})
        setWorkouts(data.workouts || [])
        setNutrition(data.nutritionTracker ?? {})
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load progress data.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    run()
    return () => { cancelled = true }
  }, [loadAttempt])

  function updateProgress(patch: Partial<ProgressDataFile>) {
    setProgressData({ ...getProgressData(), ...patch })
    void syncProgressToGitHub().catch(() => {})
  }

  function updateWeight(date: string, weight: number) {
    const next = { ...getProgressData().dailyWeight, [date]: weight }
    setDailyWeight(next)
    updateProgress({ dailyWeight: next })
  }

  function updateMeasurement(date: string, entry: MeasurementsEntry) {
    const next = { ...getProgressData().measurements, [date]: entry }
    setMeasurements(next)
    updateProgress({ measurements: next })
  }
  /* ---------------------------------------
     DERIVED VALUES
  ---------------------------------------- */
  const dailyPoints: DailyPoint[] = useMemo(() =>
    sortedDates(dailyWeight).map(date => ({
      date,
      weight: dailyWeight[date],
      bmi: computeBMI(dailyWeight[date], profile.heightCm)
    }))
    , [dailyWeight, profile.heightCm])

  const latestDaily = dailyPoints.at(-1)
  const measurementDates = sortedDates(measurements)
  const measurementKeys = [...new Set(measurementDates.flatMap(date => Object.keys(measurements[date])))]
    .filter(key => measurementDates.some(date => Number.isFinite(measurements[date][key as keyof MeasurementsEntry])))
  const chartPoints = selectedGraph === 'weight'
    ? dailyPoints.map(({ date, weight }) => ({ date, value: weight }))
    : measurementDates.map(date => ({ date, value: measurements[date][selectedGraph as keyof MeasurementsEntry] }))
      .filter(point => Number.isFinite(point.value))
  const latestMeasurement = measurementDates.at(-1)
  const previousWeight = dailyPoints.at(-2)
  const change = latestDaily && previousWeight ? Number((latestDaily.weight - previousWeight.weight).toFixed(1)) : undefined
  const lastMealDay = Object.keys(nutrition).filter(date => /^\d{4}-\d{2}-\d{2}$/.test(date)).sort().at(-1)
  const measurementHighlights = measurementKeys.map(key => {
    const entries = measurementDates.map(date => measurements[date][key as keyof MeasurementsEntry]).filter((v): v is number => Number.isFinite(v))
    const value = entries.at(-1)!
    const previous = entries.at(-2)
    return { key, value, delta: previous == null ? undefined : Number((value - previous).toFixed(1)) }
  }).sort((a, b) => Number(b.key === 'waist') - Number(a.key === 'waist')).slice(0, 3)

  function openEntry(type: 'weight' | 'measurements', date?: string) {
    if (type === 'weight') {
      setEditingWeightDate(date)
      setWeightDialogOpen(true)
    } else {
      setEditingMeasurementDate(date)
      setMeasurementDialogOpen(true)
    }
  }

  return (
    <Container disableGutters maxWidth="md">
      <Stack spacing={2.5}>
        {loading ? <Skeleton variant="rounded" height={240} /> : loadError ? (
          <Alert severity="error" action={<Button color="inherit" onClick={() => setLoadAttempt(attempt => attempt + 1)}>Retry</Button>}>
            {loadError}
          </Alert>
        ) : (
          <>
            <Tabs aria-label="Body views" variant="fullWidth" value={section} onChange={(_, value) => selectSection(value)}
              sx={{ bgcolor: 'background.paper', borderRadius: 1.5, border: '1px solid', borderColor: 'divider' }}>
              <Tab label="Overview" value="overview" />
              <Tab label="Meals" value="meals" />
            </Tabs>
            {section === 'meals' ? <Suspense fallback={<Skeleton variant="rounded" height={160} />}><NutritionTracker /></Suspense> : <>
            <Paper sx={{
              p: { xs: 2, sm: 3 },
              borderRadius: 2,
              backgroundImage: 'radial-gradient(ellipse at top right, rgba(77, 209, 215, .21), transparent 70%)'
            }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1}>
                <Typography variant="body2" color="text.secondary">Latest weight</Typography>
                <Stack direction="row" alignItems="center" gap={.5}><SyncStatus source={progressSync} /><Button size="small" startIcon={<HistoryRounded />} onClick={() => setHistoryOpen(true)}>History</Button></Stack>
              </Stack>
              <Stack direction="row" alignItems="baseline" spacing={1} sx={{ my: 0.5 }}>
                <Typography sx={{ fontSize: 'clamp(2.65rem, 11vw, 4.5rem)', fontWeight: 800, lineHeight: 1.07, letterSpacing: '-.06em' }}>
                  {latestDaily ? latestDaily.weight : 'No entries'}
                </Typography>
                {latestDaily && <Typography color="primary.light">kg</Typography>}
              </Stack>
              <Typography variant="body2" color="text.secondary">
                {latestDaily ? readableDate(latestDaily.date) : 'Log your first weigh-in to start tracking.'}
                {change != null && ' ? ' + (change > 0 ? '+' : '') + change.toFixed(1) + ' kg since last entry'}
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'max-content max-content' }, gap: 1, mt: 2 }}>
                <Button variant="contained" startIcon={<MonitorWeightOutlined />} onClick={() => openEntry('weight')}>
                  Log weight
                </Button>
                <Button variant="outlined" startIcon={<StraightenRounded />} onClick={() => openEntry('measurements')}>
                  Measure
                </Button>
              </Box>
              {latestDaily?.bmi != null && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>BMI {latestDaily.bmi.toFixed(1)}{profile.goalWeight ? ' ? Goal ' + profile.goalWeight + ' kg' : ''}</Typography>}
              {latestMeasurement && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>
                Last measured {readableDate(latestMeasurement)}
              </Typography>}
            </Paper>

            <BodyGoalCard points={dailyPoints} profile={profile} onSave={goal => {
              const next = { ...getProgressData().profile, ...goal }
              setProfile(next)
              updateProgress({ profile: next })
            }} />

            {measurementHighlights.length > 0 && <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1 }}>
              {measurementHighlights.map(({ key, value, delta }) => <Paper key={key} sx={{ p: 1.2, borderRadius: '12px' }}>
                <Typography variant="caption" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{metricLabel(key)}</Typography>
                <Typography fontWeight={800}>{value} {metricUnit(key)}</Typography>
                {delta != null && <Typography variant="caption" color="primary.light">{delta > 0 ? '+' : ''}{delta.toFixed(1)} vs last</Typography>}
              </Paper>)}
            </Box>}
              <Stack spacing={1.5}>
                <TextField select fullWidth label="Trend metric" value={selectedGraph} onChange={e => setSelectedGraph(e.target.value)}>
                  {['weight', ...measurementKeys].map(key => <MenuItem key={key} value={key}>{metricLabel(key)}</MenuItem>)}
                </TextField>
                {chartPoints.length ? (
                  <MetricChartCard key={selectedGraph} title={metricLabel(selectedGraph)} metricKey={selectedGraph}
                    unit={metricUnit(selectedGraph)} data={chartPoints} goalValue={selectedGraph === 'weight' ? profile.goalWeight : undefined} />
                ) : (
                  <Paper sx={{ p: 3, textAlign: 'center' }}>
                    <Typography fontWeight={700}>Your trend starts here</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Log an entry to see it on the chart.</Typography>
                  </Paper>
                )}
              </Stack>
            <MacroBreakdown totals={lastMealDay ? nutrition[lastMealDay] : undefined}
              date={lastMealDay ? readableDate(lastMealDay) : undefined} onOpenMeals={() => selectSection('meals')} />
            </>}
            <Dialog className="fit-form-dialog" open={historyOpen} onClose={() => setHistoryOpen(false)} fullWidth maxWidth="lg">
              <DialogTitle>Body log history</DialogTitle>
              <DialogContent>
                <Suspense fallback={<Skeleton variant="rounded" height={140} />}><ProgressHistoryGrid dailyWeight={dailyWeight} measurements={measurements} workouts={workouts}
                  onUpdateWeight={updateWeight} onUpdateMeasurement={updateMeasurement}
                  onUpdateWorkout={(index, updated) => {
                    const next = [...(getProgressData().workouts ?? [])]
                    next[index] = updated
                    setWorkouts(next)
                    updateProgress({ workouts: next })
                  }}
                /></Suspense>
              </DialogContent>
              <DialogActions><Button onClick={() => setHistoryOpen(false)}>Close</Button></DialogActions>
            </Dialog>
          </>
        )}
      </Stack>

      {feedback}
      {/* DIALOGS */}
      <AddWeightDialog
        open={weightDialogOpen}
        initialDate={editingWeightDate}
        weights={dailyWeight}
        onClose={() => {
          setWeightDialogOpen(false)
          setEditingWeightDate(undefined)
        }}
        onSave={(date, weight) => {
          updateWeight(date, weight)
          celebrate(dailyWeight[date] != null ? 'Weight updated' : 'Weight logged')
          setWeightDialogOpen(false)
          setEditingWeightDate(undefined)
        }}
      />

      <AddMeasurementDialog
        open={measurementDialogOpen}
        date={editingMeasurementDate}
        measurements={measurements}
        weights={dailyWeight}
        onClose={() => {
          setMeasurementDialogOpen(false)
          setEditingMeasurementDate(undefined)
        }}
        onSave={(date, data) => {
          updateMeasurement(date, data)
          celebrate(measurements[date] ? 'Measurements updated' : 'Measurements logged')
          setMeasurementDialogOpen(false)
          setEditingMeasurementDate(undefined)
        }}
        profile={profile}
        latestWeight={latestDaily?.weight}
      />
    </Container>
  )
}
