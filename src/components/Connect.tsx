import { useEffect, useState, type ReactNode } from 'react'
import { Alert, Button, Stack, Paper, TextField, Typography } from '@mui/material'
import { android, saveCredentials, token } from '../data/credentials'
import { OWNER, REPO } from '../data/githubService'

export default function Connect({children}: {children: ReactNode}) {
  const [open, setOpen] = useState(android && !token)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const reconnect = () => setOpen(true)
    window.addEventListener('fittrack-auth-error', reconnect)
    return () => window.removeEventListener('fittrack-auth-error', reconnect)
  }, [])
  if (!open) return <>{children}</>

  async function connect(form: FormData) {
    const next = String(form.get('token')).trim()
    setBusy(true)
    setError('')
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15000)
    try {
      const result = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/contents/todo.json`, {
        headers: { Authorization: 'Bearer ' + next }, signal: controller.signal, cache: 'no-store'
      })
      if (!result.ok) {
        setError(result.status === 401 ? 'GitHub rejected this token. Check it or create a new one.'
          : [403, 404].includes(result.status) ? 'Cannot read todo.json. Check repository access and Contents permissions.'
          : 'GitHub returned ' + result.status + '. Try again later.')
        return
      }
      try {
        await saveCredentials(next, String(form.get('groq')).trim())
        window.location.reload()
      } catch {
        setError('Could not save the token on this device.')
      }
    } catch {
      setError('Cannot reach GitHub. Check your internet connection and try again.')
    } finally {
      clearTimeout(timeout)
      setBusy(false)
    }
  }

  return <Stack sx={{ minHeight: '100vh', boxSizing: 'border-box', justifyContent: 'center',
    px: 2, py: 'max(24px, env(safe-area-inset-top), env(safe-area-inset-bottom))' }}>
    <Paper sx={{ width: '100%', maxWidth: 420, mx: 'auto', p: 2.5, boxSizing: 'border-box', borderRadius: 5 }}>
      <Stack spacing={2} component="form" onSubmit={e => { e.preventDefault(); void connect(new FormData(e.currentTarget)) }}>
        <Typography variant="h6">Connect FitTrack</Typography>
        <Typography>Use a fine-grained GitHub token for {OWNER}/{REPO} with read and write access to Contents.</Typography>
        <TextField required name="token" type="password" label="GitHub token" autoComplete="off" />
        <TextField name="groq" type="password" label="Groq key (optional)" helperText="For AI meal estimates" autoComplete="off" />
        {error && <Alert severity="error">{error}</Alert>}
        <Button type="submit" disabled={busy} variant="contained" sx={{ minHeight: 48 }}>
          {busy ? 'Checking access…' : 'Connect'}
        </Button>
      </Stack>
    </Paper>
  </Stack>
}
