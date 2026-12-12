import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Alert, Box, Button, IconButton, Snackbar, Stack, Tooltip } from '@mui/material'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import ChecklistRounded from '@mui/icons-material/ChecklistRounded'
import FitnessCenterRounded from '@mui/icons-material/FitnessCenterRounded'
import RestaurantRounded from '@mui/icons-material/RestaurantRounded'
import ShowChartRounded from '@mui/icons-material/ShowChartRounded'
import AccountCircleOutlined from '@mui/icons-material/AccountCircleOutlined'
import { ProfileDialog } from './progressComponents/ProfileDialog'
import { getProgressData, loadProgressData, setProgressData, syncProgressToGitHub } from '../data/progressDataService'
import { isGitHubConfigured } from '../data/githubService'
import { Capacitor } from '@capacitor/core'
import type { ProfileData } from '../data/progressTypes'

const trainingPaths = ['/today', '/workout-playlist', '/variant', '/exercise-database']

const destinations = [
  { to: '/todo', label: 'Planner', Icon: ChecklistRounded, paths: ['/todo'] },
  { to: '/progress', label: 'Body', Icon: ShowChartRounded, paths: ['/progress'] },
  { to: '/today', label: 'Workouts', Icon: FitnessCenterRounded, paths: trainingPaths },
  { to: '/diet', label: 'Meals', Icon: RestaurantRounded, paths: ['/diet'] },
]

export default function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [profile, setProfile] = useState<ProfileData | null>(null)
  const [profileBusy, setProfileBusy] = useState(false)
  const [profileError, setProfileError] = useState(false)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android') return
    let cancelled = false
    let removeListener: (() => Promise<void>) | undefined
    const openPlanner = () => { if (!cancelled) navigate('/todo') }
    void import('../engine/notificationService').then(async ({ plannerReminders }) => {
      if (cancelled) return
      const listener = await plannerReminders.addListener('openPlanner', openPlanner)
      if (cancelled) return listener.remove()
      removeListener = () => listener.remove()
      if ((await plannerReminders.consumeLaunch()).openPlanner) openPlanner()
    }).catch(error => console.error('Could not handle reminder routing', error))

    return () => {
      cancelled = true
      void removeListener?.()
    }
  }, [navigate])

  async function openProfile() {
    setProfileBusy(true)
    setProfileError(false)
    try {
      let data
      try {
        data = getProgressData()
      } catch {
        data = await loadProgressData()
      }
      setProfile(data.profile ?? {})
    } catch {
      setProfileError(true)
    } finally {
      setProfileBusy(false)
    }
  }

  async function saveProfile(updated: ProfileData) {
    if (profileBusy) return
    setProfileBusy(true)
    setProfileError(false)
    try {
      setProgressData({ ...getProgressData(), profile: updated })
      await syncProgressToGitHub('Update profile')
      setProfile(null)
    } catch {
      setProfileError(true)
    } finally {
      setProfileBusy(false)
    }
  }

  return (
    <div className="fit-shell">
      <header className="fit-masthead">
        <Link to="/todo" className="fit-brand">
          <img src="/favicon.png" alt="" width="32" height="32" />
          <span>FitTrack</span>
        </Link>
        <Tooltip title={isGitHubConfigured() ? 'Edit profile' : 'Configure GitHub to edit your profile'}>
          <span className="fit-profile">
            <IconButton aria-label="Edit profile" disabled={profileBusy || !isGitHubConfigured()} onClick={openProfile}>
              <AccountCircleOutlined />
            </IconButton>
          </span>
        </Tooltip>
      </header>

      <nav className="fit-dock" aria-label="Main navigation">
        {destinations.map(({ to, label, Icon, paths }) => (
          <Link key={to} to={to} aria-current={paths.includes(pathname) ? 'page' : undefined}>
            <Icon aria-hidden="true" />
            <span>{label}</span>
          </Link>
        ))}
      </nav>

      <Box component="main" className="fit-main" aria-label={destinations.find(item => item.paths.includes(pathname))?.label}>
        {trainingPaths.includes(pathname) && (
          <Stack component="nav" aria-label="Training tools" className="fit-training-nav">
            {[
              ['/today', 'Today'],
              ['/workout-playlist', 'Playlists'],
              ['/variant', 'Workout plans'],
              ['/exercise-database', 'Exercise library']
            ].map(([to, label]) => (
              <Button key={to} component={NavLink} to={to} variant={pathname === to ? 'outlined' : 'text'}>
                {label}
              </Button>
            ))}
          </Stack>
        )}
        {children}
      </Box>

      {profile && <ProfileDialog open initial={profile} onClose={() => { if (!profileBusy) setProfile(null) }} onSave={saveProfile} />}
      <Snackbar open={profileError} autoHideDuration={6000} onClose={() => setProfileError(false)}>
        <Alert severity="error" onClose={() => setProfileError(false)}>
          Could not load or save your profile. Check your GitHub connection and try again.
        </Alert>
      </Snackbar>
    </div>
  )
}
