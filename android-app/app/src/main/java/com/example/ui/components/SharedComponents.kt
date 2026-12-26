package com.example.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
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
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.example.core.DateUtils
import com.example.core.LocalStudyStrings
import com.example.data.model.DailyStudyPoint
import com.example.data.model.MockTestResult
import com.example.data.model.Subject
import com.example.data.model.TaskPriority
import com.example.ui.theme.JetBrainsMono
import kotlin.math.max

fun parseHexColor(hex: String, fallback: Color = Color(0xFF6366F1)): Color {
    return try {
        val clean = hex.removePrefix("#")
        if (clean.length == 6) Color(("FF$clean").toLong(16)) else fallback
    } catch (_: Exception) {
        fallback
    }
}

@Composable
fun GlassCard(
    modifier: Modifier = Modifier,
    containerColor: Color = MaterialTheme.colorScheme.surface,
    content: @Composable () -> Unit
) {
    Surface(
        color = containerColor,
        shape = RoundedCornerShape(20.dp),
        tonalElevation = 1.dp,
        modifier = modifier
            .fillMaxWidth()
            .border(1.dp, MaterialTheme.colorScheme.outlineVariant, RoundedCornerShape(20.dp))
    ) {
        content()
    }
}

@Composable
fun ProgressRing(
    progress: Float,
    modifier: Modifier = Modifier,
    size: Dp = 88.dp,
    strokeWidth: Dp = 9.dp,
    activeColor: Color = MaterialTheme.colorScheme.secondary,
    trackColor: Color = MaterialTheme.colorScheme.surfaceContainerHighest,
    centerContent: @Composable () -> Unit
) {
    val animated by animateFloatAsState(
        targetValue = progress.coerceIn(0f, 1f),
        animationSpec = spring(dampingRatio = 0.85f, stiffness = 200f),
        label = "ring_progress"
    )
    Box(
        modifier = modifier.size(size),
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.size(size)) {
            val strokePx = strokeWidth.toPx()
            val inset = strokePx / 2f
            val arcSize = Size(this.size.width - strokePx, this.size.height - strokePx)
            drawArc(
                color = trackColor,
                startAngle = 0f,
                sweepAngle = 360f,
                useCenter = false,
                topLeft = Offset(inset, inset),
                size = arcSize,
                style = Stroke(width = strokePx, cap = StrokeCap.Round)
            )
            if (animated > 0f) {
                drawArc(
                    color = activeColor,
                    startAngle = -90f,
                    sweepAngle = animated * 360f,
                    useCenter = false,
                    topLeft = Offset(inset, inset),
                    size = arcSize,
                    style = Stroke(width = strokePx, cap = StrokeCap.Round)
                )
            }
        }
        centerContent()
    }
}

@Composable
fun WeeklyStudyBarChart(
    points: List<DailyStudyPoint>,
    targetMinutes: Int,
    language: String,
    modifier: Modifier = Modifier
) {
    val primaryColor = MaterialTheme.colorScheme.primary
    val manualColor = MaterialTheme.colorScheme.secondary
    val trackColor = MaterialTheme.colorScheme.surfaceContainerHighest
    val targetLineColor = MaterialTheme.colorScheme.tertiary.copy(alpha = 0.55f)
    val maxVal = max(targetMinutes.toDouble(), points.maxOfOrNull { it.totalMinutes } ?: 60.0).coerceAtLeast(60.0)

    Column(modifier = modifier.fillMaxWidth()) {
        Canvas(
            modifier = Modifier
                .fillMaxWidth()
                .height(160.dp)
        ) {
            if (points.isEmpty()) return@Canvas
            val count = points.size
            val slotW = size.width / count
            val barW = (slotW * 0.44f).coerceIn(14f, 46f)
            val usableH = size.height - 16f

            val targetY = usableH * (1f - (targetMinutes.toFloat() / maxVal.toFloat()).coerceIn(0f, 1f)) + 8f
            drawLine(
                color = targetLineColor,
                start = Offset(0f, targetY),
                end = Offset(size.width, targetY),
                strokeWidth = 2.5f
            )

            points.forEachIndexed { idx, p ->
                val left = idx * slotW + (slotW - barW) / 2f
                drawRoundRect(
                    color = trackColor.copy(alpha = 0.45f),
                    topLeft = Offset(left, 8f),
                    size = Size(barW, usableH),
                    cornerRadius = CornerRadius(12f, 12f)
                )
                val timerH = ((p.timerMinutes / maxVal) * usableH).toFloat()
                val manualH = ((p.manualMinutes / maxVal) * usableH).toFloat()
                val bottomY = 8f + usableH
                if (timerH > 1f) {
                    drawRoundRect(
                        color = primaryColor,
                        topLeft = Offset(left, bottomY - timerH),
                        size = Size(barW, timerH),
                        cornerRadius = CornerRadius(12f, 12f)
                    )
                }
                if (manualH > 1f) {
                    drawRoundRect(
                        color = manualColor,
                        topLeft = Offset(left, (bottomY - timerH - manualH).coerceAtLeast(8f)),
                        size = Size(barW, manualH),
                        cornerRadius = CornerRadius(12f, 12f)
                    )
                }
            }
        }
        Spacer(Modifier.height(8.dp))
        Row(modifier = Modifier.fillMaxWidth()) {
            points.forEach { p ->
                Column(
                    modifier = Modifier.weight(1f),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(
                        text = DateUtils.dayLabel(p.dateKey, language),
                        style = MaterialTheme.typography.labelSmall,
                        color = if (p.dateKey == DateUtils.todayKey()) {
                            MaterialTheme.colorScheme.primary
                        } else {
                            MaterialTheme.colorScheme.onSurfaceVariant
                        },
                        fontWeight = if (p.dateKey == DateUtils.todayKey()) FontWeight.Bold else FontWeight.Medium
                    )
                    Text(
                        text = if (p.totalMinutes >= 60) "${"%.1f".format(p.totalMinutes / 60.0)}h" else "${p.totalMinutes.toInt()}m",
                        style = MaterialTheme.typography.labelSmall.copy(fontFamily = JetBrainsMono),
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
    }
}

/** Smooth dual-series Canvas trend chart for Mock Test score % and accuracy %. */
@Composable
fun MockTestTrendChart(
    tests: List<MockTestResult>,
    modifier: Modifier = Modifier
) {
    val scoreColor = MaterialTheme.colorScheme.primary
    val accuracyColor = MaterialTheme.colorScheme.tertiary
    val gridColor = MaterialTheme.colorScheme.outlineVariant

    val chronological = remember(tests) { tests.sortedBy { it.dateKey }.takeLast(10) }

    Column(modifier = modifier.fillMaxWidth()) {
        Canvas(
            modifier = Modifier
                .fillMaxWidth()
                .height(140.dp)
        ) {
            if (chronological.isEmpty()) return@Canvas
            val padH = 16f
            val padV = 14f
            val w = size.width - padH * 2
            val h = size.height - padV * 2

            // Horizontal percentage guides (25%, 50%, 75%, 100%)
            listOf(0.25f, 0.5f, 0.75f, 1f).forEach { frac ->
                val y = padV + h * (1f - frac)
                drawLine(color = gridColor, start = Offset(padH, y), end = Offset(size.width - padH, y), strokeWidth = 1.5f)
            }

            fun pointFor(index: Int, percent: Double): Offset {
                val x = if (chronological.size == 1) padH + w / 2f else padH + (index.toFloat() / (chronological.size - 1)) * w
                val y = padV + h * (1f - (percent / 100.0).toFloat().coerceIn(0f, 1f))
                return Offset(x, y)
            }

            if (chronological.size >= 2) {
                val scorePath = Path()
                val fillPath = Path()
                val accPath = Path()
                chronological.forEachIndexed { idx, t ->
                    val sp = pointFor(idx, t.scorePercent)
                    val ap = pointFor(idx, t.accuracyPercent)
                    if (idx == 0) {
                        scorePath.moveTo(sp.x, sp.y)
                        fillPath.moveTo(sp.x, padV + h)
                        fillPath.lineTo(sp.x, sp.y)
                        accPath.moveTo(ap.x, ap.y)
                    } else {
                        scorePath.lineTo(sp.x, sp.y)
                        fillPath.lineTo(sp.x, sp.y)
                        accPath.lineTo(ap.x, ap.y)
                    }
                }
                val lastX = pointFor(chronological.lastIndex, chronological.last().scorePercent).x
                fillPath.lineTo(lastX, padV + h)
                fillPath.close()

                drawPath(
                    path = fillPath,
                    brush = Brush.verticalGradient(listOf(scoreColor.copy(alpha = 0.24f), Color.Transparent))
                )
                drawPath(
                    path = scorePath,
                    color = scoreColor,
                    style = Stroke(width = 4f, cap = StrokeCap.Round, join = StrokeJoin.Round)
                )
                drawPath(
                    path = accPath,
                    color = accuracyColor,
                    style = Stroke(width = 3.5f, cap = StrokeCap.Round, join = StrokeJoin.Round)
                )
            }

            chronological.forEachIndexed { idx, t ->
                val sp = pointFor(idx, t.scorePercent)
                val ap = pointFor(idx, t.accuracyPercent)
                drawCircle(color = scoreColor, radius = 6f, center = sp)
                drawCircle(color = accuracyColor, radius = 5f, center = ap)
            }
        }
        Spacer(Modifier.height(6.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = chronological.firstOrNull()?.let { DateUtils.displayShortDate(it.dateKey) }.orEmpty(),
                style = MaterialTheme.typography.labelSmall.copy(fontFamily = JetBrainsMono),
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(8.dp).clip(CircleShape).background(scoreColor))
                    Spacer(Modifier.width(4.dp))
                    Text("Score %", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(8.dp).clip(CircleShape).background(accuracyColor))
                    Spacer(Modifier.width(4.dp))
                    Text("Accuracy %", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
            Text(
                text = chronological.lastOrNull()?.let { DateUtils.displayShortDate(it.dateKey) }.orEmpty(),
                style = MaterialTheme.typography.labelSmall.copy(fontFamily = JetBrainsMono),
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}

@Composable
fun SubjectDotBadge(
    subject: Subject?,
    isBn: Boolean,
    modifier: Modifier = Modifier
) {
    val dotColor = parseHexColor(subject?.colorHex ?: "#6366F1")
    Surface(
        color = dotColor.copy(alpha = 0.14f),
        shape = RoundedCornerShape(99.dp),
        modifier = modifier
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(7.dp)
                    .clip(CircleShape)
                    .background(dotColor)
            )
            Spacer(Modifier.width(6.dp))
            Text(
                text = subject?.localizedName(isBn) ?: "General",
                style = MaterialTheme.typography.labelSmall,
                color = dotColor,
                fontWeight = FontWeight.SemiBold,
                maxLines = 1
            )
        }
    }
}

@Composable
fun EmptyStateCard(
    icon: ImageVector,
    message: String,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null
) {
    GlassCard {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Box(
                modifier = Modifier
                    .size(52.dp)
                    .clip(CircleShape)
                    .background(MaterialTheme.colorScheme.primaryContainer),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(26.dp)
                )
            }
            Spacer(Modifier.height(12.dp))
            Text(
                text = message,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center
            )
            if (actionLabel != null && onAction != null) {
                Spacer(Modifier.height(14.dp))
                Button(
                    onClick = onAction,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.testTag("empty_state_action")
                ) {
                    Text(actionLabel)
                }
            }
        }
    }
}

@Composable
fun AddManualEntryDialog(
    subjects: List<Subject>,
    defaultSubjectId: String,
    onDismiss: () -> Unit,
    onSave: (subjectId: String, minutes: Long, dateKey: String, source: String, note: String) -> Unit
) {
    val strings = LocalStudyStrings.current
    var selectedSubjectId by remember { mutableStateOf(defaultSubjectId.ifBlank { subjects.firstOrNull()?.id.orEmpty() }) }
    var minutesText by remember { mutableStateOf("45") }
    var sourceLabel by remember { mutableStateOf("Book Reading") }
    var note by remember { mutableStateOf("") }
    var dateKey by remember { mutableStateOf(DateUtils.todayKey()) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(strings.manualLogTitle) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(strings.selectSubject, style = MaterialTheme.typography.labelMedium)
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    subjects.forEach { s ->
                        FilterChip(
                            selected = selectedSubjectId == s.id,
                            onClick = { selectedSubjectId = s.id },
                            label = { Text(s.localizedName(strings.isBn)) }
                        )
                    }
                }
                OutlinedTextField(
                    value = minutesText,
                    onValueChange = { minutesText = it.filter(Char::isDigit).take(3) },
                    label = { Text("${strings.minutesLabel} (1–960)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = sourceLabel,
                    onValueChange = { sourceLabel = it.take(60) },
                    label = { Text("Source (e.g., Coaching, Textbook)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = dateKey,
                    onValueChange = { dateKey = it.take(10) },
                    label = { Text(strings.dateField) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = note,
                    onValueChange = { note = it.take(300) },
                    label = { Text(strings.notesField) },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    val mins = minutesText.toLongOrNull()?.coerceIn(1L, 960L) ?: 30L
                    if (selectedSubjectId.isNotBlank()) {
                        onSave(selectedSubjectId, mins, dateKey, sourceLabel, note)
                        onDismiss()
                    }
                },
                enabled = selectedSubjectId.isNotBlank() && (minutesText.toLongOrNull() ?: 0L) > 0L,
                modifier = Modifier.testTag("save_manual_entry_button")
            ) { Text(strings.save) }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text(strings.cancel) }
        }
    )
}

@Composable
fun AddTaskDialog(
    subjects: List<Subject>,
    defaultDateKey: String,
    onDismiss: () -> Unit,
    onSave: (subjectId: String, title: String, priority: String, plannedMinutes: Long, scheduledDate: String, deadline: String) -> Unit
) {
    val strings = LocalStudyStrings.current
    var selectedSubjectId by remember { mutableStateOf(subjects.firstOrNull()?.id.orEmpty()) }
    var title by remember { mutableStateOf("") }
    var priority by remember { mutableStateOf(TaskPriority.HIGH) }
    var plannedMinutes by remember { mutableStateOf("60") }
    var scheduledDate by remember { mutableStateOf(defaultDateKey) }
    var deadlineDate by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(strings.addTask) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it.take(160) },
                    label = { Text(strings.titleField) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    subjects.forEach { s ->
                        FilterChip(
                            selected = selectedSubjectId == s.id,
                            onClick = { selectedSubjectId = s.id },
                            label = { Text(s.localizedName(strings.isBn)) }
                        )
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    TaskPriority.entries.forEach { p ->
                        val label = when (p) {
                            TaskPriority.HIGH -> strings.priorityHigh
                            TaskPriority.MEDIUM -> strings.priorityMedium
                            TaskPriority.LOW -> strings.priorityLow
                        }
                        FilterChip(
                            selected = priority == p,
                            onClick = { priority = p },
                            label = { Text(label) }
                        )
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = plannedMinutes,
                        onValueChange = { plannedMinutes = it.filter(Char::isDigit).take(3) },
                        label = { Text(strings.minutesLabel) },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = scheduledDate,
                        onValueChange = { scheduledDate = it.take(10) },
                        label = { Text(strings.dateField) },
                        singleLine = true,
                        modifier = Modifier.weight(1.4f)
                    )
                }
                OutlinedTextField(
                    value = deadlineDate,
                    onValueChange = { deadlineDate = it.take(10) },
                    label = { Text("Deadline (YYYY-MM-DD, optional)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    val mins = plannedMinutes.toLongOrNull()?.coerceIn(5L, 720L) ?: 60L
                    onSave(selectedSubjectId, title, priority.name, mins, scheduledDate, deadlineDate)
                    onDismiss()
                },
                enabled = title.isNotBlank() && selectedSubjectId.isNotBlank(),
                modifier = Modifier.testTag("save_task_button")
            ) { Text(strings.save) }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text(strings.cancel) }
        }
    )
}

@Composable
fun AddSubjectDialog(
    onDismiss: () -> Unit,
    onSave: (name: String, nameBn: String, colorHex: String, weeklyHours: Long) -> Unit
) {
    val strings = LocalStudyStrings.current
    val palette = listOf("#6366F1", "#0EA5E9", "#10B981", "#F59E0B", "#EC4899", "#8B5CF6", "#14B8A6", "#EF4444")
    var name by remember { mutableStateOf("") }
    var nameBn by remember { mutableStateOf("") }
    var weeklyHours by remember { mutableStateOf("10") }
    var colorHex by remember { mutableStateOf(palette.first()) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(strings.addSubject) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it.take(60) },
                    label = { Text("Subject Name (English)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = nameBn,
                    onValueChange = { nameBn = it.take(60) },
                    label = { Text("বাংলা নাম (ঐচ্ছিক)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = weeklyHours,
                    onValueChange = { weeklyHours = it.filter(Char::isDigit).take(3) },
                    label = { Text("Weekly Target Hours") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    palette.forEach { hex ->
                        val col = parseHexColor(hex)
                        Box(
                            modifier = Modifier
                                .size(36.dp)
                                .clip(CircleShape)
                                .background(col)
                                .border(
                                    width = if (colorHex == hex) 3.dp else 0.dp,
                                    color = MaterialTheme.colorScheme.onSurface,
                                    shape = CircleShape
                                )
                                .clickable { colorHex = hex }
                        )
                    }
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    val hrs = weeklyHours.toLongOrNull()?.coerceIn(1L, 100L) ?: 10L
                    onSave(name, nameBn, colorHex, hrs)
                    onDismiss()
                },
                enabled = name.isNotBlank()
            ) { Text(strings.add) }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text(strings.cancel) }
        }
    )
}
