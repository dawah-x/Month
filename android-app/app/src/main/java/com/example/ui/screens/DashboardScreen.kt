package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.EditNote
import androidx.compose.material.icons.rounded.Event
import androidx.compose.material.icons.rounded.LocalFireDepartment
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.PriorityHigh
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.School
import androidx.compose.material.icons.rounded.Speed
import androidx.compose.material.icons.rounded.TaskAlt
import androidx.compose.material.icons.rounded.Translate
import androidx.compose.material.icons.rounded.TrendingUp
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.core.DateUtils
import com.example.core.LocalStudyStrings
import com.example.data.model.StudyMetrics
import com.example.data.model.StudyTask
import com.example.data.model.Subject
import com.example.data.model.SubjectStudySummary
import com.example.data.model.TaskStatus
import com.example.data.model.UserProfile
import com.example.ui.components.AddManualEntryDialog
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.GlassCard
import com.example.ui.components.ProgressRing
import com.example.ui.components.SubjectDotBadge
import com.example.ui.components.WeeklyStudyBarChart
import com.example.ui.components.parseHexColor
import com.example.ui.theme.JetBrainsMono
import com.example.ui.viewmodel.ActiveTimerUi

@Composable
fun DashboardScreen(
    profile: UserProfile?,
    metrics: StudyMetrics,
    subjects: List<Subject>,
    tasks: List<StudyTask>,
    timerUi: ActiveTimerUi,
    onStartFocus: () -> Unit,
    onStartFocusForSubject: (String) -> Unit,
    onToggleLanguage: () -> Unit,
    onLoadStarterData: () -> Unit,
    onToggleTaskStatus: (StudyTask) -> Unit,
    onAddManualEntry: (subjectId: String, minutes: Long, dateKey: String, source: String, note: String) -> Unit,
    onNavigateToPlanner: () -> Unit,
    onNavigateToReports: () -> Unit
) {
    val strings = LocalStudyStrings.current
    val language = profile?.language ?: "en"
    val subjectMap = remember(subjects) { subjects.associateBy { it.id } }
    val todayTasks = remember(tasks) { tasks.filter { it.scheduledDate == DateUtils.todayKey() } }
    var showManualDialog by remember { mutableStateOf(false) }

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val isDesktop = maxWidth >= 720.dp

        if (isDesktop) {
            // Two-column Executive Command Center for Laptop / Widescreen
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = 24.dp, vertical = 18.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                DashboardHeader(
                    metrics = metrics,
                    targetExam = profile?.targetExam ?: "BUET",
                    showLanguageToggle = false,
                    onToggleLanguage = onToggleLanguage
                )

                Row(
                    modifier = Modifier.fillMaxSize(),
                    horizontalArrangement = Arrangement.spacedBy(18.dp)
                ) {
                    // Left column: Hero + KPIs + Weakest Subject + Exam Countdown
                    Column(
                        modifier = Modifier
                            .weight(1.05f)
                            .fillMaxHeight()
                            .verticalScroll(rememberScrollState()),
                        verticalArrangement = Arrangement.spacedBy(14.dp)
                    ) {
                        HeroStudyCard(
                            metrics = metrics,
                            timerUi = timerUi,
                            hasSubjects = subjects.isNotEmpty(),
                            onStartFocus = onStartFocus,
                            onOpenManual = { showManualDialog = true }
                        )

                        if (subjects.isEmpty()) {
                            EmptyStateCard(
                                icon = Icons.Rounded.School,
                                message = strings.loadStarterBody,
                                actionLabel = strings.loadStarterCta,
                                onAction = onLoadStarterData
                            )
                        }

                        DashboardKpiRow(metrics = metrics, onOpenReports = onNavigateToReports)

                        metrics.weakestSubject?.let { weak ->
                            WeakestSubjectSpotlightCard(
                                summary = weak,
                                isBn = strings.isBn,
                                onStudyNow = { onStartFocusForSubject(weak.subject.id) }
                            )
                        }

                        ExamCountdownCard(
                            metrics = metrics,
                            onClick = onNavigateToReports
                        )

                        Spacer(Modifier.height(12.dp))
                    }

                    // Right column: Weekly Chart + Syllabus Progress + Today's Tasks
                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxHeight()
                            .verticalScroll(rememberScrollState()),
                        verticalArrangement = Arrangement.spacedBy(14.dp)
                    ) {
                        WeeklyTrendCard(metrics = metrics, language = language)

                        if (metrics.subjectSummaries.isNotEmpty()) {
                            SyllabusSummaryCard(metrics = metrics)
                        }

                        TodayTasksHeader(onNavigateToPlanner = onNavigateToPlanner)
                        if (todayTasks.isEmpty()) {
                            EmptyStateCard(
                                icon = Icons.Rounded.Add,
                                message = strings.noTasksToday,
                                actionLabel = strings.addTask,
                                onAction = onNavigateToPlanner
                            )
                        } else {
                            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                todayTasks.take(6).forEach { task ->
                                    DashboardTaskRow(
                                        task = task,
                                        subject = subjectMap[task.subjectId],
                                        isBn = strings.isBn,
                                        onToggle = { onToggleTaskStatus(task) }
                                    )
                                }
                            }
                        }
                        Spacer(Modifier.height(12.dp))
                    }
                }
            }
        } else {
            // Compact / Portrait single-column layout
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                item {
                    DashboardHeader(
                        metrics = metrics,
                        targetExam = profile?.targetExam ?: "BUET",
                        showLanguageToggle = true,
                        onToggleLanguage = onToggleLanguage
                    )
                }

                item {
                    HeroStudyCard(
                        metrics = metrics,
                        timerUi = timerUi,
                        hasSubjects = subjects.isNotEmpty(),
                        onStartFocus = onStartFocus,
                        onOpenManual = { showManualDialog = true }
                    )
                }

                if (subjects.isEmpty()) {
                    item {
                        EmptyStateCard(
                            icon = Icons.Rounded.School,
                            message = strings.loadStarterBody,
                            actionLabel = strings.loadStarterCta,
                            onAction = onLoadStarterData
                        )
                    }
                }

                item {
                    DashboardKpiRow(metrics = metrics, onOpenReports = onNavigateToReports)
                }

                metrics.weakestSubject?.let { weak ->
                    item {
                        WeakestSubjectSpotlightCard(
                            summary = weak,
                            isBn = strings.isBn,
                            onStudyNow = { onStartFocusForSubject(weak.subject.id) }
                        )
                    }
                }

                item {
                    ExamCountdownCard(metrics = metrics, onClick = onNavigateToReports)
                }

                item {
                    WeeklyTrendCard(metrics = metrics, language = language)
                }

                if (metrics.subjectSummaries.isNotEmpty()) {
                    item { SyllabusSummaryCard(metrics = metrics) }
                }

                item { TodayTasksHeader(onNavigateToPlanner = onNavigateToPlanner) }

                if (todayTasks.isEmpty()) {
                    item {
                        EmptyStateCard(
                            icon = Icons.Rounded.Add,
                            message = strings.noTasksToday,
                            actionLabel = strings.addTask,
                            onAction = onNavigateToPlanner
                        )
                    }
                } else {
                    items(todayTasks.take(5), key = { it.id }) { task ->
                        DashboardTaskRow(
                            task = task,
                            subject = subjectMap[task.subjectId],
                            isBn = strings.isBn,
                            onToggle = { onToggleTaskStatus(task) }
                        )
                    }
                }

                item { Spacer(Modifier.height(16.dp)) }
            }
        }
    }

    if (showManualDialog) {
        AddManualEntryDialog(
            subjects = subjects,
            defaultSubjectId = subjects.firstOrNull()?.id.orEmpty(),
            onDismiss = { showManualDialog = false },
            onSave = onAddManualEntry
        )
    }
}

@Composable
private fun DashboardHeader(
    metrics: StudyMetrics,
    targetExam: String,
    showLanguageToggle: Boolean,
    onToggleLanguage: () -> Unit
) {
    val strings = LocalStudyStrings.current
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = strings.todayOverview,
                style = MaterialTheme.typography.headlineLarge,
                color = MaterialTheme.colorScheme.onBackground
            )
            Text(
                text = "${DateUtils.displayDate(metrics.todayKey)} · $targetExam",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        Row(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (showLanguageToggle) {
                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainer,
                    shape = RoundedCornerShape(99.dp),
                    modifier = Modifier
                        .clip(RoundedCornerShape(99.dp))
                        .clickable { onToggleLanguage() }
                        .testTag("dashboard_language_toggle")
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Icon(
                            Icons.Rounded.Translate,
                            contentDescription = strings.languageLabel,
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(15.dp)
                        )
                        Text(
                            text = if (strings.isBn) "EN" else "বাংলা",
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }
            Surface(
                color = MaterialTheme.colorScheme.tertiaryContainer,
                shape = RoundedCornerShape(99.dp)
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        imageVector = Icons.Rounded.LocalFireDepartment,
                        contentDescription = strings.streakLabel,
                        tint = MaterialTheme.colorScheme.tertiary,
                        modifier = Modifier.size(16.dp)
                    )
                    Spacer(Modifier.width(4.dp))
                    Text(
                        text = "${metrics.currentStreakDays} ${strings.daysUnit}",
                        style = MaterialTheme.typography.labelMedium.copy(fontFamily = JetBrainsMono),
                        color = MaterialTheme.colorScheme.onTertiaryContainer,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }
    }
}

@Composable
private fun HeroStudyCard(
    metrics: StudyMetrics,
    timerUi: ActiveTimerUi,
    hasSubjects: Boolean,
    onStartFocus: () -> Unit,
    onOpenManual: () -> Unit
) {
    val strings = LocalStudyStrings.current
    val timerMins = (metrics.todayTimerSeconds / 60L).toInt()
    val manualMins = metrics.todayManualMinutes.toInt()
    val hasAnyToday = metrics.todayTotalMinutes > 0.0

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(24.dp))
            .background(
                Brush.linearGradient(
                    listOf(
                        MaterialTheme.colorScheme.primaryContainer,
                        MaterialTheme.colorScheme.surfaceContainerHigh
                    )
                )
            )
            .border(
                1.dp,
                MaterialTheme.colorScheme.primary.copy(alpha = 0.25f),
                RoundedCornerShape(24.dp)
            )
            .padding(18.dp)
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = strings.studyTimeLabel.uppercase(),
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onPrimaryContainer.copy(alpha = 0.78f),
                        fontWeight = FontWeight.SemiBold
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = DateUtils.formatDurationHm(metrics.todayTotalMinutes.toInt()),
                        style = MaterialTheme.typography.displayLarge.copy(
                            fontFamily = JetBrainsMono,
                            fontSize = 36.sp,
                            lineHeight = 42.sp
                        ),
                        color = MaterialTheme.colorScheme.onPrimaryContainer,
                        maxLines = 1,
                        softWrap = false
                    )
                    Spacer(Modifier.height(2.dp))
                    Text(
                        text = "${strings.targetLabel} ${DateUtils.formatDurationHm(metrics.dailyTargetMinutes)} · ${DateUtils.formatCompactDuration(metrics.todayTotalMinutes.toInt(), strings.isBn)}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onPrimaryContainer.copy(alpha = 0.8f)
                    )
                }
                ProgressRing(
                    progress = metrics.dailyGoalFraction,
                    size = 92.dp,
                    strokeWidth = 9.dp,
                    activeColor = MaterialTheme.colorScheme.secondary,
                    trackColor = MaterialTheme.colorScheme.onPrimaryContainer.copy(alpha = 0.14f)
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = "${metrics.dailyGoalPercent.toInt()}%",
                            style = MaterialTheme.typography.titleMedium.copy(fontFamily = JetBrainsMono),
                            color = MaterialTheme.colorScheme.onPrimaryContainer,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = strings.dailyGoalLabel,
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onPrimaryContainer.copy(alpha = 0.7f),
                            maxLines = 1
                        )
                    }
                }
            }

            // Timer vs Manual split bar (guarantees transparent zero double-counting)
            Column(verticalArrangement = Arrangement.spacedBy(5.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(
                        text = "${strings.sourceTimerBadge}: ${DateUtils.formatCompactDuration(timerMins, strings.isBn)}",
                        style = MaterialTheme.typography.labelSmall.copy(fontFamily = JetBrainsMono),
                        color = MaterialTheme.colorScheme.onPrimaryContainer.copy(alpha = 0.85f)
                    )
                    Text(
                        text = "${strings.sourceManualBadge}: ${DateUtils.formatCompactDuration(manualMins, strings.isBn)}",
                        style = MaterialTheme.typography.labelSmall.copy(fontFamily = JetBrainsMono),
                        color = MaterialTheme.colorScheme.onPrimaryContainer.copy(alpha = 0.85f)
                    )
                }
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(7.dp)
                        .clip(RoundedCornerShape(99.dp))
                        .background(MaterialTheme.colorScheme.onPrimaryContainer.copy(alpha = 0.14f))
                ) {
                    if (hasAnyToday) {
                        val timerFrac = metrics.todayTimerFraction.coerceIn(0f, 1f)
                        val manualFrac = (1f - timerFrac).coerceIn(0f, 1f)
                        if (timerFrac > 0.01f) {
                            Box(
                                modifier = Modifier
                                    .weight(timerFrac)
                                    .fillMaxHeight()
                                    .background(MaterialTheme.colorScheme.primary)
                            )
                        }
                        if (manualFrac > 0.01f) {
                            Box(
                                modifier = Modifier
                                    .weight(manualFrac)
                                    .fillMaxHeight()
                                    .background(MaterialTheme.colorScheme.secondary)
                            )
                        }
                    }
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Button(
                    onClick = onStartFocus,
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = MaterialTheme.colorScheme.primary,
                        contentColor = MaterialTheme.colorScheme.onPrimary
                    ),
                    modifier = Modifier
                        .weight(1f)
                        .height(48.dp)
                        .testTag("dashboard_start_focus_button")
                ) {
                    Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(
                        text = if (timerUi.isRunning) strings.timerRunningBadge else strings.startFocusCta,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 1
                    )
                }
                OutlinedButton(
                    onClick = onOpenManual,
                    enabled = hasSubjects,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .weight(1f)
                        .height(48.dp)
                        .testTag("dashboard_log_manual_button")
                ) {
                    Icon(Icons.Rounded.EditNote, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(strings.logManualCta, maxLines = 1)
                }
            }
        }
    }
}

@Composable
private fun DashboardKpiRow(
    metrics: StudyMetrics,
    onOpenReports: () -> Unit
) {
    val strings = LocalStudyStrings.current
    val readinessColor = when {
        metrics.readinessScore >= 75 -> MaterialTheme.colorScheme.tertiary
        metrics.readinessScore >= 45 -> Color(0xFFF59E0B)
        else -> MaterialTheme.colorScheme.primary
    }

    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        GlassCard(
            modifier = Modifier
                .weight(1f)
                .clickable { onOpenReports() }
                .testTag("dashboard_readiness_card")
        ) {
            Column(modifier = Modifier.padding(10.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        Icons.Rounded.Speed,
                        contentDescription = null,
                        tint = readinessColor,
                        modifier = Modifier.size(15.dp)
                    )
                    Spacer(Modifier.width(4.dp))
                    Text(
                        strings.readinessLabel,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
                Spacer(Modifier.height(6.dp))
                Text(
                    text = "${metrics.readinessScore}%",
                    style = MaterialTheme.typography.titleLarge.copy(fontFamily = JetBrainsMono),
                    color = readinessColor,
                    fontWeight = FontWeight.Bold,
                    maxLines = 1
                )
                Text(
                    text = "${metrics.completedTopicsCount}/${metrics.totalTopicsCount} topics",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
        GlassCard(modifier = Modifier.weight(1f)) {
            Column(modifier = Modifier.padding(10.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        Icons.Rounded.TaskAlt,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.size(15.dp)
                    )
                    Spacer(Modifier.width(4.dp))
                    Text(
                        strings.tasksDoneLabel,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
                Spacer(Modifier.height(6.dp))
                Text(
                    text = "${metrics.todayTasksCompleted}/${metrics.todayTasksTotal}",
                    style = MaterialTheme.typography.titleLarge.copy(fontFamily = JetBrainsMono),
                    fontWeight = FontWeight.Bold,
                    maxLines = 1
                )
                val remaining = (metrics.todayTasksTotal - metrics.todayTasksCompleted).coerceAtLeast(0)
                Text(
                    text = "$remaining ${strings.remainingLabel}",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
        GlassCard(modifier = Modifier.weight(1f)) {
            Column(modifier = Modifier.padding(10.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        Icons.Rounded.TrendingUp,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.secondary,
                        modifier = Modifier.size(15.dp)
                    )
                    Spacer(Modifier.width(4.dp))
                    Text(
                        strings.consistencyLabel,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
                Spacer(Modifier.height(6.dp))
                Text(
                    text = "${metrics.consistencyDays7}/7",
                    style = MaterialTheme.typography.titleLarge.copy(fontFamily = JetBrainsMono),
                    fontWeight = FontWeight.Bold,
                    maxLines = 1
                )
                Text(
                    text = "${DateUtils.formatCompactDuration(metrics.weeklyTotalMinutes.toInt(), strings.isBn)} / 7d",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
    }
}

@Composable
private fun WeakestSubjectSpotlightCard(
    summary: SubjectStudySummary,
    isBn: Boolean,
    onStudyNow: () -> Unit
) {
    val strings = LocalStudyStrings.current
    val subjectColor = parseHexColor(summary.subject.colorHex)
    val targetMins = (summary.subject.targetHoursWeekly * 60L).coerceAtLeast(60L)
    val pct = ((summary.last7DaysMinutes / targetMins.toDouble()) * 100.0).toInt().coerceIn(0, 999)

    GlassCard {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(44.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(subjectColor.copy(alpha = 0.16f)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    Icons.Rounded.PriorityHigh,
                    contentDescription = strings.weakestSubjectTitle,
                    tint = subjectColor,
                    modifier = Modifier.size(22.dp)
                )
            }
            Spacer(Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = strings.weakestSubjectTitle,
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = summary.subject.localizedName(isBn),
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = "${DateUtils.formatCompactDuration(summary.last7DaysMinutes.toInt(), isBn)} / ${summary.subject.targetHoursWeekly}h ($pct%)" +
                        if (summary.revisionTopics > 0) " · ${summary.revisionTopics} rev" else "",
                    style = MaterialTheme.typography.labelSmall.copy(fontFamily = JetBrainsMono),
                    color = subjectColor,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
            Spacer(Modifier.width(8.dp))
            Button(
                onClick = onStudyNow,
                shape = RoundedCornerShape(12.dp),
                colors = ButtonDefaults.buttonColors(containerColor = subjectColor),
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
                modifier = Modifier
                    .height(48.dp)
                    .testTag("weakest_subject_study_button")
            ) {
                Text(strings.weakestSubjectAction, style = MaterialTheme.typography.labelMedium, maxLines = 1)
            }
        }
    }
}

@Composable
private fun ExamCountdownCard(metrics: StudyMetrics, onClick: () -> Unit) {
    val strings = LocalStudyStrings.current
    val nextExam = metrics.nextExam
    GlassCard(modifier = Modifier.clickable { onClick() }) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(46.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .background(Color(0xFFF59E0B).copy(alpha = 0.16f)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    Icons.Rounded.Event,
                    contentDescription = null,
                    tint = Color(0xFFF59E0B),
                    modifier = Modifier.size(24.dp)
                )
            }
            Spacer(Modifier.width(12.dp))
            if (nextExam != null) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = strings.upcomingExamLabel,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Text(
                        text = nextExam.name,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.SemiBold
                    )
                    Text(
                        text = DateUtils.displayDate(nextExam.examDate),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Column(horizontalAlignment = Alignment.End) {
                    Text(
                        text = "${metrics.nextExamDaysLeft ?: 0}",
                        style = MaterialTheme.typography.headlineLarge.copy(fontFamily = JetBrainsMono),
                        color = Color(0xFFF59E0B),
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = strings.daysLeftLabel,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            } else {
                Text(
                    text = strings.noExamsYet,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.weight(1f)
                )
            }
        }
    }
}

@Composable
private fun WeeklyTrendCard(metrics: StudyMetrics, language: String) {
    val strings = LocalStudyStrings.current
    GlassCard {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = strings.weeklyTrendLabel,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold
                )
                Row(
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    LegendChip(MaterialTheme.colorScheme.primary, strings.sourceTimerBadge)
                    LegendChip(MaterialTheme.colorScheme.secondary, strings.sourceManualBadge)
                }
            }
            Spacer(Modifier.height(14.dp))
            WeeklyStudyBarChart(
                points = metrics.weeklySeries,
                targetMinutes = metrics.dailyTargetMinutes,
                language = language
            )
        }
    }
}

@Composable
private fun SyllabusSummaryCard(metrics: StudyMetrics) {
    val strings = LocalStudyStrings.current
    GlassCard {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Column {
                Text(
                    text = strings.subjectProgressLabel,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold
                )
                Text(
                    text = strings.syllabusProgressHint,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            metrics.subjectSummaries.forEach { sum ->
                val color = parseHexColor(sum.subject.colorHex)
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(
                            text = sum.subject.localizedName(strings.isBn),
                            style = MaterialTheme.typography.bodyMedium,
                            fontWeight = FontWeight.Medium
                        )
                        Text(
                            text = "${(sum.syllabusPercent * 100).toInt()}% (${sum.completedTopics}/${sum.totalTopics})",
                            style = MaterialTheme.typography.labelMedium.copy(fontFamily = JetBrainsMono),
                            color = color
                        )
                    }
                    LinearProgressIndicator(
                        progress = { sum.syllabusPercent },
                        color = color,
                        trackColor = MaterialTheme.colorScheme.surfaceContainerHighest,
                        strokeCap = StrokeCap.Round,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(8.dp)
                            .clip(RoundedCornerShape(99.dp))
                    )
                }
            }
        }
    }
}

@Composable
private fun TodayTasksHeader(onNavigateToPlanner: () -> Unit) {
    val strings = LocalStudyStrings.current
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = strings.todayTasksLabel,
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.SemiBold
        )
        Text(
            text = strings.navPlanner,
            style = MaterialTheme.typography.labelLarge,
            color = MaterialTheme.colorScheme.primary,
            modifier = Modifier
                .clip(RoundedCornerShape(8.dp))
                .clickable { onNavigateToPlanner() }
                .padding(horizontal = 8.dp, vertical = 6.dp)
        )
    }
}

@Composable
private fun DashboardTaskRow(
    task: StudyTask,
    subject: Subject?,
    isBn: Boolean,
    onToggle: () -> Unit
) {
    val strings = LocalStudyStrings.current
    val done = task.parsedStatus == TaskStatus.COMPLETED
    GlassCard(modifier = Modifier.clickable { onToggle() }) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(
                imageVector = if (done) Icons.Rounded.CheckCircle else Icons.Rounded.RadioButtonUnchecked,
                contentDescription = if (done) strings.statusCompleted else strings.statusPending,
                tint = if (done) MaterialTheme.colorScheme.tertiary else MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.size(24.dp)
            )
            Spacer(Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = task.title,
                    style = MaterialTheme.typography.bodyLarge,
                    textDecoration = if (done) TextDecoration.LineThrough else null,
                    color = if (done) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.onSurface
                )
                Spacer(Modifier.height(4.dp))
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    SubjectDotBadge(subject, isBn)
                    Text(
                        text = "${task.plannedMinutes} ${strings.minutesLabel}",
                        style = MaterialTheme.typography.labelSmall.copy(fontFamily = JetBrainsMono),
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
    }
}

@Composable
private fun LegendChip(color: Color, label: String) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(
            modifier = Modifier
                .size(8.dp)
                .clip(CircleShape)
                .background(color)
        )
        Spacer(Modifier.width(4.dp))
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
    }
}
