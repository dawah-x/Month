package com.example.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import com.example.data.model.AdmissionExam
import com.example.data.model.DailyReview
import com.example.data.model.ManualEntry
import com.example.data.model.MockTestResult
import com.example.data.model.StudySession
import com.example.data.model.StudyTask
import com.example.data.model.Subject
import com.example.data.model.SyllabusTopic
import com.example.data.model.UserProfile

@Database(
    entities = [
        UserProfile::class,
        Subject::class,
        SyllabusTopic::class,
        StudyTask::class,
        StudySession::class,
        ManualEntry::class,
        AdmissionExam::class,
        MockTestResult::class,
        DailyReview::class
    ],
    version = 1,
    exportSchema = false
)
abstract class AdmissionDatabase : RoomDatabase() {
    abstract fun studyDao(): StudyDao

    companion object {
        @Volatile
        private var instance: AdmissionDatabase? = null

        fun getInstance(context: Context): AdmissionDatabase {
            return instance ?: synchronized(this) {
                instance ?: Room.databaseBuilder(
                    context.applicationContext,
                    AdmissionDatabase::class.java,
                    "admission_tracker.db"
                ).build().also { instance = it }
            }
        }
    }
}
