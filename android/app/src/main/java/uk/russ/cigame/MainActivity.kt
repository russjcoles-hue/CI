package uk.russ.cigame

import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.print.PrintManager
import android.provider.MediaStore
import android.provider.Settings
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.core.content.FileProvider
import androidx.webkit.WebViewAssetLoader
import java.io.ByteArrayInputStream
import java.io.File
import java.util.Locale
import org.json.JSONArray
import org.json.JSONObject
import kotlin.concurrent.thread

/** A web game in a WebView (the CI Game or Chess Coach, depending on the build). The game ships inside the app, so it
    works with no signal; new versions come from GitHub releases. */
class MainActivity : Activity() {

    companion object {
        const val HOST = "appassets.androidplatform.net"
        const val START = "https://$HOST/assets/www/index.html"
        const val PICK_FILE = 41
    }

    private lateinit var web: WebView
    private var filePick: ValueCallback<Array<Uri>>? = null
    private var pendingUpdate: Updater.Release? = null
    private var tts: TextToSpeech? = null
    @Volatile private var ttsReady = false
    private val appName: String by lazy { getString(R.string.app_name) }
    private val appVersion: String by lazy {
        try {
            packageManager.getPackageInfo(packageName, 0).versionName ?: "0"
        } catch (e: Exception) {
            "0"
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        web = WebView(this)
        web.setBackgroundColor(getColor(R.color.bg))
        setContentView(web)

        // Serves the game from the app's own files at a proper https address, so saves and storage behave as they do on the web.
        // The page itself gets bridge.js put in first, so it's there before any of the game's code runs.
        val files = WebViewAssetLoader.AssetsPathHandler(this)
        val loader = WebViewAssetLoader.Builder()
            .setDomain(HOST)
            .addPathHandler("/assets/", WebViewAssetLoader.PathHandler { path ->
                if (path == "www/index.html") page() else files.handle(path)
            })
            .build()

        val s = web.settings
        s.javaScriptEnabled = true
        s.domStorageEnabled = true
        s.mediaPlaybackRequiresUserGesture = false
        s.allowFileAccess = false
        s.allowContentAccess = false
        s.textZoom = 100
        startSpeech()
        web.addJavascriptInterface(Bridge(), "AndroidApp")

        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                loader.shouldInterceptRequest(request.url)

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val u = request.url
                if (u.host == HOST) return false
                openExternal(u)
                return true
            }
        }

        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView,
                callback: ValueCallback<Array<Uri>>,
                params: FileChooserParams
            ): Boolean {
                filePick?.onReceiveValue(null)
                filePick = callback
                return try {
                    startActivityForResult(params.createIntent(), PICK_FILE)
                    true
                } catch (e: Exception) {
                    try {
                        val any = Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
                        startActivityForResult(Intent.createChooser(any, "Choose a file"), PICK_FILE)
                        true
                    } catch (e2: Exception) {
                        filePick = null
                        false
                    }
                }
            }
        }

        web.loadUrl(START)
        checkForUpdate(false)
    }

    /** The game's page with bridge.js added at the top of <head>. */
    private fun page(): WebResourceResponse? {
        return try {
            val html = assets.open("www/index.html").bufferedReader(Charsets.UTF_8).use { it.readText() }
            val bridge = assets.open("bridge.js").bufferedReader(Charsets.UTF_8).use { it.readText() }
            val head = Regex("<head[^>]*>", RegexOption.IGNORE_CASE).find(html)
            val tag = "<script>\n$bridge\n</script>"
            val out = if (head != null) html.substring(0, head.range.last + 1) + tag + html.substring(head.range.last + 1) else tag + html
            WebResourceResponse("text/html", "utf-8", ByteArrayInputStream(out.toByteArray(Charsets.UTF_8)))
        } catch (e: Exception) {
            null
        }
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode == PICK_FILE) {
            val cb = filePick
            filePick = null
            cb?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data))
            return
        }
        super.onActivityResult(requestCode, resultCode, data)
    }

    override fun onResume() {
        super.onResume()
        // Back from the "install unknown apps" setting: carry on with the update.
        val p = pendingUpdate
        if (p != null && packageManager.canRequestPackageInstalls()) {
            pendingUpdate = null
            downloadUpdate(p)
        }
    }

    override fun onDestroy() {
        try { tts?.stop(); tts?.shutdown() } catch (e: Exception) {}
        tts = null
        super.onDestroy()
    }

    // ---------- The narrator: the WebView can't speak, so the game uses the phone's own text-to-speech ----------

    private fun startSpeech() {
        try {
            tts = TextToSpeech(this) { status ->
                if (status != TextToSpeech.SUCCESS) return@TextToSpeech
                val t = tts ?: return@TextToSpeech
                t.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                    override fun onStart(id: String) = speechEvent("start", id)
                    override fun onDone(id: String) = speechEvent("end", id)
                    @Deprecated("Deprecated in Java")
                    override fun onError(id: String) = speechEvent("error", id)
                    override fun onError(id: String, errorCode: Int) = speechEvent("error", id)
                    override fun onStop(id: String, interrupted: Boolean) = speechEvent("end", id)
                })
                try { t.setLanguage(Locale.UK) } catch (e: Exception) {}
                ttsReady = true
                speechEvent("ready", "")
            }
        } catch (e: Exception) {
            tts = null
        }
    }

    private fun speechEvent(kind: String, id: String) {
        runOnUiThread {
            try { web.evaluateJavascript("window.__appTTS && window.__appTTS(${JSONObject.quote(kind)}, ${JSONObject.quote(id)})", null) } catch (e: Exception) {}
        }
    }

    @Deprecated("Still the simplest way to catch Back in a plain Activity")
    override fun onBackPressed() {
        // The game closes whatever's open first; only leave the app when there's nothing left to close.
        web.evaluateJavascript("(window.appBack && window.appBack()) ? '1' : '0'") { r ->
            if (r == null || !r.contains("1")) moveTaskToBack(true)
        }
    }

    // ---------- What the game can ask the phone to do ----------

    inner class Bridge {
        @JavascriptInterface
        fun version(): String = appVersion

        @JavascriptInterface
        fun saveFile(name: String, mime: String, base64: String) {
            runOnUiThread { saveDownload(name, mime, base64) }
        }

        @JavascriptInterface
        fun copyText(text: String) {
            runOnUiThread {
                try {
                    val cm = getSystemService(CLIPBOARD_SERVICE) as ClipboardManager
                    cm.setPrimaryClip(ClipData.newPlainText(appName, text))
                } catch (e: Exception) {
                    toast("Couldn't copy: " + (e.message ?: e.toString()))
                }
            }
        }

        @JavascriptInterface
        fun print() {
            runOnUiThread { printPage() }
        }

        @JavascriptInterface
        fun openUrl(url: String) {
            runOnUiThread { openExternal(Uri.parse(url)) }
        }

        @JavascriptInterface
        fun checkUpdates() {
            runOnUiThread { checkForUpdate(true) }
        }

        /** The phone's English voices, as JSON: name, lang, quality (100 to 500), whether it needs the internet, whether it's downloaded. */
        @JavascriptInterface
        fun ttsVoices(): String {
            val t = tts ?: return "[]"
            if (!ttsReady) return "[]"
            val out = JSONArray()
            try {
                for (v in t.voices ?: emptySet()) {
                    if (v.locale.language != "en") continue
                    val missing = v.features?.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED) == true
                    out.put(JSONObject().put("name", v.name).put("lang", v.locale.toLanguageTag()).put("quality", v.quality)
                        .put("network", v.isNetworkConnectionRequired).put("installed", !missing))
                }
            } catch (e: Exception) {}
            return out.toString()
        }

        @JavascriptInterface
        fun ttsReady(): Boolean = ttsReady

        @JavascriptInterface
        fun ttsSpeak(id: String, text: String, voice: String, rate: Float, pitch: Float, flush: Boolean): Boolean {
            val t = tts ?: return false
            if (!ttsReady) return false
            return try {
                val v = if (voice.isNotEmpty()) t.voices?.firstOrNull { it.name == voice } else null
                if (v != null) { if (t.voice?.name != v.name) t.setVoice(v) } else t.setLanguage(Locale.UK)
                t.setSpeechRate(rate.coerceIn(0.5f, 2f))
                t.setPitch(pitch.coerceIn(0.5f, 2f))
                t.speak(text, if (flush) TextToSpeech.QUEUE_FLUSH else TextToSpeech.QUEUE_ADD, null, id) == TextToSpeech.SUCCESS
            } catch (e: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun ttsStop() {
            try { tts?.stop() } catch (e: Exception) {}
        }
    }

    private fun toast(t: String) {
        Toast.makeText(this, t, Toast.LENGTH_LONG).show()
    }

    private fun saveDownload(name: String, mime: String, base64: String) {
        try {
            val bytes = Base64.decode(base64, Base64.DEFAULT)
            val safe = name.replace(Regex("[\\\\/:*?\"<>|]"), "_").ifBlank { "file" }
            val values = ContentValues()
            values.put(MediaStore.MediaColumns.DISPLAY_NAME, safe)
            values.put(MediaStore.MediaColumns.MIME_TYPE, mime.ifBlank { "application/octet-stream" })
            values.put(MediaStore.MediaColumns.RELATIVE_PATH, "Download/$appName")
            val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                ?: throw RuntimeException("the phone wouldn't make the file")
            contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
            toast("Saved to Downloads/$appName: $safe")
        } catch (e: Exception) {
            toast("Couldn't save the file: " + (e.message ?: e.toString()))
        }
    }

    private fun printPage() {
        try {
            val pm = getSystemService(PRINT_SERVICE) as PrintManager
            pm.print(appName, web.createPrintDocumentAdapter(appName), null)
        } catch (e: Exception) {
            toast("Couldn't print: " + (e.message ?: e.toString()))
        }
    }

    private fun openExternal(u: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (e: Exception) {
            toast("Nothing on this phone can open that link.")
        }
    }

    // ---------- Updates ----------

    private fun checkForUpdate(manual: Boolean) {
        if (manual) toast("Checking for updates…")
        thread {
            var release: Updater.Release? = null
            var error: String? = null
            try {
                release = Updater.latest()
            } catch (e: Exception) {
                error = e.message ?: e.toString()
            }
            runOnUiThread {
                if (isFinishing || isDestroyed) return@runOnUiThread
                val r = release
                if (r != null && Updater.isNewer(r.version, appVersion)) {
                    offerUpdate(r)
                } else if (manual && error != null) {
                    toast("Couldn't check for updates. $error")
                } else if (manual) {
                    toast("You're on the newest version, v$appVersion.")
                }
            }
        }
    }

    private fun offerUpdate(r: Updater.Release) {
        AlertDialog.Builder(this)
            .setTitle("$appName v" + r.version + " is ready")
            .setMessage("You have v$appVersion.\n\n" + (if (r.notes.isBlank()) "No notes for this version." else r.notes.trim()))
            .setPositiveButton("Update") { _, _ -> downloadUpdate(r) }
            .setNegativeButton("Later", null)
            .show()
    }

    private fun downloadUpdate(r: Updater.Release) {
        if (!packageManager.canRequestPackageInstalls()) {
            pendingUpdate = r
            toast("Allow $appName to install updates, then come back.")
            try {
                startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
            } catch (e: Exception) {
                pendingUpdate = null
            }
            return
        }
        toast("Downloading v" + r.version + "…")
        val dest = File(File(cacheDir, "updates"), "update.apk")
        thread {
            var error: String? = null
            try {
                Updater.download(r.assetUrl, dest)
            } catch (e: Exception) {
                error = e.message ?: e.toString()
            }
            runOnUiThread {
                if (isFinishing || isDestroyed) return@runOnUiThread
                if (error != null) {
                    toast("Download failed. $error")
                } else {
                    try {
                        val uri: Uri = FileProvider.getUriForFile(this, "$packageName.files", dest)
                        val install = Intent(Intent.ACTION_VIEW)
                        install.setDataAndType(uri, "application/vnd.android.package-archive")
                        install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
                        startActivity(install)
                    } catch (e: Exception) {
                        toast("Couldn't open the installer. " + (e.message ?: e.toString()))
                    }
                }
            }
        }
    }
}
