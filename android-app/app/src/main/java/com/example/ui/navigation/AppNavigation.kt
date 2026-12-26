package com.example.ui.navigation

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Analytics
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.Timer
import androidx.compose.material.icons.rounded.Analytics
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Keyboard
import androidx.compose.material.icons.rounded.LocalFireDepartment
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.School
import androidx.compose.material.icons.rounded.Speed
import androidx.compose.material.icons.rounded.Timer
import androidx.compose.material.icons.rounded.Translate
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.VerticalDivider
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isAltPressed
import androidx.compose.ui.input.key.isCtrlPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModelProvider.AndroidViewModelFactory.Companion.APPLICATION_KEY
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.example.core.DateUtils
import com.example.core.LocalStudyStrings
import com.example.core.TimerPreferences
import com.example.data.model.StudyMetrics
import com.example.data.model.Subject
import com.example.data.model.TaskStatus
import com.example.data.repository.StudyRepository
import com.example.ui.screens.DashboardScreen
import com.example.ui.screens.FocusScreen
import com.example.ui.screens.PlannerScreen
import com.example.ui.screens.ProfileScreen
import com.example.ui.screens.ReportsScreen
import com.example.ui.theme.AdmissionTrackerTheme
import com.example.ui.theme.JetBrainsMono
import com.example.ui.viewmodel.ActiveTimerUi
import com.example.ui.viewmodel.StudyViewModel

const val ROUTE_HOME = "home"
const val ROUTE_PLANNER = "planner"
const val ROUTE_FOCUS = "focus"
const val ROUTE_REPORTS = "reports"
const val ROUTE_PROFILE = "profile"

private data class NavDestination(
    val route: String,
    val label: String,
    val shortcut: String,
    val selectedIcon: ImageVector,
    val unselectedIcon: ImageVector
)

@Composable
fun AdmissionTrackerRoot() {
    val vm: StudyViewModel = viewModel(
        factory = viewModelFactory {
            initializer {
                val app = checkNotNull(this[APPLICATION_KEY]) {
                    "APPLICATION_KEY missing from CreationExtras"
                }
                StudyViewModel(
                    repository = StudyRepository(app),
                    timerPrefs = TimerPreferences(app),
                    appContext = app
                )
            }
        }
    )

    val profile by vm.profile.collectAsStateWithLifecycle()
    val subjects by vm.subjects.collectAsStateWithLifecycle()
    val topics by vm.topics.collectAsStateWithLifecycle()
    val tasks by vm.tasks.collectAsStateWithLifecycle()
    val logs by vm.combinedLogs.collectAsStateWithLifecycle()
    val exams by vm.exams.collectAsStateWithLifecycle()
    val mockTests by vm.mockTests.collectAsStateWithLifecycle()
    val dailyReviews by vm.dailyReviews.collectAsStateWithLifecycle()
    val metrics by vm.metrics.collectAsStateWithLifecycle()
    val timerUi by vm.timerUi.collectAsStateWithLifecycle()
    val aiMessages by vm.aiMessages.collectAsStateWithLifecycle()
    val aiState by vm.aiState.collectAsStateWithLifecycle()
    val banner by vm.bannerMessage.collectAsStateWithLifecycle()

    val themeMode = profile?.themeMode ?: "dark"
    val language = profile?.language ?: "en"

    AdmissionTrackerTheme(themeMode = themeMode, language = language) {
        val strings = LocalStudyStrings.current
        val navController = rememberNavController()
        val backStackEntry by navController.currentBackStackEntryAsState()
        val currentRoute = backStackEntry?.destination?.route ?: ROUTE_HOME
        val snackbarHostState = remember { SnackbarHostState() }

        LaunchedEffect(banner) {
            banner?.let {
                snackbarHostState.showSnackbar(it)
                vm.clearBanner()
            }
        }

        val destinations = remember(strings) {
            listOf(
                NavDestination(ROUTE_HOME, strings.navHome, "Alt+1", Icons.Rounded.Home, Icons.Outlined.Home),
                NavDestination(ROUTE_PLANNER, strings.navPlanner, "Alt+2", Icons.Rounded.CalendarMonth, Icons.Outlined.CalendarMonth),
                NavDestination(ROUTE_FOCUS, strings.navFocus, "Alt+3", Icons.Rounded.Timer, Icons.Outlined.Timer),
                NavDestination(ROUTE_REPORTS, strings.navReports, "Alt+4", Icons.Rounded.Analytics, Icons.Outlined.Analytics),
                NavDestination(ROUTE_PROFILE, strings.navProfile, "Alt+5", Icons.Rounded.Person, Icons.Outlined.Person)
            )
        }

        val navigateTab: (String) -> Unit = { route ->
            navController.navigate(route) {
                popUpTo(navController.graph.findStartDestination().id) {
                    saveState = true
                }
                launchSingleTop = true
                restoreState = true
            }
        }

        val toggleLanguage: () -> Unit = {
            val nextLang = if (language == "bn") "en" else "bn"
            vm.updateSettings(mapOf("language" to nextLang))
        }

        val toggleTimerFromShortcut: () -> Unit = {
            if (timerUi.isRunning) {
                vm.pauseTimer()
            } else if (timerUi.subjectId.isNotBlank()) {
                vm.startOrResumeTimer()
            } else if (subjects.isNotEmpty()) {
                vm.setTimerSubject(subjects.first().id, "")
                vm.startOrResumeTimer()
            }
        }

        BoxWithConstraints(
            modifier = Modifier
                .fillMaxSize()
                .onPreviewKeyEvent { event ->
                    if (event.type != KeyEventType.KeyDown) return@onPreviewKeyEvent false
                    val mod = event.isAltPressed || event.isCtrlPressed
                    when {
                        mod && event.key == Key.One -> { navigateTab(ROUTE_HOME); true }
                        mod && event.key == Key.Two -> { navigateTab(ROUTE_PLANNER); true }
                        mod && event.key == Key.Three -> { navigateTab(ROUTE_FOCUS); true }
                        mod && event.key == Key.Four -> { navigateTab(ROUTE_REPORTS); true }
                        mod && event.key == Key.Five -> { navigateTab(ROUTE_PROFILE); true }
                        event.isCtrlPressed && event.key == Key.Spacebar -> { toggleTimerFromShortcut(); true }
                        !mod && currentRoute == ROUTE_FOCUS && event.key == Key.Spacebar -> { toggleTimerFromShortcut(); true }
                        else -> false
                    }
                }
        ) {
            val useDesktopSidebar = maxWidth >= 960.dp
            val useRail = maxWidth >= 600.dp && !useDesktopSidebar

            Scaffold(
                snackbarHost = { SnackbarHost(snackbarHostState) },
                containerColor = MaterialTheme.colorScheme.background,
                bottomBar = {
                    if (!useRail && !useDesktopSidebar) {
                        NavigationBar(containerColor = MaterialTheme.colorScheme.surface) {
                            destinations.forEach { dest ->
                                val selected = currentRoute == dest.route
                                NavigationBarItem(
                                    selected = selected,
                                    onClick = { navigateTab(dest.route) },
                                    icon = {
                                        Icon(
                                            imageVector = if (selected) dest.selectedIcon else dest.unselectedIcon,
                                            contentDescription = dest.label
                                        )
                                    },
                                    label = { Text(dest.label, maxLines = 1) },
                                    modifier = Modifier.testTag("nav_${dest.route}")
                                )
                            }
                        }
                    }
                }
            ) { innerPadding ->
                Row(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding)
                ) {
                    if (useDesktopSidebar) {
                        DesktopLeftSidebar(
                            destinations = destinations,
                            currentRoute = currentRoute,
                            timerUi = timerUi,
                            subjects = subjects,
                            metrics = metrics,
                            displayName = profile?.displayName ?: "Student",
                            subtitle = profile?.targetExam ?: "BUET",
                            language = language,
                            onNavigate = navigateTab,
                            onToggleTimer = toggleTimerFromShortcut,
                            onToggleLanguage = toggleLanguage
                        )
                        VerticalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                    } else if (useRail) {
                        NavigationRail(
                            containerColor = MaterialTheme.colorScheme.surface,
                            modifier = Modifier.fillMaxHeight()
                        ) {
                            destinations.forEach { dest ->
                                val selected = currentRoute == dest.route
                                NavigationRailItem(
                                    selected = selected,
                                    onClick = { navigateTab(dest.route) },
                                    icon = {
                                        Icon(
                                            imageVector = if (selected) dest.selectedIcon else dest.unselectedIcon,
                                            contentDescription = dest.label
                                        )
                                    },
                                    label = { Text(dest.label) }
                                )
                            }
                        }
                        VerticalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                    }

                    Box(modifier = Modifier.weight(1f).fillMaxHeight()) {
                        NavHost(
                            navController = navController,
                            startDestination = ROUTE_HOME,
                            modifier = Modifier.fillMaxSize()
                        ) {
                            composable(ROUTE_HOME) {
                                DashboardScreen(
                                    profile = profile,
                                    metrics = metrics,
                                    subjects = subjects,
                                    tasks = tasks,
                                    timerUi = timerUi,
                                    onStartFocus = { navigateTab(ROUTE_FOCUS) },
                                    onStartFocusForSubject = { subjectId ->
                                        vm.launchFocusForSubject(subjectId)
                                        navigateTab(ROUTE_FOCUS)
                                    },
                                    onToggleLanguage = toggleLanguage,
                                    onLoadStarterData = { vm.loadStarterData() },
                                    onToggleTaskStatus = { task ->
                                        val next = if (task.parsedStatus == TaskStatus.COMPLETED) {
                                            TaskStatus.PENDING.name
                                        } else {
                                            TaskStatus.COMPLETED.name
                                        }
                                        vm.updateTaskStatus(task.id, next)
                                    },
                                    onAddManualEntry = { sub, mins, date, src, note ->
                                        vm.addManualEntry(sub, "", mins, date, src, note)
                                    },
                                    onNavigateToPlanner = { navigateTab(ROUTE_PLANNER) },
                                    onNavigateToReports = { navigateTab(ROUTE_REPORTS) }
                                )
                            }
                            composable(ROUTE_PLANNER) {
                                PlannerScreen(
                                    subjects = subjects,
                                    tasks = tasks,
                                    topics = topics,
                                    language = language,
                                    onAddTask = { sub, title, prio, mins, sched, dl ->
                                        vm.addTask(sub, "", title, prio, mins, sched, dl)
                                    },
                                    onUpdateTaskStatus = vm::updateTaskStatus,
                                    onMoveMissedToTomorrow = vm::moveMissedTasksToTomorrow,
                                    onDeleteTask = vm::deleteTask,
                                    onAddTopic = vm::addTopic,
                                    onUpdateTopicStatus = vm::updateTopicStatus,
                                    onDeleteTopic = vm::deleteTopic,
                                    onLoadStarterData = vm::loadStarterData
                                )
                            }
                            composable(ROUTE_FOCUS) {
                                FocusScreen(
                                    timerUi = timerUi,
                                    subjects = subjects,
                                    topics = topics,
                                    logs = logs,
                                    onSelectMode = vm::selectTimerMode,
                                    onSetCountdownMinutes = vm::setCountdownMinutes,
                                    onSetPomodoroConfig = vm::setPomodoroConfig,
                                    onSelectSubject = vm::setTimerSubject,
                                    onStartOrResume = vm::startOrResumeTimer,
                                    onPause = vm::pauseTimer,
                                    onSave = vm::finishAndSaveTimer,
                                    onDiscard = vm::discardTimer,
                                    onDismissRecovery = vm::dismissRecoveredBanner,
                                    onAddManualEntry = { sub, mins, date, src, note ->
                                        vm.addManualEntry(sub, "", mins, date, src, note)
                                    },
                                    onDeleteLog = vm::deleteStudyLog
                                )
                            }
                            composable(ROUTE_REPORTS) {
                                ReportsScreen(
                                    metrics = metrics,
                                    subjects = subjects,
                                    exams = exams,
                                    mockTests = mockTests,
                                    language = language,
                                    aiMessages = aiMessages,
                                    aiState = aiState,
                                    onAddExam = vm::addExam,
                                    onDeleteExam = vm::deleteExam,
                                    onAddMockTest = vm::addMockTest,
                                    onDeleteMockTest = vm::deleteMockTest,
                                    onAskAi = vm::askAiCoach,
                                    onClearAi = vm::clearAiChat
                                )
                            }
                            composable(ROUTE_PROFILE) {
                                ProfileScreen(
                                    email = strings.appSubtitle,
                                    profile = profile,
                                    metrics = metrics,
                                    subjects = subjects,
                                    dailyReviews = dailyReviews,
                                    onUpdateSettings = vm::updateSettings,
                                    onAddSubject = vm::addSubject,
                                    onDeleteSubject = vm::deleteSubject,
                                    onSaveDailyReview = vm::saveDailyReview,
                                    onBuildCsvExport = vm::buildCsvExport,
                                    onBuildMarkdownExport = vm::buildMarkdownReport
                                )
                            }
                        }

                        // Floating active timer pill on compact/rail modes only (desktop sidebar already pins it)
                        androidx.compose.animation.AnimatedVisibility(
                            visible = !useDesktopSidebar && timerUi.isRunning && currentRoute != ROUTE_FOCUS,
                            modifier = Modifier
                                .align(Alignment.BottomEnd)
                                .padding(14.dp)
                        ) {
                            Surface(
                                color = MaterialTheme.colorScheme.secondary,
                                shape = RoundedCornerShape(99.dp),
                                shadowElevation = 6.dp,
                                modifier = Modifier
                                    .clickable { navigateTab(ROUTE_FOCUS) }
                                    .testTag("floating_timer_pill")
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Icon(
                                        Icons.Rounded.Timer,
                                        contentDescription = strings.timerRunningBadge,
                                        tint = MaterialTheme.colorScheme.onSecondary,
                                        modifier = Modifier.size(16.dp)
                                    )
                                    Text(
                                        text = DateUtils.formatDurationHms(timerUi.displaySeconds),
                                        style = MaterialTheme.typography.labelLarge.copy(fontFamily = JetBrainsMono),
                                        color = MaterialTheme.colorScheme.onSecondary,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun DesktopLeftSidebar(
    destinations: List<NavDestination>,
    currentRoute: String,
    timerUi: ActiveTimerUi,
    subjects: List<Subject>,
    metrics: StudyMetrics,
    displayName: String,
    subtitle: String,
    language: String,
    onNavigate: (String) -> Unit,
    onToggleTimer: () -> Unit,
    onToggleLanguage: () -> Unit
) {
    val strings = LocalStudyStrings.current
    val subjectName = remember(subjects, timerUi.subjectId, strings.isBn) {
        subjects.firstOrNull { it.id == timerUi.subjectId }?.localizedName(strings.isBn)
            ?: strings.selectSubject
    }

    Surface(
        color = MaterialTheme.colorScheme.surface,
        modifier = Modifier
            .width(224.dp)
            .fillMaxHeight()
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 14.dp, vertical = 16.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Box(
                    modifier = Modifier
                        .size(40.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(MaterialTheme.colorScheme.primaryContainer),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = Icons.Rounded.School,
                        contentDescription = strings.appTitle,
                        tint = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.size(22.dp)
                    )
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = strings.appTitle,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = strings.desktopModeHint,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1
                    )
                }
            }

            Spacer(Modifier.height(12.dp))

            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { onToggleLanguage() }
                    .testTag("sidebar_language_toggle")
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 9.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Icon(
                            Icons.Rounded.Translate,
                            contentDescription = strings.languageLabel,
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(16.dp)
                        )
                        Text(
                            text = if (language == "bn") "বাংলা ভাষা" else "English UI",
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                    Surface(
                        color = MaterialTheme.colorScheme.primaryContainer,
                        shape = RoundedCornerShape(8.dp)
                    ) {
                        Text(
                            text = if (language == "bn") "EN" else "বাংলা",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onPrimaryContainer,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }

            Spacer(Modifier.height(14.dp))

            Column(
                modifier = Modifier
                    .weight(1f)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                destinations.forEach { dest ->
                    val selected = currentRoute == dest.route
                    Surface(
                        color = if (selected) MaterialTheme.colorScheme.primaryContainer else Color.Transparent,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .clickable { onNavigate(dest.route) }
                            .testTag("nav_${dest.route}")
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 12.dp, vertical = 12.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = if (selected) dest.selectedIcon else dest.unselectedIcon,
                                contentDescription = dest.label,
                                tint = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.size(20.dp)
                            )
                            Spacer(Modifier.width(12.dp))
                            Text(
                                text = dest.label,
                                style = MaterialTheme.typography.bodyMedium,
                                fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                                color = if (selected) MaterialTheme.colorScheme.onPrimaryContainer else MaterialTheme.colorScheme.onSurface,
                                modifier = Modifier.weight(1f)
                            )
                            Text(
                                text = dest.shortcut,
                                style = MaterialTheme.typography.labelSmall.copy(fontFamily = JetBrainsMono),
                                color = if (selected) {
                                    MaterialTheme.colorScheme.onPrimaryContainer.copy(alpha = 0.72f)
                                } else {
                                    MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.6f)
                                }
                            )
                        }
                    }
                }

                Spacer(Modifier.height(12.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Surface(
                        color = MaterialTheme.colorScheme.surfaceContainer,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Icon(
                                Icons.Rounded.Speed,
                                contentDescription = strings.readinessLabel,
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(15.dp)
                            )
                            Text(
                                text = "${metrics.readinessScore}%",
                                style = MaterialTheme.typography.labelMedium.copy(fontFamily = JetBrainsMono),
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                    Surface(
                        color = MaterialTheme.colorScheme.tertiaryContainer,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Icon(
                                Icons.Rounded.LocalFireDepartment,
                                contentDescription = strings.streakLabel,
                                tint = MaterialTheme.colorScheme.tertiary,
                                modifier = Modifier.size(15.dp)
                            )
                            Text(
                                text = "${metrics.currentStreakDays}d",
                                style = MaterialTheme.typography.labelMedium.copy(fontFamily = JetBrainsMono),
                                color = MaterialTheme.colorScheme.onTertiaryContainer,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }

                Spacer(Modifier.height(10.dp))

                Surface(
                    color = if (timerUi.isRunning) {
                        MaterialTheme.colorScheme.secondaryContainer
                    } else {
                        MaterialTheme.colorScheme.surfaceContainer
                    },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(
                            width = 1.dp,
                            color = if (timerUi.isRunning) {
                                MaterialTheme.colorScheme.secondary.copy(alpha = 0.5f)
                            } else {
                                MaterialTheme.colorScheme.outlineVariant
                            },
                            shape = RoundedCornerShape(14.dp)
                        )
                        .clickable { onNavigate(ROUTE_FOCUS) }
                        .testTag("sidebar_mini_timer")
                ) {
                    Row(
                        modifier = Modifier.padding(start = 12.dp, top = 8.dp, bottom = 8.dp, end = 4.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = DateUtils.formatDurationHms(timerUi.displaySeconds),
                                style = MaterialTheme.typography.titleMedium.copy(fontFamily = JetBrainsMono),
                                fontWeight = FontWeight.Bold,
                                color = if (timerUi.isRunning) MaterialTheme.colorScheme.onSecondaryContainer else MaterialTheme.colorScheme.onSurface
                            )
                            Text(
                                text = subjectName,
                                style = MaterialTheme.typography.labelSmall,
                                color = if (timerUi.isRunning) MaterialTheme.colorScheme.onSecondaryContainer.copy(alpha = 0.8f) else MaterialTheme.colorScheme.onSurfaceVariant,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        IconButton(
                            onClick = onToggleTimer,
                            enabled = subjects.isNotEmpty() || timerUi.isRunning,
                            modifier = Modifier.testTag("sidebar_timer_toggle")
                        ) {
                            Icon(
                                imageVector = if (timerUi.isRunning) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                                contentDescription = if (timerUi.isRunning) strings.timerPause else strings.timerStart,
                                tint = if (timerUi.isRunning) MaterialTheme.colorScheme.secondary else MaterialTheme.colorScheme.primary
                            )
                        }
                    }
                }
            }

            Spacer(Modifier.height(8.dp))

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 4.dp, vertical = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Icon(
                    Icons.Rounded.Keyboard,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.7f),
                    modifier = Modifier.size(14.dp)
                )
                Text(
                    text = "${strings.shortcutHintTabs} · Ctrl+Space",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.75f),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }

            Spacer(Modifier.height(6.dp))
            HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
            Spacer(Modifier.height(8.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(
                    modifier = Modifier
                        .size(34.dp)
                        .clip(CircleShape)
                        .background(MaterialTheme.colorScheme.primaryContainer),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = displayName.firstOrNull()?.uppercase() ?: "S",
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.primary,
                        fontWeight = FontWeight.Bold
                    )
                }
                Spacer(Modifier.width(10.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = displayName,
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = subtitle,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
        }
    }
}
