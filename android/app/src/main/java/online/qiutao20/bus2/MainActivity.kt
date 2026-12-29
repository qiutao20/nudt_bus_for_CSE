package online.qiutao20.bus2

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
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
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewAssetLoader
import java.io.ByteArrayInputStream
import java.util.concurrent.Executors

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var updateBanner: View
    private lateinit var cacheManager: WebCacheManager

    @Volatile
    private lateinit var assetLoader: WebViewAssetLoader

    private val updateExecutor = Executors.newSingleThreadExecutor()
    private var initialCheckTriggered = false

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        cacheManager = WebCacheManager(applicationContext, BuildConfig.REMOTE_BASE_URL)
        assetLoader = buildAssetLoader()

        webView = findViewById(R.id.webView)
        updateBanner = findViewById(R.id.updateBanner)

        findViewById<Button>(R.id.btnReloadUpdate).setOnClickListener {
            updateBanner.visibility = View.GONE
            assetLoader = buildAssetLoader()
            webView.loadUrl(ENTRY_URL)
        }
        findViewById<ImageButton>(R.id.btnDismissUpdate).setOnClickListener {
            updateBanner.visibility = View.GONE
        }

        configureWebView()
        setupBackNavigation()

        // Immediately load local bundled/cached web app for instant offline-first startup.
        webView.loadUrl(ENTRY_URL)

        // Check for web updates silently in the background if online.
        initialCheckTriggered = true
        triggerBackgroundUpdateCheck(force = true)
    }

    override fun onResume() {
        super.onResume()
        if (initialCheckTriggered) {
            triggerBackgroundUpdateCheck(force = false)
        }
    }

    override fun onDestroy() {
        updateExecutor.shutdownNow()
        webView.destroy()
        super.onDestroy()
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView() {
        webView.settings.apply {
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

        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                val uri = request.url
                if (uri.host == LOCAL_HOST) {
                    return assetLoader.shouldInterceptRequest(uri)
                }
                // Avoid blocking offline startup on optional external feedback SDK.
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
                if (uri.host == LOCAL_HOST) {
                    return false
                }
                openExternalUrl(uri)
                return true
            }
        }
    }

    private fun buildAssetLoader(): WebViewAssetLoader {
        val activeDir = cacheManager.getActiveWebDir()
        val builder = WebViewAssetLoader.Builder()
        if (activeDir != null) {
            // Maps https://appassets.androidplatform.net/web/<file> -> <activeDir>/<file>
            builder.addPathHandler(
                "/web/",
                WebViewAssetLoader.InternalStoragePathHandler(this, activeDir)
            )
        } else {
            // Maps https://appassets.androidplatform.net/web/<file> -> assets/web/<file>
            builder.addPathHandler(
                "/",
                WebViewAssetLoader.AssetsPathHandler(this)
            )
        }
        return builder.build()
    }

    private fun triggerBackgroundUpdateCheck(force: Boolean) {
        if (!isNetworkAvailable()) return
        updateExecutor.execute {
            val result = cacheManager.checkAndUpdate(force = force)
            if (result is WebCacheManager.UpdateResult.Updated) {
                runOnUiThread {
                    if (!isFinishing && !isDestroyed) {
                        updateBanner.visibility = View.VISIBLE
                    }
                }
            }
        }
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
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
        private const val LOCAL_HOST = "appassets.androidplatform.net"
        private const val ENTRY_URL = "https://$LOCAL_HOST/web/index.html"
    }
}
