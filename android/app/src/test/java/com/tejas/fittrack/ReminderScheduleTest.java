package com.tejas.fittrack;

import org.junit.Test;
import static org.junit.Assert.assertEquals;
import static com.tejas.fittrack.ReminderSchedule.*;

public class ReminderScheduleTest {
    @Test public void overdueStartsAfterDeadlineAndRepeatsDaily() {
        long first = 21001;
        long alarm = timeOf(first, 540);
        assertEquals(alarm, next(alarm - 3 * DAY_MS, 540, -1, first));
        assertEquals(Long.MIN_VALUE, due(alarm - DAY_MS, 540, -1, first));
        assertEquals(Long.MIN_VALUE, due(alarm - 1, 540, -1, first));
        assertEquals(alarm, due(alarm, 540, -1, first));
        assertEquals(alarm + DAY_MS, next(alarm, 540, -1, first));
    }

    @Test public void completionSkipsOnlyToday() {
        long today = 21000;
        long alarm = timeOf(today, 420);
        assertEquals(alarm + DAY_MS, next(alarm - 1, 420, today, 0));
        assertEquals(Long.MIN_VALUE, due(alarm, 420, today, 0));
        assertEquals(alarm + DAY_MS, due(alarm + DAY_MS, 420, today, 0));
    }

    @Test public void recoveryOnlyCatchesUpToday() {
        long alarm = timeOf(21000, 420);
        assertEquals(alarm, due(alarm + 60000, 420, -1, 0));
        assertEquals(Long.MIN_VALUE, due(alarm + DAY_MS - 1, 420, -1, 0));
    }
}
