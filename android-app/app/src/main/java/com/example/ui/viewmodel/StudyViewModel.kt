package com.example.ui.viewmodel

import android.content.Context
import android.util.Log
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.core.DateUtils
import com.example.core.NotificationHelper
import com.example.core.PersistedTimerState
import com.example.core.TimerPreferences
import com.example.data.model.AdmissionExam
import com.example.data.model.AiChatMessage
import com.example.data.model.AiUiState
import com.example.data.model.CombinedStudyLog
import com.example.data.model.DailyReview
import com.example.data.model.DailyStudyPoint
import com.example.data.model.ManualEntry
import com.example.data.model.MockTestResult
import com.example.data.model.StudyMetrics
import com.example.data.model.StudySession
import com.example.data.model.StudyTask
import com.example.data.model.Subject
import com.example.data.model.SubjectStudySummary
import com.example.data.model.SyllabusTopic
import com.example.data.model.TimerMode
import com.example.data.model.UserProfile
import com.example.data.repository.AiStudyAssistant
import com.example.data.repository.StudyRepository
import com.google.firebase.ai.type.Content
import com.google.firebase.ai.type.content
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.util.UUID

data class ActiveTimerUi(
    val sessionId: String = "",
    val mode: TimerMode = TimerMode.POMODORO,
    val subjectId: String = "",
    val topicId: String = "",
    val isRunning: Boolean = false,
    val elapsedSeconds: Long = 0L,
    val targetSeconds: Long = 25 * 60L,
    val pomodoroPhase: String = "FOCUS",
    val pomodoroFocusMinutes: Int = 25,
    val pomodoroBreakMinutes: Int = 5,
    val pomodoroCyclesCompleted: Int = 0,
    val hasRecoverableSession: Boolean = false,
    val isCompletedAlert: Boolean = false
) {
    val displaySeconds: Long
        get() = when (mode) {
            TimerMode.STOPWATCH -> elapsedSeconds
            TimerMode.COUNTDOWN, TimerMode.POMODORO -> (targetSeconds - elapsedSeconds).coerceAtLeast(0L)
        }

    val progressFraction: Float
        get() = when (mode) {
            TimerMode.STOPWATCH -> ((elapsedSeconds % 3600L) / 3600f).coerceIn(0f, 1f)
            TimerMode.COUNTDOWN, TimerMode.POMODORO ->
                if (targetSeconds > 0L) (elapsedSeconds.toFloat() / targetSeconds.toFloat()).coerceIn(0f, 1f) else 0f
        }
}

private const val TAG = "StudyVM"
private const val STOP_TIMEOUT_MS = 5000L

class StudyViewModel(
    private val repository: StudyRepository,
    private val timerPrefs: TimerPreferences,
    private val appContext: Context,
    private val initialDisplayName: String = "Student"
) : ViewModel() {

    private val aiAssistant = AiStudyAssistant()

    private fun <T> Flow<T>.safeState(default: T, label: String): StateFlow<T> =
        this.catch { error ->
            if (error is CancellationException) throw error
            Log.w(TAG, "Error observing $label", error)
            _bannerMessage.value = error.localizedMessage ?: "Failed to load $label"
            emit(default)
        }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(STOP_TIMEOUT_MS), default)

    private val _bannerMessage = MutableStateFlow<String?>(null)
    val bannerMessage: StateFlow<String?> = _bannerMessage.asStateFlow()

    val profile: StateFlow<UserProfile?> = repository.observeProfile()
        .safeState(null, "profile")

    val subjects: StateFlow<List<Subject>> = repository.observeSubjects()
        .safeState(emptyList(), "subjects")

    val topics: StateFlow<List<SyllabusTopic>> = repository.observeTopics()
        .safeState(emptyList(), "topics")

    val tasks: StateFlow<List<StudyTask>> = repository.observeTasks()
        .safeState(emptyList(), "tasks")

    val sessions: StateFlow<List<StudySession>> = repository.observeSessions()
        .safeState(emptyList(), "sessions")

    val manualEntries: StateFlow<List<ManualEntry>> = repository.observeManualEntries()
        .safeState(emptyList(), "manualEntries")

    val exams: StateFlow<List<AdmissionExam>> = repository.observeExams()
        .safeState(emptyList(), "exams")

    val mockTests: StateFlow<List<MockTestResult>> = repository.observeMockTests()
        .safeState(emptyList(), "mockTests")

    val dailyReviews: StateFlow<List<DailyReview>> = repository.observeDailyReviews()
        .safeState(emptyList(), "dailyReviews")

    val combinedLogs: StateFlow<List<CombinedStudyLog>> = combine(sessions, manualEntries) { sList, mList ->
        val tLogs = sList.map { s ->
            CombinedStudyLog(
                id = s.id,
                isManual = false,
                subjectId = s.subjectId,
                topicId = s.topicId,
                dateKey = s.dateKey,
                durationMinutes = (s.durationSeconds / 60L).toInt(),
                durationSeconds = s.durationSeconds,
                label = s.mode,
                status = s.status,
                sortTimeMillis = s.endedAtMillis.takeIf { it > 0L } ?: s.createdAtMillis
            )
        }
        val mLogs = mList.map { m ->
            CombinedStudyLog(
                id = m.id,
                isManual = true,
                subjectId = m.subjectId,
                topicId = m.topicId,
                dateKey = m.dateKey,
                durationMinutes = m.durationMinutes.toInt(),
                durationSeconds = m.durationMinutes * 60L,
                label = m.sourceLabel,
                status = "LOGGED",
                sortTimeMillis = m.createdAtMillis
            )
        }
        (tLogs + mLogs).sortedByDescending { it.dateKey + "_" + it.sortTimeMillis.toString().padStart(15, '0') }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(STOP_TIMEOUT_MS), emptyList())

    val metrics: StateFlow<StudyMetrics> = combine(
        profile,
        subjects,
        topics,
        tasks,
        combine(sessions, manualEntries, exams, mockTests) { s, m, e, mt ->
            QuadData(s, m, e, mt)
        }
    ) { prof, subList, topList, taskList, quad ->
        computeMetrics(prof, subList, topList, taskList, quad.sessions, quad.manual, quad.exams, quad.mocks)
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(STOP_TIMEOUT_MS), StudyMetrics())

    // --- Timer State (wall-clock persisted) ---
    private var persistedTimer: PersistedTimerState = timerPrefs.load()
    private val _timerUi = MutableStateFlow(toTimerUi(persistedTimer, recovered = persistedTimer.hasActiveSession))
    val timerUi: StateFlow<ActiveTimerUi> = _timerUi.asStateFlow()
    private var tickerJob: Job? = null

    // --- AI Study Assistant State ---
    private val _aiMessages = MutableStateFlow<List<AiChatMessage>>(emptyList())
    val aiMessages: StateFlow<List<AiChatMessage>> = _aiMessages.asStateFlow()
    private val _aiState = MutableStateFlow<AiUiState>(AiUiState.Idle)
    val aiState: StateFlow<AiUiState> = _aiState.asStateFlow()
    private val aiHistory = mutableListOf<Content>()

    init {
        viewModelScope.launch {
            repository.ensureProfileExists(initialDisplayName)
        }
        if (persistedTimer.isRunning) {
            startTickerLoop()
        }
    }

    fun clearBanner() {
        _bannerMessage.value = null
    }

    // --- Timer Controls ---

    fun selectTimerMode(mode: TimerMode) {
        if (persistedTimer.hasActiveSession) return // Single active timer rule
        val targetSec = when (mode) {
            TimerMode.STOPWATCH -> 0L
            TimerMode.COUNTDOWN -> persistedTimer.targetSeconds.coerceAtLeast(60L)
            TimerMode.POMODORO -> (persistedTimer.pomodoroFocusMinutes * 60L)
        }
        persistedTimer = persistedTimer.copy(
            mode = mode.name,
            targetSeconds = targetSec,
            pomodoroPhase = "FOCUS",
            accumulatedSeconds = 0L,
            lastStartedEpochMillis = 0L,
            isRunning = false
        )
        timerPrefs.save(persistedTimer)
        _timerUi.value = toTimerUi(persistedTimer, recovered = false)
    }

    fun setCountdownMinutes(minutes: Int) {
        if (persistedTimer.hasActiveSession) return
        persistedTimer = persistedTimer.copy(targetSeconds = minutes.coerceIn(5, 240) * 60L)
        timerPrefs.save(persistedTimer)
        _timerUi.value = toTimerUi(persistedTimer, recovered = false)
    }

    fun setPomodoroConfig(focusMinutes: Int, breakMinutes: Int) {
        if (persistedTimer.hasActiveSession) return
        persistedTimer = persistedTimer.copy(
            pomodoroFocusMinutes = focusMinutes.coerceIn(10, 90),
            pomodoroBreakMinutes = breakMinutes.coerceIn(3, 30),
            targetSeconds = focusMinutes.coerceIn(10, 90) * 60L
        )
        timerPrefs.save(persistedTimer)
        _timerUi.value = toTimerUi(persistedTimer, recovered = false)
    }

    fun setTimerSubject(subjectId: String, topicId: String = "") {
        persistedTimer = persistedTimer.copy(subjectId = subjectId, topicId = topicId)
        timerPrefs.save(persistedTimer)
        _timerUi.value = toTimerUi(persistedTimer, recovered = _timerUi.value.hasRecoverableSession)
    }

    fun startOrResumeTimer() {
        if (persistedTimer.subjectId.isBlank()) {
            _bannerMessage.value = "Select a subject before starting the timer."
            return
        }
        val now = System.currentTimeMillis()
        val sessionId = persistedTimer.activeSessionId.ifBlank {
            "ses_${UUID.randomUUID().toString().replace("-", "").take(16)}"
        }
        val initialStart = persistedTimer.initialStartedEpochMillis.takeIf { it > 0L } ?: now
        persistedTimer = persistedTimer.copy(
            activeSessionId = sessionId,
            isRunning = true,
            lastStartedEpochMillis = now,
            initialStartedEpochMillis = initialStart
        )
        timerPrefs.save(persistedTimer)
        _timerUi.value = toTimerUi(persistedTimer, recovered = false)
        startTickerLoop()
    }

    fun pauseTimer() {
        if (!persistedTimer.isRunning) return
        val elapsed = persistedTimer.elapsedSecondsNow()
        persistedTimer = persistedTimer.copy(
            isRunning = false,
            accumulatedSeconds = elapsed,
            lastStartedEpochMillis = 0L
        )
        timerPrefs.save(persistedTimer)
        tickerJob?.cancel()
        _timerUi.value = toTimerUi(persistedTimer, recovered = false)
    }

    fun finishAndSaveTimer(incomplete: Boolean = false) {
        tickerJob?.cancel()
        val current = persistedTimer
        val totalSeconds = current.elapsedSecondsNow()
        val subjectId = current.subjectId
        val topicId = current.topicId
        val sessionId = current.activeSessionId
        val startedMs = current.initialStartedEpochMillis.takeIf { it > 0L } ?: (System.currentTimeMillis() - totalSeconds * 1000L)
        val endedMs = System.currentTimeMillis().coerceAtLeast(startedMs)

        // Clear local state first so double-tap cannot save duplicate sessions
        resetTimerLocal()

        if (subjectId.isBlank() || totalSeconds < 1L) {
            return
        }

        // Only save focus sessions (not pomodoro break time) as study time
        if (current.mode == TimerMode.POMODORO.name && current.pomodoroPhase == "BREAK") {
            _bannerMessage.value = "Break finished! Ready for your next focus session."
            return
        }

        viewModelScope.launch {
            val res = repository.saveStudySession(
                sessionId = sessionId,
                subjectId = subjectId,
                topicId = topicId,
                mode = current.mode,
                durationSeconds = totalSeconds,
                startedAtMillis = startedMs,
                endedAtMillis = endedMs,
                status = if (incomplete) "INCOMPLETE" else "COMPLETED"
            )
            if (res.isFailure) {
                _bannerMessage.value = res.exceptionOrNull()?.localizedMessage ?: "Failed to save session."
            } else {
                _bannerMessage.value = if (incomplete) "Session saved as incomplete." else "Study session saved!"
            }
        }
    }

    fun discardTimer() {
        tickerJob?.cancel()
        resetTimerLocal()
    }

    fun dismissRecoveredBanner() {
        _timerUi.update { it.copy(hasRecoverableSession = false) }
    }

    private fun resetTimerLocal() {
        val prevMode = persistedTimer.mode
        val prevSub = persistedTimer.subjectId
        val prevFocus = persistedTimer.pomodoroFocusMinutes
        val prevBreak = persistedTimer.pomodoroBreakMinutes
        val prevTarget = when (TimerMode.fromRaw(prevMode)) {
            TimerMode.STOPWATCH -> 0L
            TimerMode.POMODORO -> prevFocus * 60L
            TimerMode.COUNTDOWN -> persistedTimer.targetSeconds.coerceAtLeast(60L)
        }
        persistedTimer = PersistedTimerState(
            mode = prevMode,
            subjectId = prevSub,
            targetSeconds = prevTarget,
            pomodoroFocusMinutes = prevFocus,
            pomodoroBreakMinutes = prevBreak
        )
        timerPrefs.clear()
        timerPrefs.save(persistedTimer)
        _timerUi.value = toTimerUi(persistedTimer, recovered = false)
    }

    private fun startTickerLoop() {
        tickerJob?.cancel()
        tickerJob = viewModelScope.launch {
            while (persistedTimer.isRunning) {
                val now = System.currentTimeMillis()
                val elapsed = persistedTimer.elapsedSecondsNow(now)
                val mode = TimerMode.fromRaw(persistedTimer.mode)

                if ((mode == TimerMode.COUNTDOWN || mode == TimerMode.POMODORO) &&
                    persistedTimer.targetSeconds > 0L &&
                    elapsed >= persistedTimer.targetSeconds
                ) {
                    if (mode == TimerMode.POMODORO && persistedTimer.pomodoroPhase == "FOCUS") {
                        // Save completed Pomodoro focus session automatically!
                        val sId = persistedTimer.activeSessionId
                        val sub = persistedTimer.subjectId
                        val top = persistedTimer.topicId
                        val startMs = persistedTimer.initialStartedEpochMillis
                        val focusSec = persistedTimer.targetSeconds
                        val cycles = persistedTimer.pomodoroCyclesCompleted + 1
                        val breakSec = persistedTimer.pomodoroBreakMinutes * 60L
                        persistedTimer = persistedTimer.copy(
                            activeSessionId = "brk_${UUID.randomUUID().toString().replace("-", "").take(12)}",
                            pomodoroPhase = "BREAK",
                            pomodoroCyclesCompleted = cycles,
                            accumulatedSeconds = 0L,
                            lastStartedEpochMillis = now,
                            initialStartedEpochMillis = now,
                            targetSeconds = breakSec,
                            isRunning = true
                        )
                        timerPrefs.save(persistedTimer)
                        NotificationHelper.showTimerComplete(
                            appContext,
                            "Focus session complete!",
                            "Saved ${focusSec / 60} min. Enjoy your ${breakSec / 60} min break."
                        )
                        launch {
                            repository.saveStudySession(
                                sessionId = sId,
                                subjectId = sub,
                                topicId = top,
                                mode = TimerMode.POMODORO.name,
                                durationSeconds = focusSec,
                                startedAtMillis = startMs,
                                endedAtMillis = now,
                                status = "COMPLETED"
                            )
                        }
                    } else if (mode == TimerMode.POMODORO && persistedTimer.pomodoroPhase == "BREAK") {
                        persistedTimer = persistedTimer.copy(
                            activeSessionId = "",
                            pomodoroPhase = "FOCUS",
                            accumulatedSeconds = 0L,
                            lastStartedEpochMillis = 0L,
                            targetSeconds = persistedTimer.pomodoroFocusMinutes * 60L,
                            isRunning = false
                        )
                        timerPrefs.save(persistedTimer)
                        NotificationHelper.showTimerComplete(
                            appContext,
                            "Break complete!",
                            "Time to begin your next focus session."
                        )
                        _timerUi.value = toTimerUi(persistedTimer, recovered = false).copy(isCompletedAlert = true)
                        break
                    } else {
                        NotificationHelper.showTimerComplete(
                            appContext,
                            "Countdown finished!",
                            "Your study session has been saved."
                        )
                        finishAndSaveTimer(incomplete = false)
                        break
                    }
                } else {
                    _timerUi.value = toTimerUi(persistedTimer, recovered = _timerUi.value.hasRecoverableSession)
                }
                delay(500L)
            }
        }
    }

    private fun toTimerUi(state: PersistedTimerState, recovered: Boolean): ActiveTimerUi =
        ActiveTimerUi(
            sessionId = state.activeSessionId,
            mode = TimerMode.fromRaw(state.mode),
            subjectId = state.subjectId,
            topicId = state.topicId,
            isRunning = state.isRunning,
            elapsedSeconds = state.elapsedSecondsNow(),
            targetSeconds = state.targetSeconds,
            pomodoroPhase = state.pomodoroPhase,
            pomodoroFocusMinutes = state.pomodoroFocusMinutes,
            pomodoroBreakMinutes = state.pomodoroBreakMinutes,
            pomodoroCyclesCompleted = state.pomodoroCyclesCompleted,
            hasRecoverableSession = recovered
        )

    // --- Actions ---

    fun loadStarterData() = launchAction { repository.loadStarterSubjectsAndSyllabus() }

    fun updateSettings(updates: Map<String, Any>) = launchAction { repository.updateProfile(updates) }

    fun addSubject(name: String, nameBn: String, colorHex: String, weeklyHours: Long) =
        launchAction { repository.addSubject(name, nameBn, colorHex, weeklyHours) }

    fun deleteSubject(id: String) = launchAction { repository.deleteSubject(id) }

    fun addTopic(subjectId: String, chapter: String, title: String, notes: String = "") =
        launchAction { repository.addTopic(subjectId, chapter, title, notes) }

    fun updateTopicStatus(topic: SyllabusTopic, newStatus: String, bumpRevision: Boolean = false) =
        launchAction { repository.updateTopicStatus(topic.id, newStatus, bumpRevision, topic.revisionCount) }

    fun deleteTopic(id: String) = launchAction { repository.deleteTopic(id) }

    fun addTask(
        subjectId: String,
        topicId: String,
        title: String,
        priority: String,
        plannedMinutes: Long,
        scheduledDate: String,
        deadlineDate: String
    ) = launchAction {
        repository.addTask(subjectId, topicId, title, priority, plannedMinutes, scheduledDate, deadlineDate)
    }

    fun updateTaskStatus(taskId: String, newStatus: String) =
        launchAction { repository.updateTaskStatus(taskId, newStatus) }

    fun moveMissedTasksToTomorrow() {
        val missedIds = tasks.value.filter { it.status == "MISSED" }.map { it.id }
        if (missedIds.isEmpty()) return
        launchAction { repository.rescheduleTasksToDate(missedIds, DateUtils.offsetDateKey(1)) }
    }

    fun deleteTask(taskId: String) = launchAction { repository.deleteTask(taskId) }

    fun addManualEntry(subjectId: String, topicId: String, minutes: Long, dateKey: String, source: String, note: String) =
        launchAction { repository.addManualEntry(subjectId, topicId, minutes, dateKey, source, note) }

    fun deleteStudyLog(log: CombinedStudyLog) = launchAction {
        if (log.isManual) repository.deleteManualEntry(log.id) else repository.deleteStudySession(log.id)
    }

    fun addExam(name: String, category: String, dateKey: String, targetScore: Long, notes: String) =
        launchAction { repository.addExam(name, category, dateKey, targetScore, notes) }

    fun deleteExam(examId: String) = launchAction { repository.deleteExam(examId) }

    fun addMockTest(
        title: String,
        examId: String,
        subjectId: String,
        dateKey: String,
        totalMarks: Double,
        obtainedMarks: Double,
        totalQuestions: Long,
        correctCount: Long,
        wrongCount: Long,
        mistakeNotes: String
    ) = launchAction {
        repository.addMockTest(
            title, examId, subjectId, dateKey,
            totalMarks, obtainedMarks, totalQuestions, correctCount, wrongCount, mistakeNotes
        )
    }

    fun deleteMockTest(id: String) = launchAction { repository.deleteMockTest(id) }

    fun saveDailyReview(
        completedChapterNote: String,
        pendingSummary: String,
        tomorrowGoal: String,
        moodRating: Long
    ) {
        val m = metrics.value
        val actualMin = m.todayTotalMinutes.toLong()
        val targetMin = m.dailyTargetMinutes.toLong()
        launchAction {
            repository.saveDailyReview(
                dateKey = DateUtils.todayKey(),
                actualMinutes = actualMin,
                targetMinutes = targetMin,
                goalMet = actualMin >= targetMin,
                completedChapterNote = completedChapterNote,
                pendingSummary = pendingSummary,
                tomorrowTopGoal = tomorrowGoal,
                moodRating = moodRating
            )
        }
    }

    fun launchFocusForSubject(subjectId: String, topicId: String = "") {
        if (!persistedTimer.hasActiveSession) {
            setTimerSubject(subjectId, topicId)
        }
    }

    fun buildCsvExport(): String = repository.buildStudyCsv(
        subjects = subjects.value,
        sessions = sessions.value,
        manualEntries = manualEntries.value,
        mockTests = mockTests.value
    )

    fun buildMarkdownReport(): String {
        val m = metrics.value
        val prof = profile.value
        val sb = StringBuilder()
        sb.appendLine("# Admission Tracker Summary (${m.todayKey})")
        sb.appendLine("- Target Exam: ${prof?.targetExam ?: "BUET"}")
        sb.appendLine("- Readiness Score: ${m.readinessScore}%")
        sb.appendLine("- Today Study Time: ${DateUtils.formatCompactDuration(m.todayTotalMinutes.toInt(), false)} / ${DateUtils.formatCompactDuration(m.dailyTargetMinutes, false)}")
        sb.appendLine("- Streak: ${m.currentStreakDays} days | 7-Day Consistency: ${m.consistencyDays7}/7")
        sb.appendLine("- 7-Day Total: ${DateUtils.formatCompactDuration(m.weeklyTotalMinutes.toInt(), false)} | 30-Day Total: ${DateUtils.formatCompactDuration(m.monthlyTotalMinutes.toInt(), false)}")
        sb.appendLine("- Syllabus: ${m.completedTopicsCount}/${m.totalTopicsCount} topics (${m.revisionTopicsCount} flagged for revision)")
        sb.appendLine()
        sb.appendLine("## Subjects (Last 7 Days)")
        m.subjectSummaries.forEach { s ->
            sb.appendLine("- **${s.subject.name}**: ${DateUtils.formatCompactDuration(s.last7DaysMinutes.toInt(), false)} / ${s.subject.targetHoursWeekly}h target | Syllabus ${s.completedTopics}/${s.totalTopics}")
        }
        return sb.toString()
    }

    // --- Real Firebase AI Logic Coaching ---

    fun askAiCoach(question: String) {
        val cleanQuestion = question.trim()
        if (cleanQuestion.isEmpty() || _aiState.value is AiUiState.Loading || _aiState.value is AiUiState.Streaming) {
            return
        }
        val userMsgId = UUID.randomUUID().toString()
        val botMsgId = UUID.randomUUID().toString()
        _aiMessages.update {
            it + AiChatMessage(userMsgId, true, cleanQuestion) +
                AiChatMessage(botMsgId, false, "", isStreaming = true)
        }
        _aiState.value = AiUiState.Loading

        val prof = profile.value
        val snapshot = aiAssistant.buildDataSnapshot(
            targetExam = prof?.targetExam ?: "BUET",
            language = prof?.language ?: "en",
            metrics = metrics.value,
            subjects = subjects.value,
            topics = topics.value,
            tasks = tasks.value,
            exams = exams.value,
            mockTests = mockTests.value
        )

        viewModelScope.launch {
            var finalReply = ""
            try {
                aiAssistant.streamCoachingReply(
                    history = aiHistory.toList(),
                    userQuestion = cleanQuestion,
                    dataSnapshot = snapshot
                ).collect { partial ->
                    finalReply = partial
                    _aiState.value = AiUiState.Streaming(partial)
                    _aiMessages.update { list ->
                        list.map { msg ->
                            if (msg.id == botMsgId) msg.copy(text = partial, isStreaming = true) else msg
                        }
                    }
                }
                _aiMessages.update { list ->
                    list.map { msg ->
                        if (msg.id == botMsgId) msg.copy(text = finalReply, isStreaming = false) else msg
                    }
                }
                aiHistory.add(content("user") { text(cleanQuestion) })
                aiHistory.add(content("model") { text(finalReply) })
                _aiState.value = AiUiState.Idle
            } catch (e: TimeoutCancellationException) {
                Log.e(TAG, "AI coach timed out", e)
                val msg = "AI analysis timed out. Please try again."
                removeEmptyStreamingMessage(botMsgId)
                _aiState.value = AiUiState.Error(msg)
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.e(TAG, "AI coach error", e)
                removeEmptyStreamingMessage(botMsgId)
                _aiState.value = AiUiState.Error(e.localizedMessage ?: "Failed to get AI coaching response.")
            }
        }
    }

    fun clearAiChat() {
        aiHistory.clear()
        _aiMessages.value = emptyList()
        _aiState.value = AiUiState.Idle
    }

    private fun removeEmptyStreamingMessage(id: String) {
        _aiMessages.update { list -> list.filterNot { it.id == id && it.text.isBlank() } }
    }

    private fun launchAction(block: suspend () -> Result<Unit>) {
        viewModelScope.launch {
            val result = block()
            if (result.isFailure) {
                _bannerMessage.value = result.exceptionOrNull()?.localizedMessage ?: "Action failed."
            }
        }
    }

    private fun computeMetrics(
        profile: UserProfile?,
        subjects: List<Subject>,
        topics: List<SyllabusTopic>,
        tasks: List<StudyTask>,
        sessions: List<StudySession>,
        manualEntries: List<ManualEntry>,
        exams: List<AdmissionExam>,
        mockTests: List<MockTestResult>
    ): StudyMetrics {
        val today = DateUtils.todayKey()
        val last7Keys = DateUtils.lastNDaysKeys(7)
        val last14Keys = DateUtils.lastNDaysKeys(14)
        val last30Set = DateUtils.lastNDaysKeys(30).toSet()

        val todayTimerSec = sessions.filter { it.dateKey == today }.sumOf { it.durationSeconds }
        val todayManualMin = manualEntries.filter { it.dateKey == today }.sumOf { it.durationMinutes }

        val todayTasks = tasks.filter { it.scheduledDate == today }
        val todayTasksDone = todayTasks.count { it.status == "COMPLETED" }

        val timerByDate = sessions.groupBy { it.dateKey }.mapValues { (_, l) -> l.sumOf { it.durationSeconds } / 60.0 }
        val manualByDate = manualEntries.groupBy { it.dateKey }.mapValues { (_, l) -> l.sumOf { it.durationMinutes }.toDouble() }
        val totalByDate: (String) -> Double = { d -> (timerByDate[d] ?: 0.0) + (manualByDate[d] ?: 0.0) }

        val weeklySeries = last7Keys.map { d ->
            DailyStudyPoint(d, timerByDate[d] ?: 0.0, manualByDate[d] ?: 0.0)
        }
        val weeklyTotal = weeklySeries.sumOf { it.totalMinutes }
        val consistency7 = last7Keys.count { totalByDate(it) >= 1.0 }
        val last14Map = last14Keys.associateWith { totalByDate(it) }
        val monthlyTotal = last30Set.sumOf { totalByDate(it) }

        // Streak: consecutive days ending today (or yesterday if today hasn't started yet)
        var streak = 0
        var offset = if (totalByDate(today) >= 1.0) 0 else -1
        while (streak < 365) {
            val key = DateUtils.offsetDateKey(offset)
            if (totalByDate(key) >= 1.0) {
                streak++
                offset--
            } else break
        }

        val last7Set = last7Keys.toSet()
        val summaries = subjects.map { sub ->
            val subSessions7 = sessions.filter { it.subjectId == sub.id && it.dateKey in last7Set }
                .sumOf { it.durationSeconds } / 60.0
            val subManual7 = manualEntries.filter { it.subjectId == sub.id && it.dateKey in last7Set }
                .sumOf { it.durationMinutes }.toDouble()
            val subToday = sessions.filter { it.subjectId == sub.id && it.dateKey == today }.sumOf { it.durationSeconds } / 60.0 +
                manualEntries.filter { it.subjectId == sub.id && it.dateKey == today }.sumOf { it.durationMinutes }
            val subTopics = topics.filter { it.subjectId == sub.id }
            SubjectStudySummary(
                subject = sub,
                last7DaysMinutes = subSessions7 + subManual7,
                todayMinutes = subToday,
                totalTopics = subTopics.size,
                completedTopics = subTopics.count { it.status == "COMPLETED" },
                revisionTopics = subTopics.count { it.status == "REVISION_REQUIRED" }
            )
        }

        val upcoming = exams
            .map { it to DateUtils.daysUntil(it.examDate) }
            .filter { it.second >= 0L }
            .minByOrNull { it.second }

        val avgAcc = if (mockTests.isNotEmpty()) mockTests.map { it.accuracyPercent }.average() else 0.0
        val avgScore = if (mockTests.isNotEmpty()) mockTests.map { it.scorePercent }.average() else 0.0

        val totalTopicsCount = topics.size
        val completedTopicsCount = topics.count { it.status == "COMPLETED" }
        val revisionTopicsCount = topics.count { it.status == "REVISION_REQUIRED" }

        return StudyMetrics(
            todayKey = today,
            todayTimerSeconds = todayTimerSec,
            todayManualMinutes = todayManualMin,
            dailyTargetMinutes = (profile?.dailyTargetMinutes ?: 360L).toInt().coerceIn(30, 960),
            todayTasksCompleted = todayTasksDone,
            todayTasksTotal = todayTasks.size,
            currentStreakDays = streak,
            consistencyDays7 = consistency7,
            weeklyTotalMinutes = weeklyTotal,
            monthlyTotalMinutes = monthlyTotal,
            weeklySeries = weeklySeries,
            last14DaysMinutes = last14Map,
            subjectSummaries = summaries,
            nextExam = upcoming?.first,
            nextExamDaysLeft = upcoming?.second,
            averageMockAccuracy = avgAcc,
            averageMockScorePercent = avgScore,
            totalTopicsCount = totalTopicsCount,
            completedTopicsCount = completedTopicsCount,
            revisionTopicsCount = revisionTopicsCount,
            mockTestsCount = mockTests.size
        )
    }

    override fun onCleared() {
        super.onCleared()
        tickerJob?.cancel()
    }

    private data class QuadData(
        val sessions: List<StudySession>,
        val manual: List<ManualEntry>,
        val exams: List<AdmissionExam>,
        val mocks: List<MockTestResult>
    )
}
