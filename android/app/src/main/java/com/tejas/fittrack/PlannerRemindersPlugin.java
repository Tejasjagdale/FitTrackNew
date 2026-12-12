package com.tejas.fittrack;

import android.content.Intent;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "PlannerReminders")
public final class PlannerRemindersPlugin extends Plugin {
    @PluginMethod
    public void replace(PluginCall call) {
        JSArray reminders = call.getArray("items");
        if (reminders == null) {
            call.reject("Missing reminders");
            return;
        }

        try {
            ReminderReceiver.replace(getContext(), reminders);
            call.resolve();
        } catch (RuntimeException error) {
            call.reject("Could not schedule reminders", error);
        }
    }

    @PluginMethod
    public void refresh(PluginCall call) {
        ReminderReceiver.refresh(getContext());
        call.resolve();
    }

    @PluginMethod
    public void consumeLaunch(PluginCall call) {
        call.resolve(new JSObject().put("openPlanner", consume(getActivity().getIntent())));
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        if (consume(intent)) notifyListeners("openPlanner", new JSObject(), true);
    }

    private boolean consume(Intent intent) {
        if (intent == null || !intent.getBooleanExtra(ReminderReceiver.OPEN_PLANNER, false)) return false;
        intent.removeExtra(ReminderReceiver.OPEN_PLANNER);
        return true;
    }
}
