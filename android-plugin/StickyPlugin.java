package com.rashidraihan.sabr;

import com.getcapacitor.JSArray;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "Sticky")
public class StickyPlugin extends Plugin {
    @PluginMethod
    public void set(PluginCall call) {
        JSArray items = call.getArray("items", new JSArray());
        StickyReceiver.replace(getContext(), items.toString());
        call.resolve();
    }
}
