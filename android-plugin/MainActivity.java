package com.rashidraihan.sabr;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Local plugins must be registered before the bridge starts.
        registerPlugin(OpenDocumentPlugin.class);
        registerPlugin(AppUpdatePlugin.class);
        registerPlugin(StickyPlugin.class);
        super.onCreate(savedInstanceState);
        // No scroll indicator drawn over the opening screen or the full-screen pictures.
        getBridge().getWebView().setVerticalScrollBarEnabled(false);
        getBridge().getWebView().setHorizontalScrollBarEnabled(false);

        // System back on an item's edit screen returns to the previous screen, not out of the app.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView web = getBridge().getWebView();
                String url = web.getUrl();
                if (url != null && url.contains("/tasks/") && web.canGoBack()) web.goBack();
                else finish();
            }
        });
    }
}
