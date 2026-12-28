package com.rashidraihan.sabr;

import android.content.Intent;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "Sticky")
public class StickyPlugin extends Plugin {
    private String done;

    @Override
    public void load() {
        read(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        read(intent);
    }

    /** Remembers a tapped Done button until the web app asks for it. */
    private void read(Intent intent) {
        if (intent == null || (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        String id = intent.getStringExtra("sticky_done");
        if (id == null) return;
        done = id;
        intent.removeExtra("sticky_done");
    }

    @PluginMethod
    public void set(PluginCall call) {
        JSArray items = call.getArray("items", new JSArray());
        StickyReceiver.replace(getContext(), items.toString());
        call.resolve();
    }

    @PluginMethod
    public void takeDone(PluginCall call) {
        JSObject result = new JSObject();
        if (done != null) result.put("taskId", done);
        done = null;
        call.resolve(result);
    }
}
