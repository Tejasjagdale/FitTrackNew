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
            long now = System.currentTimeMillis();
            if (FIRE.equals(intent.getAction())) {
                long expected = prefs(context).getLong(NEXT, NEVER);
                if (intent.getLongExtra(NEXT, NEVER) != expected || expected == NEVER) return;
                if (now >= expected) notifyDue(context, expected, now);
            }
            scheduleNext(context, now);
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
        long scheduled = prefs.getLong(NEXT, NEVER);
        if (scheduled <= now) notifyDue(context, scheduled, now);
        scheduleNext(context, now);
    }

    static synchronized void refresh(Context context) {
        long now = System.currentTimeMillis();
        long scheduled = prefs(context).getLong(NEXT, NEVER);
        if (scheduled <= now) notifyDue(context, scheduled, now);
        scheduleNext(context, now);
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

    private static void scheduleNext(Context context, long now) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        JSONArray entries = entries(context);
        long next = NEVER;
        for (int index = 0; index < entries.length(); index++) {
            JSONObject entry = entries.optJSONObject(index);
            if (entry == null) continue;
            long time = ReminderSchedule.next(now, entry.optInt("minute"), entry.optLong("skipDay", -1));
            next = Math.min(next, time);
        }
        prefs(context).edit().putLong(NEXT, next).commit();
        PendingIntent pending = alarmIntent(context, next);
        alarms.cancel(pending);
        if (next == NEVER) return;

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
            if (item != null && item.optLong("skipDay", -1) != today) active.add(item.optString("id"));
        }

        NotificationManagerCompat manager = NotificationManagerCompat.from(context);
        for (int i = 0; i < previous.length(); i++) {
            JSONObject item = previous.optJSONObject(i);
            if (item != null && !active.contains(item.optString("id"))) manager.cancel(item.optString("id"), NOTIFICATION_ID);
        }
    }

    private static String reminderText(boolean routine, long deadline, long today) {
        if (routine) return "Daily routine";
        if (deadline == 0) return "Open task";
        if (deadline == today) return "Due today";
        return deadline < today ? "Overdue task" : "Upcoming task";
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
            long deadlineDay = entry.optLong("deadlineDay");
            long due = ReminderSchedule.due(now, entry.optInt("minute"), entry.optLong("skipDay", -1));
            if (due < scheduled) continue;

            boolean routine = entry.optBoolean("routine");
            String body = reminderText(routine, deadlineDay, ReminderSchedule.dayOf(now));
            String title = entry.optString("title");
            NotificationCompat.Builder notification = new NotificationCompat.Builder(context, CHANNEL)
                .setSmallIcon(routine ? R.drawable.ic_stat_alarm : R.drawable.ic_stat_tasks)
                .setColor(routine ? 0xff008577 : 0xff1769ad)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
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
