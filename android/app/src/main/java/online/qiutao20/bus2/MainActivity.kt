package online.qiutao20.bus2

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.graphics.Typeface
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.ImageButton
import android.widget.ImageView
import android.widget.TextView
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.webkit.WebViewAssetLoader
import java.io.ByteArrayInputStream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.Executors

class MainActivity : AppCompatActivity() {

    private lateinit var topBarTitle: TextView
    private lateinit var btnTopRefresh: ImageButton
    private lateinit var campusWebView: WebView
    private lateinit var innerWebView: WebView
    private lateinit var settingsPage: View
    private lateinit var updateBanner: View

    private lateinit var iconTabCampus: ImageView
    private lateinit var labelTabCampus: TextView
    private lateinit var iconTabInner: ImageView
    private lateinit var labelTabInner: TextView
    private lateinit var iconTabSettings: ImageView
    private lateinit var labelTabSettings: TextView

    private lateinit var tvInnerVersion: TextView
    private lateinit var tvCampusVersion: TextView
    private lateinit var tvLastCheckTime: TextView
    private lateinit var tvUpdateStatus: TextView
    private lateinit var btnCheckUpdateNow: Button
    private lateinit var btnClearCache: Button
    private lateinit var btnDefaultCampus: Button
    private lateinit var btnDefaultInner: Button

    private lateinit var webCacheManager: WebCacheManager
    private lateinit var campusCacheManager: WebCacheManager

    @Volatile
    private lateinit var assetLoader: WebViewAssetLoader

    private val updateExecutor = Executors.newSingleThreadExecutor()
    private var initialCheckTriggered = false
    private var currentTab = TAB_INNER

    private val appPrefs by lazy {
        getSharedPreferences(APP_PREFS_NAME, Context.MODE_PRIVATE)
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        webCacheManager = WebCacheManager(
            context = applicationContext,
            remoteBaseUrl = BuildConfig.REMOTE_BASE_URL,
            siteId = "web"
        )
        campusCacheManager = WebCacheManager(
            context = applicationContext,
            remoteBaseUrl = BuildConfig.CAMPUS_REMOTE_BASE_URL,
            siteId = "campus"
        )
        assetLoader = buildAssetLoader()

        bindViews()
        configureWebView(campusWebView)
        configureWebView(innerWebView)
        setupNavigation()
        setupSettingsActions()
        setupBackNavigation()

        // Load both offline-first WebViews immediately for instant tab switching.
        campusWebView.loadUrl(CAMPUS_ENTRY_URL)
        innerWebView.loadUrl(WEB_ENTRY_URL)

        val defaultTab = appPrefs.getInt(KEY_DEFAULT_TAB, TAB_INNER)
        selectTab(if (defaultTab == TAB_CAMPUS) TAB_CAMPUS else TAB_INNER)
        refreshSettingsUi()

        // Check for web updates silently in the background if online.
        initialCheckTriggered = true
        triggerBackgroundUpdateCheck(force = true, userInitiated = false)
    }

    override fun onResume() {
        super.onResume()
        if (initialCheckTriggered) {
            triggerBackgroundUpdateCheck(force = false, userInitiated = false)
        }
    }

    override fun onDestroy() {
        updateExecutor.shutdownNow()
        campusWebView.destroy()
        innerWebView.destroy()
        super.onDestroy()
    }

    private fun bindViews() {
        topBarTitle = findViewById(R.id.topBarTitle)
        btnTopRefresh = findViewById(R.id.btnTopRefresh)
        campusWebView = findViewById(R.id.campusWebView)
        innerWebView = findViewById(R.id.innerWebView)
        settingsPage = findViewById(R.id.settingsPage)
        updateBanner = findViewById(R.id.updateBanner)

        iconTabCampus = findViewById(R.id.iconTabCampus)
        labelTabCampus = findViewById(R.id.labelTabCampus)
        iconTabInner = findViewById(R.id.iconTabInner)
        labelTabInner = findViewById(R.id.labelTabInner)
        iconTabSettings = findViewById(R.id.iconTabSettings)
        labelTabSettings = findViewById(R.id.labelTabSettings)

        tvInnerVersion = findViewById(R.id.tvInnerVersion)
        tvCampusVersion = findViewById(R.id.tvCampusVersion)
        tvLastCheckTime = findViewById(R.id.tvLastCheckTime)
        tvUpdateStatus = findViewById(R.id.tvUpdateStatus)
        btnCheckUpdateNow = findViewById(R.id.btnCheckUpdateNow)
        btnClearCache = findViewById(R.id.btnClearCache)
        btnDefaultCampus = findViewById(R.id.btnDefaultCampus)
        btnDefaultInner = findViewById(R.id.btnDefaultInner)

        findViewById<TextView>(R.id.tvAppVersion).text =
            "${getString(R.string.app_name)} v${BuildConfig.VERSION_NAME}"
    }

    private fun setupNavigation() {
        findViewById<View>(R.id.tabCampus).setOnClickListener { selectTab(TAB_CAMPUS) }
        findViewById<View>(R.id.tabInner).setOnClickListener { selectTab(TAB_INNER) }
        findViewById<View>(R.id.tabSettings).setOnClickListener { selectTab(TAB_SETTINGS) }

        btnTopRefresh.setOnClickListener {
            assetLoader = buildAssetLoader()
            when (currentTab) {
                TAB_CAMPUS -> campusWebView.loadUrl(CAMPUS_ENTRY_URL)
                TAB_INNER -> innerWebView.loadUrl(WEB_ENTRY_URL)
            }
        }

        findViewById<Button>(R.id.btnReloadUpdate).setOnClickListener {
            updateBanner.visibility = View.GONE
            reloadAllWebViews()
        }
        findViewById<ImageButton>(R.id.btnDismissUpdate).setOnClickListener {
            updateBanner.visibility = View.GONE
        }
    }

    private fun setupSettingsActions() {
        btnCheckUpdateNow.setOnClickListener {
            if (!isNetworkAvailable()) {
                showSettingsStatus("当前无网络，已使用本地离线时刻表")
                return@setOnClickListener
            }
            btnCheckUpdateNow.isEnabled = false
            showSettingsStatus("正在检查最新时刻表...")
            triggerBackgroundUpdateCheck(force = true, userInitiated = true)
        }

        btnClearCache.setOnClickListener {
            webCacheManager.clearOnlineCache()
            campusCacheManager.clearOnlineCache()
            reloadAllWebViews()
            refreshSettingsUi()
            showSettingsStatus("已清除在线缓存，恢复为 APK 内置版本")
        }

        btnDefaultCampus.setOnClickListener {
            appPrefs.edit().putInt(KEY_DEFAULT_TAB, TAB_CAMPUS).apply()
            updateDefaultTabButtons()
        }

        btnDefaultInner.setOnClickListener {
            appPrefs.edit().putInt(KEY_DEFAULT_TAB, TAB_INNER).apply()
            updateDefaultTabButtons()
        }

        findViewById<Button>(R.id.btnOpenGithub).setOnClickListener {
            openExternalUrl(Uri.parse(GITHUB_REPO_URL))
        }
        findViewById<Button>(R.id.btnOpenReleases).setOnClickListener {
            openExternalUrl(Uri.parse(GITHUB_RELEASES_URL))
        }
    }

    private fun selectTab(tab: Int) {
        currentTab = tab
        campusWebView.visibility = if (tab == TAB_CAMPUS) View.VISIBLE else View.GONE
        innerWebView.visibility = if (tab == TAB_INNER) View.VISIBLE else View.GONE
        settingsPage.visibility = if (tab == TAB_SETTINGS) View.VISIBLE else View.GONE
        btnTopRefresh.visibility = if (tab == TAB_SETTINGS) View.GONE else View.VISIBLE

        topBarTitle.text = when (tab) {
            TAB_CAMPUS -> getString(R.string.title_campus)
            TAB_INNER -> getString(R.string.title_inner)
            else -> getString(R.string.title_settings)
        }

        val activeColor = ContextCompat.getColor(this, R.color.nav_active)
        val inactiveColor = ContextCompat.getColor(this, R.color.nav_inactive)

        styleTab(iconTabCampus, labelTabCampus, tab == TAB_CAMPUS, activeColor, inactiveColor)
        styleTab(iconTabInner, labelTabInner, tab == TAB_INNER, activeColor, inactiveColor)
        styleTab(iconTabSettings, labelTabSettings, tab == TAB_SETTINGS, activeColor, inactiveColor)

        if (tab == TAB_SETTINGS) {
            refreshSettingsUi()
        }
    }

    private fun styleTab(
        icon: ImageView,
        label: TextView,
        selected: Boolean,
        activeColor: Int,
        inactiveColor: Int
    ) {
        val color = if (selected) activeColor else inactiveColor
        icon.setColorFilter(color)
        label.setTextColor(color)
        label.setTypeface(null, if (selected) Typeface.BOLD else Typeface.NORMAL)
    }

    private fun refreshSettingsUi() {
        val innerVer = webCacheManager.getCurrentVersion() ?: "内置版本"
        val innerSource = if (webCacheManager.isUsingCachedUpdate()) "已热更新" else "APK 内置"
        tvInnerVersion.text = "三号院内：$innerVer（$innerSource）"

        val campusVer = campusCacheManager.getCurrentVersion() ?: "内置版本"
        val campusSource = if (campusCacheManager.isUsingCachedUpdate()) "已热更新" else "APK 内置"
        tvCampusVersion.text = "一三号院：$campusVer（$campusSource）"

        val lastCheck = maxOf(webCacheManager.getLastCheckAt(), campusCacheManager.getLastCheckAt())
        tvLastCheckTime.text = if (lastCheck > 0L) {
            val formatted = SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.getDefault())
                .format(Date(lastCheck))
            "上次检查更新：$formatted"
        } else {
            "上次检查更新：尚未联网检查"
        }

        updateDefaultTabButtons()
    }

    private fun updateDefaultTabButtons() {
        val defaultTab = appPrefs.getInt(KEY_DEFAULT_TAB, TAB_INNER)
        val campusSelected = defaultTab == TAB_CAMPUS

        btnDefaultCampus.setBackgroundResource(
            if (campusSelected) R.drawable.bg_primary_button else R.drawable.bg_secondary_button
        )
        btnDefaultCampus.setTextColor(
            if (campusSelected) ContextCompat.getColor(this, android.R.color.white)
            else ContextCompat.getColor(this, R.color.text_primary)
        )

        btnDefaultInner.setBackgroundResource(
            if (!campusSelected) R.drawable.bg_primary_button else R.drawable.bg_secondary_button
        )
        btnDefaultInner.setTextColor(
            if (!campusSelected) ContextCompat.getColor(this, android.R.color.white)
            else ContextCompat.getColor(this, R.color.text_primary)
        )
    }

    private fun showSettingsStatus(message: String) {
        tvUpdateStatus.text = message
        tvUpdateStatus.visibility = View.VISIBLE
    }

    private fun reloadAllWebViews() {
        assetLoader = buildAssetLoader()
        campusWebView.loadUrl(CAMPUS_ENTRY_URL)
        innerWebView.loadUrl(WEB_ENTRY_URL)
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView(targetWebView: WebView) {
        targetWebView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            cacheMode = WebSettings.LOAD_DEFAULT
            useWideViewPort = true
            loadWithOverviewMode = true
            builtInZoomControls = false
            displayZoomControls = false
            allowFileAccess = false
            allowContentAccess = false
        }

        targetWebView.webChromeClient = WebChromeClient()
        targetWebView.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView, url: String?) {
                super.onPageFinished(view, url)
                // Hide redundant in-page website switchers since native bottom tabs handle switching.
                view.evaluateJavascript(
                    """
                    (function() {
                      if (document.getElementById('native-app-style')) return;
                      var style = document.createElement('style');
                      style.id = 'native-app-style';
                      style.textContent = '.commute-nav, .friendly-links { display: none !important; }';
                      document.head.appendChild(style);
                    })();
                    """.trimIndent(),
                    null
                )
            }

            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                val uri = request.url
                if (uri.host == LOCAL_HOST) {
                    if (uri.path?.startsWith("/campus/api/") == true) {
                        return WebResourceResponse(
                            "application/json",
                            "utf-8",
                            204,
                            "No Content",
                            emptyMap(),
                            ByteArrayInputStream(ByteArray(0))
                        )
                    }
                    return assetLoader.shouldInterceptRequest(uri)
                }
                if (uri.host == "cdn.jsdelivr.net" && !isNetworkAvailable()) {
                    return WebResourceResponse(
                        "application/javascript",
                        "utf-8",
                        ByteArrayInputStream("/* offline */".toByteArray(Charsets.UTF_8))
                    )
                }
                return super.shouldInterceptRequest(view, request)
            }

            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                val uri = request.url
                val host = uri.host?.lowercase()
                if (host == LOCAL_HOST) {
                    return false
                }
                if (host == "nudtbus.online" || host == "www.nudtbus.online") {
                    selectTab(TAB_CAMPUS)
                    return true
                }
                if (host == "bus2.qiutao20.online") {
                    selectTab(TAB_INNER)
                    return true
                }
                openExternalUrl(uri)
                return true
            }
        }
    }

    private fun buildAssetLoader(): WebViewAssetLoader {
        val builder = WebViewAssetLoader.Builder()
        val webActiveDir = webCacheManager.getActiveWebDir()
        if (webActiveDir != null) {
            builder.addPathHandler(
                "/web/",
                WebViewAssetLoader.InternalStoragePathHandler(this, webActiveDir)
            )
        }
        val campusActiveDir = campusCacheManager.getActiveWebDir()
        if (campusActiveDir != null) {
            builder.addPathHandler(
                "/campus/",
                WebViewAssetLoader.InternalStoragePathHandler(this, campusActiveDir)
            )
        }
        builder.addPathHandler(
            "/",
            WebViewAssetLoader.AssetsPathHandler(this)
        )
        return builder.build()
    }

    private fun triggerBackgroundUpdateCheck(force: Boolean, userInitiated: Boolean) {
        if (!isNetworkAvailable()) return
        updateExecutor.execute {
            val webResult = webCacheManager.checkAndUpdate(force = force)
            val campusResult = campusCacheManager.checkAndUpdate(force = force)
            val hasUpdate = webResult is WebCacheManager.UpdateResult.Updated ||
                campusResult is WebCacheManager.UpdateResult.Updated
            val anyFailed = webResult is WebCacheManager.UpdateResult.Failed &&
                campusResult is WebCacheManager.UpdateResult.Failed

            runOnUiThread {
                if (isFinishing || isDestroyed) return@runOnUiThread
                btnCheckUpdateNow.isEnabled = true
                refreshSettingsUi()

                if (hasUpdate) {
                    if (userInitiated) {
                        reloadAllWebViews()
                        showSettingsStatus("已同步最新时刻表并刷新页面")
                    } else {
                        updateBanner.visibility = View.VISIBLE
                    }
                } else if (userInitiated) {
                    if (anyFailed) {
                        showSettingsStatus("检查更新失败，请稍后重试")
                    } else {
                        showSettingsStatus("当前已是最新时刻表")
                    }
                }
            }
        }
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val activeWebView = when (currentTab) {
                    TAB_CAMPUS -> campusWebView
                    TAB_INNER -> innerWebView
                    else -> null
                }
                if (activeWebView != null && activeWebView.canGoBack()) {
                    activeWebView.goBack()
                    return
                }
                val defaultTab = appPrefs.getInt(KEY_DEFAULT_TAB, TAB_INNER)
                if (currentTab != defaultTab) {
                    selectTab(defaultTab)
                    return
                }
                isEnabled = false
                onBackPressedDispatcher.onBackPressed()
            }
        })
    }

    private fun openExternalUrl(uri: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri))
        } catch (_: Exception) {
            // Ignore if no browser is available on the device.
        }
    }

    private fun isNetworkAvailable(): Boolean {
        val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
            ?: return false
        val network = cm.activeNetwork ?: return false
        val caps = cm.getNetworkCapabilities(network) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    companion object {
        private const val APP_PREFS_NAME = "bus_app_prefs"
        private const val KEY_DEFAULT_TAB = "default_tab"
        private const val TAB_CAMPUS = 0
        private const val TAB_INNER = 1
        private const val TAB_SETTINGS = 2

        private const val LOCAL_HOST = "appassets.androidplatform.net"
        private const val WEB_ENTRY_URL = "https://$LOCAL_HOST/web/index.html"
        private const val CAMPUS_ENTRY_URL = "https://$LOCAL_HOST/campus/index.html"
        private const val GITHUB_REPO_URL = "https://github.com/qiutao20/nudt_bus_for_CSE"
        private const val GITHUB_RELEASES_URL = "https://github.com/qiutao20/nudt_bus_for_CSE/releases"
    }
}
