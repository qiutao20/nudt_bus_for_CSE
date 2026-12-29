package online.qiutao20.bus2

import android.content.Context
import android.util.Log
import org.json.JSONObject
import java.io.BufferedInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.security.MessageDigest
import java.util.concurrent.atomic.AtomicBoolean

class WebCacheManager(
    private val context: Context,
    private val remoteBaseUrl: String,
    private val siteId: String = "web",
    private val bundledAssetsSubdir: String = siteId
) {
    data class ManifestFile(
        val path: String,
        val sha256: String,
        val size: Long
    )

    data class WebManifest(
        val version: String,
        val updatedAt: String,
        val files: List<ManifestFile>
    )

    sealed class UpdateResult {
        object UpToDate : UpdateResult()
        object Skipped : UpdateResult()
        data class Updated(val version: String) : UpdateResult()
        data class Failed(val reason: String) : UpdateResult()
    }

    private val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    private val keyActiveVersion = "${siteId}_active_version"
    private val keyLastBundledVersion = "${siteId}_last_bundled_version"
    private val keyLastCheckAt = "${siteId}_last_check_at"
    private val versionsRoot = File(context.filesDir, "${siteId}_versions")
    private val stagingRoot = File(context.filesDir, "${siteId}_staging")
    private val updating = AtomicBoolean(false)

    init {
        reconcileBundledVersion()
    }

    private fun reconcileBundledVersion() {
        val bundled = readBundledVersion() ?: return
        val lastBundled = prefs.getString(keyLastBundledVersion, null)
        if (lastBundled != null && lastBundled != bundled) {
            // APK was upgraded with new bundled web assets: prefer them until a newer online version is fetched.
            prefs.edit()
                .remove(keyActiveVersion)
                .putString(keyLastBundledVersion, bundled)
                .apply()
        } else if (lastBundled == null) {
            prefs.edit()
                .putString(keyLastBundledVersion, bundled)
                .apply()
        }
    }

    fun getActiveWebDir(): File? {
        val activeVersion = prefs.getString(keyActiveVersion, null) ?: return null
        val dir = File(versionsRoot, sanitizeDirName(activeVersion))
        val indexFile = File(dir, "index.html")
        return if (dir.isDirectory && indexFile.isFile) dir else null
    }

    fun getCurrentVersion(): String? {
        val activeDir = getActiveWebDir()
        if (activeDir != null) {
            val activeVersion = prefs.getString(keyActiveVersion, null)
            if (!activeVersion.isNullOrBlank()) {
                return activeVersion
            }
        }
        return readBundledVersion()
    }

    fun isUsingCachedUpdate(): Boolean {
        return getActiveWebDir() != null
    }

    fun getLastCheckAt(): Long {
        return prefs.getLong(keyLastCheckAt, 0L)
    }

    fun clearOnlineCache() {
        prefs.edit()
            .remove(keyActiveVersion)
            .remove(keyLastCheckAt)
            .apply()
        versionsRoot.deleteRecursively()
        stagingRoot.deleteRecursively()
    }

    private fun readBundledVersion(): String? {
        return try {
            context.assets.open("$bundledAssetsSubdir/version.json").use { input ->
                val text = input.bufferedReader(Charsets.UTF_8).readText()
                JSONObject(text).optString("version").takeIf { it.isNotBlank() }
            }
        } catch (e: Exception) {
            Log.w(TAG, "Unable to read bundled $bundledAssetsSubdir/version.json", e)
            null
        }
    }

    fun checkAndUpdate(force: Boolean): UpdateResult {
        if (!updating.compareAndSet(false, true)) {
            return UpdateResult.Skipped
        }
        try {
            val now = System.currentTimeMillis()
            val lastCheck = prefs.getLong(keyLastCheckAt, 0L)
            if (!force && now - lastCheck < CHECK_INTERVAL_MS) {
                return UpdateResult.Skipped
            }

            val manifestUrl = "${ensureTrailingSlash(remoteBaseUrl)}version.json?t=$now"
            val manifestJson = fetchText(manifestUrl)
                ?: return UpdateResult.Failed("Failed to download version.json ($siteId)")

            val manifest = parseManifest(manifestJson)
                ?: return UpdateResult.Failed("Invalid version.json format ($siteId)")

            val currentVersion = getCurrentVersion()
            if (manifest.version == currentVersion) {
                prefs.edit().putLong(keyLastCheckAt, now).apply()
                return UpdateResult.UpToDate
            }

            if (manifest.files.none { it.path == "index.html" }) {
                return UpdateResult.Failed("Manifest missing index.html ($siteId)")
            }

            val safeName = sanitizeDirName(manifest.version)
            val stagingDir = File(stagingRoot, "${safeName}_$now")
            if (stagingDir.exists()) {
                stagingDir.deleteRecursively()
            }
            if (!stagingDir.mkdirs()) {
                return UpdateResult.Failed("Could not create staging directory ($siteId)")
            }

            val stagingCanonical = stagingDir.canonicalPath
            val existingActiveDir = getActiveWebDir()

            for (item in manifest.files) {
                if (!isValidRelativePath(item.path)) {
                    stagingDir.deleteRecursively()
                    return UpdateResult.Failed("Rejected invalid path: ${item.path}")
                }

                val targetFile = File(stagingDir, item.path)
                val targetCanonical = targetFile.canonicalPath
                if (!targetCanonical.startsWith("$stagingCanonical${File.separator}")) {
                    stagingDir.deleteRecursively()
                    return UpdateResult.Failed("Path escapes staging dir: ${item.path}")
                }
                targetFile.parentFile?.mkdirs()

                val reused = tryReuseExistingFile(existingActiveDir, item, targetFile)
                if (!reused) {
                    val fileUrl = buildRemoteFileUrl(item.path, manifest.version)
                    val actualHash = downloadAndHash(fileUrl, targetFile)
                    if (actualHash == null || !actualHash.equals(item.sha256, ignoreCase = true)) {
                        stagingDir.deleteRecursively()
                        return UpdateResult.Failed("Checksum mismatch for ${item.path}")
                    }
                }
            }

            File(stagingDir, "version.json").writeText(manifestJson, Charsets.UTF_8)

            versionsRoot.mkdirs()
            val finalDir = File(versionsRoot, safeName)
            if (finalDir.exists()) {
                finalDir.deleteRecursively()
            }
            if (!stagingDir.renameTo(finalDir)) {
                stagingDir.copyRecursively(finalDir, overwrite = true)
                stagingDir.deleteRecursively()
            }

            prefs.edit()
                .putString(keyActiveVersion, manifest.version)
                .putLong(keyLastCheckAt, now)
                .apply()

            cleanupOldVersions(keepDirName = safeName)
            return UpdateResult.Updated(manifest.version)
        } catch (e: Exception) {
            Log.w(TAG, "Update check failed ($siteId)", e)
            return UpdateResult.Failed(e.message ?: "Unknown error")
        } finally {
            updating.set(false)
        }
    }

    private fun tryReuseExistingFile(
        existingActiveDir: File?,
        item: ManifestFile,
        targetFile: File
    ): Boolean {
        if (existingActiveDir == null) return false
        val candidate = File(existingActiveDir, item.path)
        if (!candidate.isFile) return false
        val hash = sha256File(candidate) ?: return false
        if (!hash.equals(item.sha256, ignoreCase = true)) return false
        return try {
            candidate.copyTo(targetFile, overwrite = true)
            true
        } catch (_: Exception) {
            false
        }
    }

    private fun cleanupOldVersions(keepDirName: String) {
        versionsRoot.listFiles()?.forEach { child ->
            if (child.name != keepDirName) {
                child.deleteRecursively()
            }
        }
        stagingRoot.listFiles()?.forEach { child ->
            child.deleteRecursively()
        }
    }

    private fun parseManifest(jsonText: String): WebManifest? {
        return try {
            val root = JSONObject(jsonText)
            val version = root.optString("version").trim()
            if (version.isEmpty()) return null
            val updatedAt = root.optString("updatedAt", "")
            val filesJson = root.optJSONArray("files") ?: return null
            val files = ArrayList<ManifestFile>(filesJson.length())
            for (i in 0 until filesJson.length()) {
                val obj = filesJson.getJSONObject(i)
                val path = obj.optString("path").trim()
                val sha256 = obj.optString("sha256").trim()
                val size = obj.optLong("size", -1L)
                if (path.isEmpty() || sha256.length != 64) return null
                files.add(ManifestFile(path = path, sha256 = sha256, size = size))
            }
            if (files.isEmpty()) return null
            WebManifest(version = version, updatedAt = updatedAt, files = files)
        } catch (e: Exception) {
            Log.w(TAG, "Failed to parse version.json ($siteId)", e)
            null
        }
    }

    private fun fetchText(urlString: String): String? {
        var connection: HttpURLConnection? = null
        return try {
            connection = openHttpsConnection(urlString)
            if (connection.responseCode != HttpURLConnection.HTTP_OK) {
                return null
            }
            BufferedInputStream(connection.inputStream).use { input ->
                val out = ByteArrayOutputStream()
                val buffer = ByteArray(8192)
                var read: Int
                while (input.read(buffer).also { read = it } != -1) {
                    out.write(buffer, 0, read)
                }
                out.toString(Charsets.UTF_8.name())
            }
        } catch (e: Exception) {
            Log.w(TAG, "fetchText failed: $urlString", e)
            null
        } finally {
            connection?.disconnect()
        }
    }

    private fun downloadAndHash(urlString: String, targetFile: File): String? {
        var connection: HttpURLConnection? = null
        return try {
            connection = openHttpsConnection(urlString)
            if (connection.responseCode != HttpURLConnection.HTTP_OK) {
                return null
            }
            val digest = MessageDigest.getInstance("SHA-256")
            BufferedInputStream(connection.inputStream).use { input ->
                FileOutputStream(targetFile).use { output ->
                    val buffer = ByteArray(8192)
                    var read: Int
                    while (input.read(buffer).also { read = it } != -1) {
                        digest.update(buffer, 0, read)
                        output.write(buffer, 0, read)
                    }
                }
            }
            digest.digest().toHex()
        } catch (e: Exception) {
            Log.w(TAG, "downloadAndHash failed: $urlString", e)
            null
        } finally {
            connection?.disconnect()
        }
    }

    private fun openHttpsConnection(urlString: String): HttpURLConnection {
        val url = URL(urlString)
        val conn = (url.openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            connectTimeout = CONNECT_TIMEOUT_MS
            readTimeout = READ_TIMEOUT_MS
            instanceFollowRedirects = true
            useCaches = false
            setRequestProperty("Cache-Control", "no-cache")
            setRequestProperty("Accept", "*/*")
        }
        conn.connect()
        return conn
    }

    private fun buildRemoteFileUrl(relPath: String, version: String): String {
        val encodedPath = relPath.split("/").joinToString("/") { segment ->
            URLEncoder.encode(segment, Charsets.UTF_8.name()).replace("+", "%20")
        }
        return "${ensureTrailingSlash(remoteBaseUrl)}$encodedPath?v=${URLEncoder.encode(version, Charsets.UTF_8.name())}"
    }

    private fun sha256File(file: File): String? {
        return try {
            val digest = MessageDigest.getInstance("SHA-256")
            FileInputStream(file).use { input ->
                val buffer = ByteArray(8192)
                var read: Int
                while (input.read(buffer).also { read = it } != -1) {
                    digest.update(buffer, 0, read)
                }
            }
            digest.digest().toHex()
        } catch (_: Exception) {
            null
        }
    }

    private fun isValidRelativePath(path: String): Boolean {
        if (path.isBlank() || path.startsWith("/") || path.contains("\\")) return false
        val segments = path.split("/")
        return segments.none { it.isEmpty() || it == "." || it == ".." }
    }

    private fun sanitizeDirName(version: String): String {
        return version.replace(Regex("[^a-zA-Z0-9._-]"), "_")
    }

    private fun ensureTrailingSlash(url: String): String {
        return if (url.endsWith("/")) url else "$url/"
    }

    private fun ByteArray.toHex(): String {
        val sb = StringBuilder(size * 2)
        for (b in this) {
            sb.append(String.format("%02x", b))
        }
        return sb.toString()
    }

    companion object {
        private const val TAG = "WebCacheManager"
        private const val PREFS_NAME = "bus_web_cache"
        private const val CONNECT_TIMEOUT_MS = 8_000
        private const val READ_TIMEOUT_MS = 15_000
        private const val CHECK_INTERVAL_MS = 6L * 60L * 60L * 1000L
    }
}
