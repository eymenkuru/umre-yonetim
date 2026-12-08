package com.nurusiyah.turizm;

import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Display;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        String activeBundleDir = OtaManager.prepareOnStartup(this);
        registerPlugin(AppUpdaterPlugin.class);
        super.onCreate(savedInstanceState);

        if (activeBundleDir != null && getBridge() != null) {
            getBridge().setServerBasePath(activeBundleDir);
        }

        if (OtaManager.isPending(this)) {
            new Handler(Looper.getMainLooper()).postDelayed(() -> {
                if (!isFinishing() && OtaManager.isPending(this)) {
                    OtaManager.rollback(this);
                    recreate();
                }
            }, 12000);
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            Display.Mode[] modes = getDisplay().getSupportedModes();
            Display.Mode highestMode = modes[0];
            for (Display.Mode mode : modes) {
                if (mode.getRefreshRate() > highestMode.getRefreshRate()) {
                    highestMode = mode;
                }
            }
            WindowManager.LayoutParams params = getWindow().getAttributes();
            params.preferredDisplayModeId = highestMode.getModeId();
            getWindow().setAttributes(params);
        }
    }
}