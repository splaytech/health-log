package com.splaytech.healthconnect

import android.content.Intent
import android.os.Build
import android.os.ext.SdkExtensions
import androidx.activity.ComponentActivity
import androidx.activity.result.ActivityResultLauncher
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.aggregate.AggregateMetric
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.records.BloodGlucoseRecord
import androidx.health.connect.client.records.BloodPressureRecord
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.HydrationRecord
import androidx.health.connect.client.records.NutritionRecord
import androidx.health.connect.client.records.OxygenSaturationRecord
import androidx.health.connect.client.records.Record
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.request.AggregateGroupByDurationRequest
import androidx.health.connect.client.request.AggregateGroupByPeriodRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.Period
import kotlin.reflect.KClass

private val PERMISSIONS: Map<String, String> = mapOf<String, KClass<out Record>>(
  "steps" to StepsRecord::class,
  "calories" to ActiveCaloriesBurnedRecord::class,
  "exercise" to ExerciseSessionRecord::class,
  "heartRate" to HeartRateRecord::class,
  "bloodPressure" to BloodPressureRecord::class,
  "bloodGlucose" to BloodGlucoseRecord::class,
  "bloodOxygen" to OxygenSaturationRecord::class,
  "water" to HydrationRecord::class,
  "food" to NutritionRecord::class,
).mapValues { HealthPermission.getReadPermission(it.value) }

private const val SHOW_RATIONALE = "androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE"
private const val VIEW_USAGE = "android.intent.action.VIEW_PERMISSION_USAGE"

private class UnknownTypeException(type: String) : CodedException("Unknown health data type: $type")

// Reads from Health Connect, Android's on-device store of health data. This
// module never writes to it and has no network access.
class HealthConnectModule : Module() {
  private var privacyRequested = false

  private val context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val client
    get() = HealthConnectClient.getOrCreate(context)

  override fun definition() = ModuleDefinition {
    Name("HealthConnect")

    OnNewIntent { intent -> if (intent.asksForPrivacyPolicy()) privacyRequested = true }

    // True once after Health Connect opened the app to show its privacy policy
    Function("takePrivacyRequest") {
      val launch = appContext.currentActivity?.intent
      val asked = privacyRequested || launch?.asksForPrivacyPolicy() == true
      privacyRequested = false
      if (launch?.asksForPrivacyPolicy() == true) launch.action = Intent.ACTION_MAIN
      asked
    }

    Function("getStatus") {
      when (HealthConnectClient.getSdkStatus(context)) {
        HealthConnectClient.SDK_AVAILABLE -> "available"
        HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> "needsInstall"
        else -> "unavailable"
      }
    }

    // Whether the phone counts steps by itself, without a watch or another app
    Function("countsSteps") {
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE &&
        SdkExtensions.getExtensionVersion(Build.VERSION_CODES.UPSIDE_DOWN_CAKE) >= 20
    }

    AsyncFunction("getGranted") Coroutine { -> granted() }

    AsyncFunction("requestAccess") { promise: Promise ->
      val activity = appContext.currentActivity as? ComponentActivity
        ?: throw Exceptions.MissingActivity()
      var launcher: ActivityResultLauncher<Set<String>>? = null
      launcher = activity.activityResultRegistry.register(
        "health-connect-access",
        PermissionController.createRequestPermissionResultContract()
      ) {
        launcher?.unregister()
        promise.resolve(null)
      }
      launcher.launch(PERMISSIONS.values.toSet())
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("revokeAccess") Coroutine { ->
      client.permissionController.revokeAllPermissions()
    }

    Function("openSettings") {
      val intent = Intent(HealthConnectClient.ACTION_HEALTH_CONNECT_SETTINGS)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
    }

    // Totals for each local day. Health Connect removes overlaps between sources.
    AsyncFunction("readDays") Coroutine { from: String, to: String ->
      val metrics = grantedMetrics(
        "steps" to StepsRecord.COUNT_TOTAL,
        "calories" to ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL,
        "exercise" to ExerciseSessionRecord.EXERCISE_DURATION_TOTAL,
      )
      if (metrics.isEmpty()) return@Coroutine emptyList<Map<String, Any?>>()
      client.aggregateGroupByPeriod(
        AggregateGroupByPeriodRequest(
          metrics,
          TimeRangeFilter.between(
            LocalDate.parse(from).atStartOfDay(),
            LocalDate.parse(to).plusDays(1).atStartOfDay()
          ),
          Period.ofDays(1)
        )
      ).map {
        mapOf(
          "date" to it.startTime.toLocalDate().toString(),
          "steps" to (it.result[StepsRecord.COUNT_TOTAL] ?: 0L).toDouble(),
          "calories" to (it.result[ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL]?.inKilocalories ?: 0.0),
          "activeMinutes" to (it.result[ExerciseSessionRecord.EXERCISE_DURATION_TOTAL]?.toMinutes() ?: 0L).toDouble(),
        )
      }
    }

    // Steps and average heart rate for each hour. Watches can record heart rate
    // every few seconds, far too often to keep every value.
    AsyncFunction("readHours") Coroutine { from: Double, to: Double ->
      val metrics = grantedMetrics(
        "steps" to StepsRecord.COUNT_TOTAL,
        "heartRate" to HeartRateRecord.BPM_AVG,
      )
      if (metrics.isEmpty()) return@Coroutine emptyList<Map<String, Any?>>()
      client.aggregateGroupByDuration(
        AggregateGroupByDurationRequest(metrics, range(from, to), Duration.ofHours(1))
      ).map {
        mapOf(
          "start" to it.startTime.toEpochMilli().toDouble(),
          "steps" to (it.result[StepsRecord.COUNT_TOTAL] ?: 0L).toDouble(),
          "bpm" to it.result[HeartRateRecord.BPM_AVG]?.toDouble(),
        )
      }
    }

    AsyncFunction("readEntries") Coroutine { type: String, from: Double, to: Double ->
      val time = range(from, to)
      when (type) {
        "bloodPressure" -> readAll(BloodPressureRecord::class, time) {
          entry(it, it.time, "systolic" to it.systolic.inMillimetersOfMercury, "diastolic" to it.diastolic.inMillimetersOfMercury)
        }
        "bloodGlucose" -> readAll(BloodGlucoseRecord::class, time) {
          entry(it, it.time, "mgDl" to it.level.inMilligramsPerDeciliter, "meal" to when (it.relationToMeal) {
            BloodGlucoseRecord.RELATION_TO_MEAL_FASTING -> "fasting"
            BloodGlucoseRecord.RELATION_TO_MEAL_BEFORE_MEAL -> "before_meal"
            BloodGlucoseRecord.RELATION_TO_MEAL_AFTER_MEAL -> "after_meal"
            else -> "general"
          })
        }
        "bloodOxygen" -> readAll(OxygenSaturationRecord::class, time) {
          entry(it, it.time, "percent" to it.percentage.value)
        }
        "water" -> readAll(HydrationRecord::class, time) {
          entry(it, it.startTime, "ml" to it.volume.inMilliliters)
        }
        "food" -> readAll(NutritionRecord::class, time) {
          entry(it, it.startTime, "name" to it.name, "kcal" to it.energy?.inKilocalories)
        }
        else -> throw UnknownTypeException(type)
      }
    }
  }

  private suspend fun granted(): List<String> {
    val allowed = client.permissionController.getGrantedPermissions()
    return PERMISSIONS.filterValues { it in allowed }.keys.toList()
  }

  private suspend fun grantedMetrics(vararg metrics: Pair<String, AggregateMetric<*>>): Set<AggregateMetric<*>> {
    val types = granted()
    return metrics.filter { it.first in types }.map { it.second }.toSet()
  }

  private suspend fun <T : Record> readAll(
    type: KClass<T>,
    time: TimeRangeFilter,
    convert: (T) -> Map<String, Any?>
  ): List<Map<String, Any?>> {
    val entries = mutableListOf<Map<String, Any?>>()
    var page: String? = null
    do {
      val response = client.readRecords(ReadRecordsRequest(type, time, pageToken = page))
      response.records.mapTo(entries, convert)
      page = response.pageToken
    } while (page != null)
    return entries
  }

  private fun entry(record: Record, time: Instant, vararg values: Pair<String, Any?>) =
    mapOf("id" to record.metadata.id, "timestamp" to time.toEpochMilli().toDouble()) + values

  private fun range(from: Double, to: Double) =
    TimeRangeFilter.between(Instant.ofEpochMilli(from.toLong()), Instant.ofEpochMilli(to.toLong()))

  private fun Intent.asksForPrivacyPolicy() = action == SHOW_RATIONALE || action == VIEW_USAGE
}
