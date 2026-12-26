package com.example.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.example.data.model.AdmissionExam
import com.example.data.model.DailyReview
import com.example.data.model.ManualEntry
import com.example.data.model.MockTestResult
import com.example.data.model.StudySession
import com.example.data.model.StudyTask
import com.example.data.model.Subject
import com.example.data.model.SyllabusTopic
import com.example.data.model.UserProfile
import kotlinx.coroutines.flow.Flow

@Dao
interface StudyDao {

    // Profile
    @Query("SELECT * FROM user_profiles WHERE id = :id LIMIT 1")
    fun observeProfile(id: String): Flow<UserProfile?>

    @Query("SELECT * FROM user_profiles WHERE id = :id LIMIT 1")
    suspend fun getProfileOnce(id: String): UserProfile?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertProfile(profile: UserProfile)

    // Subjects
    @Query("SELECT * FROM subjects ORDER BY createdAtMillis ASC")
    fun observeSubjects(): Flow<List<Subject>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertSubject(subject: Subject)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertSubjects(subjects: List<Subject>)

    @Query("DELETE FROM subjects WHERE id = :id")
    suspend fun deleteSubject(id: String)

    // Topics
    @Query("SELECT * FROM topics ORDER BY createdAtMillis ASC")
    fun observeTopics(): Flow<List<SyllabusTopic>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertTopic(topic: SyllabusTopic)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertTopics(topics: List<SyllabusTopic>)

    @Query("UPDATE topics SET status = :status, revisionCount = :revisionCount, updatedAtMillis = :updatedAt WHERE id = :id")
    suspend fun updateTopicStatus(id: String, status: String, revisionCount: Long, updatedAt: Long)

    @Query("UPDATE topics SET status = :status, updatedAtMillis = :updatedAt WHERE id = :id")
    suspend fun updateTopicStatusOnly(id: String, status: String, updatedAt: Long)

    @Query("DELETE FROM topics WHERE id = :id")
    suspend fun deleteTopic(id: String)

    // Study Tasks
    @Query("SELECT * FROM study_tasks ORDER BY scheduledDate ASC, createdAtMillis ASC")
    fun observeTasks(): Flow<List<StudyTask>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertTask(task: StudyTask)

    @Query("UPDATE study_tasks SET status = :status, updatedAtMillis = :updatedAt WHERE id = :id")
    suspend fun updateTaskStatus(id: String, status: String, updatedAt: Long)

    @Query("UPDATE study_tasks SET scheduledDate = :targetDate, status = 'PENDING', updatedAtMillis = :updatedAt WHERE id IN (:taskIds)")
    suspend fun rescheduleTasks(taskIds: List<String>, targetDate: String, updatedAt: Long)

    @Query("DELETE FROM study_tasks WHERE id = :id")
    suspend fun deleteTask(id: String)

    // Study Sessions (Timer logs)
    @Query("SELECT * FROM study_sessions ORDER BY endedAtMillis DESC")
    fun observeSessions(): Flow<List<StudySession>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertSession(session: StudySession)

    @Query("DELETE FROM study_sessions WHERE id = :id")
    suspend fun deleteSession(id: String)

    // Manual Study Entries
    @Query("SELECT * FROM manual_entries ORDER BY dateKey DESC, createdAtMillis DESC")
    fun observeManualEntries(): Flow<List<ManualEntry>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertManualEntry(entry: ManualEntry)

    @Query("DELETE FROM manual_entries WHERE id = :id")
    suspend fun deleteManualEntry(id: String)

    // Admission Exams
    @Query("SELECT * FROM exams ORDER BY examDate ASC")
    fun observeExams(): Flow<List<AdmissionExam>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertExam(exam: AdmissionExam)

    @Query("DELETE FROM exams WHERE id = :id")
    suspend fun deleteExam(id: String)

    // Mock Tests
    @Query("SELECT * FROM mock_tests ORDER BY dateKey DESC, createdAtMillis DESC")
    fun observeMockTests(): Flow<List<MockTestResult>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertMockTest(mockTest: MockTestResult)

    @Query("DELETE FROM mock_tests WHERE id = :id")
    suspend fun deleteMockTest(id: String)

    // Daily Reviews
    @Query("SELECT * FROM daily_reviews ORDER BY dateKey DESC")
    fun observeDailyReviews(): Flow<List<DailyReview>>

    @Query("SELECT * FROM daily_reviews WHERE id = :dateKey LIMIT 1")
    suspend fun getDailyReviewOnce(dateKey: String): DailyReview?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertDailyReview(review: DailyReview)
}
