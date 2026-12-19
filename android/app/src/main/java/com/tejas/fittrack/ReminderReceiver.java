package com.tejas.fittrack;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import org.json.JSONArray;
import org.json.JSONObject;

public final class ReminderReceiver extends BroadcastReceiver {
    private static final String FIRE = "com.tejas.fittrack.REMINDER";
    private static final String RECOVER = "com.tejas.fittrack.RECOVER";
    private static final String CHANNEL = "fittrack_reminders";
    private static final int NOTIFICATION_ID = 820;
    private static final String PREFS = "fittrack_reminders";
    private static final String DATA = "reminders";
    private static final String NEXT = "next";
    private static final long NEVER = Long.MAX_VALUE;
    static final String OPEN_PLANNER = "com.tejas.fittrack.OPEN_PLANNER";

    @Override
    public void onReceive(Context context, Intent intent) {
        synchronized (ReminderReceiver.class) {
            if (FIRE.equals(intent.getAction())) {
                long expected = prefs(context).getLong(NEXT, NEVER);
                if (intent.getLongExtra(NEXT, NEVER) != expected || expected == NEVER) return;
            }
            advance(context, !FIRE.equals(intent.getAction()) && !RECOVER.equals(intent.getAction()));
        }
    }

    static synchronized void replace(Context context, JSONArray reminders) {
        SharedPreferences prefs = prefs(context);
        String updated = reminders.toString();
        if (updated.equals(prefs.getString(DATA, "[]")) && prefs.getLong(NEXT, NEVER) != NEVER) return;

        JSONArray previous = entries(context);
        if (!prefs.edit().putString(DATA, updated).commit()) {
            throw new IllegalStateException("Could not save reminders");
        }
        createChannel(context);
        long now = System.currentTimeMillis();
        clearFinishedNotifications(context, previous, reminders, ReminderSchedule.dayOf(now));
        refresh(context);
    }

    static synchronized void refresh(Context context) {
        advance(context, true);
    }

    private static void advance(Context context, boolean restoreRecovery) {
        long now = System.currentTimeMillis();
        long scheduled = prefs(context).getLong(NEXT, NEVER);
        // Arm the next alarm before posting any notifications.
        scheduleNext(context, now, restoreRecovery);
        if (scheduled <= now) notifyDue(context, scheduled, now);
    }

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static JSONArray entries(Context context) {
        try {
            return new JSONArray(prefs(context).getString(DATA, "[]"));
        } catch (org.json.JSONException ignored) {
            return new JSONArray();
        }
    }

    private static PendingIntent alarmIntent(Context context, long time) {
        Intent intent = new Intent(context, ReminderReceiver.class).setAction(FIRE).putExtra(NEXT, time);
        return PendingIntent.getBroadcast(context, 41, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static long firstDay(JSONObject item) {
        if (item.optBoolean("routine")) return 0;
        long deadline = item.optLong("deadlineDay");
        return deadline > 0 ? deadline + 1 : NEVER;
    }

    private static void scheduleNext(Context context, long now, boolean restoreRecovery) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        JSONArray entries = entries(context);
        long next = NEVER;
        for (int index = 0; index < entries.length(); index++) {
            JSONObject entry = entries.optJSONObject(index);
            if (entry == null) continue;
            long start = firstDay(entry);
            if (start == NEVER) continue;
            long time = ReminderSchedule.next(now, entry.optInt("minute"), entry.optLong("skipDay", -1), start);
            next = Math.min(next, time);
        }
        prefs(context).edit().putLong(NEXT, next).commit();
        PendingIntent pending = alarmIntent(context, next);
        // Independent daily recovery if the one-shot alarm is lost.
        if (restoreRecovery || next == NEVER) {
            PendingIntent recovery = PendingIntent.getBroadcast(context, 43,
                new Intent(context, ReminderReceiver.class).setAction(RECOVER), PendingIntent.FLAG_IMMUTABLE);
            if (next == NEVER) {
                alarms.cancel(recovery);
                alarms.cancel(pending);
                return;
            }
            long midnight = ReminderSchedule.timeOf(ReminderSchedule.dayOf(now) + 1, 0);
            alarms.setInexactRepeating(AlarmManager.RTC_WAKEUP, midnight, AlarmManager.INTERVAL_DAY, recovery);
        }

        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()) {
                alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pending);
                return;
            }
        } catch (SecurityException ignored) {
            // Exact timing can be revoked between the permission check and scheduling.
        }
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pending);
    }

    private static void createChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(CHANNEL, "Planner reminders", NotificationManager.IMPORTANCE_DEFAULT);
            channel.setDescription("Daily routines and open tasks");
            context.getSystemService(NotificationManager.class).createNotificationChannel(channel);
        }
    }

    private static void clearFinishedNotifications(Context context, JSONArray previous, JSONArray current, long today) {
        java.util.Set<String> active = new java.util.HashSet<>();
        for (int i = 0; i < current.length(); i++) {
            JSONObject item = current.optJSONObject(i);
            if (item != null && firstDay(item) <= today && item.optLong("skipDay", -1) != today) active.add(item.optString("id"));
        }

        NotificationManagerCompat manager = NotificationManagerCompat.from(context);
        for (int i = 0; i < previous.length(); i++) {
            JSONObject item = previous.optJSONObject(i);
            if (item != null && !active.contains(item.optString("id"))) manager.cancel(item.optString("id"), NOTIFICATION_ID);
        }
    }

    private static void notifyDue(Context context, long scheduled, long now) {
        NotificationManagerCompat notifications = NotificationManagerCompat.from(context);
        if (!notifications.areNotificationsEnabled()) return;

        createChannel(context);
        JSONArray entries = entries(context);
        Intent launch = new Intent(context, MainActivity.class)
            .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP)
            .putExtra(OPEN_PLANNER, true);
        PendingIntent tap = PendingIntent.getActivity(context, 42, launch, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);

        for (int index = 0; index < entries.length(); index++) {
            JSONObject entry = entries.optJSONObject(index);
            if (entry == null) continue;
            long due = ReminderSchedule.due(now, entry.optInt("minute"), entry.optLong("skipDay", -1), firstDay(entry));
            if (due < scheduled) continue;

            boolean routine = entry.optBoolean("routine");
            long today = ReminderSchedule.dayOf(now);
            String label = routine ? "Daily routine" : ReminderCopy.taskLabel(today - entry.optLong("deadlineDay"));
            String body = ReminderCopy.prompt(routine, entry.optString("id"), today);
            String title = entry.optString("title");
            NotificationCompat.Builder notification = new NotificationCompat.Builder(context, CHANNEL)
                .setSmallIcon(routine ? R.drawable.ic_stat_alarm : R.drawable.ic_stat_tasks)
                .setColor(routine ? 0xff008577 : 0xff1769ad)
                .setContentTitle(title)
                .setSubText(label)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .addAction(R.drawable.ic_stat_tasks, "Open Planner", tap)
                .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                .setAutoCancel(true)
                .setContentIntent(tap);

            try {
                notifications.notify(entry.optString("id"), NOTIFICATION_ID, notification.build());
            } catch (SecurityException ignored) {
                // Android can revoke permission while reminders are pending.
            }
        }
    }
}
