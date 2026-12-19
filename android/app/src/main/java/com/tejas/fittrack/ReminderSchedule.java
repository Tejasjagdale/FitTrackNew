package com.tejas.fittrack;

final class ReminderSchedule {
    static final long DAY_MS = 86_400_000L;
    private static final long INDIA_OFFSET_MS = 19_800_000L;
    private static final long MINUTE_MS = 60_000L;

    private ReminderSchedule() {}

    static long dayOf(long time) {
        return Math.floorDiv(time + INDIA_OFFSET_MS, DAY_MS);
    }

    static long timeOf(long day, int minute) {
        return day * DAY_MS - INDIA_OFFSET_MS + minute * MINUTE_MS;
    }

    static long next(long now, int minute, long skipDay, long firstDay) {
        long day = Math.max(dayOf(now), firstDay);
        if (timeOf(day, minute) <= now) day++;
        if (day == skipDay) day++;
        return timeOf(day, minute);
    }

    static long due(long now, int minute, long skipDay, long firstDay) {
        long day = dayOf(now);
        long time = timeOf(day, minute);
        return day < firstDay || day == skipDay || time > now ? Long.MIN_VALUE : time;
    }
}
