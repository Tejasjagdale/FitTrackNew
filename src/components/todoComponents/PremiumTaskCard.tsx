import { Box, Checkbox, Chip, IconButton, Paper, Stack, Typography } from '@mui/material'
import { alpha } from '@mui/material/styles'
import AccessTimeRounded from '@mui/icons-material/AccessTimeRounded'
import CheckRounded from '@mui/icons-material/CheckRounded'
import EditOutlined from '@mui/icons-material/EditOutlined'
import LocalFireDepartmentRounded from '@mui/icons-material/LocalFireDepartmentRounded'
import { useState } from 'react'
import type { Group, Routine } from '../../types/todoModels'
import RoutineInsightDialog from './RoutineInsightPanel'

interface Props {
  title: string
  done: boolean
  meta?: string
  onToggle: () => void
  onEdit: () => void
  groups?: Group[]
  groupIds?: string[]
  isOverdue?: boolean
  isUrgent?: boolean
  streak?: number
  routine?: Routine | null
  onRoutineHistoryChange?: (routineId: string, history: string[]) => void
  variant?: 'default' | 'calendar'
}

const accentColors = {
  done: '#79dcb8',
  overdue: '#ffba91',
  urgent: '#f8d178',
  pending: '#8fdfea'
}

const groupColors = ['#84e4c4', '#aab6ff', '#f4abcf', '#ffd082', '#7bdef8', '#d4afff']
function groupAccent(id: string) {
  let hash = 0
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return groupColors[hash % groupColors.length]
}

export default function PremiumTaskCard({
  title, done, meta, onToggle, onEdit, groups = [], groupIds = [], isOverdue, isUrgent,
  streak, routine, onRoutineHistoryChange, variant = 'default'
}: Props) {
  const [historyOpen, setHistoryOpen] = useState(false)
  const state = done ? 'done' : isOverdue ? 'overdue' : isUrgent ? 'urgent' : 'pending'
  const status = variant === 'calendar' ? ({ done: 'Completed', overdue: 'Overdue', urgent: 'Due soon', pending: 'Pending' })[state] : meta
  const accent = accentColors[state]
  const visibleGroups = groups.filter(group => groupIds?.includes(group.id))
  const hasDetails = Boolean(status || (streak && streak > 0) || visibleGroups.length)
  const marker = (checked: boolean) => (
    <Box component="span" aria-hidden="true" sx={{
      display: 'grid', placeItems: 'center', width: 21, height: 21,
      border: '1.5px solid', borderColor: checked ? accent : alpha(accent, .7), borderRadius: '6px',
      bgcolor: checked ? accent : alpha(accent, .07), color: '#102737'
    }}>
      {checked && <CheckRounded sx={{ fontSize: 16 }} />}
    </Box>
  )

  return (
    <>
      <Paper className="fit-planner-card" elevation={0} sx={{
        position: 'relative',
        display: 'grid', gridTemplateColumns: '44px minmax(0, 1fr) 44px', alignItems: 'center',
        columnGap: { xs: .5, sm: 1 }, px: .5, py: variant === 'calendar' ? .5 : .75,
        borderRadius: '14px', border: '1px solid rgba(154, 194, 225, .18)',
        background: 'linear-gradient(115deg, ' + alpha(accent, .085) + ', transparent 54%), rgba(19, 31, 49, .96)',
        boxShadow: '0 3px 12px rgba(0, 0, 0, .16)',
        '&::before': {
          content: '""', position: 'absolute', pointerEvents: 'none', left: 0, top: 13, bottom: 13,
          width: 2, borderRadius: '0 2px 2px 0', backgroundColor: accent
        },
        '&::after': {
          content: '""', position: 'absolute', pointerEvents: 'none', top: 6, right: 7, width: 9, height: 9,
          borderTop: '1px solid ' + alpha(accent, .45), borderRight: '1px solid ' + alpha(accent, .45),
          borderTopRightRadius: '4px'
        }
      }}>
        <Checkbox checked={done} onChange={onToggle} icon={marker(false)} checkedIcon={marker(true)}
          inputProps={{ 'aria-label': (done ? 'Reopen ' : 'Complete ') + title }} sx={{ width: 44, height: 44 }} />

        <Box
          sx={{
            minWidth: 0, overflowWrap: 'anywhere', py: .25, cursor: routine ? 'pointer' : 'default',
            '&:focus-visible': { outline: '2px solid ' + accent, outlineOffset: 2, borderRadius: '4px' }
          }}
          role={routine ? 'button' : undefined}
          tabIndex={routine ? 0 : undefined}
          aria-label={routine ? 'View history for ' + title : undefined}
          onClick={routine ? () => setHistoryOpen(true) : undefined}
          onKeyDown={routine ? event => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              setHistoryOpen(true)
            }
          } : undefined}
        >
          <Typography fontWeight={700} sx={{ fontSize: '.95rem', lineHeight: 1.3, color: done ? 'text.secondary' : 'text.primary' }}>
            {title}
          </Typography>
          {hasDetails && <Stack direction="row" gap={.6} alignItems="center" flexWrap="wrap" sx={{ mt: .5 }}>
            {status && <Stack component="span" direction="row" alignItems="center" gap={.4} sx={{
              color: accent, fontSize: '.74rem', fontWeight: 650, minWidth: 0
            }}>
              {done ? <CheckRounded sx={{ fontSize: 14 }} /> : <AccessTimeRounded sx={{ fontSize: 14 }} />}
              {status}
            </Stack>}
            {Boolean(streak && streak > 0) && <Stack component="span" direction="row" alignItems="center" gap={.3}
              aria-label={streak + ' day streak'} sx={{ color: '#f8d178', fontSize: '.74rem' }}>
              <LocalFireDepartmentRounded sx={{ fontSize: 14 }} />{streak}
            </Stack>}
            {visibleGroups.map(group => (
              <Chip key={group.id} size="small" label={group.name} variant="outlined" sx={{
                maxWidth: '100%', height: 21, borderRadius: '6px', fontSize: '.71rem', color: groupAccent(group.id),
                borderColor: alpha(groupAccent(group.id), .36), bgcolor: alpha(groupAccent(group.id), .13),
                '& .MuiChip-label': { px: .8 }
              }} />
            ))}
          </Stack>}
        </Box>
        <IconButton aria-label={'Edit ' + title} onClick={onEdit} sx={{
          width: 44, height: 44, color: 'text.secondary', borderRadius: '10px',
          '&:focus-visible': { outline: '2px solid ' + accent, outlineOffset: -4 }
        }}>
          <EditOutlined fontSize="small" />
        </IconButton>
      </Paper>

      {routine && historyOpen && <RoutineInsightDialog
        open onClose={() => setHistoryOpen(false)} routine={routine} onHistoryChange={onRoutineHistoryChange}
      />}
    </>
  )
}
