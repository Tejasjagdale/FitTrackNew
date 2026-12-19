// src/data/githubService.ts
import { Octokit } from "octokit";
import { token } from "./credentials";

export const OWNER = "Tejasjagdale";
export const REPO = "github-db";

const WORKOUT_FILE = "workoutData.json";
const PROGRESS_FILE = "progressData.json";
const EXERCISE_DB_FILE = "exerciseDatabase.json";
const TODO_FILE = "todo.json";


let octokit: Octokit | null = null;

const personal = import.meta.env.MODE === 'personal'
const deviceKey = (path: string) => 'fittrack.device.' + path
export function deviceOnly(path: string) {
  return personal && (!token || localStorage.getItem(deviceKey(path)) !== null)
}

let snapshot: Promise<Record<string, unknown>> | undefined
async function readDevice(path: string) {
  const saved = localStorage.getItem(deviceKey(path))
  if (saved !== null) return JSON.parse(saved)
  snapshot ??= fetch('/snapshot.json').then(response => response.json() as Promise<Record<string, unknown>>)
  const data = (await snapshot)[path]
  if (!data) throw new Error('Missing device data for ' + path)
  return JSON.parse(JSON.stringify(data))
}

export function isGitHubConfigured(): boolean {
  return personal || Boolean(token);
}

export function getGitHubService() {
  if (!isGitHubConfigured()) return null;

  if (!octokit) {
    octokit = new Octokit({ auth: token });
  }

  const _octokit = octokit;

  /**
   * Fetch ANY JSON file, including large (>1MB).
   */
  async function fetchJSON(path: string) {
    if (deviceOnly(path)) return readDevice(path)
    try {
      // 1) Get metadata
      const res = await _octokit.rest.repos.getContent({
        owner: OWNER,
        repo: REPO,
        path
      });

      // A: If GitHub returns a directory → error
      if (Array.isArray(res.data)) {
        throw new Error(`Expected a file but found a directory at ${path}`);
      }

      const file = res.data as any;

      // B: If content field is present (small file)
      if (file.content && file.encoding === "base64") {
        const decoded = decodeURIComponent(escape(atob(file.content)));
        return JSON.parse(decoded);
      }

      // C: If encoding = none → file is too large, fetch using git_url
      if (file.encoding === "none" && file.sha && file.git_url) {
        const blob = await _octokit.request(`GET ${file.git_url}`);
        const base64 = blob.data.content;
        const text = decodeURIComponent(escape(atob(base64)));
        return JSON.parse(text);
      }

      throw new Error("Unsupported GitHub file encoding or missing content.");
    } catch (err) {
      if (personal && path !== EXERCISE_DB_FILE) {
        const data = await readDevice(path)
        localStorage.setItem(deviceKey(path), JSON.stringify(data))
        return data
      }
      console.error("GitHub fetch failed:", err);
      throw err;
    }
  }

  /**
   * Update any JSON file (small or large).
   */
  async function updateJSON(path: string, data: any, commitMessage: string) {
    if (deviceOnly(path)) {
      localStorage.setItem(deviceKey(path), JSON.stringify(data))
      return
    }
    try {
      const content = btoa(
        unescape(encodeURIComponent(JSON.stringify(data, null, 2)))
      );

      let sha: string | undefined = undefined;
      try {
        const res = await _octokit.rest.repos.getContent({
          owner: OWNER,
          repo: REPO,
          path
        });
        if (!Array.isArray(res.data)) sha = res.data.sha;
      } catch {
        console.warn(`File '${path}' does not exist. Creating new file.`);
      }

      await _octokit.rest.repos.createOrUpdateFileContents({
        owner: OWNER,
        repo: REPO,
        path,
        message: commitMessage,
        content,
        sha
      });
    } catch (err: any) {
      console.error("GitHub update failed:", err);
      throw new Error(err?.message || "Unknown GitHub update error");
    }
  }

return {
  // Workout
  fetchWorkoutData: () => fetchJSON(WORKOUT_FILE),
  updateWorkoutData: (data: any, msg: string) =>
    updateJSON(WORKOUT_FILE, data, msg),

  // Progress
  fetchProgressData: () => fetchJSON(PROGRESS_FILE),
  updateProgressData: (data: any, msg: string) =>
    updateJSON(PROGRESS_FILE, data, msg),

  // Exercise DB
  fetchExerciseDatabase: () => fetchJSON(EXERCISE_DB_FILE),
  updateExerciseDatabase: (data: any, msg: string) =>
    updateJSON(EXERCISE_DB_FILE, data, msg),

  // ✅ TODO (NEW)
  fetchTodoData: () => fetchJSON(TODO_FILE),
  updateTodoData: (data: any, msg: string) =>
    updateJSON(TODO_FILE, data, msg)
};

}
