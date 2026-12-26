package com.example.core

import android.content.Context
import androidx.core.content.edit

data class PersistedTimerState(
    val activeSessionId: String = "",
    val mode: String = "POMODORO", // STOPWATCH, COUNTDOWN, POMODORO
    val subjectId: String = "",
    val topicId: String = "",
    val isRunning: Boolean = false,
    val accumulatedSeconds: Long = 0L,
    val lastStartedEpochMillis: Long = 0L,
    val initialStartedEpochMillis: Long = 0L,
    val targetSeconds: Long = 25 * 60L,
    val pomodoroPhase: String = "FOCUS", // FOCUS, BREAK
    val pomodoroFocusMinutes: Int = 25,
    val pomodoroBreakMinutes: Int = 5,
    val pomodoroCyclesCompleted: Int = 0
) {
    val hasActiveSession: Boolean
        get() = activeSessionId.isNotBlank() && (isRunning || accumulatedSeconds > 0L)

    fun elapsedSecondsNow(nowMillis: Long = System.currentTimeMillis()): Long {
        if (!isRunning || lastStartedEpochMillis <= 0L) return accumulatedSeconds
        val delta = ((nowMillis - lastStartedEpochMillis) / 1000L).coerceAtLeast(0L)
        return accumulatedSeconds + delta
    }
}

class TimerPreferences(context: Context) {
    private val prefs = context.applicationContext.getSharedPreferences(
        PREFS_NAME,
        Context.MODE_PRIVATE
    )

    fun load(): PersistedTimerState {
        return PersistedTimerState(
            activeSessionId = prefs.getString(KEY_SESSION_ID, "") ?: "",
            mode = prefs.getString(KEY_MODE, "POMODORO") ?: "POMODORO",
            subjectId = prefs.getString(KEY_SUBJECT_ID, "") ?: "",
            topicId = prefs.getString(KEY_TOPIC_ID, "") ?: "",
            isRunning = prefs.getBoolean(KEY_RUNNING, false),
            accumulatedSeconds = prefs.getLong(KEY_ACCUMULATED, 0L),
            lastStartedEpochMillis = prefs.getLong(KEY_LAST_START, 0L),
            initialStartedEpochMillis = prefs.getLong(KEY_INITIAL_START, 0L),
            targetSeconds = prefs.getLong(KEY_TARGET, 25 * 60L),
            pomodoroPhase = prefs.getString(KEY_PHASE, "FOCUS") ?: "FOCUS",
            pomodoroFocusMinutes = prefs.getInt(KEY_FOCUS_MIN, 25),
            pomodoroBreakMinutes = prefs.getInt(KEY_BREAK_MIN, 5),
            pomodoroCyclesCompleted = prefs.getInt(KEY_CYCLES, 0)
        )
    }

    fun save(state: PersistedTimerState) {
        // Use synchronous commit so process death / device lock never loses timestamps.
        prefs.edit(commit = true) {
            putString(KEY_SESSION_ID, state.activeSessionId)
            putString(KEY_MODE, state.mode)
            putString(KEY_SUBJECT_ID, state.subjectId)
            putString(KEY_TOPIC_ID, state.topicId)
            putBoolean(KEY_RUNNING, state.isRunning)
            putLong(KEY_ACCUMULATED, state.accumulatedSeconds)
            putLong(KEY_LAST_START, state.lastStartedEpochMillis)
            putLong(KEY_INITIAL_START, state.initialStartedEpochMillis)
            putLong(KEY_TARGET, state.targetSeconds)
            putString(KEY_PHASE, state.pomodoroPhase)
            putInt(KEY_FOCUS_MIN, state.pomodoroFocusMinutes)
            putInt(KEY_BREAK_MIN, state.pomodoroBreakMinutes)
            putInt(KEY_CYCLES, state.pomodoroCyclesCompleted)
        }
    }

    fun clear() {
        prefs.edit(commit = true) { clear() }
    }

    companion object {
        private const val PREFS_NAME = "admission_timer_recovery_v1"
        private const val KEY_SESSION_ID = "session_id"
        private const val KEY_MODE = "mode"
        private const val KEY_SUBJECT_ID = "subject_id"
        private const val KEY_TOPIC_ID = "topic_id"
        private const val KEY_RUNNING = "is_running"
        private const val KEY_ACCUMULATED = "accumulated_seconds"
        private const val KEY_LAST_START = "last_started_epoch_ms"
        private const val KEY_INITIAL_START = "initial_started_epoch_ms"
        private const val KEY_TARGET = "target_seconds"
        private const val KEY_PHASE = "pomodoro_phase"
        private const val KEY_FOCUS_MIN = "pomodoro_focus_min"
        private const val KEY_BREAK_MIN = "pomodoro_break_min"
        private const val KEY_CYCLES = "pomodoro_cycles"
    }
}
