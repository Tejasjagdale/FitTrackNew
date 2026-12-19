// src/components/progress/AddWeightDialog.tsx
import React, { useEffect, useState } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
  TextField,
  Button
} from '@mui/material'
import { getTodayIndia } from './../../data/progressUtils'

interface WeightDialogProps {
  open: boolean
  initialDate?: string
  weights: Record<string, number>
  onClose: () => void
  onSave: (date: string, weight: number) => void
}

export function AddWeightDialog({
  open,
  initialDate,
  weights,
  onClose,
  onSave
}: WeightDialogProps) {
  const [date, setDate] = useState<string>('')
  const [draft, setDraft] = useState<string>()
  const saved = weights[date]
  const weight = draft ?? String(saved ?? '')

  useEffect(() => {
    if (open) {
      setDate(initialDate || getTodayIndia())
      setDraft(undefined)
    }
  }, [open, initialDate])

  const handleSubmit = () => {
    const w = Number(weight)
    if (!date || Number.isNaN(w) || w <= 0) return
    onSave(date, w)
  }

  return (
    <Dialog className="fit-form-dialog" open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{saved != null ? 'Edit Weight' : 'Add Weight'}</DialogTitle>
      <DialogContent sx={{ pt: 2 }}>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField
            label="Date"
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value)
              setDraft(undefined)
            }}
            InputLabelProps={{ shrink: true }}
            fullWidth
          />
          <TextField
            label="Weight (kg)"
            type="number"
            value={weight}
            inputProps={{ step: 'any', inputMode: 'decimal' }}
            onChange={(e) => setDraft(e.target.value)}
            fullWidth
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={handleSubmit}>
          Save
        </Button>
      </DialogActions>
    </Dialog>
  )
}
