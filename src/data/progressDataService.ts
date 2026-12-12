// src/data/progressDataService.ts
import { getGitHubService } from './githubService'
import { createAutoSync } from './autoSync'

export const progressSync = createAutoSync('fittrack-progress-pending', async (data, message) => {
  const github = getGitHubService()
  if (!github) throw new Error('GitHub not configured.')
  await github.updateProgressData(data, message)
})

let inMemoryProgress: any = null

/**
 * Load progressData.json from GitHub.
 * Throws if GitHub is not configured or file can't be fetched.
 */
export async function loadProgressData(): Promise<any> {
  const github = getGitHubService()
  if (!github) {
    throw new Error('GitHub not configured. Cannot load progress data.')
  }

  const pending = progressSync.getPending()
  if (pending) return inMemoryProgress = pending

  try {
    const before = inMemoryProgress
    const remote = await github.fetchProgressData()
    const queued = progressSync.getPending()
    if (queued) return inMemoryProgress = queued
    if (inMemoryProgress !== before && inMemoryProgress) return inMemoryProgress
    if (remote?.profile && Object.prototype.hasOwnProperty.call(remote.profile, 'theme')) {
      const { theme: _legacyTheme, ...profile } = remote.profile
      inMemoryProgress = { ...remote, profile }
    } else {
      inMemoryProgress = remote
    }
    return inMemoryProgress
  } catch (err) {
    console.error('❌ Failed to load progressData.json from GitHub:')
    console.error(err)
    throw new Error('Failed to load progress data from GitHub.')
  }
}

/**
 * Return the live in-memory version of progressData.json.
 * loadProgressData() must have been called before.
 */
export function getProgressData(): any {
  if (!inMemoryProgress) {
    throw new Error(
      'Progress data requested before loadProgressData() completed.'
    )
  }
  return inMemoryProgress
}

/**
 * Modify the in-memory JSON.
 * Call syncProgressToGitHub to queue the new snapshot.
 */
export function setProgressData(newData: any) {
  inMemoryProgress = newData
}

/**
 * Push the in-memory progressData.json back to GitHub.
 */
export async function syncProgressToGitHub(
  commitMessage = 'Update progress data'
) {
  if (!inMemoryProgress) throw new Error('No progress data loaded.')
  await progressSync.submit(inMemoryProgress, commitMessage)
}

/**
 * Always true because we always load from GitHub.
 */
export const isProgressLoadedFromGitHub = (): boolean => true

export default {
  loadProgressData,
  getProgressData,
  setProgressData,
  syncProgressToGitHub,
  isProgressLoadedFromGitHub
}
