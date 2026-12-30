package com.codeforyou.games;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.text.InputType;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Locale;
import java.util.Random;

/** بيعرض الألعاب المحفوظة جوّه التطبيق، من غير إنترنت. */
public class MainActivity extends Activity {
    // نطاق محجوز من جوجل للملفات اللي جوّه التطبيق، وما بيطلعش على النت
    static final String HOST = "appassets.androidplatform.net", HUB = "https://" + HOST + "/index.html";
    // جوّه مرحلة: نرجع للمراحل. في شاشة المراحل: نرجع للألعاب. في الصفحة الرئيسية: نقفل.
    static final String BACK = "(()=>{const b=document.getElementById('kb')||document.getElementById('back'),h=document.getElementById('home');if(!b||!h)return 'exit';if(h.hidden){b.click();return 'ok'}return 'hub'})()";
    WebView web;
    FrameLayout root;
    long lastCrash;

    // رسايل التطبيق عربي من اليمين، حتى لو لغة الموبايل إنجليزي
    @Override protected void attachBaseContext(Context base) {
        Configuration c = new Configuration(base.getResources().getConfiguration());
        c.setLocale(new Locale("ar", "EG"));
        super.attachBaseContext(base.createConfigurationContext(c));
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(11, 59, 60));
        addWeb();
        if (Build.VERSION.SDK_INT >= 30) root.setOnApplyWindowInsetsListener((v, in) -> {
            android.graphics.Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsets.CONSUMED;
        });
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::back);
        if (oldWebView()) new AlertDialog.Builder(this).setTitle("محتاجين تحديث صغير").setMessage("الألعاب محتاجة نسخة أحدث من Android System WebView. حدّثه من متجر Google Play وافتح التطبيق تاني.").setPositiveButton("حدّث", (d, w) -> open(Uri.parse("market://details?id=com.google.android.webview"))).setNegativeButton("كمّل", null).show();
        if (state == null || web.restoreState(state) == null) web.loadUrl(HUB);
    }

    void addWeb() {
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(11, 59, 60));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        web.setWebViewClient(new Client());
    }

    boolean oldWebView() {
        PackageInfo p = WebView.getCurrentWebViewPackage();
        try { return p != null && Integer.parseInt(p.versionName.split("\\.")[0]) < 104; } catch (NumberFormatException e) { return false; }
    }

    void back() {
        web.evaluateJavascript(BACK, r -> {
            if ("\"hub\"".equals(r)) web.loadUrl(HUB);
            else if (!"\"ok\"".equals(r)) finish();
        });
    }

    @SuppressWarnings("deprecation") @Override public void onBackPressed() { back(); }
    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }
    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

    void open(Uri u) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); }
        catch (ActivityNotFoundException e) { Toast.makeText(this, "مفيش تطبيق يفتح اللينك ده. رقمنا: 01001163559", Toast.LENGTH_LONG).show(); }
    }

    /** أي لينك بره التطبيق بيستأذن الأهل الأول بسؤال حساب. */
    void askParent(Uri u) {
        Random r = new Random();
        int a = 12 + r.nextInt(8), b = 6 + r.nextInt(4);
        EditText in = new EditText(this);
        in.setInputType(InputType.TYPE_CLASS_NUMBER);
        in.setHint("الإجابة");
        int p = (int) (20 * getResources().getDisplayMetrics().density);
        FrameLayout box = new FrameLayout(this);
        box.setPadding(p, 0, p, 0);
        box.addView(in);
        new AlertDialog.Builder(this).setTitle("لبابا وماما بس").setMessage("عشان نفتح واتساب، كام \u2066" + a + " × " + b + "\u2069؟").setView(box)
            .setPositiveButton("افتح", (d, w) -> {
                int v;
                try { v = Integer.parseInt(in.getText().toString().trim()); } catch (NumberFormatException e) { v = -1; }
                if (v == a * b) open(u); else Toast.makeText(this, "الإجابة مش صح", Toast.LENGTH_SHORT).show();
            }).setNegativeButton("رجوع", null).show();
    }

    class Client extends WebViewClient {
        // لو الموبايل قفل محرك العرض عشان الذاكرة، نفتح الصفحة من جديد بدل ما التطبيق كله يقفل
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            root.removeView(v);
            v.destroy();
            long now = SystemClock.elapsedRealtime();
            if (lastCrash > 0 && now - lastCrash < 15000) { finish(); return true; }
            lastCrash = now;
            addWeb();
            web.loadUrl(HUB);
            return true;
        }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
            Uri u = q.getUrl();
            if (HOST.equals(u.getHost())) return false;
            if ("https".equals(u.getScheme())) askParent(u);
            return true;
        }

        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
            String path = q.getUrl().getPath();
            if (HOST.equals(q.getUrl().getHost()) && path != null && !path.contains("..")) try {
                String t = type(path);
                return new WebResourceResponse(t, t.startsWith("text") ? "utf-8" : null, getAssets().open(path.substring(1)));
            } catch (IOException e) { /* ملف مش موجود */ }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
        }
    }

    static String type(String p) {
        switch (p.substring(p.lastIndexOf('.') + 1)) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "png": return "image/png";
            case "jpg": return "image/jpeg";
            case "woff2": return "font/woff2";
            default: return "application/octet-stream";
        }
    }
}
