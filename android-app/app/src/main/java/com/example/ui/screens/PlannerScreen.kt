package com.example.ui.screens

import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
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
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import com.example.core.DateUtils
import com.example.core.LocalStudyStrings
import com.example.data.model.StudyTask
import com.example.data.model.Subject
import com.example.data.model.SyllabusTopic
import com.example.data.model.TaskPriority
import com.example.data.model.TaskStatus
import com.example.data.model.TopicStatus
import com.example.ui.components.AddTaskDialog
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.GlassCard
import com.example.ui.components.SubjectDotBadge
import com.example.ui.components.parseHexColor
import com.example.ui.theme.JetBrainsMono

@Composable
fun PlannerScreen(
    subjects: List<Subject>,
    tasks: List<StudyTask>,
    topics: List<SyllabusTopic>,
    language: String,
    onAddTask: (subjectId: String, title: String, priority: String, plannedMinutes: Long, scheduledDate: String, deadline: String) -> Unit,
    onUpdateTaskStatus: (taskId: String, status: String) -> Unit,
    onMoveMissedToTomorrow: () -> Unit,
    onDeleteTask: (String) -> Unit,
    onAddTopic: (subjectId: String, chapter: String, title: String, notes: String) -> Unit,
    onUpdateTopicStatus: (SyllabusTopic, String, Boolean) -> Unit,
    onDeleteTopic: (String) -> Unit,
    onLoadStarterData: () -> Unit
) {
    val strings = LocalStudyStrings.current
    var selectedTab by remember { mutableIntStateOf(0) } // 0 Daily, 1 Weekly, 2 Syllabus (compact)
    var desktopPlannerMode by remember { mutableIntStateOf(0) } // 0 Daily, 1 Weekly
    var selectedDate by remember { mutableStateOf(DateUtils.todayKey()) }
    var selectedSyllabusSubjectId by remember { mutableStateOf("") }
    var searchQuery by remember { mutableStateOf("") }
    var priorityFilter by remember { mutableStateOf<TaskPriority?>(null) }
    var showAddTask by remember { mutableStateOf(false) }
    var showAddTopic by remember { mutableStateOf(false) }

    val subjectMap = remember(subjects) { subjects.associateBy { it.id } }
    val weekKeys = remember { DateUtils.upcomingWeekKeys() }
    val missedCount = remember(tasks) { tasks.count { it.status == "MISSED" } }

    val filteredTasks = remember(tasks, searchQuery, priorityFilter) {
        val q = searchQuery.trim().lowercase()
        tasks.filter { t ->
            val matchesPriority = priorityFilter == null || t.parsedPriority == priorityFilter
            val matchesQuery = q.isEmpty() ||
                t.title.lowercase().contains(q) ||
                (subjectMap[t.subjectId]?.name?.lowercase()?.contains(q) == true) ||
                (subjectMap[t.subjectId]?.nameBn?.contains(q) == true)
            matchesPriority && matchesQuery
        }
    }

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val isDesktop = maxWidth >= 720.dp

        if (subjects.isEmpty()) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = if (isDesktop) 24.dp else 16.dp, vertical = 16.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Text(strings.navPlanner, style = MaterialTheme.typography.headlineLarge)
                EmptyStateCard(
                    icon = Icons.Rounded.MenuBook,
                    message = strings.loadStarterBody,
                    actionLabel = strings.loadStarterCta,
                    onAction = onLoadStarterData
                )
            }
        } else if (isDesktop) {
            // Side-by-side Split View: Tasks Planner (left) + Syllabus Tracker (right)
            Row(modifier = Modifier.fillMaxSize()) {
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight()
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 20.dp, vertical = 14.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(strings.navPlanner, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
                            Button(
                                onClick = { showAddTask = true },
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier.testTag("planner_add_button")
                            ) {
                                Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(4.dp))
                                Text(strings.addTask)
                            }
                        }
                        SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                            val tabs = listOf(strings.plannerTabDaily, strings.plannerTabWeekly)
                            tabs.forEachIndexed { idx, label ->
                                SegmentedButton(
                                    selected = desktopPlannerMode == idx,
                                    onClick = { desktopPlannerMode = idx },
                                    shape = SegmentedButtonDefaults.itemShape(idx, tabs.size)
                                ) { Text(label, maxLines = 1) }
                            }
                        }
                        TaskSearchAndFilterBar(
                            query = searchQuery,
                            onQueryChange = { searchQuery = it },
                            priorityFilter = priorityFilter,
                            onPriorityChange = { priorityFilter = it }
                        )
                    }

                    if (desktopPlannerMode == 0) {
                        DailyPlannerContent(
                            selectedDate = selectedDate,
                            onSelectDate = { selectedDate = it },
                            weekKeys = weekKeys,
                            language = language,
                            tasks = filteredTasks.filter { it.scheduledDate == selectedDate },
                            subjectMap = subjectMap,
                            missedCount = missedCount,
                            onMoveMissedToTomorrow = onMoveMissedToTomorrow,
                            onUpdateTaskStatus = onUpdateTaskStatus,
                            onDeleteTask = onDeleteTask
                        )
                    } else {
                        WeeklyPlannerContent(
                            weekKeys = weekKeys,
                            language = language,
                            tasks = filteredTasks,
                            subjectMap = subjectMap,
                            onUpdateTaskStatus = onUpdateTaskStatus,
                            onDeleteTask = onDeleteTask
                        )
                    }
                }

                VerticalDivider(color = MaterialTheme.colorScheme.outlineVariant)

                Column(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight()
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 20.dp, vertical = 14.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(strings.plannerTabSyllabus, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
                        OutlinedButton(
                            onClick = { showAddTopic = true },
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.testTag("planner_add_topic_button")
                        ) {
                            Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(4.dp))
                            Text(strings.addTopic)
                        }
                    }
                    SyllabusTrackerContent(
                        subjects = subjects,
                        topics = topics,
                        selectedSubjectId = selectedSyllabusSubjectId,
                        onSelectSubject = { selectedSyllabusSubjectId = it },
                        onUpdateTopicStatus = onUpdateTopicStatus,
                        onDeleteTopic = onDeleteTopic,
                        onAddTopic = { showAddTopic = true }
                    )
                }
            }
        } else {
            // Compact tabbed view
            Column(modifier = Modifier.fillMaxSize()) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 12.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(strings.navPlanner, style = MaterialTheme.typography.headlineLarge)
                        Button(
                            onClick = { if (selectedTab == 2) showAddTopic = true else showAddTask = true },
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.testTag("planner_add_button")
                        ) {
                            Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(4.dp))
                            Text(if (selectedTab == 2) strings.addTopic else strings.addTask)
                        }
                    }

                    SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                        val tabs = listOf(strings.plannerTabDaily, strings.plannerTabWeekly, strings.plannerTabSyllabus)
                        tabs.forEachIndexed { idx, label ->
                            SegmentedButton(
                                selected = selectedTab == idx,
                                onClick = { selectedTab = idx },
                                shape = SegmentedButtonDefaults.itemShape(index = idx, count = tabs.size),
                                modifier = Modifier.testTag("planner_tab_$idx")
                            ) {
                                Text(label, maxLines = 1)
                            }
                        }
                    }

                    if (selectedTab != 2) {
                        TaskSearchAndFilterBar(
                            query = searchQuery,
                            onQueryChange = { searchQuery = it },
                            priorityFilter = priorityFilter,
                            onPriorityChange = { priorityFilter = it }
                        )
                    }
                }

                when (selectedTab) {
                    0 -> DailyPlannerContent(
                        selectedDate = selectedDate,
                        onSelectDate = { selectedDate = it },
                        weekKeys = weekKeys,
                        language = language,
                        tasks = filteredTasks.filter { it.scheduledDate == selectedDate },
                        subjectMap = subjectMap,
                        missedCount = missedCount,
                        onMoveMissedToTomorrow = onMoveMissedToTomorrow,
                        onUpdateTaskStatus = onUpdateTaskStatus,
                        onDeleteTask = onDeleteTask
                    )
                    1 -> WeeklyPlannerContent(
                        weekKeys = weekKeys,
                        language = language,
                        tasks = filteredTasks,
                        subjectMap = subjectMap,
                        onUpdateTaskStatus = onUpdateTaskStatus,
                        onDeleteTask = onDeleteTask
                    )
                    else -> SyllabusTrackerContent(
                        subjects = subjects,
                        topics = topics,
                        selectedSubjectId = selectedSyllabusSubjectId,
                        onSelectSubject = { selectedSyllabusSubjectId = it },
                        onUpdateTopicStatus = onUpdateTopicStatus,
                        onDeleteTopic = onDeleteTopic,
                        onAddTopic = { showAddTopic = true }
                    )
                }
            }
        }
    }

    if (showAddTask) {
        AddTaskDialog(
            subjects = subjects,
            defaultDateKey = selectedDate,
            onDismiss = { showAddTask = false },
            onSave = onAddTask
        )
    }

    if (showAddTopic) {
        AddTopicDialog(
            subjects = subjects,
            defaultSubjectId = selectedSyllabusSubjectId.ifBlank { subjects.firstOrNull()?.id.orEmpty() },
            onDismiss = { showAddTopic = false },
            onSave = onAddTopic
        )
    }
}

@Composable
private fun TaskSearchAndFilterBar(
    query: String,
    onQueryChange: (String) -> Unit,
    priorityFilter: TaskPriority?,
    onPriorityChange: (TaskPriority?) -> Unit
) {
    val strings = LocalStudyStrings.current
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        OutlinedTextField(
            value = query,
            onValueChange = onQueryChange,
            placeholder = { Text(strings.searchTasksPlaceholder) },
            leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null, modifier = Modifier.size(18.dp)) },
            trailingIcon = {
                if (query.isNotEmpty()) {
                    IconButton(onClick = { onQueryChange("") }) {
                        Icon(Icons.Rounded.Close, contentDescription = strings.cancel, modifier = Modifier.size(18.dp))
                    }
                }
            },
            singleLine = true,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier
                .fillMaxWidth()
                .testTag("planner_search_field")
        )
        Row(
            modifier = Modifier.horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            FilterChip(
                selected = priorityFilter == null,
                onClick = { onPriorityChange(null) },
                label = { Text(strings.filterAll) }
            )
            TaskPriority.entries.forEach { p ->
                val label = when (p) {
                    TaskPriority.HIGH -> strings.priorityHigh
                    TaskPriority.MEDIUM -> strings.priorityMedium
                    TaskPriority.LOW -> strings.priorityLow
                }
                FilterChip(
                    selected = priorityFilter == p,
                    onClick = { onPriorityChange(if (priorityFilter == p) null else p) },
                    label = { Text(label) }
                )
            }
        }
    }
}

@Composable
private fun DailyPlannerContent(
    selectedDate: String,
    onSelectDate: (String) -> Unit,
    weekKeys: List<String>,
    language: String,
    tasks: List<StudyTask>,
    subjectMap: Map<String, Subject>,
    missedCount: Int,
    onMoveMissedToTomorrow: () -> Unit,
    onUpdateTaskStatus: (String, String) -> Unit,
    onDeleteTask: (String) -> Unit
) {
    val strings = LocalStudyStrings.current
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                weekKeys.forEach { key ->
                    val selected = key == selectedDate
                    Surface(
                        color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surface,
                        shape = RoundedCornerShape(16.dp),
                        tonalElevation = if (selected) 2.dp else 1.dp,
                        modifier = Modifier
                            .width(56.dp)
                            .clickable { onSelectDate(key) }
                    ) {
                        Column(
                            modifier = Modifier.padding(vertical = 10.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Text(
                                text = DateUtils.dayLabel(key, language),
                                style = MaterialTheme.typography.labelSmall,
                                color = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Spacer(Modifier.height(4.dp))
                            Text(
                                text = DateUtils.dayNumber(key),
                                style = MaterialTheme.typography.titleMedium.copy(fontFamily = JetBrainsMono),
                                color = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }
            }
        }

        if (missedCount > 0) {
            item {
                OutlinedButton(
                    onClick = onMoveMissedToTomorrow,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("move_missed_button")
                ) {
                    Icon(Icons.Rounded.Schedule, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text("${strings.moveMissedTomorrow} ($missedCount)")
                }
            }
        }

        if (tasks.isEmpty()) {
            item { EmptyStateCard(icon = Icons.Rounded.Schedule, message = strings.noTasksToday) }
        } else {
            items(tasks, key = { it.id }) { task ->
                TaskCard(
                    task = task,
                    subject = subjectMap[task.subjectId],
                    onStatusChange = { onUpdateTaskStatus(task.id, it) },
                    onDelete = { onDeleteTask(task.id) }
                )
            }
        }
        item { Spacer(Modifier.height(16.dp)) }
    }
}

@Composable
private fun WeeklyPlannerContent(
    weekKeys: List<String>,
    language: String,
    tasks: List<StudyTask>,
    subjectMap: Map<String, Subject>,
    onUpdateTaskStatus: (String, String) -> Unit,
    onDeleteTask: (String) -> Unit
) {
    val strings = LocalStudyStrings.current
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        weekKeys.forEach { dateKey ->
            val dayTasks = tasks.filter { it.scheduledDate == dateKey }
            val totalMins = dayTasks.sumOf { it.plannedMinutes }
            item(key = "hdr_$dateKey") {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 6.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "${DateUtils.dayLabel(dateKey, language)} · ${DateUtils.displayShortDate(dateKey)}",
                        style = MaterialTheme.typography.titleMedium,
                        color = if (dateKey == DateUtils.todayKey()) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface
                    )
                    Text(
                        text = "${dayTasks.size} · ${totalMins} ${strings.minutesLabel}",
                        style = MaterialTheme.typography.labelMedium.copy(fontFamily = JetBrainsMono),
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
            if (dayTasks.isNotEmpty()) {
                items(dayTasks, key = { "wk_${it.id}" }) { task ->
                    TaskCard(
                        task = task,
                        subject = subjectMap[task.subjectId],
                        onStatusChange = { onUpdateTaskStatus(task.id, it) },
                        onDelete = { onDeleteTask(task.id) }
                    )
                }
            }
        }
        item { Spacer(Modifier.height(16.dp)) }
    }
}

@Composable
private fun TaskCard(
    task: StudyTask,
    subject: Subject?,
    onStatusChange: (String) -> Unit,
    onDelete: () -> Unit
) {
    val strings = LocalStudyStrings.current
    val status = task.parsedStatus
    val priorityColor = when (task.parsedPriority) {
        TaskPriority.HIGH -> Color(0xFFEF4444)
        TaskPriority.MEDIUM -> Color(0xFFF59E0B)
        TaskPriority.LOW -> Color(0xFF10B981)
    }

    GlassCard {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.Top) {
                IconButton(
                    onClick = {
                        val next = if (status == TaskStatus.COMPLETED) TaskStatus.PENDING.name else TaskStatus.COMPLETED.name
                        onStatusChange(next)
                    }
                ) {
                    Icon(
                        imageVector = if (status == TaskStatus.COMPLETED) Icons.Rounded.CheckCircle else Icons.Rounded.RadioButtonUnchecked,
                        contentDescription = strings.statusCompleted,
                        tint = if (status == TaskStatus.COMPLETED) MaterialTheme.colorScheme.tertiary else MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Column(modifier = Modifier.weight(1f).padding(top = 6.dp)) {
                    Text(
                        text = task.title,
                        style = MaterialTheme.typography.titleMedium,
                        textDecoration = if (status == TaskStatus.COMPLETED) TextDecoration.LineThrough else null,
                        color = if (status == TaskStatus.COMPLETED) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.onSurface
                    )
                    Spacer(Modifier.height(6.dp))
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        SubjectDotBadge(subject, strings.isBn)
                        Surface(
                            color = priorityColor.copy(alpha = 0.14f),
                            shape = RoundedCornerShape(99.dp)
                        ) {
                            Text(
                                text = when (task.parsedPriority) {
                                    TaskPriority.HIGH -> strings.priorityHigh
                                    TaskPriority.MEDIUM -> strings.priorityMedium
                                    TaskPriority.LOW -> strings.priorityLow
                                },
                                color = priorityColor,
                                style = MaterialTheme.typography.labelSmall,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                            )
                        }
                        Text(
                            text = "${task.plannedMinutes}m",
                            style = MaterialTheme.typography.labelSmall.copy(fontFamily = JetBrainsMono),
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
                IconButton(onClick = onDelete) {
                    Icon(
                        Icons.Rounded.DeleteOutline,
                        contentDescription = strings.delete,
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(20.dp)
                    )
                }
            }
            Row(
                modifier = Modifier.padding(start = 12.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                TaskStatus.entries.forEach { st ->
                    val label = when (st) {
                        TaskStatus.PENDING -> strings.statusPending
                        TaskStatus.COMPLETED -> strings.statusCompleted
                        TaskStatus.MISSED -> strings.statusMissed
                    }
                    FilterChip(
                        selected = status == st,
                        onClick = { onStatusChange(st.name) },
                        label = { Text(label, style = MaterialTheme.typography.labelSmall) }
                    )
                }
            }
        }
    }
}

@Composable
private fun SyllabusTrackerContent(
    subjects: List<Subject>,
    topics: List<SyllabusTopic>,
    selectedSubjectId: String,
    onSelectSubject: (String) -> Unit,
    onUpdateTopicStatus: (SyllabusTopic, String, Boolean) -> Unit,
    onDeleteTopic: (String) -> Unit,
    onAddTopic: () -> Unit
) {
    val strings = LocalStudyStrings.current
    val activeSubjectId = selectedSubjectId.ifBlank { subjects.firstOrNull()?.id.orEmpty() }
    val activeSubject = subjects.firstOrNull { it.id == activeSubjectId }
    val subjectTopics = remember(topics, activeSubjectId) {
        topics.filter { it.subjectId == activeSubjectId }
    }
    val chapters = remember(subjectTopics) { subjectTopics.groupBy { it.chapterName } }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                subjects.forEach { s ->
                    FilterChip(
                        selected = activeSubjectId == s.id,
                        onClick = { onSelectSubject(s.id) },
                        label = { Text(s.localizedName(strings.isBn)) }
                    )
                }
            }
        }

        if (activeSubject != null) {
            val doneCount = subjectTopics.count { it.status == "COMPLETED" }
            val frac = if (subjectTopics.isNotEmpty()) doneCount.toFloat() / subjectTopics.size else 0f
            val col = parseHexColor(activeSubject.colorHex)
            item {
                GlassCard {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = activeSubject.localizedName(strings.isBn),
                                style = MaterialTheme.typography.titleLarge,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = "${(frac * 100).toInt()}% ($doneCount/${subjectTopics.size})",
                                style = MaterialTheme.typography.titleMedium.copy(fontFamily = JetBrainsMono),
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
                                .height(10.dp)
                                .clip(RoundedCornerShape(99.dp))
                        )
                    }
                }
            }
        }

        if (chapters.isEmpty()) {
            item {
                EmptyStateCard(
                    icon = Icons.Rounded.MenuBook,
                    message = strings.noTopicsYet,
                    actionLabel = strings.addTopic,
                    onAction = onAddTopic
                )
            }
        } else {
            chapters.forEach { (chapterName, chTopics) ->
                val chDone = chTopics.count { it.status == "COMPLETED" }
                val chFrac = if (chTopics.isNotEmpty()) chDone.toFloat() / chTopics.size else 0f
                item(key = "ch_$chapterName") {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(top = 6.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(chapterName, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                        Text(
                            text = "${(chFrac * 100).toInt()}% · $chDone/${chTopics.size}",
                            style = MaterialTheme.typography.labelMedium.copy(fontFamily = JetBrainsMono),
                            color = MaterialTheme.colorScheme.secondary
                        )
                    }
                }
                items(chTopics, key = { it.id }) { topic ->
                    GlassCard {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(topic.title, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium)
                                    Text(
                                        text = "${strings.markRevised}: ${topic.revisionCount}x",
                                        style = MaterialTheme.typography.labelSmall.copy(fontFamily = JetBrainsMono),
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                                IconButton(onClick = { onUpdateTopicStatus(topic, topic.status, true) }) {
                                    Icon(
                                        Icons.Rounded.Refresh,
                                        contentDescription = strings.markRevised,
                                        tint = MaterialTheme.colorScheme.secondary,
                                        modifier = Modifier.size(20.dp)
                                    )
                                }
                                IconButton(onClick = { onDeleteTopic(topic.id) }) {
                                    Icon(
                                        Icons.Rounded.DeleteOutline,
                                        contentDescription = strings.delete,
                                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                        modifier = Modifier.size(20.dp)
                                    )
                                }
                            }
                            Row(
                                modifier = Modifier.horizontalScroll(rememberScrollState()),
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                TopicStatus.entries.forEach { st ->
                                    val label = when (st) {
                                        TopicStatus.NOT_STARTED -> strings.statusNotStarted
                                        TopicStatus.IN_PROGRESS -> strings.statusInProgress
                                        TopicStatus.COMPLETED -> strings.statusCompleted
                                        TopicStatus.REVISION_REQUIRED -> strings.statusRevisionRequired
                                    }
                                    FilterChip(
                                        selected = topic.parsedStatus == st,
                                        onClick = { onUpdateTopicStatus(topic, st.name, false) },
                                        label = { Text(label, style = MaterialTheme.typography.labelSmall) }
                                    )
                                }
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
private fun AddTopicDialog(
    subjects: List<Subject>,
    defaultSubjectId: String,
    onDismiss: () -> Unit,
    onSave: (subjectId: String, chapter: String, title: String, notes: String) -> Unit
) {
    val strings = LocalStudyStrings.current
    var subjectId by remember { mutableStateOf(defaultSubjectId) }
    var chapter by remember { mutableStateOf("") }
    var title by remember { mutableStateOf("") }
    var notes by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(strings.addTopic) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    subjects.forEach { s ->
                        FilterChip(
                            selected = subjectId == s.id,
                            onClick = { subjectId = s.id },
                            label = { Text(s.localizedName(strings.isBn)) }
                        )
                    }
                }
                OutlinedTextField(
                    value = chapter,
                    onValueChange = { chapter = it.take(120) },
                    label = { Text(strings.chapterField) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it.take(140) },
                    label = { Text(strings.titleField) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = notes,
                    onValueChange = { notes = it.take(500) },
                    label = { Text(strings.notesField) },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    onSave(subjectId, chapter, title, notes)
                    onDismiss()
                },
                enabled = subjectId.isNotBlank() && chapter.isNotBlank() && title.isNotBlank()
            ) { Text(strings.add) }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text(strings.cancel) } }
    )
}
