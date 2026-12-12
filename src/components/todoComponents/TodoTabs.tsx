import { Tabs, Tab } from '@mui/material'
import TodayRounded from '@mui/icons-material/TodayRounded'
import ChecklistRounded from '@mui/icons-material/ChecklistRounded'
import RepeatRounded from '@mui/icons-material/RepeatRounded'
import DoneAllRounded from '@mui/icons-material/DoneAllRounded'
import FolderOpenRounded from '@mui/icons-material/FolderOpenRounded'

const tabs = [
  { label: 'Today', Icon: TodayRounded },
  { label: 'Tasks', Icon: ChecklistRounded },
  { label: 'Routines', Icon: RepeatRounded },
  { label: 'Done', Icon: DoneAllRounded },
  { label: 'Groups', Icon: FolderOpenRounded }
]

export default function TodoTabs({ tab, onChange }: { tab: number; onChange: (index: number) => void }) {
  return (
    <Tabs
      aria-label="Planner sections"
      value={tab}
      onChange={(_, next: number) => onChange(next)}
      variant="fullWidth"
      sx={{
        mb: 2,
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        '& .MuiTab-root': { minWidth: 0, minHeight: 58, px: 0.25, fontSize: { xs: '0.67rem', sm: '0.78rem' }, textTransform: 'none' }
      }}
    >
      {tabs.map(({ label, Icon }) => <Tab key={label} label={label} icon={<Icon fontSize="small" />} />)}
    </Tabs>
  )
}
