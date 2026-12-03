package com.nurusiyah.turizm;

import android.content.Context;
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
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {
    private static final String APK_NAME = "NurusiyahPanel-update.apk";
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void downloadApk(PluginCall call) {
        String urlStr = call.getString("url");
        if (urlStr == null || urlStr.trim().isEmpty()) {
            call.reject("Geçersiz APK bağlantısı.");
            return;
        }

        executor.execute(() -> {
            HttpURLConnection conn = null;
            try {
                String currentUrl = urlStr.trim().replace(" ", "%20");
                int redirects = 0;

                while (redirects < 10) {
                    URL url = new URL(currentUrl);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(30000);
                    conn.setRequestProperty("User-Agent", "NurusiyahPanel-Android");
                    conn.connect();

                    int code = conn.getResponseCode();
                    if (code == HttpURLConnection.HTTP_MOVED_TEMP
                            || code == HttpURLConnection.HTTP_MOVED_PERM
                            || code == HttpURLConnection.HTTP_SEE_OTHER
                            || code == 307
                            || code == 308) {
                        String location = conn.getHeaderField("Location");
                        conn.disconnect();
                        if (location == null) {
                            call.reject("Yönlendirme adresi alınamadı.");
                            return;
                        }
                        currentUrl = new URL(url, location).toString();
                        redirects++;
                        continue;
                    }

                    if (code != HttpURLConnection.HTTP_OK) {
                        conn.disconnect();
                        call.reject("APK indirilemedi (HTTP " + code + ").");
                        return;
                    }
                    break;
                }

                if (conn == null) {
                    call.reject("Sunucuya bağlanılamadı.");
                    return;
                }

                long totalBytes = conn.getContentLengthLong();
                File apkFile = new File(getContext().getCacheDir(), APK_NAME);
                if (apkFile.exists()) {
                    apkFile.delete();
                }

                long downloadedBytes = 0;
                long lastNotify = 0;

                try (InputStream input = conn.getInputStream();
                     FileOutputStream output = new FileOutputStream(apkFile)) {
                    byte[] buffer = new byte[8192];
                    int read;
                    while ((read = input.read(buffer)) != -1) {
                        output.write(buffer, 0, read);
                        downloadedBytes += read;
                        long now = System.currentTimeMillis();
                        if (now - lastNotify > 150 || (totalBytes > 0 && downloadedBytes == totalBytes)) {
                            lastNotify = now;
                            int percent = totalBytes > 0
                                    ? (int) Math.min(99, (downloadedBytes * 100) / totalBytes)
                                    : 0;
                            JSObject progress = new JSObject();
                            progress.put("percent", percent);
                            progress.put("downloadedBytes", downloadedBytes);
                            progress.put("totalBytes", totalBytes);
                            notifyListeners("downloadProgress", progress);
                        }
                    }
                    output.flush();
                }

                JSObject result = new JSObject();
                result.put("path", apkFile.getAbsolutePath());
                call.resolve(result);
            } catch (Exception e) {
                call.reject("İndirme hatası: " + e.getMessage());
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }

    @PluginMethod
    public void installApk(PluginCall call) {
        try {
            Context context = getContext();
            File apkFile = new File(context.getCacheDir(), APK_NAME);
            if (!apkFile.exists()) {
                call.reject("İndirilen APK dosyası bulunamadı.");
                return;
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                    && !context.getPackageManager().canRequestPackageInstalls()) {
                Intent permIntent = new Intent(
                        Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + context.getPackageName())
                );
                permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(permIntent);

                JSObject res = new JSObject();
                res.put("installed", false);
                res.put("permissionRequired", true);
                call.resolve(res);
                return;
            }

            Uri apkUri = FileProvider.getUriForFile(
                    context,
                    context.getPackageName() + ".fileprovider",
                    apkFile
            );

            Intent installIntent = new Intent(Intent.ACTION_VIEW);
            installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
            installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            installIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(installIntent);

            JSObject res = new JSObject();
            res.put("installed", true);
            res.put("permissionRequired", false);
            call.resolve(res);
        } catch (Exception e) {
            call.reject("Kurulum başlatılamadı: " + e.getMessage());
        }
    }
}