package uk.russ.cigame

import org.json.JSONArray
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/** Finds this app's newest build in the GitHub releases and downloads it. The repo is public, so no token.
    Both apps publish to the same repo, so releases are told apart by their tag: v1.2.3 for the CI Game,
    chess-v1.2.3 for Chess Coach (BuildConfig.TAG_PREFIX). */
object Updater {

    const val REPO = "russjcoles-hue/CI"

    class Release(val version: String, val notes: String, val assetUrl: String)

    /** Newest published release of this app that has an APK attached, or null if there isn't one. */
    fun latest(): Release? {
        val conn = open("https://api.github.com/repos/$REPO/releases?per_page=50", "application/vnd.github+json")
        try {
            val code = conn.responseCode
            if (code == 404) return null
            if (code != 200) throw RuntimeException("GitHub error $code.")
            val list = JSONArray(conn.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() })
            var best: Release? = null
            for (i in 0 until list.length()) {
                val o = list.getJSONObject(i)
                if (o.optBoolean("draft") || o.optBoolean("prerelease")) continue
                val tag = o.optString("tag_name")
                if (!tag.startsWith(BuildConfig.TAG_PREFIX)) continue
                val version = tag.removePrefix(BuildConfig.TAG_PREFIX)
                if (version.isEmpty() || !version[0].isDigit()) continue
                val assets = o.getJSONArray("assets")
                for (k in 0 until assets.length()) {
                    val a = assets.getJSONObject(k)
                    if (a.optString("name").endsWith(".apk")) {
                        if (best == null || isNewer(version, best.version)) best = Release(version, o.optString("body"), a.getString("url"))
                        break
                    }
                }
            }
            return best
        } finally {
            conn.disconnect()
        }
    }

    fun isNewer(remote: String, local: String): Boolean {
        val r = parts(remote)
        val l = parts(local)
        for (i in 0 until maxOf(r.size, l.size)) {
            val a = if (i < r.size) r[i] else 0
            val b = if (i < l.size) l[i] else 0
            if (a != b) return a > b
        }
        return false
    }

    private fun parts(v: String): List<Int> = v.split(".").map { it.trim().toIntOrNull() ?: 0 }

    fun download(assetUrl: String, dest: File) {
        var conn = open(assetUrl, "application/octet-stream")
        conn.instanceFollowRedirects = false
        try {
            var code = conn.responseCode
            var hops = 0
            // GitHub redirects to a signed storage link: follow it by hand.
            while ((code == 301 || code == 302 || code == 303 || code == 307 || code == 308) && hops < 5) {
                val next = conn.getHeaderField("Location") ?: throw RuntimeException("Download redirect had no address.")
                conn.disconnect()
                conn = URL(next).openConnection() as HttpURLConnection
                conn.instanceFollowRedirects = false
                conn.connectTimeout = 15000
                conn.readTimeout = 120000
                code = conn.responseCode
                hops++
            }
            if (code != 200) throw RuntimeException("Download failed (code $code).")
            dest.parentFile?.mkdirs()
            conn.inputStream.use { input -> dest.outputStream().use { output -> input.copyTo(output) } }
        } finally {
            conn.disconnect()
        }
    }

    private fun open(url: String, accept: String): HttpURLConnection {
        val conn = URL(url).openConnection() as HttpURLConnection
        conn.connectTimeout = 15000
        conn.readTimeout = 120000
        conn.setRequestProperty("Accept", accept)
        conn.setRequestProperty("User-Agent", BuildConfig.APPLICATION_ID)
        return conn
    }
}
