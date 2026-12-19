import { useEffect, useState } from 'react'
import { Alert, Button, Dialog, DialogContent, DialogTitle, IconButton, LinearProgress, MenuItem, Stack, TextField } from '@mui/material'
import Close from '@mui/icons-material/Close'
import Refresh from '@mui/icons-material/Refresh'
import FitnessCenter from '@mui/icons-material/FitnessCenter'
import PlayArrow from '@mui/icons-material/PlayArrow'
import { cachedExercises, loadExercises, source, type Exercise } from '../data/exerciseDatabaseService'

const licenses: Record<number, [string, string]> = {
  1: ['CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/'],
  2: ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
  3: ['CC0', 'https://creativecommons.org/publicdomain/zero/1.0/'],
  4: ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'],
  5: ['ODbL', 'https://opendatacommons.org/licenses/odbl/']
}

function Credit({ item }: { item: Pick<Exercise, 'author' | 'license'> }) {
  const license = licenses[item.license]
  return <small>{item.author} {license && <a href={license[1]} target="_blank" rel="noreferrer">{license[0]}</a>}</small>
}

function Details({ item, close }: { item: Exercise; close: () => void }) {
  const [failed, setFailed] = useState(false)
  return <Dialog open onClose={close} fullWidth maxWidth="sm" className="fit-form-dialog">
    <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
      {item.name}<IconButton aria-label="Close exercise" onClick={close}><Close /></IconButton>
    </DialogTitle>
    <DialogContent className="exercise-detail">
      <p>{[item.category, ...item.muscles, ...item.equipment].join(' · ')}</p>
      {item.video && !failed && <>
        <video controls playsInline preload="none" poster={item.image?.url} src={item.video.url} onError={() => setFailed(true)} />
        <Credit item={item.video} />
      </>}
      {failed && <p>Video unavailable. Try again when connected.</p>}
      {item.image && <>
        {(!item.video || failed) && <img src={item.image.url} alt={item.name} onError={e => { e.currentTarget.hidden = true }} />}
        <Credit item={item.image} />
      </>}
      {item.steps.map((line, index) => <p key={index}>{line}</p>)}
      {!item.steps.length && <p>No written instructions available.</p>}
      <a href={source + item.id + '/'} target="_blank" rel="noreferrer">wger</a> · <Credit item={item} />
    </DialogContent>
  </Dialog>
}

const batch = 12
export default function ExerciseDatabasePage() {
  const [data, setData] = useState(cachedExercises)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [retry, setRetry] = useState(0)
  const [selected, select] = useState<Exercise>()
  const [search, setSearch] = useState('')
  const [muscle, setMuscle] = useState('')
  const [equipment, setEquipment] = useState('')
  const [category, setCategory] = useState('')
  const [videos, setVideos] = useState(false)
  const [limit, setLimit] = useState(batch)

  useEffect(() => {
    const controller = new AbortController()
    setStatus('loading')
    loadExercises(controller.signal, setData, retry > 0).then(
      () => { if (!controller.signal.aborted) setStatus('ready') },
      () => { if (!controller.signal.aborted) setStatus('error') }
    )
    return () => controller.abort()
  }, [retry])

  const query = search.trim().toLowerCase()
  const matches = data.filter(x => (!videos || x.video) && (!category || category === x.category)
    && (!muscle || x.muscles.includes(muscle)) && (!equipment || x.equipment.includes(equipment))
    && (!query || [x.name, x.category, ...x.muscles, ...x.equipment].join(' ').toLowerCase().includes(query)))

  function filter(label: string, value: string, set: (v: string) => void, values: string[]) {
    return <TextField select label={label} value={value} size="small" fullWidth
      onChange={e => { set(e.target.value); setLimit(batch) }}>
      <MenuItem value="">All</MenuItem>
      {[...new Set(values)].sort().map(name => <MenuItem key={name} value={name}>{name}</MenuItem>)}
    </TextField>
  }

  return <Stack spacing={2} sx={{ maxWidth: 940, mx: 'auto', pt: 1 }}>
    <TextField label="Search exercises" type="search" value={search}
      onChange={e => { setSearch(e.target.value); setLimit(batch) }} />
    <div className="exercise-filters">
      {filter('Muscle', muscle, setMuscle, data.flatMap(x => x.muscles))}
      {filter('Equipment', equipment, setEquipment, data.flatMap(x => x.equipment))}
      {filter('Body area', category, setCategory, data.map(x => x.category))}
      <Button variant={videos ? 'contained' : 'outlined'} aria-pressed={videos} startIcon={<PlayArrow />}
        onClick={() => { setVideos(!videos); setLimit(batch) }}>Video only</Button>
    </div>
    {status === 'loading' && <LinearProgress aria-label="Loading exercises" />}
    {status === 'error' && <Alert severity="warning" action={<Button onClick={() => setRetry(retry + 1)}>Retry</Button>}>
      {data.length ? 'Refresh interrupted. Showing available exercises.' : 'Could not load exercises.'}
    </Alert>}
    <Stack direction="row" alignItems="center" justifyContent="space-between">
      <small>{matches.length} exercises · wger</small>
      <IconButton aria-label="Refresh exercises" disabled={status === 'loading'} onClick={() => setRetry(retry + 1)}>
        <Refresh />
      </IconButton>
      <Button onClick={() => { setSearch(''); setCategory(''); setMuscle(''); setEquipment(''); setVideos(false); setLimit(batch) }}>Clear filters</Button>
    </Stack>
    {!matches.length && status === 'ready' && <p>No matches. Try another muscle or clear filters.</p>}
    <div className="exercise-grid">
      {matches.slice(0, limit).map(x => <button key={x.id} className="exercise-card" onClick={() => select(x)}>
        <span><FitnessCenter />{x.image && <img loading="lazy" decoding="async" alt="" src={x.image.thumb}
          onError={e => { e.currentTarget.hidden = true }} />}</span>
        <strong>{x.name}<small>{[x.category, ...x.equipment].join(' · ')}</small></strong>
        {x.video && <PlayArrow color="primary" titleAccess="Video available" />}
      </button>)}
    </div>
    {matches.length > limit && <Button variant="outlined" onClick={() => setLimit(limit + batch)}>Show more</Button>}
    {selected && <Details item={selected} close={() => select(undefined)} />}
  </Stack>
}
