package com.tejas.fittrack;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle state) {
        registerPlugin(PlannerRemindersPlugin.class);
        super.onCreate(state);
    }

    @Override
    public void onResume() {
        super.onResume();
        ReminderReceiver.refresh(this);
    }
}
