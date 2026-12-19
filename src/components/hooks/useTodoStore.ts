import { useEffect, useState } from "react";
import { retainTasks } from "../../data/taskRetention";

import {
  loadTodoData,
  peekTodoData,
  getTodoData,
  setTodoData,
  syncTodoToGitHub,
} from "../../data/todoDataService";

import { Routine, Todo, Group, TodoStatus } from "../../types/todoModels";

import { recalcStreak } from "../../engine/routinePriorityEngine";
import {
  rescheduleAllNotifications,
} from "../../engine/notificationService";
import { isoNowIST, todayISTString } from "../../utils/istTime";

export function useTodoStore() {
  const [initial] = useState(peekTodoData);
  const [loading, setLoading] = useState(!initial);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const [routines, setRoutines] = useState<Routine[]>(initial?.routines ?? []);
  const [todos, setTodos] = useState<Todo[]>(initial?.todos ?? []);
  const [groups, setGroups] = useState<Group[]>(initial?.groups ?? []);

  // Refresh deadlines at minute boundaries and after Android resumes.
  const [, refresh] = useState(0);
  useEffect(() => {
    let timer: number;
    function tick() {
      clearTimeout(timer);
      refresh(value => value + 1);
      timer = window.setTimeout(tick, 60000 - Date.now() % 60000);
    }
    tick();
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  const todayStr = todayISTString();

  /* ================= LOAD ================= */

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        await loadTodoData();
        if (cancelled) return;

        // Refresh before pruning on open and on the first tick of each IST day.
        const db = getTodoData();
        const retained = retainTasks(db.todos, todayStr);
        if (retained.length !== db.todos.length) {
          saveDb(db.routines, retained, db.groups);
          return;
        }

        setRoutines(db.routines);
        setTodos(db.todos);
        setGroups(db.groups);

        void rescheduleAllNotifications(db.routines, db.todos)
          .catch(error => console.error("Failed to schedule task reminders", error));
      } catch (error) {
        console.error("Failed to load tasks", error);
        if (!cancelled && !initial) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => { cancelled = true; };
  }, [initial, loadAttempt, todayStr]);

  const retryLoad = () => {
    setLoading(true);
    setLoadError(false);
    setLoadAttempt(attempt => attempt + 1);
  };

  /* ================= SAVE ================= */

  const saveDb = (
    nextRoutines: Routine[],
    nextTodos: Todo[],
    nextGroups?: Group[],
  ) => {
    const db = getTodoData();

    const updated = {
      ...db,
      routines: nextRoutines,
      todos: nextTodos,
      groups: nextGroups ?? db.groups,
    };

    setRoutines(nextRoutines);
    setTodos(nextTodos);
    if (nextGroups) setGroups(nextGroups);

    setTodoData(updated);
    void syncTodoToGitHub().catch(() => {});

    // keep notifications in sync with latest data
    void rescheduleAllNotifications(nextRoutines, nextTodos)
      .catch(error => console.error("Failed to update task reminders", error));
  };

  /* ================= ROUTINE TOGGLE ================= */

  const setRoutineStatus = (r: Routine, status: "done" | "missed" | "pending") => {
    const date = todayISTString();
    const next = routines.map(x => {
      if (x.id !== r.id) return x;
      const history = (x.history ?? []).filter(day => day !== date);
      if (status === "done") history.push(date);
      return {
        ...x,
        completedToday: status === "done" ? date : null,
        missedOn: status === "missed" ? date : null,
        history,
        streak: recalcStreak(history),
      };
    });
    saveDb(next, todos);
  };

  /* ================= TODO TOGGLE ================= */

  const toggleTodo = (t: Todo) => {
    const done = t.status === "completed";

    const next = todos.map((x) =>
      x.id === t.id
        ? {
            ...x,
            status: (done ? "pending" : "completed") as TodoStatus,
            completedAt: done ? null : isoNowIST(),
          }
        : x,
    );

    saveDb(routines, next);
  };

  return {
    loading,
    loadError,
    retryLoad,

    routines,
    todos,
    groups,

    setRoutineStatus,
    toggleTodo,

    saveDb,

    todayStr,
  };
}
