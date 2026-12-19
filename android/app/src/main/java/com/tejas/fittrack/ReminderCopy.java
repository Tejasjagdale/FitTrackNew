package com.tejas.fittrack;

final class ReminderCopy {
    private static final String[] ROUTINES = {
        "Ready to start? Give it two minutes.",
        "Busy day? A shorter version counts too.",
        "Already finished? Check it off for today.",
        "What’s one small step you can take right now?"
    };
    private static final String[] TASKS = {
        "Can you take the first step today?",
        "Plans changed? Pick a new deadline in Planner.",
        "Already done? Check it off to clear this reminder.",
        "Got five minutes to move this forward?"
    };

    private ReminderCopy() {}

    static String taskLabel(long daysLate) {
        return daysLate == 1 ? "Due yesterday" : daysLate + " days overdue";
    }

    static String prompt(boolean routine, String id, long day) {
        String[] prompts = routine ? ROUTINES : TASKS;
        return prompts[(int) Math.floorMod(day + id.hashCode(), (long) prompts.length)];
    }
}
