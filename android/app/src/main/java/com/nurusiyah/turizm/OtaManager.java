package com.nurusiyah.turizm;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

public class OtaManager {
    private static final String PREFS_NAME = "ns_ota_prefs";
    private static final String KEY_ACTIVE_VERSION = "activeVersion";
    private static final String KEY_ACTIVE_DIR = "activeDir";
    private static final String KEY_PREV_VERSION = "prevVersion";
    private static final String KEY_PREV_DIR = "prevDir";
    private static final String KEY_PENDING_VERSION = "pendingVersion";
    private static final String KEY_PENDING_BOOT_COUNT = "pendingBootCount";
    private static final String KEY_STAGED_VERSION = "stagedVersion";
    private static final String KEY_STAGED_DIR = "stagedDir";

    public static File getBundlesRoot(Context context) {
        File dir = new File(context.getFilesDir(), "ota_bundles");
        if (!dir.exists()) {
            dir.mkdirs();
        }
        return dir;
    }

    public static String getNativeVersion(Context context) {
        try {
            PackageInfo info = context.getPackageManager().getPackageInfo(context.getPackageName(), 0);
            return info.versionName != null ? info.versionName : "0.0.0";
        } catch (Exception e) {
            return "0.0.0";
        }
    }

    public static String getActiveBundleVersion(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getString(KEY_ACTIVE_VERSION, null);
    }

    public static int compareSemver(String a, String b) {
        String[] pa = (a == null ? "0" : a.replaceFirst("^[vV]", "")).split("\\.");
        String[] pb = (b == null ? "0" : b.replaceFirst("^[vV]", "")).split("\\.");
        int len = Math.max(pa.length, pb.length);
        for (int i = 0; i < len; i++) {
            int va = i < pa.length ? parseIntSafe(pa[i]) : 0;
            int vb = i < pb.length ? parseIntSafe(pb[i]) : 0;
            if (va > vb) return 1;
            if (va < vb) return -1;
        }
        return 0;
    }

    private static int parseIntSafe(String s) {
        try {
            return Integer.parseInt(s.replaceAll("[^0-9]", ""));
        } catch (Exception e) {
            return 0;
        }
    }

    public static String prepareOnStartup(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String nativeVer = getNativeVersion(context);
        String activeVer = prefs.getString(KEY_ACTIVE_VERSION, null);
        String activeDir = prefs.getString(KEY_ACTIVE_DIR, null);
        String pendingVer = prefs.getString(KEY_PENDING_VERSION, null);
        int bootCount = prefs.getInt(KEY_PENDING_BOOT_COUNT, 0);

        // Yeni bir tam APK kurulduysa eski web paketlerini temizle
        if (activeVer != null && compareSemver(nativeVer, activeVer) >= 0) {
            prefs.edit()
                    .remove(KEY_ACTIVE_VERSION)
                    .remove(KEY_ACTIVE_DIR)
                    .remove(KEY_PREV_VERSION)
                    .remove(KEY_PREV_DIR)
                    .remove(KEY_PENDING_VERSION)
                    .putInt(KEY_PENDING_BOOT_COUNT, 0)
                    .commit();
            deleteRecursive(getBundlesRoot(context));
            return null;
        }

        // Yeni paket bir önceki açılışta onaylanamadan çöktüyse otomatik geri al
        if (pendingVer != null && bootCount >= 1) {
            return rollback(context);
        }

        if (activeVer != null && activeDir != null && compareSemver(activeVer, nativeVer) > 0) {
            File indexFile = new File(activeDir, "index.html");
            if (indexFile.exists()) {
                if (pendingVer != null) {
                    prefs.edit().putInt(KEY_PENDING_BOOT_COUNT, bootCount + 1).commit();
                }
                return activeDir;
            }
            return rollback(context);
        }

        return null;
    }

    public static boolean isPending(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getString(KEY_PENDING_VERSION, null) != null;
    }

    public static void stageBundle(Context context, String version, String dirPath) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
                .putString(KEY_STAGED_VERSION, version)
                .putString(KEY_STAGED_DIR, dirPath)
                .commit();
    }

    public static String activateStaged(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String stagedVer = prefs.getString(KEY_STAGED_VERSION, null);
        String stagedDir = prefs.getString(KEY_STAGED_DIR, null);
        if (stagedVer == null || stagedDir == null) return null;

        File indexFile = new File(stagedDir, "index.html");
        if (!indexFile.exists()) return null;

        String prevVer = prefs.getString(KEY_ACTIVE_VERSION, null);
        String prevDir = prefs.getString(KEY_ACTIVE_DIR, null);

        prefs.edit()
                .putString(KEY_PREV_VERSION, prevVer)
                .putString(KEY_PREV_DIR, prevDir)
                .putString(KEY_ACTIVE_VERSION, stagedVer)
                .putString(KEY_ACTIVE_DIR, stagedDir)
                .putString(KEY_PENDING_VERSION, stagedVer)
                .putInt(KEY_PENDING_BOOT_COUNT, 1)
                .remove(KEY_STAGED_VERSION)
                .remove(KEY_STAGED_DIR)
                .commit();

        return stagedDir;
    }

    public static void confirmReady(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        if (prefs.getString(KEY_PENDING_VERSION, null) == null) return;

        String activeDir = prefs.getString(KEY_ACTIVE_DIR, null);
        String prevDir = prefs.getString(KEY_PREV_DIR, null);

        prefs.edit()
                .remove(KEY_PENDING_VERSION)
                .putInt(KEY_PENDING_BOOT_COUNT, 0)
                .commit();

        cleanupOldBundles(context, activeDir, prevDir);
    }

    public static String rollback(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String nativeVer = getNativeVersion(context);
        String prevVer = prefs.getString(KEY_PREV_VERSION, null);
        String prevDir = prefs.getString(KEY_PREV_DIR, null);

        boolean prevValid = prevVer != null
                && prevDir != null
                && compareSemver(prevVer, nativeVer) > 0
                && new File(prevDir, "index.html").exists();

        SharedPreferences.Editor editor = prefs.edit()
                .remove(KEY_PREV_VERSION)
                .remove(KEY_PREV_DIR)
                .remove(KEY_PENDING_VERSION)
                .putInt(KEY_PENDING_BOOT_COUNT, 0);

        if (prevValid) {
            editor.putString(KEY_ACTIVE_VERSION, prevVer);
            editor.putString(KEY_ACTIVE_DIR, prevDir);
        } else {
            editor.remove(KEY_ACTIVE_VERSION);
            editor.remove(KEY_ACTIVE_DIR);
        }
        editor.commit();

        return prevValid ? prevDir : null;
    }

    private static void cleanupOldBundles(Context context, String activeDir, String prevDir) {
        File root = getBundlesRoot(context);
        File[] children = root.listFiles();
        if (children == null) return;
        for (File child : children) {
            String path = child.getAbsolutePath();
            if (!path.equals(activeDir) && !path.equals(prevDir)) {
                deleteRecursive(child);
            }
        }
    }

    public static void extractZip(File zipFile, File destDir) throws IOException {
        deleteRecursive(destDir);
        if (!destDir.mkdirs() && !destDir.exists()) {
            throw new IOException("Hedef klasör oluşturulamadı.");
        }
        String destCanonical = destDir.getCanonicalPath();

        try (ZipInputStream zis = new ZipInputStream(new BufferedInputStream(new FileInputStream(zipFile)))) {
            ZipEntry entry;
            byte[] buffer = new byte[8192];
            while ((entry = zis.getNextEntry()) != null) {
                String name = entry.getName().replace("\\", "/");
                if (name.isEmpty() || name.contains("..")) {
                    zis.closeEntry();
                    continue;
                }
                File outFile = new File(destDir, name);
                String outCanonical = outFile.getCanonicalPath();
                if (!outCanonical.startsWith(destCanonical + File.separator)
                        && !outCanonical.equals(destCanonical)) {
                    throw new IOException("Geçersiz ZIP dosya yolu.");
                }

                if (entry.isDirectory()) {
                    outFile.mkdirs();
                } else {
                    File parent = outFile.getParentFile();
                    if (parent != null && !parent.exists()) {
                        parent.mkdirs();
                    }
                    try (FileOutputStream fos = new FileOutputStream(outFile)) {
                        int count;
                        while ((count = zis.read(buffer)) != -1) {
                            fos.write(buffer, 0, count);
                        }
                    }
                }
                zis.closeEntry();
            }
        }

        if (!new File(destDir, "index.html").exists()) {
            deleteRecursive(destDir);
            throw new IOException("Güncelleme paketinde index.html bulunamadı.");
        }
    }

    public static void deleteRecursive(File target) {
        if (target == null || !target.exists()) return;
        if (target.isDirectory()) {
            File[] files = target.listFiles();
            if (files != null) {
                for (File f : files) {
                    deleteRecursive(f);
                }
            }
        }
        target.delete();
    }
}