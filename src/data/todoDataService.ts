import { TodoDatabase } from "../types/todoModels";
import { getGitHubService } from "./githubService";

import { createAutoSync } from "./autoSync";

export const todoSync = createAutoSync("fittrack-planner-pending", async (data, message) => {
  const github = getGitHubService();
  if (!github) throw new Error("GitHub not configured");
  await github.updateTodoData(data, message);
});
let inMemoryTodo: TodoDatabase | null = null;
let loadedAt = 0;
let loadingTodo: Promise<TodoDatabase> | undefined;

export const peekTodoData = () => inMemoryTodo;

export async function loadTodoData(): Promise<TodoDatabase> {
  if (loadingTodo) return loadingTodo;
  const pending = todoSync.getPending();
  if (pending) return inMemoryTodo = pending;
  if (import.meta.env.MODE !== 'android' && inMemoryTodo && Date.now() - loadedAt < 15_000) return inMemoryTodo;

  const github = getGitHubService();

  if (!github) {
    throw new Error("GitHub not configured");
  }

  const before = inMemoryTodo;
  loadingTodo = github.fetchTodoData().then(data => {
    const latest: TodoDatabase = todoSync.getPending() ?? (inMemoryTodo !== before && inMemoryTodo ? inMemoryTodo : data as TodoDatabase);
    inMemoryTodo = latest;
    loadedAt = Date.now();
    return latest;
  }).finally(() => { loadingTodo = undefined; });
  return loadingTodo;
}

export function getTodoData(): TodoDatabase {
  if (!inMemoryTodo) {
    throw new Error("Todo data accessed before load");
  }

  return inMemoryTodo;
}

export function setTodoData(data: TodoDatabase) {
  inMemoryTodo = data;
}

export async function syncTodoToGitHub(
  commitMessage = "Update todo data"
) {
  await todoSync.submit(getTodoData(), commitMessage);
}
