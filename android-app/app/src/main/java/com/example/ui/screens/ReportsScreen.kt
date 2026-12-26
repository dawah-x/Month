package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Event
import androidx.compose.material.icons.rounded.Quiz
import androidx.compose.material.icons.rounded.Speed
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.VerticalDivider
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.core.DateUtils
import com.example.core.LocalStudyStrings
import com.example.data.model.AdmissionExam
import com.example.data.model.AiChatMessage
import com.example.data.model.AiUiState
import com.example.data.model.ExamCategory
import com.example.data.model.MockTestResult
import com.example.data.model.StudyMetrics
import com.example.data.model.Subject
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.GlassCard
import com.example.ui.components.MockTestTrendChart
import com.example.ui.components.WeeklyStudyBarChart
import com.example.ui.components.parseHexColor
import com.example.ui.theme.JetBrainsMono

@Composable
fun ReportsScreen(
    metrics: StudyMetrics,
    subjects: List<Subject>,
    exams: List<AdmissionExam>,
    mockTests: List<MockTestResult>,
    language: String,
    aiMessages: List<AiChatMessage>,
    aiState: AiUiState,
    onAddExam: (name: String, category: String, dateKey: String, targetScore: Long, notes: String) -> Unit,
    onDeleteExam: (String) -> Unit,
    onAddMockTest: (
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
    ) -> Unit,
    onDeleteMockTest: (String) -> Unit,
    onAskAi: (String) -> Unit,
    onClearAi: () -> Unit
) {
    val strings = LocalStudyStrings.current
    var selectedTab by remember { mutableIntStateOf(0) } // 0 Analytics, 1 Admission, 2 AI Coach (compact)
    var desktopLeftTab by remember { mutableIntStateOf(0) } // 0 Analytics, 1 Admission

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val isDesktop = maxWidth >= 720.dp

        if (isDesktop) {
            // Side-by-side split view: Analytics/Admission (left) + Pinned AI Study Coach (right)
            Row(modifier = Modifier.fillMaxSize()) {
                Column(
                    modifier = Modifier
                        .weight(1.15f)
                        .fillMaxHeight()
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 20.dp, vertical = 14.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Text(strings.navReports, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
                        SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                            val tabs = listOf(strings.reportsTabAnalytics, strings.reportsTabAdmission)
                            tabs.forEachIndexed { idx, label ->
                                SegmentedButton(
                                    selected = desktopLeftTab == idx,
                                    onClick = { desktopLeftTab = idx },
                                    shape = SegmentedButtonDefaults.itemShape(idx, tabs.size),
                                    modifier = Modifier.testTag("reports_tab_$idx")
                                ) { Text(label, maxLines = 1) }
                            }
                        }
                    }

                    if (desktopLeftTab == 0) {
                        AnalyticsTab(metrics, language)
                    } else {
                        AdmissionCenterTab(
                            metrics = metrics,
                            subjects = subjects,
                            exams = exams,
                            mockTests = mockTests,
                            onAddExam = onAddExam,
                            onDeleteExam = onDeleteExam,
                            onAddMockTest = onAddMockTest,
                            onDeleteMockTest = onDeleteMockTest
                        )
                    }
                }

                VerticalDivider(color = MaterialTheme.colorScheme.outlineVariant)

                Column(
                    modifier = Modifier
                        .weight(0.85f)
                        .fillMaxHeight()
                        .padding(top = 14.dp)
                ) {
                    AiCoachTab(
                        messages = aiMessages,
                        aiState = aiState,
                        onAsk = onAskAi,
                        onClear = onClearAi
                    )
                }
            }
        } else {
            Column(modifier = Modifier.fillMaxSize()) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 12.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Text(strings.navReports, style = MaterialTheme.typography.headlineLarge)
                    SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                        val tabs = listOf(strings.reportsTabAnalytics, strings.reportsTabAdmission, strings.reportsTabAi)
                        tabs.forEachIndexed { idx, label ->
                            SegmentedButton(
                                selected = selectedTab == idx,
                                onClick = { selectedTab = idx },
                                shape = SegmentedButtonDefaults.itemShape(idx, tabs.size),
                                modifier = Modifier.testTag("reports_tab_$idx")
                            ) { Text(label, maxLines = 1) }
                        }
                    }
                }

                when (selectedTab) {
                    0 -> AnalyticsTab(metrics, language)
                    1 -> AdmissionCenterTab(
                        metrics = metrics,
                        subjects = subjects,
                        exams = exams,
                        mockTests = mockTests,
                        onAddExam = onAddExam,
                        onDeleteExam = onDeleteExam,
                        onAddMockTest = onAddMockTest,
                        onDeleteMockTest = onDeleteMockTest
                    )
                    else -> AiCoachTab(
                        messages = aiMessages,
                        aiState = aiState,
                        onAsk = onAskAi,
                        onClear = onClearAi
                    )
                }
            }
        }
    }
}

@Composable
private fun AnalyticsTab(metrics: StudyMetrics, language: String) {
    val strings = LocalStudyStrings.current
    val last14Keys = remember { DateUtils.lastNDaysKeys(14) }
    val weeklyTarget = (metrics.dailyTargetMinutes * 7).coerceAtLeast(60)
    val targetFrac = (metrics.weeklyTotalMinutes / weeklyTarget.toDouble()).toFloat().coerceIn(0f, 1f)
    val consistencyFrac = (metrics.consistencyDays7 / 7.0).toFloat().coerceIn(0f, 1f)
    val syllabusFrac = if (metrics.totalTopicsCount > 0) (metrics.completedTopicsCount.toFloat() / metrics.totalTopicsCount).coerceIn(0f, 1f) else 0f
    val mockAccFrac = (metrics.averageMockAccuracy / 100.0).toFloat().coerceIn(0f, 1f)

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                MetricBox(
                    label = strings.dailyAvgLabel,
                    value = DateUtils.formatCompactDuration(metrics.weeklyDailyAverageMinutes.toInt(), strings.isBn),
                    modifier = Modifier.weight(1f)
                )
                MetricBox(
                    label = strings.weeklyTotalLabel,
                    value = DateUtils.formatCompactDuration(metrics.weeklyTotalMinutes.toInt(), strings.isBn),
                    modifier = Modifier.weight(1f)
                )
                MetricBox(
                    label = strings.monthlyTotalLabel,
                    value = DateUtils.formatCompactDuration(metrics.monthlyTotalMinutes.toInt(), strings.isBn),
                    modifier = Modifier.weight(1f)
                )
            }
        }

        // Exam Readiness Breakdown Card
        item {
            GlassCard {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Icon(Icons.Rounded.Speed, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                            Text(strings.readinessBreakdownTitle, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                        }
                        Text(
                            text = "${metrics.readinessScore}%",
                            style = MaterialTheme.typography.titleLarge.copy(fontFamily = JetBrainsMono),
                            color = MaterialTheme.colorScheme.primary,
                            fontWeight = FontWeight.Bold
                        )
                    }
                    ReadinessFactorRow("Syllabus Completion (35%)", syllabusFrac, Color(0xFF6366F1))
                    ReadinessFactorRow("7-Day Target Adherence (30%)", targetFrac, MaterialTheme.colorScheme.secondary)
                    ReadinessFactorRow("7-Day Consistency (15%)", consistencyFrac, MaterialTheme.colorScheme.tertiary)
                    if (metrics.mockTestsCount > 0) {
                        ReadinessFactorRow("Mock Test Accuracy (20%)", mockAccFrac, Color(0xFFF59E0B))
                    }
                }
            }
        }

        item {
            GlassCard {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(strings.targetVsActualLabel, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                        Text(
                            text = "${(targetFrac * 100).toInt()}%",
                            style = MaterialTheme.typography.titleMedium.copy(fontFamily = JetBrainsMono),
                            color = MaterialTheme.colorScheme.secondary
                        )
                    }
                    LinearProgressIndicator(
                        progress = { targetFrac },
                        color = MaterialTheme.colorScheme.secondary,
                        trackColor = MaterialTheme.colorScheme.surfaceContainerHighest,
                        strokeCap = StrokeCap.Round,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(10.dp)
                            .clip(RoundedCornerShape(99.dp))
                    )
                    Text(
                        text = "${DateUtils.formatCompactDuration(metrics.weeklyTotalMinutes.toInt(), strings.isBn)} / ${DateUtils.formatCompactDuration(weeklyTarget, strings.isBn)}",
                        style = MaterialTheme.typography.bodySmall.copy(fontFamily = JetBrainsMono),
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }

        item {
            GlassCard {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(strings.weeklyTrendLabel, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                    Spacer(Modifier.height(12.dp))
                    WeeklyStudyBarChart(
                        points = metrics.weeklySeries,
                        targetMinutes = metrics.dailyTargetMinutes,
                        language = language
                    )
                }
            }
        }

        // 14-day consistency heatmap
        item {
            GlassCard {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(strings.last14DaysLabel, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                        Text(
                            text = "${metrics.consistencyDays7}/7 (7d)",
                            style = MaterialTheme.typography.labelMedium.copy(fontFamily = JetBrainsMono),
                            color = MaterialTheme.colorScheme.tertiary
                        )
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(5.dp)
                    ) {
                        last14Keys.forEach { d ->
                            val mins = metrics.last14DaysMinutes[d] ?: 0.0
                            val ratio = (mins / metrics.dailyTargetMinutes.coerceAtLeast(60)).toFloat().coerceIn(0f, 1f)
                            val color = when {
                                mins < 1.0 -> MaterialTheme.colorScheme.surfaceContainerHighest
                                ratio >= 0.8f -> MaterialTheme.colorScheme.tertiary
                                ratio >= 0.4f -> MaterialTheme.colorScheme.secondary
                                else -> MaterialTheme.colorScheme.primary.copy(alpha = 0.6f)
                            }
                            Column(
                                modifier = Modifier.weight(1f),
                                horizontalAlignment = Alignment.CenterHorizontally
                            ) {
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .aspectRatio(1f)
                                        .clip(RoundedCornerShape(6.dp))
                                        .background(color)
                                )
                                Spacer(Modifier.height(3.dp))
                                Text(
                                    text = DateUtils.dayNumber(d),
                                    style = MaterialTheme.typography.labelSmall.copy(fontFamily = JetBrainsMono),
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }
                }
            }
        }

        if (metrics.subjectSummaries.isNotEmpty()) {
            item {
                val maxSubMin = metrics.subjectSummaries.maxOfOrNull { it.last7DaysMinutes }?.coerceAtLeast(30.0) ?: 60.0
                GlassCard {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text(
                            text = "${strings.weeklyTotalLabel} · Subject Breakdown",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.SemiBold
                        )
                        metrics.subjectSummaries.sortedByDescending { it.last7DaysMinutes }.forEach { sum ->
                            val col = parseHexColor(sum.subject.colorHex)
                            val frac = (sum.last7DaysMinutes / maxSubMin).toFloat().coerceIn(0f, 1f)
                            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(sum.subject.localizedName(strings.isBn), style = MaterialTheme.typography.bodyMedium)
                                    Text(
                                        text = "${DateUtils.formatCompactDuration(sum.last7DaysMinutes.toInt(), strings.isBn)} / ${sum.subject.targetHoursWeekly}h",
                                        style = MaterialTheme.typography.labelMedium.copy(fontFamily = JetBrainsMono),
                                        color = col
                                    )
                                }
                                LinearProgressIndicator(
                                    progress = { frac },
                                    color = col,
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
        }
        item { Spacer(Modifier.height(16.dp)) }
    }
}

@Composable
private fun ReadinessFactorRow(label: String, fraction: Float, color: Color) {
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(label, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text(
                text = "${(fraction * 100).toInt()}%",
                style = MaterialTheme.typography.labelSmall.copy(fontFamily = JetBrainsMono),
                color = color,
                fontWeight = FontWeight.SemiBold
            )
        }
        LinearProgressIndicator(
            progress = { fraction },
            color = color,
            trackColor = MaterialTheme.colorScheme.surfaceContainerHighest,
            strokeCap = StrokeCap.Round,
            modifier = Modifier
                .fillMaxWidth()
                .height(6.dp)
                .clip(RoundedCornerShape(99.dp))
        )
    }
}

@Composable
private fun AdmissionCenterTab(
    metrics: StudyMetrics,
    subjects: List<Subject>,
    exams: List<AdmissionExam>,
    mockTests: List<MockTestResult>,
    onAddExam: (name: String, category: String, dateKey: String, targetScore: Long, notes: String) -> Unit,
    onDeleteExam: (String) -> Unit,
    onAddMockTest: (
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
    ) -> Unit,
    onDeleteMockTest: (String) -> Unit
) {
    val strings = LocalStudyStrings.current
    var showAddExam by remember { mutableStateOf(false) }
    var showAddMock by remember { mutableStateOf(false) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                MetricBox(
                    label = strings.accuracyLabel,
                    value = if (mockTests.isNotEmpty()) "${"%.1f".format(metrics.averageMockAccuracy)}%" else "—",
                    modifier = Modifier.weight(1f)
                )
                MetricBox(
                    label = strings.averageScoreLabel,
                    value = if (mockTests.isNotEmpty()) "${"%.1f".format(metrics.averageMockScorePercent)}%" else "—",
                    modifier = Modifier.weight(1f)
                )
            }
        }

        if (mockTests.isNotEmpty()) {
            item {
                GlassCard {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text(strings.mockTrendTitle, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                        MockTestTrendChart(tests = mockTests)
                    }
                }
            }
        }

        item {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Button(
                    onClick = { showAddExam = true },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.weight(1f).testTag("add_exam_button")
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(4.dp))
                    Text(strings.addExam, maxLines = 1)
                }
                OutlinedButton(
                    onClick = { showAddMock = true },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.weight(1f).testTag("add_mock_test_button")
                ) {
                    Icon(Icons.Rounded.Quiz, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(4.dp))
                    Text(strings.addMockTest, maxLines = 1)
                }
            }
        }

        item {
            Text(strings.upcomingExamLabel, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
        }
        if (exams.isEmpty()) {
            item { EmptyStateCard(icon = Icons.Rounded.Event, message = strings.noExamsYet) }
        } else {
            items(exams.sortedBy { it.examDate }, key = { it.id }) { exam ->
                val days = DateUtils.daysUntil(exam.examDate)
                GlassCard {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                Text(exam.name, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                                Surface(
                                    color = MaterialTheme.colorScheme.primaryContainer,
                                    shape = RoundedCornerShape(99.dp)
                                ) {
                                    Text(
                                        exam.category,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.onPrimaryContainer,
                                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp)
                                    )
                                }
                            }
                            Text(
                                text = "${DateUtils.displayDate(exam.examDate)} · Target ${exam.targetScore}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Text(
                            text = if (days >= 0) "${days}d" else "Done",
                            style = MaterialTheme.typography.titleLarge.copy(fontFamily = JetBrainsMono),
                            color = Color(0xFFF59E0B),
                            fontWeight = FontWeight.Bold
                        )
                        IconButton(onClick = { onDeleteExam(exam.id) }) {
                            Icon(Icons.Rounded.DeleteOutline, contentDescription = strings.delete, modifier = Modifier.size(18.dp))
                        }
                    }
                }
            }
        }

        item {
            Text("Model Test Results & Mistakes", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
        }
        if (mockTests.isEmpty()) {
            item { EmptyStateCard(icon = Icons.Rounded.Quiz, message = strings.noMockTestsYet) }
        } else {
            items(mockTests.sortedByDescending { it.dateKey }, key = { it.id }) { test ->
                GlassCard {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(test.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                                Text(
                                    text = DateUtils.displayDate(test.dateKey),
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            Text(
                                text = "${test.obtainedMarks}/${test.totalMarks}",
                                style = MaterialTheme.typography.titleMedium.copy(fontFamily = JetBrainsMono),
                                color = MaterialTheme.colorScheme.secondary,
                                fontWeight = FontWeight.Bold
                            )
                            IconButton(onClick = { onDeleteMockTest(test.id) }) {
                                Icon(Icons.Rounded.DeleteOutline, contentDescription = strings.delete, modifier = Modifier.size(18.dp))
                            }
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text(
                                text = "${strings.accuracyLabel}: ${"%.1f".format(test.accuracyPercent)}%",
                                style = MaterialTheme.typography.labelMedium.copy(fontFamily = JetBrainsMono),
                                color = MaterialTheme.colorScheme.tertiary
                            )
                            Text(
                                text = "✓ ${test.correctCount}  ✗ ${test.wrongCount}",
                                style = MaterialTheme.typography.labelMedium.copy(fontFamily = JetBrainsMono),
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        if (test.mistakeNotes.isNotBlank()) {
                            Surface(
                                color = MaterialTheme.colorScheme.surfaceContainer,
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Text(
                                    text = "${strings.mistakesLabel}: ${test.mistakeNotes}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.padding(10.dp)
                                )
                            }
                        }
                    }
                }
            }
        }
        item { Spacer(Modifier.height(16.dp)) }
    }

    if (showAddExam) {
        AddExamDialog(onDismiss = { showAddExam = false }, onSave = onAddExam)
    }
    if (showAddMock) {
        AddMockTestDialog(
            exams = exams,
            subjects = subjects,
            onDismiss = { showAddMock = false },
            onSave = onAddMockTest
        )
    }
}

@Composable
private fun AiCoachTab(
    messages: List<AiChatMessage>,
    aiState: AiUiState,
    onAsk: (String) -> Unit,
    onClear: () -> Unit
) {
    val strings = LocalStudyStrings.current
    var input by remember { mutableStateOf("") }
    val busy = aiState is AiUiState.Loading || aiState is AiUiState.Streaming

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp)
    ) {
        GlassCard {
            Row(
                modifier = Modifier.padding(14.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(
                    modifier = Modifier
                        .size(40.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(MaterialTheme.colorScheme.primaryContainer),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(Icons.Rounded.AutoAwesome, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                }
                Spacer(Modifier.width(12.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(strings.aiCoachTitle, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    Text(strings.aiCoachSubtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                if (messages.isNotEmpty()) {
                    TextButton(onClick = onClear, enabled = !busy) { Text(strings.aiClear) }
                }
            }
        }

        Spacer(Modifier.height(8.dp))

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            listOf(
                strings.aiPromptWeak,
                strings.aiPromptTomorrow,
                strings.aiPromptAudit,
                strings.aiPromptBuet
            ).forEach { chip ->
                AssistChip(
                    onClick = { if (!busy) onAsk(chip) },
                    label = { Text(chip, maxLines = 1) }
                )
            }
        }

        Spacer(Modifier.height(8.dp))

        LazyColumn(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(10.dp),
            contentPadding = PaddingValues(vertical = 8.dp)
        ) {
            if (messages.isEmpty()) {
                item {
                    EmptyStateCard(
                        icon = Icons.Rounded.AutoAwesome,
                        message = strings.aiCoachSubtitle
                    )
                }
            } else {
                items(messages, key = { it.id }) { msg ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = if (msg.isUser) Arrangement.End else Arrangement.Start
                    ) {
                        Surface(
                            color = if (msg.isUser) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surface,
                            shape = RoundedCornerShape(18.dp),
                            modifier = Modifier
                                .widthIn(max = 360.dp)
                                .border(
                                    width = if (msg.isUser) 0.dp else 1.dp,
                                    color = MaterialTheme.colorScheme.outlineVariant,
                                    shape = RoundedCornerShape(18.dp)
                                )
                        ) {
                            if (msg.isStreaming && msg.text.isBlank()) {
                                Row(
                                    modifier = Modifier.padding(14.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    CircularProgressIndicator(modifier = Modifier.size(16.dp), strokeWidth = 2.dp)
                                    Text("Analyzing your study data...", style = MaterialTheme.typography.bodySmall)
                                }
                            } else {
                                Text(
                                    text = msg.text,
                                    color = if (msg.isUser) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface,
                                    style = MaterialTheme.typography.bodyMedium,
                                    modifier = Modifier.padding(14.dp)
                                )
                            }
                        }
                    }
                }
            }

            if (aiState is AiUiState.Error) {
                item {
                    Surface(
                        color = MaterialTheme.colorScheme.error.copy(alpha = 0.14f),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = aiState.message,
                            color = MaterialTheme.colorScheme.error,
                            style = MaterialTheme.typography.bodySmall,
                            modifier = Modifier.padding(12.dp)
                        )
                    }
                }
            }
        }

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            OutlinedTextField(
                value = input,
                onValueChange = { input = it },
                placeholder = { Text(strings.aiInputPlaceholder) },
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.weight(1f).testTag("ai_input_field")
            )
            IconButton(
                onClick = {
                    val q = input.trim()
                    if (q.isNotEmpty()) {
                        input = ""
                        onAsk(q)
                    }
                },
                enabled = !busy && input.isNotBlank(),
                modifier = Modifier
                    .size(48.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .background(MaterialTheme.colorScheme.primary)
                    .testTag("ai_send_button")
            ) {
                Icon(
                    Icons.AutoMirrored.Rounded.Send,
                    contentDescription = strings.aiSend,
                    tint = MaterialTheme.colorScheme.onPrimary
                )
            }
        }
    }
}

@Composable
private fun MetricBox(label: String, value: String, modifier: Modifier = Modifier) {
    GlassCard(modifier = modifier) {
        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1)
            Text(
                text = value,
                style = MaterialTheme.typography.titleLarge.copy(fontFamily = JetBrainsMono),
                fontWeight = FontWeight.Bold,
                maxLines = 1
            )
        }
    }
}

@Composable
private fun AddExamDialog(
    onDismiss: () -> Unit,
    onSave: (name: String, category: String, dateKey: String, targetScore: Long, notes: String) -> Unit
) {
    val strings = LocalStudyStrings.current
    var name by remember { mutableStateOf("") }
    var category by remember { mutableStateOf(ExamCategory.BUET) }
    var dateKey by remember { mutableStateOf(DateUtils.offsetDateKey(60)) }
    var targetScore by remember { mutableStateOf("85") }
    var notes by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(strings.addExam) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it.take(100) },
                    label = { Text("Exam Name (e.g. BUET Admission)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    ExamCategory.entries.forEach { cat ->
                        FilterChip(
                            selected = category == cat,
                            onClick = { category = cat },
                            label = { Text(cat.name) }
                        )
                    }
                }
                OutlinedTextField(
                    value = dateKey,
                    onValueChange = { dateKey = it.take(10) },
                    label = { Text(strings.dateField) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = targetScore,
                    onValueChange = { targetScore = it.filter(Char::isDigit).take(4) },
                    label = { Text("Target Score") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = notes,
                    onValueChange = { notes = it.take(300) },
                    label = { Text(strings.notesField) },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    onSave(name, category.name, dateKey, targetScore.toLongOrNull() ?: 80L, notes)
                    onDismiss()
                },
                enabled = name.isNotBlank() && DateUtils.isValidDateKey(dateKey)
            ) { Text(strings.save) }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text(strings.cancel) } }
    )
}

@Composable
private fun AddMockTestDialog(
    exams: List<AdmissionExam>,
    subjects: List<Subject>,
    onDismiss: () -> Unit,
    onSave: (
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
    ) -> Unit
) {
    val strings = LocalStudyStrings.current
    var title by remember { mutableStateOf("") }
    var totalMarks by remember { mutableStateOf("100") }
    var obtainedMarks by remember { mutableStateOf("") }
    var totalQ by remember { mutableStateOf("50") }
    var correct by remember { mutableStateOf("") }
    var wrong by remember { mutableStateOf("") }
    var mistakeNotes by remember { mutableStateOf("") }
    var selectedExamId by remember { mutableStateOf(exams.firstOrNull()?.id.orEmpty()) }
    var selectedSubId by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(strings.addMockTest) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it.take(120) },
                    label = { Text("Model Test Title") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = obtainedMarks,
                        onValueChange = { obtainedMarks = it },
                        label = { Text("Marks") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = totalMarks,
                        onValueChange = { totalMarks = it },
                        label = { Text("Total") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = totalQ,
                        onValueChange = { totalQ = it.filter(Char::isDigit) },
                        label = { Text("Qs") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = correct,
                        onValueChange = { correct = it.filter(Char::isDigit) },
                        label = { Text("Right") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = wrong,
                        onValueChange = { wrong = it.filter(Char::isDigit) },
                        label = { Text("Wrong") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                }
                OutlinedTextField(
                    value = mistakeNotes,
                    onValueChange = { mistakeNotes = it.take(1000) },
                    label = { Text(strings.mistakesLabel) },
                    modifier = Modifier.fillMaxWidth()
                )
                if (subjects.isNotEmpty()) {
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        subjects.forEach { s ->
                            FilterChip(
                                selected = selectedSubId == s.id,
                                onClick = { selectedSubId = if (selectedSubId == s.id) "" else s.id },
                                label = { Text(s.localizedName(strings.isBn)) }
                            )
                        }
                    }
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    val tMarks = totalMarks.toDoubleOrNull()?.coerceAtLeast(1.0) ?: 100.0
                    val oMarks = obtainedMarks.toDoubleOrNull()?.coerceIn(-50.0, tMarks) ?: 0.0
                    val tQ = totalQ.toLongOrNull() ?: 0L
                    val cQ = correct.toLongOrNull() ?: 0L
                    val wQ = wrong.toLongOrNull() ?: 0L
                    onSave(
                        title, selectedExamId, selectedSubId, DateUtils.todayKey(),
                        tMarks, oMarks, tQ, cQ, wQ, mistakeNotes
                    )
                    onDismiss()
                },
                enabled = title.isNotBlank() && obtainedMarks.toDoubleOrNull() != null
            ) { Text(strings.save) }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text(strings.cancel) } }
    )
}
