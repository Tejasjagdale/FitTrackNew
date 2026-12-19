package com.tejas.fittrack;

import org.junit.Test;
import static org.junit.Assert.*;

public class ReminderCopyTest {
    @Test public void overdueLabelsUseCalendarDays() {
        assertEquals("Due yesterday", ReminderCopy.taskLabel(1));
        assertEquals("12 days overdue", ReminderCopy.taskLabel(12));
    }

    @Test public void promptsStayConsistentUntilTheNextDay() {
        for (boolean routine : new boolean[]{true, false}) {
            String prompt = ReminderCopy.prompt(routine, "example", 21000);
            assertEquals(prompt, ReminderCopy.prompt(routine, "example", 21000));
            assertNotEquals(prompt, ReminderCopy.prompt(routine, "example", 21001));
        }
    }
}
