package com.example

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import com.example.data.model.AiUiState
import com.example.data.model.StudyMetrics
import com.example.data.model.Subject
import com.example.data.model.UserProfile
import com.example.ui.screens.DashboardScreen
import com.example.ui.screens.FocusScreen
import com.example.ui.screens.PlannerScreen
import com.example.ui.screens.ProfileScreen
import com.example.ui.screens.ReportsScreen
import com.example.ui.theme.AdmissionTrackerTheme
import com.example.ui.viewmodel.ActiveTimerUi
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class PreviewRenderTest {

    @get:Rule
    val composeRule = createComposeRule()

    private val sampleSubject = Subject(
        id = "sub_math",
        name = "Mathematics",
        nameBn = "উচ্চতর গণিত",
        colorHex = "#6366F1",
        targetHoursWeekly = 14L
    )

    @Test
    @Config(qualifiers = "w411dp-h891dp-port-xxhdpi")
    fun dashboard_rendersWithoutCrash_portrait() {
        composeRule.setContent {
            AdmissionTrackerTheme(themeMode = "dark", language = "bn") {
                DashboardScreen(
                    profile = UserProfile(displayName = "Test", language = "bn", targetExam = "BUET"),
                    metrics = StudyMetrics(
                        todayTimerSeconds = 3600L,
                        todayManualMinutes = 60L,
                        dailyTargetMinutes = 360,
                        currentStreakDays = 5,
                        consistencyDays7 = 4
                    ),
                    subjects = listOf(sampleSubject),
                    tasks = emptyList(),
                    timerUi = ActiveTimerUi(subjectId = "sub_math"),
                    onStartFocus = {},
                    onStartFocusForSubject = {},
                    onToggleLanguage = {},
                    onLoadStarterData = {},
                    onToggleTaskStatus = {},
                    onAddManualEntry = { _, _, _, _, _ -> },
                    onNavigateToPlanner = {},
                    onNavigateToReports = {}
                )
            }
        }
        composeRule.onNodeWithTag("dashboard_start_focus_button").assertIsDisplayed()
        composeRule.onNodeWithTag("dashboard_readiness_card").assertIsDisplayed()
    }

    @Test
    @Config(qualifiers = "w1024dp-h700dp-land-hdpi")
    fun focus_rendersWithoutCrash_wide() {
        composeRule.setContent {
            AdmissionTrackerTheme(themeMode = "dark", language = "bn") {
                FocusScreen(
                    timerUi = ActiveTimerUi(subjectId = "sub_math"),
                    subjects = listOf(sampleSubject),
                    topics = emptyList(),
                    logs = emptyList(),
                    onSelectMode = {},
                    onSetCountdownMinutes = {},
                    onSetPomodoroConfig = { _, _ -> },
                    onSelectSubject = { _, _ -> },
                    onStartOrResume = {},
                    onPause = {},
                    onSave = {},
                    onDiscard = {},
                    onDismissRecovery = {},
                    onAddManualEntry = { _, _, _, _, _ -> },
                    onDeleteLog = {}
                )
            }
        }
        composeRule.onNodeWithTag("focus_zen_mode_button").assertIsDisplayed()
        composeRule.onNodeWithTag("timer_start_button").assertIsDisplayed()
    }

    @Test
    @Config(qualifiers = "w1024dp-h700dp-land-hdpi")
    fun planner_rendersWithoutCrash_wide() {
        composeRule.setContent {
            AdmissionTrackerTheme(themeMode = "dark", language = "bn") {
                PlannerScreen(
                    subjects = listOf(sampleSubject),
                    tasks = emptyList(),
                    topics = emptyList(),
                    language = "bn",
                    onAddTask = { _, _, _, _, _, _ -> },
                    onUpdateTaskStatus = { _, _ -> },
                    onMoveMissedToTomorrow = {},
                    onDeleteTask = {},
                    onAddTopic = { _, _, _, _ -> },
                    onUpdateTopicStatus = { _, _, _ -> },
                    onDeleteTopic = {},
                    onLoadStarterData = {}
                )
            }
        }
        composeRule.onNodeWithTag("planner_add_button").assertIsDisplayed()
        composeRule.onNodeWithTag("planner_search_field").assertIsDisplayed()
    }

    @Test
    @Config(qualifiers = "w1024dp-h700dp-land-hdpi")
    fun reports_rendersWithoutCrash_wide() {
        composeRule.setContent {
            AdmissionTrackerTheme(themeMode = "dark", language = "bn") {
                ReportsScreen(
                    metrics = StudyMetrics(),
                    subjects = listOf(sampleSubject),
                    exams = emptyList(),
                    mockTests = emptyList(),
                    language = "bn",
                    aiMessages = emptyList(),
                    aiState = AiUiState.Idle,
                    onAddExam = { _, _, _, _, _ -> },
                    onDeleteExam = {},
                    onAddMockTest = { _, _, _, _, _, _, _, _, _, _ -> },
                    onDeleteMockTest = {},
                    onAskAi = {},
                    onClearAi = {}
                )
            }
        }
        composeRule.onNodeWithTag("reports_tab_0").assertIsDisplayed()
        composeRule.onNodeWithTag("ai_input_field").assertIsDisplayed()
    }

    @Test
    @Config(qualifiers = "w1024dp-h700dp-land-hdpi")
    fun profile_rendersWithoutCrash_wide() {
        composeRule.setContent {
            AdmissionTrackerTheme(themeMode = "dark", language = "bn") {
                ProfileScreen(
                    email = "student@example.com",
                    profile = UserProfile(displayName = "Student", language = "bn"),
                    metrics = StudyMetrics(),
                    subjects = listOf(sampleSubject),
                    dailyReviews = emptyList(),
                    onUpdateSettings = {},
                    onAddSubject = { _, _, _, _ -> },
                    onDeleteSubject = {},
                    onSaveDailyReview = { _, _, _, _ -> },
                    onBuildCsvExport = { "" },
                    onBuildMarkdownExport = { "" }
                )
            }
        }
        composeRule.onNodeWithTag("export_csv_button").assertIsDisplayed()
        composeRule.onNodeWithTag("export_markdown_button").assertIsDisplayed()
    }
}
