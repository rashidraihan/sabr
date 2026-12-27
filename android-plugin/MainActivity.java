package com.rashidraihan.sabr;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Local plugins must be registered before the bridge starts.
        registerPlugin(OpenDocumentPlugin.class);
        registerPlugin(AppUpdatePlugin.class);
        registerPlugin(StickyPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
