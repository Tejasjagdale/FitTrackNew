import dayjs from "dayjs";
import type { Todo } from "../types/todoModels";

export function retainTasks(tasks: Todo[], todayIST: string): Todo[] {
  const cutoffDay = dayjs(todayIST).subtract(6, "month").format("YYYY-MM-DD");
  const cutoff = Date.parse(cutoffDay + "T00:00:00+05:30");

  return tasks.filter(({ status, completedAt }) => {
    if (status !== "completed" || typeof completedAt !== "string") return true;
    // Only expire tasks with a valid ISO completion timestamp.
    if (!/^\d{4}-\d{2}-\d{2}T/.test(completedAt)) return true;
    const date = completedAt.slice(0, 10);
    if (dayjs(date).format("YYYY-MM-DD") !== date) return true;
    return !(Date.parse(completedAt) < cutoff);
  });
}
