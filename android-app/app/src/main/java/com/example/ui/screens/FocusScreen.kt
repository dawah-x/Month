package com.example.ui.screens

import androidx.activity.compose.BackHandler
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
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.EditNote
import androidx.compose.material.icons.rounded.Fullscreen
import androidx.compose.material.icons.rounded.FullscreenExit
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Restore
import androidx.compose.material.icons.rounded.Timer
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.core.DateUtils
import com.example.core.LocalStudyStrings
import com.example.data.model.CombinedStudyLog
import com.example.data.model.Subject
import com.example.data.model.SyllabusTopic
import com.example.data.model.TimerMode
import com.example.ui.components.AddManualEntryDialog
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.GlassCard
import com.example.ui.components.ProgressRing
import com.example.ui.components.SubjectDotBadge
import com.example.ui.theme.JetBrainsMono
import com.example.ui.viewmodel.ActiveTimerUi

@Composable
fun FocusScreen(
    timerUi: ActiveTimerUi,
    subjects: List<Subject>,
    topics: List<SyllabusTopic>,
    logs: List<CombinedStudyLog>,
    onSelectMode: (TimerMode) -> Unit,
    onSetCountdownMinutes: (Int) -> Unit,
    onSetPomodoroConfig: (Int, Int) -> Unit,
    onSelectSubject: (String, String) -> Unit,
    onStartOrResume: () -> Unit,
    onPause: () -> Unit,
    onSave: (incomplete: Boolean) -> Unit,
    onDiscard: () -> Unit,
    onDismissRecovery: () -> Unit,
    onAddManualEntry: (subjectId: String, minutes: Long, dateKey: String, source: String, note: String) -> Unit,
    onDeleteLog: (CombinedStudyLog) -> Unit
) {
    val strings = LocalStudyStrings.current
    val subjectMap = remember(subjects) { subjects.associateBy { it.id } }
    val activeSubjectTopics = remember(topics, timerUi.subjectId) {
        topics.filter { it.subjectId == timerUi.subjectId }
    }
    var showManualDialog by remember { mutableStateOf(false) }
    var isZenMode by remember { mutableStateOf(false) }

    BackHandler(enabled = isZenMode) { isZenMode = false }

    if (isZenMode) {
        ZenFocusOverlay(
            timerUi = timerUi,
            subjectLabel = subjectMap[timerUi.subjectId]?.localizedName(strings.isBn) ?: strings.selectSubject,
            topicLabel = activeSubjectTopics.firstOrNull { it.id == timerUi.topicId }?.title.orEmpty(),
            onStartOrResume = onStartOrResume,
            onPause = onPause,
            onSave = onSave,
            onExitZen = { isZenMode = false }
        )
    } else {
        BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
            val isDesktop = maxWidth >= 720.dp

            if (isDesktop) {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(horizontal = 24.dp, vertical = 18.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    FocusHeader(
                        hasSubjects = subjects.isNotEmpty(),
                        onOpenZen = { isZenMode = true },
                        onOpenManual = { showManualDialog = true }
                    )

                    if (timerUi.hasRecoverableSession) {
                        RecoveryBanner(onDismiss = onDismissRecovery)
                    }

                    Row(
                        modifier = Modifier.fillMaxSize(),
                        horizontalArrangement = Arrangement.spacedBy(18.dp)
                    ) {
                        // Left pane: Focus Dial + Controls + Subject/Topic Picker
                        Column(
                            modifier = Modifier
                                .weight(1.05f)
                                .fillMaxHeight()
                                .verticalScroll(rememberScrollState()),
                            verticalArrangement = Arrangement.spacedBy(14.dp)
                        ) {
                            TimerModeSelector(timerUi = timerUi, onSelectMode = onSelectMode)

                            FocusDialCard(
                                timerUi = timerUi,
                                subjectLabel = subjectMap[timerUi.subjectId]?.localizedName(strings.isBn) ?: strings.selectSubject,
                                dialSize = 264.dp,
                                showShortcutHint = true,
                                onSetCountdownMinutes = onSetCountdownMinutes,
                                onSetPomodoroConfig = onSetPomodoroConfig,
                                onStartOrResume = onStartOrResume,
                                onPause = onPause,
                                onSave = onSave,
                                onDiscard = onDiscard
                            )

                            SubjectTopicPickerCard(
                                subjects = subjects,
                                activeSubjectTopics = activeSubjectTopics,
                                selectedSubjectId = timerUi.subjectId,
                                selectedTopicId = timerUi.topicId,
                                onSelectSubject = onSelectSubject
                            )
                            Spacer(Modifier.height(12.dp))
                        }

                        // Right pane: Session History (Timer vs Manual)
                        Column(
                            modifier = Modifier
                                .weight(0.95f)
                                .fillMaxHeight(),
                            verticalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(Icons.Rounded.History, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                                    Spacer(Modifier.width(8.dp))
                                    Text(strings.recentLogsTitle, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                                }
                                Text(
                                    text = "${logs.size}",
                                    style = MaterialTheme.typography.labelMedium.copy(fontFamily = JetBrainsMono),
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }

                            if (logs.isEmpty()) {
                                EmptyStateCard(icon = Icons.Rounded.Timer, message = strings.noLogsYet)
                            } else {
                                LazyColumn(
                                    modifier = Modifier.fillMaxSize(),
                                    verticalArrangement = Arrangement.spacedBy(10.dp),
                                    contentPadding = PaddingValues(bottom = 16.dp)
                                ) {
                                    items(logs.take(40), key = { "${if (it.isManual) "m" else "t"}_${it.id}" }) { log ->
                                        StudyLogRow(
                                            log = log,
                                            subject = subjectMap[log.subjectId],
                                            isBn = strings.isBn,
                                            onDelete = { onDeleteLog(log) }
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            } else {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    item {
                        FocusHeader(
                            hasSubjects = subjects.isNotEmpty(),
                            onOpenZen = { isZenMode = true },
                            onOpenManual = { showManualDialog = true }
                        )
                    }

                    if (timerUi.hasRecoverableSession) {
                        item { RecoveryBanner(onDismiss = onDismissRecovery) }
                    }

                    item { TimerModeSelector(timerUi = timerUi, onSelectMode = onSelectMode) }

                    item {
                        FocusDialCard(
                            timerUi = timerUi,
                            subjectLabel = subjectMap[timerUi.subjectId]?.localizedName(strings.isBn) ?: strings.selectSubject,
                            dialSize = 228.dp,
                            showShortcutHint = false,
                            onSetCountdownMinutes = onSetCountdownMinutes,
                            onSetPomodoroConfig = onSetPomodoroConfig,
                            onStartOrResume = onStartOrResume,
                            onPause = onPause,
                            onSave = onSave,
                            onDiscard = onDiscard
                        )
                    }

                    item {
                        SubjectTopicPickerCard(
                            subjects = subjects,
                            activeSubjectTopics = activeSubjectTopics,
                            selectedSubjectId = timerUi.subjectId,
                            selectedTopicId = timerUi.topicId,
                            onSelectSubject = onSelectSubject
                        )
                    }

                    item {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Rounded.History, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                            Spacer(Modifier.width(8.dp))
                            Text(strings.recentLogsTitle, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                        }
                    }

                    if (logs.isEmpty()) {
                        item { EmptyStateCard(icon = Icons.Rounded.Timer, message = strings.noLogsYet) }
                    } else {
                        items(logs.take(25), key = { "${if (it.isManual) "m" else "t"}_${it.id}" }) { log ->
                            StudyLogRow(
                                log = log,
                                subject = subjectMap[log.subjectId],
                                isBn = strings.isBn,
                                onDelete = { onDeleteLog(log) }
                            )
                        }
                    }
                    item { Spacer(Modifier.height(16.dp)) }
                }
            }
        }
    }

    if (showManualDialog) {
        AddManualEntryDialog(
            subjects = subjects,
            defaultSubjectId = timerUi.subjectId,
            onDismiss = { showManualDialog = false },
            onSave = onAddManualEntry
        )
    }
}

@Composable
private fun FocusHeader(
    hasSubjects: Boolean,
    onOpenZen: () -> Unit,
    onOpenManual: () -> Unit
) {
    val strings = LocalStudyStrings.current
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = strings.navFocus,
            style = MaterialTheme.typography.headlineLarge,
            maxLines = 1,
            modifier = Modifier.weight(1f)
        )
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            FilledTonalIconButton(
                onClick = onOpenZen,
                modifier = Modifier
                    .size(48.dp)
                    .testTag("focus_zen_mode_button")
            ) {
                Icon(Icons.Rounded.Fullscreen, contentDescription = strings.zenModeEnter)
            }
            OutlinedButton(
                onClick = onOpenManual,
                enabled = hasSubjects,
                shape = RoundedCornerShape(14.dp),
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
                modifier = Modifier.testTag("focus_manual_log_button")
            ) {
                Icon(Icons.Rounded.EditNote, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(4.dp))
                Text(strings.logManualCta, maxLines = 1)
            }
        }
    }
}

@Composable
private fun RecoveryBanner(onDismiss: () -> Unit) {
    val strings = LocalStudyStrings.current
    Surface(
        color = MaterialTheme.colorScheme.secondaryContainer,
        shape = RoundedCornerShape(16.dp),
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, MaterialTheme.colorScheme.secondary.copy(alpha = 0.35f), RoundedCornerShape(16.dp))
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(Icons.Rounded.Restore, contentDescription = null, tint = MaterialTheme.colorScheme.secondary)
            Spacer(Modifier.width(10.dp))
            Text(
                text = strings.timerRecoveredBanner,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSecondaryContainer,
                modifier = Modifier.weight(1f)
            )
            IconButton(onClick = onDismiss) {
                Icon(Icons.Rounded.Close, contentDescription = strings.cancel, modifier = Modifier.size(18.dp))
            }
        }
    }
}

@Composable
private fun TimerModeSelector(timerUi: ActiveTimerUi, onSelectMode: (TimerMode) -> Unit) {
    val strings = LocalStudyStrings.current
    val modes = listOf(
        TimerMode.STOPWATCH to strings.modeStopwatch,
        TimerMode.COUNTDOWN to strings.modeCountdown,
        TimerMode.POMODORO to strings.modePomodoro
    )
    SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
        modes.forEachIndexed { idx, (mode, label) ->
            SegmentedButton(
                selected = timerUi.mode == mode,
                onClick = { onSelectMode(mode) },
                enabled = timerUi.sessionId.isBlank(),
                shape = SegmentedButtonDefaults.itemShape(idx, modes.size),
                modifier = Modifier.testTag("timer_mode_${mode.name.lowercase()}")
            ) {
                Text(label, maxLines = 1)
            }
        }
    }
}

@Composable
private fun FocusDialCard(
    timerUi: ActiveTimerUi,
    subjectLabel: String,
    dialSize: Dp,
    showShortcutHint: Boolean,
    onSetCountdownMinutes: (Int) -> Unit,
    onSetPomodoroConfig: (Int, Int) -> Unit,
    onStartOrResume: () -> Unit,
    onPause: () -> Unit,
    onSave: (Boolean) -> Unit,
    onDiscard: () -> Unit
) {
    val strings = LocalStudyStrings.current
    GlassCard(containerColor = MaterialTheme.colorScheme.surface) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            if (timerUi.mode == TimerMode.POMODORO) {
                Surface(
                    color = if (timerUi.pomodoroPhase == "BREAK") {
                        MaterialTheme.colorScheme.tertiaryContainer
                    } else {
                        MaterialTheme.colorScheme.primaryContainer
                    },
                    shape = RoundedCornerShape(99.dp)
                ) {
                    Text(
                        text = (if (timerUi.pomodoroPhase == "BREAK") strings.phaseBreak else strings.phaseFocus) +
                            " · #${timerUi.pomodoroCyclesCompleted + 1}",
                        style = MaterialTheme.typography.labelMedium,
                        color = if (timerUi.pomodoroPhase == "BREAK") {
                            MaterialTheme.colorScheme.onTertiaryContainer
                        } else {
                            MaterialTheme.colorScheme.onPrimaryContainer
                        },
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp)
                    )
                }
            }

            ProgressRing(
                progress = timerUi.progressFraction,
                size = dialSize,
                strokeWidth = 14.dp,
                activeColor = if (timerUi.pomodoroPhase == "BREAK") {
                    MaterialTheme.colorScheme.tertiary
                } else if (timerUi.isRunning) {
                    MaterialTheme.colorScheme.secondary
                } else {
                    MaterialTheme.colorScheme.primary
                },
                trackColor = MaterialTheme.colorScheme.surfaceContainerHighest
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        text = DateUtils.formatDurationHms(timerUi.displaySeconds),
                        style = MaterialTheme.typography.displayLarge.copy(
                            fontFamily = JetBrainsMono,
                            fontSize = if (dialSize > 240.dp) 42.sp else 36.sp
                        ),
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = subjectLabel,
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }

            if (timerUi.sessionId.isBlank() && timerUi.mode == TimerMode.COUNTDOWN) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(30, 45, 60, 90).forEach { mins ->
                        FilterChip(
                            selected = (timerUi.targetSeconds / 60L).toInt() == mins,
                            onClick = { onSetCountdownMinutes(mins) },
                            label = { Text("${mins}m") }
                        )
                    }
                }
            } else if (timerUi.sessionId.isBlank() && timerUi.mode == TimerMode.POMODORO) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(25 to 5, 45 to 10, 50 to 10).forEach { (f, b) ->
                        FilterChip(
                            selected = timerUi.pomodoroFocusMinutes == f && timerUi.pomodoroBreakMinutes == b,
                            onClick = { onSetPomodoroConfig(f, b) },
                            label = { Text("${f}/${b}m") }
                        )
                    }
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                if (timerUi.isRunning) {
                    Button(
                        onClick = onPause,
                        shape = RoundedCornerShape(16.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = MaterialTheme.colorScheme.secondary,
                            contentColor = MaterialTheme.colorScheme.onSecondary
                        ),
                        modifier = Modifier
                            .weight(1f)
                            .height(54.dp)
                            .testTag("timer_pause_button")
                    ) {
                        Icon(Icons.Rounded.Pause, contentDescription = null)
                        Spacer(Modifier.width(8.dp))
                        Text(strings.timerPause, style = MaterialTheme.typography.titleMedium)
                    }
                } else {
                    Button(
                        onClick = onStartOrResume,
                        enabled = timerUi.subjectId.isNotBlank(),
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier
                            .weight(1f)
                            .height(54.dp)
                            .testTag("timer_start_button")
                    ) {
                        Icon(Icons.Rounded.PlayArrow, contentDescription = null)
                        Spacer(Modifier.width(8.dp))
                        Text(
                            if (timerUi.elapsedSeconds > 0L) strings.timerResume else strings.timerStart,
                            style = MaterialTheme.typography.titleMedium
                        )
                    }
                }
            }

            if (showShortcutHint) {
                Text(
                    text = strings.shortcutHintTimer,
                    style = MaterialTheme.typography.labelSmall.copy(fontFamily = JetBrainsMono),
                    color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.72f)
                )
            }

            if (timerUi.elapsedSeconds > 0L || timerUi.sessionId.isNotBlank()) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Button(
                        onClick = { onSave(false) },
                        colors = ButtonDefaults.buttonColors(
                            containerColor = MaterialTheme.colorScheme.tertiary,
                            contentColor = MaterialTheme.colorScheme.onTertiary
                        ),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier
                            .weight(1f)
                            .testTag("timer_save_button")
                    ) {
                        Icon(Icons.Rounded.Check, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(4.dp))
                        Text(strings.timerSave, maxLines = 1)
                    }
                    OutlinedButton(
                        onClick = { onSave(true) },
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.testTag("timer_incomplete_button")
                    ) {
                        Text(strings.timerSaveIncomplete, maxLines = 1)
                    }
                }
                TextButton(
                    onClick = onDiscard,
                    modifier = Modifier.testTag("timer_discard_button")
                ) {
                    Text(strings.timerDiscard, color = MaterialTheme.colorScheme.error)
                }
            }
        }
    }
}

@Composable
private fun SubjectTopicPickerCard(
    subjects: List<Subject>,
    activeSubjectTopics: List<SyllabusTopic>,
    selectedSubjectId: String,
    selectedTopicId: String,
    onSelectSubject: (String, String) -> Unit
) {
    val strings = LocalStudyStrings.current
    GlassCard {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(strings.selectSubject, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
            if (subjects.isEmpty()) {
                Text(
                    strings.noTopicsYet,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            } else {
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    subjects.forEach { s ->
                        FilterChip(
                            selected = selectedSubjectId == s.id,
                            onClick = { onSelectSubject(s.id, "") },
                            label = { Text(s.localizedName(strings.isBn)) }
                        )
                    }
                }
            }
            if (activeSubjectTopics.isNotEmpty()) {
                Text(
                    strings.selectTopicOptional,
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    activeSubjectTopics.forEach { t ->
                        FilterChip(
                            selected = selectedTopicId == t.id,
                            onClick = { onSelectSubject(selectedSubjectId, if (selectedTopicId == t.id) "" else t.id) },
                            label = { Text(t.title, maxLines = 1) }
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun StudyLogRow(
    log: CombinedStudyLog,
    subject: Subject?,
    isBn: Boolean,
    onDelete: () -> Unit
) {
    val strings = LocalStudyStrings.current
    GlassCard {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(38.dp)
                    .clip(CircleShape)
                    .background(
                        if (log.isManual) MaterialTheme.colorScheme.secondaryContainer
                        else MaterialTheme.colorScheme.primaryContainer
                    ),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = if (log.isManual) Icons.Rounded.EditNote else Icons.Rounded.Timer,
                    contentDescription = null,
                    tint = if (log.isManual) MaterialTheme.colorScheme.secondary else MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(18.dp)
                )
            }
            Spacer(Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                    SubjectDotBadge(subject, isBn)
                    Surface(
                        color = if (log.isManual) MaterialTheme.colorScheme.secondary.copy(alpha = 0.14f)
                        else MaterialTheme.colorScheme.primary.copy(alpha = 0.14f),
                        shape = RoundedCornerShape(99.dp)
                    ) {
                        Text(
                            text = if (log.isManual) strings.sourceManualBadge else strings.sourceTimerBadge,
                            style = MaterialTheme.typography.labelSmall,
                            color = if (log.isManual) MaterialTheme.colorScheme.secondary else MaterialTheme.colorScheme.primary,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp)
                        )
                    }
                    if (log.status == "INCOMPLETE") {
                        Text(
                            text = "Incomplete",
                            style = MaterialTheme.typography.labelSmall,
                            color = Color(0xFFF59E0B)
                        )
                    }
                }
                Spacer(Modifier.height(4.dp))
                Text(
                    text = "${DateUtils.displayShortDate(log.dateKey)} · ${log.label}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            Text(
                text = if (log.durationSeconds < 60 && !log.isManual) "${log.durationSeconds}s"
                else DateUtils.formatCompactDuration(log.durationMinutes, isBn),
                style = MaterialTheme.typography.titleSmall.copy(fontFamily = JetBrainsMono),
                fontWeight = FontWeight.Bold
            )
            IconButton(onClick = onDelete) {
                Icon(
                    Icons.Rounded.DeleteOutline,
                    contentDescription = strings.delete,
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(18.dp)
                )
            }
        }
    }
}

@Composable
private fun ZenFocusOverlay(
    timerUi: ActiveTimerUi,
    subjectLabel: String,
    topicLabel: String,
    onStartOrResume: () -> Unit,
    onPause: () -> Unit,
    onSave: (Boolean) -> Unit,
    onExitZen: () -> Unit
) {
    val strings = LocalStudyStrings.current
    val accent = if (timerUi.pomodoroPhase == "BREAK") {
        MaterialTheme.colorScheme.tertiary
    } else if (timerUi.isRunning) {
        MaterialTheme.colorScheme.secondary
    } else {
        MaterialTheme.colorScheme.primary
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.radialGradient(
                    colors = listOf(
                        accent.copy(alpha = 0.22f),
                        Color(0xFF070B14)
                    ),
                    radius = 900f
                )
            )
            .padding(24.dp)
    ) {
        OutlinedButton(
            onClick = onExitZen,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier
                .align(Alignment.TopEnd)
                .testTag("zen_exit_button")
        ) {
            Icon(Icons.Rounded.FullscreenExit, contentDescription = null, modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(6.dp))
            Text(strings.zenModeExit, color = Color.White)
        }

        Column(
            modifier = Modifier.align(Alignment.Center),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(24.dp)
        ) {
            if (timerUi.mode == TimerMode.POMODORO) {
                Surface(
                    color = accent.copy(alpha = 0.2f),
                    shape = RoundedCornerShape(99.dp)
                ) {
                    Text(
                        text = (if (timerUi.pomodoroPhase == "BREAK") strings.phaseBreak else strings.phaseFocus) +
                            " · #${timerUi.pomodoroCyclesCompleted + 1}",
                        style = MaterialTheme.typography.labelLarge,
                        color = Color.White,
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 7.dp)
                    )
                }
            }

            ProgressRing(
                progress = timerUi.progressFraction,
                size = 300.dp,
                strokeWidth = 16.dp,
                activeColor = accent,
                trackColor = Color.White.copy(alpha = 0.1f)
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        text = DateUtils.formatDurationHms(timerUi.displaySeconds),
                        style = MaterialTheme.typography.displayLarge.copy(
                            fontFamily = JetBrainsMono,
                            fontSize = 52.sp
                        ),
                        color = Color.White,
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = subjectLabel,
                        style = MaterialTheme.typography.titleMedium,
                        color = Color.White.copy(alpha = 0.85f)
                    )
                    if (topicLabel.isNotBlank()) {
                        Text(
                            text = topicLabel,
                            style = MaterialTheme.typography.bodySmall,
                            color = Color.White.copy(alpha = 0.6f)
                        )
                    }
                }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                if (timerUi.isRunning) {
                    Button(
                        onClick = onPause,
                        colors = ButtonDefaults.buttonColors(containerColor = accent),
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier
                            .height(54.dp)
                            .width(180.dp)
                            .testTag("zen_pause_button")
                    ) {
                        Icon(Icons.Rounded.Pause, contentDescription = null)
                        Spacer(Modifier.width(8.dp))
                        Text(strings.timerPause, style = MaterialTheme.typography.titleMedium)
                    }
                } else {
                    Button(
                        onClick = onStartOrResume,
                        enabled = timerUi.subjectId.isNotBlank(),
                        colors = ButtonDefaults.buttonColors(containerColor = accent),
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier
                            .height(54.dp)
                            .width(180.dp)
                            .testTag("zen_start_button")
                    ) {
                        Icon(Icons.Rounded.PlayArrow, contentDescription = null)
                        Spacer(Modifier.width(8.dp))
                        Text(
                            if (timerUi.elapsedSeconds > 0L) strings.timerResume else strings.timerStart,
                            style = MaterialTheme.typography.titleMedium
                        )
                    }
                }
                if (timerUi.elapsedSeconds > 0L || timerUi.sessionId.isNotBlank()) {
                    OutlinedButton(
                        onClick = { onSave(false) },
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.height(54.dp)
                    ) {
                        Icon(Icons.Rounded.Check, contentDescription = null, tint = Color.White)
                        Spacer(Modifier.width(6.dp))
                        Text(strings.timerSave, color = Color.White)
                    }
                }
            }

            Text(
                text = strings.shortcutHintTimer,
                style = MaterialTheme.typography.labelMedium.copy(fontFamily = JetBrainsMono),
                color = Color.White.copy(alpha = 0.5f)
            )
        }
    }
}
