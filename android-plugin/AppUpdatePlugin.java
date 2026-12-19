package com.rashidraihan.sabr;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Downloads a new Sabr APK from this app's own GitHub releases and hands it to Android's
 * installer, so updating never depends on a browser. Android still asks the person to tap
 * Update; a sideloaded app can't replace itself silently.
 */
@CapacitorPlugin(name = "AppUpdate")
public class AppUpdatePlugin extends Plugin {

    private static final String ALLOWED_PREFIX = "https://github.com/rashidraihan/sabr/";
    private boolean busy = false;

    @PluginMethod
    public void install(final PluginCall call) {
        final String url = call.getString("url");
        if (url == null || !url.startsWith(ALLOWED_PREFIX)) {
            call.reject("That link isn't allowed");
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && !getContext().getPackageManager().canRequestPackageInstalls()) {
            // Android makes the person switch this on once, in a settings screen.
            Intent settings = new Intent(
                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + getContext().getPackageName()));
            settings.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(settings);
            call.reject("Allow installing from Sabr, then try again", "NEEDS_PERMISSION");
            return;
        }
        synchronized (this) {
            if (busy) {
                call.reject("Already downloading", "BUSY");
                return;
            }
            busy = true;
        }
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    File apk = download(url);
                    launchInstaller(apk);
                    call.resolve();
                } catch (Exception e) {
                    call.reject("Download failed");
                } finally {
                    synchronized (AppUpdatePlugin.this) {
                        busy = false;
                    }
                }
            }
        }).start();
    }

    private File download(String address) throws Exception {
        File dir = new File(getContext().getCacheDir(), "updates");
        if (!dir.exists() && !dir.mkdirs()) {
            throw new Exception("No cache folder");
        }
        File part = new File(dir, "sabr.apk.part");
        File apk = new File(dir, "sabr.apk");
        HttpURLConnection conn = (HttpURLConnection) new URL(address).openConnection();
        conn.setConnectTimeout(15000);
        conn.setReadTimeout(30000);
        conn.setInstanceFollowRedirects(true);
        InputStream in = null;
        FileOutputStream out = null;
        try {
            if (conn.getResponseCode() != 200) {
                throw new Exception("Server answered " + conn.getResponseCode());
            }
            long total = conn.getContentLengthLong();
            in = conn.getInputStream();
            out = new FileOutputStream(part);
            byte[] buffer = new byte[32768];
            long done = 0;
            int lastPercent = -1;
            int read;
            while ((read = in.read(buffer)) != -1) {
                out.write(buffer, 0, read);
                done += read;
                if (total > 0) {
                    int percent = (int) (done * 100 / total);
                    if (percent != lastPercent) {
                        lastPercent = percent;
                        JSObject progress = new JSObject();
                        progress.put("percent", percent);
                        notifyListeners("progress", progress);
                    }
                }
            }
            out.flush();
            if ((total > 0 && done != total) || done < 1000000) {
                throw new Exception("Incomplete download");
            }
        } finally {
            if (out != null) {
                try {
                    out.close();
                } catch (Exception ignored) {
                }
            }
            if (in != null) {
                try {
                    in.close();
                } catch (Exception ignored) {
                }
            }
            conn.disconnect();
        }
        if (apk.exists() && !apk.delete()) {
            throw new Exception("Couldn't replace the old download");
        }
        if (!part.renameTo(apk)) {
            throw new Exception("Couldn't save the download");
        }
        return apk;
    }

    private void launchInstaller(File apk) {
        Uri uri = FileProvider.getUriForFile(
                getContext(), getContext().getPackageName() + ".fileprovider", apk);
        final Intent intent = new Intent(Intent.ACTION_VIEW);
        intent.setDataAndType(uri, "application/vnd.android.package-archive");
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
    }
}
