package com.splaytech.dataexport

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream
import kotlin.concurrent.thread

private const val REQUEST_CODE = 41874

private class PendingSave(val files: Map<String, String>, val promise: Promise)

// Saves a zip through Android's own file picker, which gives access to the one
// file the user chose. The app needs no storage permission for this.
class DataExportModule : Module() {
  private var pending: PendingSave? = null

  private val context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("DataExport")

    AsyncFunction("saveZip") { fileName: String, files: Map<String, String>, promise: Promise ->
      val activity = appContext.currentActivity ?: throw Exceptions.MissingActivity()
      if (pending != null) {
        promise.reject("ERR_BUSY", "An export is already in progress", null)
        return@AsyncFunction
      }
      // Not application/zip: the picker would then add .zip to the name
      val intent = Intent(Intent.ACTION_CREATE_DOCUMENT)
        .addCategory(Intent.CATEGORY_OPENABLE)
        .setType("application/octet-stream")
        .putExtra(Intent.EXTRA_TITLE, fileName)
      pending = PendingSave(files, promise)
      try {
        activity.startActivityForResult(intent, REQUEST_CODE)
      } catch (error: ActivityNotFoundException) {
        pending = null
        promise.reject("ERR_NO_PICKER", "This phone has no file picker", error)
      }
    }.runOnQueue(Queues.MAIN)

    OnActivityResult { _, payload ->
      if (payload.requestCode != REQUEST_CODE) return@OnActivityResult
      val save = pending ?: return@OnActivityResult
      pending = null
      val uri = payload.data?.data
      if (payload.resultCode != Activity.RESULT_OK || uri == null) {
        save.promise.resolve(false)
        return@OnActivityResult
      }
      thread {
        try {
          write(uri, zip(save.files))
          save.promise.resolve(true)
        } catch (error: Exception) {
          // Do not leave a file behind that looks like a good export
          runCatching { DocumentsContract.deleteDocument(context.contentResolver, uri) }
          save.promise.reject("ERR_WRITE", "Could not write the export", error)
        }
      }
    }
  }

  private fun zip(files: Map<String, String>): ByteArray {
    val bytes = ByteArrayOutputStream()
    ZipOutputStream(bytes).use { zip ->
      files.forEach { (name, text) ->
        zip.putNextEntry(ZipEntry(name))
        zip.write(text.toByteArray())
        zip.closeEntry()
      }
    }
    return bytes.toByteArray()
  }

  private fun write(uri: Uri, bytes: ByteArray) {
    // "wt" empties the file first, in case the user chose to replace a longer one
    val output = context.contentResolver.openOutputStream(uri, "wt")
      ?: throw IOException("The chosen location cannot be written to")
    output.use { it.write(bytes) }
  }
}
