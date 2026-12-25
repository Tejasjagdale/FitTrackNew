import { Box, Checkbox, Chip, IconButton, Paper, Stack, Typography } from '@mui/material'
import { alpha } from '@mui/material/styles'
import AccessTimeRounded from '@mui/icons-material/AccessTimeRounded'
import CheckRounded from '@mui/icons-material/CheckRounded'
import CloseRounded from '@mui/icons-material/CloseRounded'
import EditOutlined from '@mui/icons-material/EditOutlined'
import LocalFireDepartmentRounded from '@mui/icons-material/LocalFireDepartmentRounded'
import { useState } from 'react'
import type { Group, Routine } from '../../types/todoModels'
import RoutineInsightDialog from './RoutineInsightPanel'

interface Props {
  children?: React.ReactNode
  title: string
  done: boolean
  meta?: string
  onToggle: () => void
  missed?: boolean
  onMiss?: () => void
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
  overdue: '#ff656e',
  missed: '#b5bfd1',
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
  children, title, done, meta, onToggle, onEdit, groups = [], groupIds = [], isOverdue, isUrgent,
  streak, routine, missed, onMiss, onRoutineHistoryChange, variant = 'default'
}: Props) {
  const [historyOpen, setHistoryOpen] = useState(false)
  const state = done ? 'done' : missed ? 'missed' : isOverdue ? 'overdue' : isUrgent ? 'urgent' : 'pending'
  const status = variant === 'calendar' ? ({ missed: 'Not done', done: 'Completed', overdue: 'Overdue', urgent: 'Due soon', pending: 'Pending' })[state] : meta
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
        display: 'grid', gridTemplateColumns: routine ? 'minmax(0, 1fr) auto 44px' : '44px minmax(0, 1fr) 44px', alignItems: 'center',
        columnGap: { xs: .5, sm: 1 }, pl: routine ? 1.5 : .5, pr: .5, py: variant === 'calendar' ? .5 : .75,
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
        {!routine && <Checkbox checked={done} onChange={onToggle} icon={marker(false)} checkedIcon={marker(true)}
          inputProps={{ 'aria-label': (done ? 'Reopen ' : 'Complete ') + title }} sx={{ width: 44, height: 44 }} />}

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
          <Typography fontWeight={700} sx={{ fontSize: '.95rem', lineHeight: 1.3, color: done ? 'text.secondary' : 'text.primary',
            textDecoration: done && !routine ? 'line-through' : undefined }}>
            {title}
          </Typography>
          {hasDetails && <Stack direction="row" gap={.6} alignItems="center" flexWrap="wrap" sx={{ mt: .5 }}>
            {status && <Stack component="span" direction="row" alignItems="center" gap={.4} sx={{
              color: accent, fontSize: '.74rem', fontWeight: 650, minWidth: 0
            }}>
              {done ? <CheckRounded sx={{ fontSize: 14 }} /> : missed ? <CloseRounded sx={{ fontSize: 14 }} /> :
                <AccessTimeRounded sx={{
                  fontSize: 14,
                  '@media (prefers-reduced-motion: no-preference)': {
                    animation: isOverdue ? 'overduePulse 2s ease-in-out infinite' : undefined,
                    '@keyframes overduePulse': {
                      '50%': { opacity: .45, transform: 'scale(.9)' },
                      '0%, 100%': { filter: 'drop-shadow(0 0 4px #ff364c)' }
                    }
                  }
                }} />}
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
        {routine && <Stack direction="row" role="group" aria-label={title + ' today'}
          sx={{ bgcolor: 'rgba(4,12,26,.38)', borderRadius: '14px' }}>
          {[
            { label: 'Done', selected: done, action: onToggle, color: accentColors.done, Icon: CheckRounded },
            { label: 'Not done', selected: Boolean(missed), action: onMiss, color: '#ff8891', Icon: CloseRounded }
          ].map(({ label, selected, action, color, Icon }) => (
            <IconButton key={label} aria-label={label + ' - ' + title} aria-pressed={selected}
              onClick={action} sx={{
                width: 44, height: 44, borderRadius: '13px', color: selected ? '#101d30' : color,
                bgcolor: selected ? color : undefined,
                '&:hover': { bgcolor: selected ? color : alpha(color, .12) }
              }}>
              <Icon sx={{ fontSize: 21 }} />
            </IconButton>
          ))}
        </Stack>}
        <IconButton aria-label={'Edit ' + title} onClick={onEdit} sx={{
          width: 44, height: 44, color: 'text.secondary', borderRadius: '10px',
          '&:focus-visible': { outline: '2px solid ' + accent, outlineOffset: -4 }
        }}>
          <EditOutlined fontSize="small" />
        </IconButton>
        {children && <Box sx={{ gridColumn: '1 / -1', minWidth: 0, mx: .75 }}>{children}</Box>}
      </Paper>

      {routine && historyOpen && <RoutineInsightDialog
        open onClose={() => setHistoryOpen(false)} routine={routine} onHistoryChange={onRoutineHistoryChange}
      />}
    </>
  )
}
