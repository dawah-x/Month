package com.example.data.repository

import android.util.Log
import com.example.core.DateUtils
import com.example.data.model.AdmissionExam
import com.example.data.model.MockTestResult
import com.example.data.model.StudyMetrics
import com.example.data.model.StudyTask
import com.example.data.model.Subject
import com.example.data.model.SyllabusTopic
import com.google.firebase.Firebase
import com.google.firebase.ai.GenerativeModel
import com.google.firebase.ai.ai
import com.google.firebase.ai.type.Content
import com.google.firebase.ai.type.QuotaExceededException
import com.google.firebase.ai.type.RequestTimeoutException
import com.google.firebase.ai.type.ServerException
import com.google.firebase.ai.type.ThinkingLevel
import com.google.firebase.ai.type.content
import com.google.firebase.ai.type.generationConfig
import com.google.firebase.ai.type.thinkingConfig
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.withTimeout

private const val TAG = "AiStudyAssistant"
private const val PRIMARY_TIMEOUT_MS = 25_000L
private const val FALLBACK_TIMEOUT_MS = 35_000L

private val TRANSIENT_HTTP_STATUS_REGEX = Regex("\\b(?:429|503|504)\\b")
private val NON_TRANSIENT_HTTP_STATUS_REGEX = Regex("\\b(?:400|401|403)\\b")
private val TRANSIENT_SERVER_ERROR_PHRASES = listOf(
    "unavailable",
    "overloaded",
    "high demand",
    "resource exhausted",
    "resource_exhausted",
    "quota",
    "rate limit",
    "too many requests",
    "deadline exceeded",
)

class AiStudyAssistant {

    private val systemPrompt = content {
        text(
            """
            You are an expert academic performance coach for university admission preparation (BUET, Engineering, Public Universities, Medical).
            CRITICAL RULES:
            - Analyze ONLY the real study telemetry provided in the user's DATA SNAPSHOT.
            - NEVER invent or fabricate study hours, exam scores, chapters, or dates that are not in the snapshot.
            - If data for a metric is empty or 0, explicitly tell the student that no entries are logged yet and advise what to log.
            - Give crisp, honest, actionable, prioritized recommendations with concrete bullet points.
            - Match the user's preferred language (if language is "bn", respond naturally in clear Bengali; otherwise respond in English).
            """.trimIndent()
        )
    }

    private fun createModel(modelName: String, level: ThinkingLevel): GenerativeModel =
        Firebase.ai.generativeModel(
            modelName = modelName,
            generationConfig = generationConfig {
                thinkingConfig = thinkingConfig {
                    thinkingLevel = level
                }
            },
            systemInstruction = systemPrompt
        )

    private val primaryModel by lazy {
        // gemini-4-hydrogen defaults to HIGH and rejects MINIMAL with HTTP 400.
        createModel(modelName = "gemini-4-hydrogen", level = ThinkingLevel.LOW)
    }

    private val fallbackModel by lazy {
        createModel(modelName = "gemini-3.5-flash-lite", level = ThinkingLevel.MINIMAL)
    }

    private fun isTransientAiFailure(e: Exception): Boolean {
        if (e is RequestTimeoutException || e is QuotaExceededException) return true
        if (e is ServerException) {
            val msg = e.message.orEmpty().lowercase()
            if ("app check" in msg || NON_TRANSIENT_HTTP_STATUS_REGEX.containsMatchIn(msg)) {
                return false
            }
            return TRANSIENT_HTTP_STATUS_REGEX.containsMatchIn(msg) ||
                TRANSIENT_SERVER_ERROR_PHRASES.any { it in msg }
        }
        return false
    }

    fun buildDataSnapshot(
        targetExam: String,
        language: String,
        metrics: StudyMetrics,
        subjects: List<Subject>,
        topics: List<SyllabusTopic>,
        tasks: List<StudyTask>,
        exams: List<AdmissionExam>,
        mockTests: List<MockTestResult>
    ): String {
        val subjectMap = subjects.associateBy { it.id }
        val today = DateUtils.todayKey()
        val sb = StringBuilder()
        sb.appendLine("REAL STUDY DATA SNAPSHOT (Date: $today, Language: $language, Target Exam: $targetExam)")
        sb.appendLine("- Today study time: ${metrics.todayTotalMinutes.toInt()} min (Timer: ${metrics.todayTimerSeconds / 60} min, Manual: ${metrics.todayManualMinutes} min) / Target: ${metrics.dailyTargetMinutes} min (${"%.1f".format(metrics.dailyGoalPercent)}%)")
        sb.appendLine("- Today tasks: ${metrics.todayTasksCompleted}/${metrics.todayTasksTotal} completed")
        sb.appendLine("- Streak: ${metrics.currentStreakDays} days | 7-day consistency: ${metrics.consistencyDays7}/7 days")
        sb.appendLine("- 7-day total: ${metrics.weeklyTotalMinutes.toInt()} min (daily avg: ${metrics.weeklyDailyAverageMinutes.toInt()} min) | 30-day total: ${metrics.monthlyTotalMinutes.toInt()} min")

        sb.appendLine("\nSUBJECTS (Last 7 days study + syllabus progress):")
        if (metrics.subjectSummaries.isEmpty()) {
            sb.appendLine("  None added yet.")
        } else {
            metrics.subjectSummaries.forEach { s ->
                sb.appendLine("  - ${s.subject.name}: ${s.last7DaysMinutes.toInt()} min in last 7d (target ${s.subject.targetHoursWeekly}h/wk), syllabus ${s.completedTopics}/${s.totalTopics} topics completed, ${s.revisionTopics} need revision")
            }
        }

        val pendingOrMissed = tasks.filter { it.status == "PENDING" || it.status == "MISSED" }.take(12)
        sb.appendLine("\nPENDING / MISSED TASKS (${pendingOrMissed.size}):")
        if (pendingOrMissed.isEmpty()) {
            sb.appendLine("  None.")
        } else {
            pendingOrMissed.forEach { t ->
                val sub = subjectMap[t.subjectId]?.name ?: "General"
                sb.appendLine("  - [${t.status}/${t.priority}] ${t.title} ($sub, ${t.plannedMinutes}m, scheduled ${t.scheduledDate})")
            }
        }

        val revisionTopics = topics.filter { it.status == "REVISION_REQUIRED" }.take(8)
        if (revisionTopics.isNotEmpty()) {
            sb.appendLine("\nTOPICS FLAGGED FOR REVISION:")
            revisionTopics.forEach { top ->
                val sub = subjectMap[top.subjectId]?.name ?: "General"
                sb.appendLine("  - $sub / ${top.chapterName}: ${top.title} (revised ${top.revisionCount}x)")
            }
        }

        sb.appendLine("\nUPCOMING EXAMS:")
        if (exams.isEmpty()) {
            sb.appendLine("  None logged.")
        } else {
            exams.sortedBy { it.examDate }.take(5).forEach { ex ->
                val days = DateUtils.daysUntil(ex.examDate)
                sb.appendLine("  - ${ex.name} (${ex.category}) on ${ex.examDate} ($days days left, target score ${ex.targetScore})")
            }
        }

        sb.appendLine("\nMOCK TEST RESULTS (${mockTests.size} total, Avg Accuracy: ${"%.1f".format(metrics.averageMockAccuracy)}%, Avg Score: ${"%.1f".format(metrics.averageMockScorePercent)}%):")
        mockTests.sortedByDescending { it.dateKey }.take(5).forEach { m ->
            sb.appendLine("  - ${m.title} (${m.dateKey}): ${m.obtainedMarks}/${m.totalMarks}, Accuracy ${"%.1f".format(m.accuracyPercent)}% (${m.correctCount} right / ${m.wrongCount} wrong). Mistakes: ${m.mistakeNotes.take(120)}")
        }
        return sb.toString()
    }

    fun streamCoachingReply(
        history: List<Content>,
        userQuestion: String,
        dataSnapshot: String
    ): Flow<String> = flow {
        val fullPrompt = "$dataSnapshot\n\nSTUDENT QUESTION:\n$userQuestion"

        suspend fun attempt(model: GenerativeModel): String {
            val chat = model.startChat(history = history)
            val accumulated = StringBuilder()
            chat.sendMessageStream(fullPrompt).collect { chunk ->
                val delta = chunk.text
                if (!delta.isNullOrEmpty()) {
                    accumulated.append(delta)
                    emit(accumulated.toString())
                }
            }
            return accumulated.toString()
        }

        var resultText = ""
        var fellBack = false
        try {
            resultText = withTimeout(PRIMARY_TIMEOUT_MS) { attempt(primaryModel) }
        } catch (e: TimeoutCancellationException) {
            currentCoroutineContext().ensureActive()
            Log.w(TAG, "Primary model timed out; falling back to gemini-3.5-flash-lite", e)
            fellBack = true
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            if (!isTransientAiFailure(e)) throw e
            Log.w(TAG, "Primary model transient error; falling back to gemini-3.5-flash-lite", e)
            fellBack = true
        }

        if (fellBack) {
            resultText = withTimeout(FALLBACK_TIMEOUT_MS) { attempt(fallbackModel) }
        }

        if (resultText.isBlank()) {
            throw IllegalStateException("AI assistant returned an empty response. Please try again.")
        }
    }
}
