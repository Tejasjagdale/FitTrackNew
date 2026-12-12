import { useSyncExternalStore } from 'react'
import { Typography } from '@mui/material'

interface SyncSource {
  subscribe: (listener: () => void) => () => void
  getStatus: () => 'synced' | 'syncing' | 'pending' | 'memory-only'
}

export default function SyncStatus({ source }: { source: SyncSource }) {
  const status = useSyncExternalStore(source.subscribe, source.getStatus)
  const labels = {
    synced: 'Synced',
    syncing: 'Syncing...',
    pending: 'Saved on device. Retrying sync.',
    'memory-only': 'Waiting for sync. Keep the app open.'
  }
  return <Typography role="status" variant="caption" color="text.secondary">{labels[status]}</Typography>
}
