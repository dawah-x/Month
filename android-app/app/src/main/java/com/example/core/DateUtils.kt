package com.example.core

import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import kotlin.math.max

object DateUtils {
    private val keyFormat: SimpleDateFormat
        get() = SimpleDateFormat("yyyy-MM-dd", Locale.US)

    private val shortDayFormat: SimpleDateFormat
        get() = SimpleDateFormat("EEE", Locale.US)

    private val displayFormat: SimpleDateFormat
        get() = SimpleDateFormat("MMM d, yyyy", Locale.US)

    private val shortMonthDayFormat: SimpleDateFormat
        get() = SimpleDateFormat("MMM d", Locale.US)

    fun todayKey(): String = keyFormat.format(Date())

    fun offsetDateKey(daysOffset: Int, baseKey: String = todayKey()): String {
        val cal = calendarForKey(baseKey)
        cal.add(Calendar.DAY_OF_YEAR, daysOffset)
        return keyFormat.format(cal.time)
    }

    fun lastNDaysKeys(days: Int): List<String> {
        val result = mutableListOf<String>()
        for (i in (days - 1) downTo 0) {
            result.add(offsetDateKey(-i))
        }
        return result
    }

    fun currentWeekKeys(): List<String> {
        return lastNDaysKeys(7)
    }

    fun upcomingWeekKeys(): List<String> {
        return (0..6).map { offsetDateKey(it) }
    }

    fun dayLabel(dateKey: String, language: String): String {
        val cal = calendarForKey(dateKey)
        return if (language == "bn") {
            when (cal.get(Calendar.DAY_OF_WEEK)) {
                Calendar.SATURDAY -> "শনি"
                Calendar.SUNDAY -> "রবি"
                Calendar.MONDAY -> "সোম"
                Calendar.TUESDAY -> "মঙ্গল"
                Calendar.WEDNESDAY -> "বুধ"
                Calendar.THURSDAY -> "বৃহঃ"
                Calendar.FRIDAY -> "শুক্র"
                else -> shortDayFormat.format(cal.time)
            }
        } else {
            shortDayFormat.format(cal.time)
        }
    }

    fun dayNumber(dateKey: String): String {
        val cal = calendarForKey(dateKey)
        return cal.get(Calendar.DAY_OF_MONTH).toString()
    }

    fun displayDate(dateKey: String): String {
        return try {
            displayFormat.format(keyFormat.parse(dateKey) ?: Date())
        } catch (_: Exception) {
            dateKey
        }
    }

    fun displayShortDate(dateKey: String): String {
        return try {
            shortMonthDayFormat.format(keyFormat.parse(dateKey) ?: Date())
        } catch (_: Exception) {
            dateKey
        }
    }

    fun daysUntil(examDateKey: String): Long {
        return try {
            val today = calendarForKey(todayKey()).apply {
                set(Calendar.HOUR_OF_DAY, 0)
                set(Calendar.MINUTE, 0)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
            }.timeInMillis
            val target = calendarForKey(examDateKey).apply {
                set(Calendar.HOUR_OF_DAY, 0)
                set(Calendar.MINUTE, 0)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
            }.timeInMillis
            val diff = target - today
            diff / (1000L * 60L * 60L * 24L)
        } catch (_: Exception) {
            0L
        }
    }

    fun isValidDateKey(input: String): Boolean {
        return Regex("^\\d{4}-\\d{2}-\\d{2}$").matches(input)
    }

    fun formatDurationHms(totalSeconds: Long): String {
        val clamped = max(0L, totalSeconds)
        val hours = clamped / 3600
        val minutes = (clamped % 3600) / 60
        val seconds = clamped % 60
        return String.format(Locale.US, "%02d:%02d:%02d", hours, minutes, seconds)
    }

    fun formatDurationHm(totalMinutes: Int): String {
        val clamped = max(0, totalMinutes)
        val hours = clamped / 60
        val minutes = clamped % 60
        return String.format(Locale.US, "%02d:%02d", hours, minutes)
    }

    fun formatCompactDuration(totalMinutes: Int, isBn: Boolean): String {
        val clamped = max(0, totalMinutes)
        val h = clamped / 60
        val m = clamped % 60
        return if (isBn) {
            when {
                h > 0 && m > 0 -> "${h}ঘ ${m}মি"
                h > 0 -> "${h}ঘ"
                else -> "${m}মি"
            }
        } else {
            when {
                h > 0 && m > 0 -> "${h}h ${m}m"
                h > 0 -> "${h}h"
                else -> "${m}m"
            }
        }
    }

    private fun calendarForKey(dateKey: String): Calendar {
        return Calendar.getInstance().apply {
            time = try {
                keyFormat.parse(dateKey) ?: Date()
            } catch (_: Exception) {
                Date()
            }
        }
    }
}
