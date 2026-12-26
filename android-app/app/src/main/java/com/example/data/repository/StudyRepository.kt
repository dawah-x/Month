package com.example.data.repository

import android.content.Context
import com.example.core.DateUtils
import com.example.data.local.AdmissionDatabase
import com.example.data.local.StudyDao
import com.example.data.model.AdmissionExam
import com.example.data.model.DailyReview
import com.example.data.model.ManualEntry
import com.example.data.model.MockTestResult
import com.example.data.model.StudySession
import com.example.data.model.StudyTask
import com.example.data.model.Subject
import com.example.data.model.SyllabusTopic
import com.example.data.model.UserProfile
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import java.util.UUID

class StudyRepository(
    private val dao: StudyDao
) {
    constructor(context: Context) : this(AdmissionDatabase.getInstance(context).studyDao())

    private val localUserId = "local_user"

    private fun newId(prefix: String): String =
        "${prefix}_${UUID.randomUUID().toString().replace("-", "").take(16)}"

    // --- Observers ---

    fun observeProfile(): Flow<UserProfile?> = dao.observeProfile(localUserId)
    fun observeSubjects(): Flow<List<Subject>> = dao.observeSubjects()
    fun observeTopics(): Flow<List<SyllabusTopic>> = dao.observeTopics()
    fun observeTasks(): Flow<List<StudyTask>> = dao.observeTasks()
    fun observeSessions(): Flow<List<StudySession>> = dao.observeSessions()
    fun observeManualEntries(): Flow<List<ManualEntry>> = dao.observeManualEntries()
    fun observeExams(): Flow<List<AdmissionExam>> = dao.observeExams()
    fun observeMockTests(): Flow<List<MockTestResult>> = dao.observeMockTests()
    fun observeDailyReviews(): Flow<List<DailyReview>> = dao.observeDailyReviews()

    // --- Profile ---

    suspend fun ensureProfileExists(displayName: String = "Student"): Result<Unit> = runLocalMutation {
        if (dao.getProfileOnce(localUserId) == null) {
            val now = System.currentTimeMillis()
            val cleanName = displayName.trim().ifBlank { "Student" }.take(80)
            dao.upsertProfile(
                UserProfile(
                    id = localUserId,
                    userId = localUserId,
                    displayName = cleanName,
                    targetExam = "BUET",
                    dailyTargetMinutes = 360L,
                    language = "en",
                    themeMode = "dark",
                    reminderEnabled = false,
                    reminderHour = 21L,
                    reminderMinute = 0L,
                    createdAtMillis = now,
                    updatedAtMillis = now
                )
            )
        }
    }

    suspend fun updateProfile(updates: Map<String, Any>): Result<Unit> = runLocalMutation {
        val current = dao.getProfileOnce(localUserId) ?: UserProfile(
            id = localUserId,
            userId = localUserId
        )
        val updated = current.copy(
            displayName = (updates["displayName"] as? String)?.trim()?.take(80)?.ifBlank { current.displayName } ?: current.displayName,
            targetExam = (updates["targetExam"] as? String)?.trim()?.take(80)?.ifBlank { current.targetExam } ?: current.targetExam,
            dailyTargetMinutes = (updates["dailyTargetMinutes"] as? Number)?.toLong()?.coerceIn(30L, 960L) ?: current.dailyTargetMinutes,
            language = (updates["language"] as? String)?.takeIf { it == "bn" || it == "en" } ?: current.language,
            themeMode = (updates["themeMode"] as? String)?.takeIf { it in setOf("system", "dark", "light") } ?: current.themeMode,
            reminderEnabled = (updates["reminderEnabled"] as? Boolean) ?: current.reminderEnabled,
            reminderHour = (updates["reminderHour"] as? Number)?.toLong()?.coerceIn(0L, 23L) ?: current.reminderHour,
            reminderMinute = (updates["reminderMinute"] as? Number)?.toLong()?.coerceIn(0L, 59L) ?: current.reminderMinute,
            updatedAtMillis = System.currentTimeMillis()
        )
        dao.upsertProfile(updated)
    }

    // --- Subjects ---

    suspend fun addSubject(
        name: String,
        nameBn: String,
        colorHex: String,
        targetHoursWeekly: Long
    ): Result<Unit> = runLocalMutation {
        val cleanName = name.trim().take(60)
        require(cleanName.isNotEmpty()) { "Subject name cannot be empty." }
        val cleanHex = if (Regex("^#[0-9A-Fa-f]{6}$").matches(colorHex)) colorHex else "#4F46E5"
        val now = System.currentTimeMillis()
        dao.upsertSubject(
            Subject(
                id = newId("sub"),
                userId = localUserId,
                name = cleanName,
                nameBn = nameBn.trim().take(60),
                colorHex = cleanHex,
                targetHoursWeekly = targetHoursWeekly.coerceIn(1L, 100L),
                createdAtMillis = now,
                updatedAtMillis = now
            )
        )
    }

    suspend fun deleteSubject(subjectId: String): Result<Unit> = runLocalMutation {
        dao.deleteSubject(subjectId)
    }

    // --- Syllabus Topics ---

    suspend fun addTopic(
        subjectId: String,
        chapterName: String,
        title: String,
        notes: String = ""
    ): Result<Unit> = runLocalMutation {
        require(subjectId.isNotBlank()) { "Select a subject." }
        val cleanChapter = chapterName.trim().take(120)
        val cleanTitle = title.trim().take(140)
        require(cleanChapter.isNotEmpty() && cleanTitle.isNotEmpty()) { "Chapter and topic title are required." }
        val now = System.currentTimeMillis()
        dao.upsertTopic(
            SyllabusTopic(
                id = newId("top"),
                userId = localUserId,
                subjectId = subjectId,
                chapterName = cleanChapter,
                title = cleanTitle,
                status = "NOT_STARTED",
                revisionCount = 0L,
                notes = notes.trim().take(1000),
                createdAtMillis = now,
                updatedAtMillis = now
            )
        )
    }

    suspend fun updateTopicStatus(
        topicId: String,
        newStatus: String,
        incrementRevision: Boolean = false,
        currentRevisionCount: Long = 0L
    ): Result<Unit> = runLocalMutation {
        val now = System.currentTimeMillis()
        if (incrementRevision) {
            dao.updateTopicStatus(
                id = topicId,
                status = newStatus,
                revisionCount = (currentRevisionCount + 1L).coerceAtMost(1000L),
                updatedAt = now
            )
        } else {
            dao.updateTopicStatusOnly(id = topicId, status = newStatus, updatedAt = now)
        }
    }

    suspend fun deleteTopic(topicId: String): Result<Unit> = runLocalMutation {
        dao.deleteTopic(topicId)
    }

    // --- Study Tasks ---

    suspend fun addTask(
        subjectId: String,
        topicId: String,
        title: String,
        priority: String,
        plannedMinutes: Long,
        scheduledDate: String,
        deadlineDate: String
    ): Result<Unit> = runLocalMutation {
        val cleanTitle = title.trim().take(160)
        require(subjectId.isNotBlank()) { "Select a subject." }
        require(cleanTitle.isNotEmpty()) { "Task title is required." }
        val safeDate = if (DateUtils.isValidDateKey(scheduledDate)) scheduledDate else DateUtils.todayKey()
        val safeDeadline = if (DateUtils.isValidDateKey(deadlineDate)) deadlineDate else ""
        val now = System.currentTimeMillis()
        dao.upsertTask(
            StudyTask(
                id = newId("tsk"),
                userId = localUserId,
                subjectId = subjectId,
                topicId = topicId.take(128),
                title = cleanTitle,
                priority = priority,
                status = "PENDING",
                plannedMinutes = plannedMinutes.coerceIn(5L, 720L),
                scheduledDate = safeDate,
                deadlineDate = safeDeadline,
                createdAtMillis = now,
                updatedAtMillis = now
            )
        )
    }

    suspend fun updateTaskStatus(taskId: String, newStatus: String): Result<Unit> = runLocalMutation {
        dao.updateTaskStatus(taskId, newStatus, System.currentTimeMillis())
    }

    suspend fun rescheduleTasksToDate(taskIds: List<String>, targetDate: String): Result<Unit> = runLocalMutation {
        if (taskIds.isEmpty()) return@runLocalMutation
        val safeDate = if (DateUtils.isValidDateKey(targetDate)) targetDate else DateUtils.offsetDateKey(1)
        dao.rescheduleTasks(taskIds, safeDate, System.currentTimeMillis())
    }

    suspend fun deleteTask(taskId: String): Result<Unit> = runLocalMutation {
        dao.deleteTask(taskId)
    }

    // --- Automatic Study Sessions (separate table from manual_entries) ---

    suspend fun saveStudySession(
        sessionId: String,
        subjectId: String,
        topicId: String,
        mode: String,
        durationSeconds: Long,
        startedAtMillis: Long,
        endedAtMillis: Long,
        status: String
    ): Result<Unit> = runLocalMutation {
        require(subjectId.isNotBlank()) { "Subject is required." }
        val safeId = sessionId.filter { it.isLetterOrDigit() || it == '_' || it == '-' }.take(128)
            .ifBlank { newId("ses") }
        val safeDuration = durationSeconds.coerceIn(1L, 86400L)
        val safeStart = startedAtMillis.coerceAtLeast(1L)
        val safeEnd = endedAtMillis.coerceAtLeast(safeStart)
        val now = System.currentTimeMillis()
        dao.upsertSession(
            StudySession(
                id = safeId,
                userId = localUserId,
                subjectId = subjectId,
                topicId = topicId.take(128),
                mode = mode,
                durationSeconds = safeDuration,
                startedAtMillis = safeStart,
                endedAtMillis = safeEnd,
                dateKey = DateUtils.todayKey(),
                status = status,
                createdAtMillis = now,
                updatedAtMillis = now
            )
        )
    }

    suspend fun deleteStudySession(sessionId: String): Result<Unit> = runLocalMutation {
        dao.deleteSession(sessionId)
    }

    // --- Manual Study Entries (separate table) ---

    suspend fun addManualEntry(
        subjectId: String,
        topicId: String,
        durationMinutes: Long,
        dateKey: String,
        sourceLabel: String,
        note: String
    ): Result<Unit> = runLocalMutation {
        require(subjectId.isNotBlank()) { "Select a subject." }
        val safeDate = if (DateUtils.isValidDateKey(dateKey)) dateKey else DateUtils.todayKey()
        val now = System.currentTimeMillis()
        dao.upsertManualEntry(
            ManualEntry(
                id = newId("man"),
                userId = localUserId,
                subjectId = subjectId,
                topicId = topicId.take(128),
                durationMinutes = durationMinutes.coerceIn(1L, 960L),
                dateKey = safeDate,
                sourceLabel = sourceLabel.trim().ifBlank { "Self Study" }.take(60),
                note = note.trim().take(500),
                createdAtMillis = now,
                updatedAtMillis = now
            )
        )
    }

    suspend fun deleteManualEntry(entryId: String): Result<Unit> = runLocalMutation {
        dao.deleteManualEntry(entryId)
    }

    // --- Admission Exams ---

    suspend fun addExam(
        name: String,
        category: String,
        examDate: String,
        targetScore: Long,
        notes: String
    ): Result<Unit> = runLocalMutation {
        val cleanName = name.trim().take(100)
        require(cleanName.isNotEmpty()) { "Exam name is required." }
        val safeDate = if (DateUtils.isValidDateKey(examDate)) examDate else DateUtils.offsetDateKey(60)
        val now = System.currentTimeMillis()
        dao.upsertExam(
            AdmissionExam(
                id = newId("exm"),
                userId = localUserId,
                name = cleanName,
                category = category,
                examDate = safeDate,
                targetScore = targetScore.coerceIn(0L, 1000L),
                notes = notes.trim().take(500),
                createdAtMillis = now,
                updatedAtMillis = now
            )
        )
    }

    suspend fun deleteExam(examId: String): Result<Unit> = runLocalMutation {
        dao.deleteExam(examId)
    }

    // --- Mock Test Results ---

    suspend fun addMockTest(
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
    ): Result<Unit> = runLocalMutation {
        val cleanTitle = title.trim().take(120)
        require(cleanTitle.isNotEmpty()) { "Mock test title is required." }
        val safeTotal = totalMarks.coerceIn(1.0, 1000.0)
        val safeObtained = obtainedMarks.coerceIn(-50.0, safeTotal)
        val safeTotalQ = totalQuestions.coerceIn(0L, 500L)
        val safeCorrect = correctCount.coerceIn(0L, safeTotalQ)
        val safeWrong = wrongCount.coerceIn(0L, safeTotalQ)
        val safeDate = if (DateUtils.isValidDateKey(dateKey)) dateKey else DateUtils.todayKey()
        val now = System.currentTimeMillis()
        dao.upsertMockTest(
            MockTestResult(
                id = newId("mck"),
                userId = localUserId,
                examId = examId.take(128),
                subjectId = subjectId.take(128),
                title = cleanTitle,
                dateKey = safeDate,
                totalMarks = safeTotal,
                obtainedMarks = safeObtained,
                totalQuestions = safeTotalQ,
                correctCount = safeCorrect,
                wrongCount = safeWrong,
                mistakeNotes = mistakeNotes.trim().take(2000),
                createdAtMillis = now,
                updatedAtMillis = now
            )
        )
    }

    suspend fun deleteMockTest(testId: String): Result<Unit> = runLocalMutation {
        dao.deleteMockTest(testId)
    }

    // --- Daily Accountability Review ---

    suspend fun saveDailyReview(
        dateKey: String,
        actualMinutes: Long,
        targetMinutes: Long,
        goalMet: Boolean,
        completedChapterNote: String,
        pendingSummary: String,
        tomorrowTopGoal: String,
        moodRating: Long
    ): Result<Unit> = runLocalMutation {
        val safeDate = if (DateUtils.isValidDateKey(dateKey)) dateKey else DateUtils.todayKey()
        val now = System.currentTimeMillis()
        val existing = dao.getDailyReviewOnce(safeDate)
        dao.upsertDailyReview(
            DailyReview(
                id = safeDate,
                userId = localUserId,
                dateKey = safeDate,
                actualMinutes = actualMinutes.coerceIn(0L, 1440L),
                targetMinutes = targetMinutes.coerceIn(30L, 960L),
                goalMet = goalMet,
                completedChapterNote = completedChapterNote.trim().take(600),
                pendingSummary = pendingSummary.trim().take(600),
                tomorrowTopGoal = tomorrowTopGoal.trim().take(300),
                moodRating = moodRating.coerceIn(1L, 5L),
                createdAtMillis = existing?.createdAtMillis ?: now,
                updatedAtMillis = now
            )
        )
    }

    // --- Opt-in Starter HSC / BUET Syllabus Loader ---

    suspend fun loadStarterSubjectsAndSyllabus(): Result<Unit> = runLocalMutation {
        val now = System.currentTimeMillis()
        val mathId = "sub_math"
        val phyId = "sub_physics"
        val chemId = "sub_chemistry"
        val engId = "sub_english"

        val subjects = listOf(
            Subject(mathId, localUserId, "Mathematics", "উচ্চতর গণিত", "#6366F1", 14L, now, now),
            Subject(phyId, localUserId, "Physics", "পদার্থবিজ্ঞান", "#0EA5E9", 14L, now + 1, now + 1),
            Subject(chemId, localUserId, "Chemistry", "রসায়ন", "#10B981", 10L, now + 2, now + 2),
            Subject(engId, localUserId, "English", "ইংরেজি", "#F59E0B", 4L, now + 3, now + 3)
        )
        dao.upsertSubjects(subjects)

        val starterTopics = listOf(
            Triple(mathId, "Calculus", "Limits & Differentiation"),
            Triple(mathId, "Calculus", "Integration & Area Under Curve"),
            Triple(mathId, "Conics", "Parabola, Ellipse & Hyperbola"),
            Triple(mathId, "Matrices", "Determinants & Inverse Matrix"),
            Triple(phyId, "Mechanics", "Newtonian Mechanics & Torque"),
            Triple(phyId, "Thermodynamics", "First & Second Law"),
            Triple(phyId, "Electrostatics", "Gauss Law & Capacitors"),
            Triple(phyId, "Optics", "Physical Optics & Interference"),
            Triple(chemId, "Organic Chemistry", "Reaction Mechanisms & Aromaticity"),
            Triple(chemId, "Physical Chemistry", "Chemical Equilibrium & Kp/Kc"),
            Triple(chemId, "Electrochemistry", "Nernst Equation & Cells"),
            Triple(engId, "Grammar & Usage", "Conditionals, Tense & Prepositions")
        )
        dao.upsertTopics(
            starterTopics.mapIndexed { idx, (subId, chapter, title) ->
                SyllabusTopic(
                    id = "top_starter_$idx",
                    userId = localUserId,
                    subjectId = subId,
                    chapterName = chapter,
                    title = title,
                    status = "NOT_STARTED",
                    revisionCount = 0L,
                    notes = "",
                    createdAtMillis = now + idx,
                    updatedAtMillis = now + idx
                )
            }
        )
    }

    // --- Export CSV ---

    fun buildStudyCsv(
        subjects: List<Subject>,
        sessions: List<StudySession>,
        manualEntries: List<ManualEntry>,
        mockTests: List<MockTestResult>
    ): String {
        val subjectMap = subjects.associateBy { it.id }
        val sb = StringBuilder()
        sb.appendLine("Type,Date,Subject,DurationMinutes,StatusOrSource,Details")
        sessions.sortedByDescending { it.dateKey }.forEach { s ->
            val sub = subjectMap[s.subjectId]?.name ?: s.subjectId
            val mins = (s.durationSeconds / 60L)
            sb.appendLine("Timer,${s.dateKey},\"$sub\",$mins,${s.mode}/${s.status},\"\"")
        }
        manualEntries.sortedByDescending { it.dateKey }.forEach { m ->
            val sub = subjectMap[m.subjectId]?.name ?: m.subjectId
            val note = m.note.replace("\"", "'")
            sb.appendLine("Manual,${m.dateKey},\"$sub\",${m.durationMinutes},\"${m.sourceLabel}\",\"$note\"")
        }
        if (mockTests.isNotEmpty()) {
            sb.appendLine()
            sb.appendLine("MockTest,Date,Title,ObtainedMarks,TotalMarks,AccuracyPercent,Mistakes")
            mockTests.sortedByDescending { it.dateKey }.forEach { t ->
                val note = t.mistakeNotes.replace("\"", "'")
                sb.appendLine("Mock,${t.dateKey},\"${t.title}\",${t.obtainedMarks},${t.totalMarks},${"%.1f".format(t.accuracyPercent)},\"$note\"")
            }
        }
        return sb.toString()
    }

    private suspend fun runLocalMutation(block: suspend () -> Unit): Result<Unit> {
        return try {
            block()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
}
