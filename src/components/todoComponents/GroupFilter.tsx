import { useState } from 'react'
import {
  Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControlLabel, IconButton, Stack
} from '@mui/material'
import CloseRounded from '@mui/icons-material/CloseRounded'
import FilterListRounded from '@mui/icons-material/FilterListRounded'
import type { Group } from '../../types/todoModels'

interface Props {
  groups: Group[]
  selected: string[]
  onApply: (ids: string[]) => void
}

export default function GroupFilter({ groups, selected, onApply }: Props) {
  const [draft, setDraft] = useState<string[] | null>(null)
  const close = () => setDraft(null)
  const apply = (ids: string[]) => {
    onApply(ids)
    close()
  }

  return <>
    <Button variant={selected.length ? 'contained' : 'outlined'} startIcon={<FilterListRounded />}
      aria-haspopup="dialog" aria-expanded={draft !== null} onClick={() => setDraft(selected)}
      sx={{ px: 1.5, height: 50, flexShrink: 0 }}>
      Groups{selected.length ? ' (' + selected.length + ')' : ''}
    </Button>
    <Dialog open={draft !== null} onClose={close} maxWidth="xs" aria-labelledby="group-filter-title">
      <DialogTitle id="group-filter-title" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: .5 }}>
        Filter by group
        <IconButton aria-label="Close group filter" onClick={close} sx={{ width: 48, height: 48 }}>
          <CloseRounded />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ py: 1, px: 2 }}>
        <Stack gap={.5}>
          {groups.map(group => {
            const checked = draft?.includes(group.id) ?? false
            return <FormControlLabel key={group.id} label={group.name}
              sx={{ m: 0, minHeight: 48, borderRadius: '12px', pr: 1, overflowWrap: 'anywhere',
                bgcolor: checked ? 'action.selected' : 'transparent' }}
              control={<Checkbox checked={checked} onChange={(_, next) => setDraft(current =>
                next ? [...(current ?? []), group.id] : (current ?? []).filter(id => id !== group.id)
              )} />} />
          })}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button disabled={!selected.length && !draft?.length} onClick={() => apply([])}>Clear all</Button>
        <Button variant="contained" sx={{ flex: 1 }} onClick={() => apply(draft ?? [])}>Apply</Button>
      </DialogActions>
    </Dialog>
  </>
}
