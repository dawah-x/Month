package com.example.ui.screens

import android.Manifest
import android.content.Intent
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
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
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.OfflinePin
import androidx.compose.material.icons.rounded.Description
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material.icons.rounded.NightlightRound
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.StarBorder
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Slider
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.core.DateUtils
import com.example.core.LocalStudyStrings
import com.example.core.NotificationHelper
import com.example.data.model.DailyReview
import com.example.data.model.StudyMetrics
import com.example.data.model.Subject
import com.example.data.model.UserProfile
import com.example.ui.components.AddSubjectDialog
import com.example.ui.components.GlassCard
import com.example.ui.components.SubjectDotBadge
import com.example.ui.theme.JetBrainsMono
import kotlin.math.roundToInt

@Composable
fun ProfileScreen(
    email: String,
    profile: UserProfile?,
    metrics: StudyMetrics,
    subjects: List<Subject>,
    dailyReviews: List<DailyReview>,
    onUpdateSettings: (Map<String, Any>) -> Unit,
    onAddSubject: (name: String, nameBn: String, colorHex: String, weeklyHours: Long) -> Unit,
    onDeleteSubject: (String) -> Unit,
    onSaveDailyReview: (chapters: String, pending: String, tomorrowGoal: String, mood: Long) -> Unit,
    onBuildCsvExport: () -> String,
    onBuildMarkdownExport: () -> String = { "" }
) {
    val context = LocalContext.current
    val strings = LocalStudyStrings.current
    var showAddSubject by remember { mutableStateOf(false) }

    val todayReview = remember(dailyReviews) {
        dailyReviews.firstOrNull { it.dateKey == DateUtils.todayKey() }
    }
    var chaptersNote by remember(todayReview?.id) { mutableStateOf(todayReview?.completedChapterNote.orEmpty()) }
    var pendingNote by remember(todayReview?.id) { mutableStateOf(todayReview?.pendingSummary.orEmpty()) }
    var tomorrowGoal by remember(todayReview?.id) { mutableStateOf(todayReview?.tomorrowTopGoal.orEmpty()) }
    var moodRating by remember(todayReview?.id) { mutableLongStateOf(todayReview?.moodRating ?: 4L) }

    var targetMinutesSlider by remember(profile?.dailyTargetMinutes) {
        mutableFloatStateOf((profile?.dailyTargetMinutes ?: 360L).toFloat())
    }
    var targetExamInput by remember(profile?.targetExam) {
        mutableStateOf(profile?.targetExam ?: "BUET")
    }

    val notificationPermissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        onUpdateSettings(mapOf("reminderEnabled" to granted))
        if (granted) {
            NotificationHelper.showStudyReminder(
                context,
                strings.appTitle,
                "Daily study reminders enabled!"
            )
        }
    }

    LaunchedEffect(profile?.dailyTargetMinutes) {
        targetMinutesSlider = (profile?.dailyTargetMinutes ?: 360L).toFloat()
    }

    val shareText: (String, String) -> Unit = { subject, body ->
        val sendIntent = Intent().apply {
            action = Intent.ACTION_SEND
            putExtra(Intent.EXTRA_SUBJECT, subject)
            putExtra(Intent.EXTRA_TEXT, body)
            type = "text/plain"
        }
        context.startActivity(Intent.createChooser(sendIntent, subject))
    }

    val accountCard: @Composable () -> Unit = {
        GlassCard {
            Row(
                modifier = Modifier.fillMaxWidth().padding(16.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(
                    modifier = Modifier
                        .size(50.dp)
                        .clip(CircleShape)
                        .background(MaterialTheme.colorScheme.primaryContainer),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        Icons.Rounded.Person,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.size(28.dp)
                    )
                }
                Spacer(Modifier.width(12.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = profile?.displayName ?: "Student",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = email,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Spacer(Modifier.height(4.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            Icons.Rounded.OfflinePin,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.tertiary,
                            modifier = Modifier.size(14.dp)
                        )
                        Spacer(Modifier.width(4.dp))
                        Text(
                            text = strings.cloudSyncedLabel,
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.tertiary
                        )
                    }
                }
            }
        }
    }

    val settingsCard: @Composable () -> Unit = {
        GlassCard {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                Text(strings.settingsTitle, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)

                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(strings.languageLabel, style = MaterialTheme.typography.bodyMedium)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(
                            selected = (profile?.language ?: "en") == "en",
                            onClick = { onUpdateSettings(mapOf("language" to "en")) },
                            label = { Text("English") },
                            modifier = Modifier.testTag("lang_en_chip")
                        )
                        FilterChip(
                            selected = profile?.language == "bn",
                            onClick = { onUpdateSettings(mapOf("language" to "bn")) },
                            label = { Text("বাংলা") },
                            modifier = Modifier.testTag("lang_bn_chip")
                        )
                    }
                }

                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(strings.themeLabel, style = MaterialTheme.typography.bodyMedium)
                    val modes = listOf("system" to strings.themeSystem, "dark" to strings.themeDark, "light" to strings.themeLight)
                    SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                        modes.forEachIndexed { idx, (key, label) ->
                            SegmentedButton(
                                selected = (profile?.themeMode ?: "dark") == key,
                                onClick = { onUpdateSettings(mapOf("themeMode" to key)) },
                                shape = SegmentedButtonDefaults.itemShape(idx, modes.size),
                                modifier = Modifier.testTag("theme_$key")
                            ) { Text(label) }
                        }
                    }
                }

                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(strings.dailyTargetSetting, style = MaterialTheme.typography.bodyMedium)
                        Text(
                            text = DateUtils.formatCompactDuration(targetMinutesSlider.roundToInt(), strings.isBn),
                            style = MaterialTheme.typography.titleSmall.copy(fontFamily = JetBrainsMono),
                            color = MaterialTheme.colorScheme.primary
                        )
                    }
                    Slider(
                        value = targetMinutesSlider,
                        onValueChange = { targetMinutesSlider = it },
                        valueRange = 60f..720f,
                        steps = 21,
                        onValueChangeFinished = {
                            val rounded = ((targetMinutesSlider / 30f).roundToInt() * 30).coerceIn(30, 960)
                            onUpdateSettings(mapOf("dailyTargetMinutes" to rounded.toLong()))
                        }
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    OutlinedTextField(
                        value = targetExamInput,
                        onValueChange = { targetExamInput = it.take(80) },
                        label = { Text(strings.targetExamField) },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    Button(
                        onClick = {
                            if (targetExamInput.isNotBlank()) {
                                onUpdateSettings(mapOf("targetExam" to targetExamInput.trim()))
                            }
                        },
                        shape = RoundedCornerShape(12.dp)
                    ) { Text(strings.save) }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Rounded.NotificationsActive, contentDescription = null, tint = MaterialTheme.colorScheme.secondary)
                        Spacer(Modifier.width(8.dp))
                        Text(strings.notificationsLabel, style = MaterialTheme.typography.bodyMedium)
                    }
                    Switch(
                        checked = profile?.reminderEnabled == true,
                        onCheckedChange = { enable ->
                            if (enable && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                                !NotificationHelper.hasNotificationPermission(context)
                            ) {
                                notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                            } else {
                                onUpdateSettings(mapOf("reminderEnabled" to enable))
                            }
                        },
                        modifier = Modifier.testTag("notifications_switch")
                    )
                }

                // Export CSV & Markdown Reports
                OutlinedButton(
                    onClick = { shareText("Admission Study Tracker Report (CSV)", onBuildCsvExport()) },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth().testTag("export_csv_button")
                ) {
                    Icon(Icons.Rounded.Download, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text(strings.exportReportLabel)
                }
                OutlinedButton(
                    onClick = { shareText("Admission Study Summary (Markdown)", onBuildMarkdownExport()) },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth().testTag("export_markdown_button")
                ) {
                    Icon(Icons.Rounded.Description, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text(strings.exportMarkdownLabel)
                }
            }
        }
    }

    val dailyReviewCard: @Composable () -> Unit = {
        GlassCard {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Rounded.NightlightRound, contentDescription = null, tint = Color(0xFFFBBF24))
                    Spacer(Modifier.width(8.dp))
                    Column {
                        Text(strings.dailyReviewTitle, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                        Text(strings.dailyReviewSubtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }

                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainer,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "${DateUtils.formatCompactDuration(metrics.todayTotalMinutes.toInt(), strings.isBn)} / ${DateUtils.formatCompactDuration(metrics.dailyTargetMinutes, strings.isBn)}",
                            style = MaterialTheme.typography.titleSmall.copy(fontFamily = JetBrainsMono),
                            fontWeight = FontWeight.Bold
                        )
                        val met = metrics.todayTotalMinutes >= metrics.dailyTargetMinutes
                        Text(
                            text = if (met) strings.goalMetBadge else strings.goalProgressBadge,
                            style = MaterialTheme.typography.labelMedium,
                            color = if (met) MaterialTheme.colorScheme.tertiary else Color(0xFFF59E0B)
                        )
                    }
                }

                OutlinedTextField(
                    value = chaptersNote,
                    onValueChange = { chaptersNote = it.take(600) },
                    label = { Text(strings.completedChaptersLabel) },
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = pendingNote,
                    onValueChange = { pendingNote = it.take(600) },
                    label = { Text(strings.pendingSummaryLabel) },
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = tomorrowGoal,
                    onValueChange = { tomorrowGoal = it.take(300) },
                    label = { Text(strings.tomorrowGoalLabel) },
                    modifier = Modifier.fillMaxWidth()
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Focus Mood", style = MaterialTheme.typography.bodyMedium)
                    Row {
                        (1L..5L).forEach { star ->
                            IconButton(onClick = { moodRating = star }) {
                                Icon(
                                    imageVector = if (star <= moodRating) Icons.Rounded.Star else Icons.Rounded.StarBorder,
                                    contentDescription = "Rating $star",
                                    tint = if (star <= moodRating) Color(0xFFFBBF24) else MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }
                }

                Button(
                    onClick = { onSaveDailyReview(chaptersNote, pendingNote, tomorrowGoal, moodRating) },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth().testTag("save_daily_review_button")
                ) {
                    Text(strings.saveReview)
                }
            }
        }
    }

    val subjectsHeader: @Composable () -> Unit = {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(strings.manageSubjectsLabel, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            OutlinedButton(
                onClick = { showAddSubject = true },
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.testTag("add_subject_button")
            ) {
                Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(4.dp))
                Text(strings.addSubject)
            }
        }
    }

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val isDesktop = maxWidth >= 720.dp

        if (isDesktop) {
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = 24.dp, vertical = 18.dp),
                horizontalArrangement = Arrangement.spacedBy(18.dp)
            ) {
                // Left column: Account + Settings + Subjects
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight()
                        .verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    accountCard()
                    settingsCard()
                    subjectsHeader()
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        subjects.forEach { sub ->
                            SubjectManagerRow(sub = sub, isBn = strings.isBn, onDelete = { onDeleteSubject(sub.id) })
                        }
                    }
                    Spacer(Modifier.height(12.dp))
                }

                // Right column: Daily Accountability Review + History
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight()
                        .verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    dailyReviewCard()
                    if (dailyReviews.isNotEmpty()) {
                        Text(strings.reviewHistoryTitle, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            dailyReviews.sortedByDescending { it.dateKey }.take(8).forEach { rev ->
                                ReviewHistoryCard(rev = rev, isBn = strings.isBn)
                            }
                        }
                    }
                    Spacer(Modifier.height(12.dp))
                }
            }
        } else {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                item { accountCard() }
                item { settingsCard() }
                item { dailyReviewCard() }
                if (dailyReviews.isNotEmpty()) {
                    item {
                        Text(strings.reviewHistoryTitle, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                    }
                    items(dailyReviews.sortedByDescending { it.dateKey }.take(5), key = { it.id }) { rev ->
                        ReviewHistoryCard(rev = rev, isBn = strings.isBn)
                    }
                }
                item { subjectsHeader() }
                items(subjects, key = { it.id }) { sub ->
                    SubjectManagerRow(sub = sub, isBn = strings.isBn, onDelete = { onDeleteSubject(sub.id) })
                }
                item { Spacer(Modifier.height(16.dp)) }
            }
        }
    }

    if (showAddSubject) {
        AddSubjectDialog(
            onDismiss = { showAddSubject = false },
            onSave = onAddSubject
        )
    }
}

@Composable
private fun SubjectManagerRow(sub: Subject, isBn: Boolean, onDelete: () -> Unit) {
    val strings = LocalStudyStrings.current
    GlassCard {
        Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                SubjectDotBadge(sub, isBn)
                Text(
                    text = "${sub.targetHoursWeekly}h/wk",
                    style = MaterialTheme.typography.labelMedium.copy(fontFamily = JetBrainsMono),
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            IconButton(onClick = onDelete) {
                Icon(Icons.Rounded.DeleteOutline, contentDescription = strings.delete, modifier = Modifier.size(18.dp))
            }
        }
    }
}

@Composable
private fun ReviewHistoryCard(rev: DailyReview, isBn: Boolean) {
    GlassCard {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(DateUtils.displayDate(rev.dateKey), style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
                Text(
                    text = "${DateUtils.formatCompactDuration(rev.actualMinutes.toInt(), isBn)} · ${rev.moodRating}/5",
                    style = MaterialTheme.typography.labelMedium.copy(fontFamily = JetBrainsMono),
                    color = if (rev.goalMet) MaterialTheme.colorScheme.tertiary else MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            if (rev.tomorrowTopGoal.isNotBlank()) {
                Text(
                    text = "Next: ${rev.tomorrowTopGoal}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}
