package com.splaytech.driveauth

import com.google.android.gms.auth.api.identity.AuthorizationRequest
import com.google.android.gms.auth.api.identity.AuthorizationResult
import com.google.android.gms.auth.api.identity.ClearTokenRequest
import com.google.android.gms.auth.api.identity.Identity
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.common.api.CommonStatusCodes
import com.google.android.gms.common.api.Scope
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val DRIVE_FILE = "https://www.googleapis.com/auth/drive.file"
private const val REQUEST_CODE = 41873

// Asks Google Play services for permission to use the app's own Drive files.
// Google recognises the app by its package name and signing certificate, so
// there is no client ID or secret here.
class DriveAuthModule : Module() {
  private var pending: Promise? = null

  private val context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("DriveAuth")

    // With interactive false this never shows anything: it fails with
    // ERR_NEEDS_SIGN_IN if the user would have to be asked.
    AsyncFunction("getToken") { interactive: Boolean, promise: Promise ->
      val request = AuthorizationRequest.builder()
        .setRequestedScopes(listOf(Scope(DRIVE_FILE)))
        .build()
      Identity.getAuthorizationClient(context).authorize(request)
        .addOnSuccessListener { result ->
          if (result.hasResolution()) {
            if (interactive) askUser(result, promise) else promise.needsSignIn()
          } else {
            finish(result, promise)
          }
        }
        .addOnFailureListener { fail(it, promise) }
    }

    AsyncFunction("clearToken") { token: String, promise: Promise ->
      Identity.getAuthorizationClient(context)
        .clearToken(ClearTokenRequest.builder().setToken(token).build())
        .addOnCompleteListener { promise.resolve(null) }
    }

    OnActivityResult { _, payload ->
      if (payload.requestCode != REQUEST_CODE) return@OnActivityResult
      val promise = pending ?: return@OnActivityResult
      pending = null
      try {
        finish(Identity.getAuthorizationClient(context).getAuthorizationResultFromIntent(payload.data), promise)
      } catch (error: ApiException) {
        fail(error, promise)
      }
    }
  }

  private fun askUser(result: AuthorizationResult, promise: Promise) {
    val activity = appContext.currentActivity
    val intent = result.pendingIntent
    if (activity == null || intent == null || pending != null) {
      promise.needsSignIn()
      return
    }
    pending = promise
    try {
      activity.startIntentSenderForResult(intent.intentSender, REQUEST_CODE, null, 0, 0, 0)
    } catch (error: Exception) {
      pending = null
      fail(error, promise)
    }
  }

  private fun finish(result: AuthorizationResult, promise: Promise) {
    val token = result.accessToken
    if (token != null && result.grantedScopes.contains(DRIVE_FILE)) {
      promise.resolve(token)
    } else {
      promise.needsSignIn()
    }
  }

  private fun fail(error: Exception, promise: Promise) {
    val status = (error as? ApiException)?.statusCode
    val code = when (status) {
      CommonStatusCodes.CANCELED -> "ERR_CANCELED"
      CommonStatusCodes.NETWORK_ERROR -> "ERR_OFFLINE"
      CommonStatusCodes.DEVELOPER_ERROR -> "ERR_NOT_SET_UP"
      else -> "ERR_GOOGLE"
    }
    promise.reject(code, "Google sign-in failed (${status ?: error.javaClass.simpleName})", error)
  }

  private fun Promise.needsSignIn() =
    reject("ERR_NEEDS_SIGN_IN", "Permission to use Google Drive is needed", null)
}
