package com.example.data.model

import androidx.room.Entity
import androidx.room.PrimaryKey
import com.example.core.DateUtils

@Entity(tableName = "user_profiles")
data class UserProfile(
    @PrimaryKey val id: String = "local_user",
    val userId: String = "local_user",
    val displayName: String = "Student",
    val targetExam: String = "BUET",
    val dailyTargetMinutes: Long = 360L,
    val language: String = "en",
    val themeMode: String = "dark",
    val reminderEnabled: Boolean = false,
    val reminderHour: Long = 21L,
    val reminderMinute: Long = 0L,
    val createdAtMillis: Long = System.currentTimeMillis(),
    val updatedAtMillis: Long = System.currentTimeMillis()
)

@Entity(tableName = "subjects")
data class Subject(
    @PrimaryKey val id: String = "",
    val userId: String = "local_user",
    val name: String = "",
    val nameBn: String = "",
    val colorHex: String = "#4F46E5",
    val targetHoursWeekly: Long = 10L,
    val createdAtMillis: Long = System.currentTimeMillis(),
    val updatedAtMillis: Long = System.currentTimeMillis()
) {
    fun localizedName(isBn: Boolean): String =
        if (isBn && nameBn.isNotBlank()) nameBn else name
}

@Entity(tableName = "topics")
data class SyllabusTopic(
    @PrimaryKey val id: String = "",
    val userId: String = "local_user",
    val subjectId: String = "",
    val chapterName: String = "",
    val title: String = "",
    val status: String = TopicStatus.NOT_STARTED.name,
    val revisionCount: Long = 0L,
    val notes: String = "",
    val createdAtMillis: Long = System.currentTimeMillis(),
    val updatedAtMillis: Long = System.currentTimeMillis()
) {
    val parsedStatus: TopicStatus
        get() = TopicStatus.fromRaw(status)
}

@Entity(tableName = "study_tasks")
data class StudyTask(
    @PrimaryKey val id: String = "",
    val userId: String = "local_user",
    val subjectId: String = "",
    val topicId: String = "",
    val title: String = "",
    val priority: String = TaskPriority.MEDIUM.name,
    val status: String = TaskStatus.PENDING.name,
    val plannedMinutes: Long = 60L,
    val scheduledDate: String = DateUtils.todayKey(),
    val deadlineDate: String = "",
    val createdAtMillis: Long = System.currentTimeMillis(),
    val updatedAtMillis: Long = System.currentTimeMillis()
) {
    val parsedPriority: TaskPriority get() = TaskPriority.fromRaw(priority)
    val parsedStatus: TaskStatus get() = TaskStatus.fromRaw(status)
}

@Entity(tableName = "study_sessions")
data class StudySession(
    @PrimaryKey val id: String = "",
    val userId: String = "local_user",
    val subjectId: String = "",
    val topicId: String = "",
    val mode: String = TimerMode.POMODORO.name,
    val durationSeconds: Long = 0L,
    val startedAtMillis: Long = 0L,
    val endedAtMillis: Long = 0L,
    val dateKey: String = DateUtils.todayKey(),
    val status: String = SessionStatus.COMPLETED.name,
    val createdAtMillis: Long = System.currentTimeMillis(),
    val updatedAtMillis: Long = System.currentTimeMillis()
)

@Entity(tableName = "manual_entries")
data class ManualEntry(
    @PrimaryKey val id: String = "",
    val userId: String = "local_user",
    val subjectId: String = "",
    val topicId: String = "",
    val durationMinutes: Long = 0L,
    val dateKey: String = DateUtils.todayKey(),
    val sourceLabel: String = "Self Study",
    val note: String = "",
    val createdAtMillis: Long = System.currentTimeMillis(),
    val updatedAtMillis: Long = System.currentTimeMillis()
)

@Entity(tableName = "exams")
data class AdmissionExam(
    @PrimaryKey val id: String = "",
    val userId: String = "local_user",
    val name: String = "",
    val category: String = ExamCategory.BUET.name,
    val examDate: String = DateUtils.offsetDateKey(60),
    val targetScore: Long = 80L,
    val notes: String = "",
    val createdAtMillis: Long = System.currentTimeMillis(),
    val updatedAtMillis: Long = System.currentTimeMillis()
)

@Entity(tableName = "mock_tests")
data class MockTestResult(
    @PrimaryKey val id: String = "",
    val userId: String = "local_user",
    val examId: String = "",
    val subjectId: String = "",
    val title: String = "",
    val dateKey: String = DateUtils.todayKey(),
    val totalMarks: Double = 100.0,
    val obtainedMarks: Double = 0.0,
    val totalQuestions: Long = 0L,
    val correctCount: Long = 0L,
    val wrongCount: Long = 0L,
    val mistakeNotes: String = "",
    val createdAtMillis: Long = System.currentTimeMillis(),
    val updatedAtMillis: Long = System.currentTimeMillis()
) {
    val accuracyPercent: Double
        get() {
            val attempted = (correctCount + wrongCount).toDouble()
            return if (attempted > 0.0) (correctCount.toDouble() / attempted) * 100.0 else 0.0
        }

    val scorePercent: Double
        get() = if (totalMarks > 0.0) (obtainedMarks / totalMarks) * 100.0 else 0.0
}

@Entity(tableName = "daily_reviews")
data class DailyReview(
    @PrimaryKey val id: String = "",
    val userId: String = "local_user",
    val dateKey: String = DateUtils.todayKey(),
    val actualMinutes: Long = 0L,
    val targetMinutes: Long = 360L,
    val goalMet: Boolean = false,
    val completedChapterNote: String = "",
    val pendingSummary: String = "",
    val tomorrowTopGoal: String = "",
    val moodRating: Long = 3L,
    val createdAtMillis: Long = System.currentTimeMillis(),
    val updatedAtMillis: Long = System.currentTimeMillis()
)

enum class TopicStatus {
    NOT_STARTED, IN_PROGRESS, COMPLETED, REVISION_REQUIRED;
    companion object {
        fun fromRaw(raw: String): TopicStatus =
            entries.firstOrNull { it.name == raw } ?: NOT_STARTED
    }
}

enum class TaskPriority {
    HIGH, MEDIUM, LOW;
    companion object {
        fun fromRaw(raw: String): TaskPriority =
            entries.firstOrNull { it.name == raw } ?: MEDIUM
    }
}

enum class TaskStatus {
    PENDING, COMPLETED, MISSED;
    companion object {
        fun fromRaw(raw: String): TaskStatus =
            entries.firstOrNull { it.name == raw } ?: PENDING
    }
}

enum class TimerMode {
    STOPWATCH, COUNTDOWN, POMODORO;
    companion object {
        fun fromRaw(raw: String): TimerMode =
            entries.firstOrNull { it.name == raw } ?: POMODORO
    }
}

enum class SessionStatus {
    COMPLETED, INCOMPLETE
}

enum class ExamCategory {
    BUET, ENGINEERING, PUBLIC_UNI, MEDICAL, OTHER;
    companion object {
        fun fromRaw(raw: String): ExamCategory =
            entries.firstOrNull { it.name == raw } ?: OTHER
    }
}

data class DailyStudyPoint(
    val dateKey: String,
    val timerMinutes: Double,
    val manualMinutes: Double
) {
    val totalMinutes: Double get() = timerMinutes + manualMinutes
}

data class SubjectStudySummary(
    val subject: Subject,
    val last7DaysMinutes: Double,
    val todayMinutes: Double,
    val totalTopics: Int,
    val completedTopics: Int,
    val revisionTopics: Int
) {
    val syllabusPercent: Float
        get() = if (totalTopics > 0) completedTopics.toFloat() / totalTopics.toFloat() else 0f
}

data class CombinedStudyLog(
    val id: String,
    val isManual: Boolean,
    val subjectId: String,
    val topicId: String,
    val dateKey: String,
    val durationMinutes: Int,
    val durationSeconds: Long,
    val label: String,
    val status: String,
    val sortTimeMillis: Long
)

data class StudyMetrics(
    val todayKey: String = DateUtils.todayKey(),
    val todayTimerSeconds: Long = 0L,
    val todayManualMinutes: Long = 0L,
    val dailyTargetMinutes: Int = 360,
    val todayTasksCompleted: Int = 0,
    val todayTasksTotal: Int = 0,
    val currentStreakDays: Int = 0,
    val consistencyDays7: Int = 0,
    val weeklyTotalMinutes: Double = 0.0,
    val monthlyTotalMinutes: Double = 0.0,
    val weeklySeries: List<DailyStudyPoint> = emptyList(),
    val last14DaysMinutes: Map<String, Double> = emptyMap(),
    val subjectSummaries: List<SubjectStudySummary> = emptyList(),
    val nextExam: AdmissionExam? = null,
    val nextExamDaysLeft: Long? = null,
    val averageMockAccuracy: Double = 0.0,
    val averageMockScorePercent: Double = 0.0,
    val totalTopicsCount: Int = 0,
    val completedTopicsCount: Int = 0,
    val revisionTopicsCount: Int = 0,
    val mockTestsCount: Int = 0
) {
    val todayTotalMinutes: Double
        get() = (todayTimerSeconds / 60.0) + todayManualMinutes.toDouble()

    val todayTotalSecondsIncludingManual: Long
        get() = todayTimerSeconds + (todayManualMinutes * 60L)

    val todayTimerFraction: Float
        get() {
            val total = todayTotalMinutes
            return if (total > 0.0) ((todayTimerSeconds / 60.0) / total).toFloat().coerceIn(0f, 1f) else 0f
        }

    val dailyGoalFraction: Float
        get() = if (dailyTargetMinutes > 0) {
            (todayTotalMinutes / dailyTargetMinutes.toDouble()).toFloat().coerceIn(0f, 1f)
        } else 0f

    val dailyGoalPercent: Double
        get() = if (dailyTargetMinutes > 0) {
            (todayTotalMinutes / dailyTargetMinutes.toDouble()) * 100.0
        } else 0.0

    val weeklyDailyAverageMinutes: Double
        get() = weeklyTotalMinutes / 7.0

    val overallSyllabusPercent: Double
        get() = if (totalTopicsCount > 0) (completedTopicsCount.toDouble() / totalTopicsCount.toDouble()) * 100.0 else 0.0

    /**
     * Weighted Exam Readiness Score (0..100) computed strictly from real data:
     * Syllabus completion (35%), 7d target adherence (30%), 7d consistency (15%), Mock accuracy (20%).
     */
    val readinessScore: Int
        get() {
            val weeklyTarget = (dailyTargetMinutes * 7).coerceAtLeast(60).toDouble()
            val targetScore = (weeklyTotalMinutes / weeklyTarget).coerceIn(0.0, 1.0)
            val consistencyScore = (consistencyDays7 / 7.0).coerceIn(0.0, 1.0)
            val syllabusScore = if (totalTopicsCount > 0) (completedTopicsCount.toDouble() / totalTopicsCount).coerceIn(0.0, 1.0) else 0.0
            val mockScore = if (mockTestsCount > 0) (averageMockAccuracy / 100.0).coerceIn(0.0, 1.0) else 0.0

            val weighted = if (mockTestsCount > 0 && totalTopicsCount > 0) {
                syllabusScore * 0.35 + targetScore * 0.30 + consistencyScore * 0.15 + mockScore * 0.20
            } else if (totalTopicsCount > 0) {
                syllabusScore * 0.40 + targetScore * 0.40 + consistencyScore * 0.20
            } else {
                targetScore * 0.65 + consistencyScore * 0.35
            }
            return (weighted * 100.0).toInt().coerceIn(0, 100)
        }

    /** Subject needing the most attention right now based on lowest weekly target fulfillment + revision load. */
    val weakestSubject: SubjectStudySummary?
        get() = subjectSummaries.minByOrNull { sum ->
            val targetMins = (sum.subject.targetHoursWeekly * 60L).coerceAtLeast(60L).toDouble()
            val adherence = (sum.last7DaysMinutes / targetMins).coerceIn(0.0, 2.0)
            val revisionPenalty = sum.revisionTopics * 0.25
            adherence - revisionPenalty
        }
}

data class AiChatMessage(
    val id: String,
    val isUser: Boolean,
    val text: String,
    val isStreaming: Boolean = false
)

sealed interface AiUiState {
    data object Idle : AiUiState
    data object Loading : AiUiState
    data class Streaming(val text: String) : AiUiState
    data class Error(val message: String) : AiUiState
}
