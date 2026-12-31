package com.lockedinsg.game;

import android.net.Uri;
import android.os.Build;
import android.view.WindowManager;

import androidx.browser.trusted.TrustedWebActivityDisplayMode;

/** Opens lockedinsg.com full screen. The game itself lives on the website, so its updates reach the app by themselves. */
public class LauncherActivity extends com.google.androidbrowserhelper.trusted.LauncherActivity {
    /** Every way in (app icon, a friend's invite link) tells the game that it runs inside the app. */
    @Override
    protected Uri getLaunchingUrl() {
        Uri u = super.getLaunchingUrl();
        if (u.getQueryParameter("app") != null) return u;
        return u.buildUpon().appendQueryParameter("app", "play").build();
    }

    /** Use the whole screen, also beside the camera hole. The game keeps its buttons clear of it. */
    @Override
    protected TrustedWebActivityDisplayMode getDisplayMode() {
        int cut = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES : 0;
        return new TrustedWebActivityDisplayMode.ImmersiveMode(true, cut);
    }
}
