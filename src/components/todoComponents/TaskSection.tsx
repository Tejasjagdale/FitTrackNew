import { useRef, useState, type ReactNode } from 'react'
import { Box, Button, ButtonBase, Checkbox, IconButton, InputBase, Stack, Typography } from '@mui/material'
import AddRounded from '@mui/icons-material/AddRounded'
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded'
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded'
import CheckRounded from '@mui/icons-material/CheckRounded'
import CloseRounded from '@mui/icons-material/CloseRounded'
import type { Group, Subtask, Todo } from '../../types/todoModels'

const touch = { width: 44, height: 44 }
const caret = (open: boolean) => <ExpandMoreRounded sx={{ transform: open ? 'rotate(180deg)' : undefined }} />

export function TaskSection({ name, tasks, renderTask, onAdd }: {
  name: string
  tasks: Todo[]
  renderTask: (task: Todo) => ReactNode
  onAdd?: (title: string) => void
}) {
  const [open, setOpen] = useState(true)
  const [adding, setAdding] = useState(false)
  const [limit, setLimit] = useState(25)
  return <Stack component="section" spacing={.75}>
    <Stack direction="row" alignItems="center">
      <ButtonBase aria-expanded={open} onClick={() => setOpen(!open)}
        sx={{ flex: 1, minWidth: 0, minHeight: 46, justifyContent: 'start', gap: 1, borderRadius: 2 }}>
        {caret(open)}
        <Typography component="h2" fontSize={17} fontWeight={750} sx={{ overflowWrap: 'anywhere', textAlign: 'left' }}>
          {name}
        </Typography>
        <Box component="span" sx={{ color: 'primary.main', fontSize: 13, fontWeight: 700,
          bgcolor: 'action.selected', px: 1, py: .25, borderRadius: 4 }}>{tasks.length}</Box>
      </ButtonBase>
      {onAdd && <IconButton aria-label={'Add task to ' + name} sx={touch} onClick={() => {
        setAdding(!open || !adding)
        setOpen(true)
      }}>{adding && open ? <CloseRounded /> : <AddRounded />}</IconButton>}
    </Stack>
    {open && adding && onAdd && <Entry label={'New task in ' + name} onSave={onAdd} />}
    {open && tasks.slice(0, limit).map(renderTask)}
    {open && tasks.length > limit && <Button onClick={() => setLimit(limit + 25)}>Show more</Button>}
  </Stack>
}

export function groupTasks(tasks: Todo[], groups: Group[], selected: string[]) {
  const sections = groups.filter(g => !selected.length || selected.includes(g.id))
    .map(group => ({ ...group, tasks: tasks.filter(t => t.groupIds?.includes(group.id)) }))
  if (!selected.length) sections.push({
    id: '', name: 'Ungrouped', tasks: tasks.filter(t => !groups.some(g => t.groupIds?.includes(g.id)))
  })
  return sections.filter(section => section.tasks.length)
}

function Entry({ label, initial, onSave, onCancel }: {
  label: string
  initial?: string
  onSave: (title: string) => void
  onCancel?: () => void
}) {
  const [value, setValue] = useState(initial ?? '')
  const input = useRef<HTMLInputElement>(null)
  return <Stack component="form" direction="row" alignItems="center"
    sx={{ pl: 1.25, bgcolor: 'rgba(4,15,31,.36)', borderRadius: '12px' }}
    onSubmit={e => {
      e.preventDefault()
      if (!value.trim()) return
      onSave(value.trim())
      setValue('')
      input.current?.focus()
    }}>
    <InputBase autoFocus inputRef={input} placeholder={label} inputProps={{ 'aria-label': label, enterKeyHint: 'done' }}
      sx={{ minWidth: 0, flex: 1, height: 46 }} value={value} onChange={e => setValue(e.target.value)} />
    {onCancel && <IconButton aria-label="Cancel edit" onClick={onCancel} sx={touch}><CloseRounded /></IconButton>}
    <IconButton type="submit" aria-label={'Save ' + label} color="primary" disabled={!value.trim()} sx={touch}>
      {onCancel ? <CheckRounded /> : <AddRounded />}
    </IconButton>
  </Stack>
}

export function Checklist({ task, onSave, query }: {
  task: Todo
  onSave: (task: Todo) => void
  query: string
}) {
  const items = task.subtasks ?? []
  const [expanded, setExpanded] = useState(false)
  const [editing, setEditing] = useState('')
  const [removing, setRemoving] = useState('')
  const done = items.filter(item => item.done).length
  const save = (subtasks: Subtask[]) => onSave({ ...task, subtasks })
  const update = (item: Subtask) => save(items.map(x => x.id === item.id ? item : x))
  const match = query && items.some(item => item.title.toLowerCase().includes(query))
  return <Box sx={{ mt: .5, borderTop: '1px solid', borderColor: 'divider' }}>
    <ButtonBase aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
      sx={{ width: '100%', minHeight: 44, px: 1, gap: 1, fontSize: 13, fontWeight: 650,
        color: 'primary.main', borderRadius: 2 }}>
      {items.length ? <>{done}/{items.length} subtasks
        <Box sx={{ flex: 1, height: 4, bgcolor: 'action.selected', borderRadius: 2 }}>
          <Box sx={{ height: '100%', width: 100 * done / items.length + '%', bgcolor: '#87efcf', borderRadius: 2 }} />
        </Box></> : <><AddRounded fontSize="small" />Add subtask<Box sx={{ flex: 1 }} /></>}
      {caret(expanded)}
    </ButtonBase>
    {match && !expanded && <Typography fontSize={13} sx={{ px: 1, overflowWrap: 'anywhere' }}>
      {items.find(item => item.title.toLowerCase().includes(query))?.title}
    </Typography>}
    {expanded && <Stack spacing={.5} sx={{ pb: .75 }}>
      {items.map(item => editing === item.id ?
        <Entry key={item.id} initial={item.title} label="Edit subtask" onCancel={() => setEditing('')}
          onSave={title => { update({ ...item, title }); setEditing('') }} /> :
        <Stack key={item.id} direction="row" alignItems="center">
          <Checkbox checked={item.done} inputProps={{ 'aria-label': item.title }} sx={touch}
            onChange={() => update({ ...item, done: !item.done })} />
          <ButtonBase aria-label={'Edit ' + item.title} onClick={() => { setEditing(item.id); setRemoving('') }}
            sx={{ minHeight: 44, flex: 1, minWidth: 0, justifyContent: 'start', textAlign: 'left',
              overflowWrap: 'anywhere', fontSize: 15, color: item.done ? 'text.secondary' : 'text.primary',
              textDecoration: item.done ? 'line-through' : undefined }}>{item.title}</ButtonBase>
          {removing === item.id ? <>
            <Button color="error" sx={{ minHeight: 44 }} onClick={() => {
              save(items.filter(x => x.id !== item.id))
              setRemoving('')
            }}>Delete</Button>
            <IconButton sx={touch} aria-label="Cancel deletion" onClick={() => setRemoving('')}><CloseRounded /></IconButton>
          </> : <IconButton sx={touch} aria-label={'Delete ' + item.title} onClick={() => setRemoving(item.id)}>
            <DeleteOutlineRounded fontSize="small" />
          </IconButton>}
        </Stack>)}
      <Entry label="Add subtask" onSave={title => save([...items, { id: crypto.randomUUID(), title, done: false }])} />
    </Stack>}
  </Box>
}
