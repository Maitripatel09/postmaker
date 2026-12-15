package com.digitalpost

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

class DigitalMediaModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  private val executor = Executors.newSingleThreadExecutor()

  override fun getName(): String = "DigitalMedia"

  @ReactMethod
  fun downloadToCache(remoteUrl: String, fileName: String, promise: Promise) {
    executor.execute {
      var connection: HttpURLConnection? = null
      try {
        val safeName = fileName.replace(Regex("[^a-zA-Z0-9._-]"), "_").ifBlank {
          "export_${System.currentTimeMillis()}.mp4"
        }
        val destFile = File(reactApplicationContext.cacheDir, safeName)
        val url = URL(remoteUrl)
        connection = (url.openConnection() as HttpURLConnection).apply {
          connectTimeout = 25000
          readTimeout = 60000
          instanceFollowRedirects = true
          connect()
        }
        val code = connection.responseCode
        if (code !in 200..299) {
          promise.reject("E_HTTP_$code", "Media download failed with HTTP $code")
          return@execute
        }
        connection.inputStream.use { input ->
          FileOutputStream(destFile).use { output ->
            input.copyTo(output)
          }
        }
        promise.resolve("file://${destFile.absolutePath}")
      } catch (e: Exception) {
        promise.reject("E_DOWNLOAD_FAILED", e.message ?: "Failed to download media", e)
      } finally {
        connection?.disconnect()
      }
    }
  }
}
