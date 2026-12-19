import { useSyncExternalStore } from 'react'
import { Typography } from '@mui/material'

import { deviceOnly } from '../data/githubService'
import { todoSync } from '../data/todoDataService'

interface SyncSource {
  subscribe: (listener: () => void) => () => void
  getStatus: () => 'synced' | 'syncing' | 'pending' | 'memory-only'
}

export default function SyncStatus({ source, hideSynced }: { source: SyncSource; hideSynced?: boolean }) {
  const status = useSyncExternalStore(source.subscribe, source.getStatus)
  const local = deviceOnly(source === todoSync ? 'todo.json' : 'progressData.json')
  if (!local && hideSynced && status === 'synced') return null
  const labels = {
    synced: local ? 'On this device' : 'Synced',
    syncing: local ? 'Saving...' : 'Syncing...',
    pending: 'Saved on device. Retrying sync.',
    'memory-only': 'Waiting for sync. Keep the app open.'
  }
  return <Typography role="status" variant="caption" color="text.secondary">{labels[status]}</Typography>
}
