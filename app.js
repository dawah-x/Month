"use strict";
/* Admission Tracker — web version (based on the Android app in android-app/)
   Data is stored locally in this browser (localStorage). No server needed. */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = (p) => p + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ---------------- i18n ---------------- */
const I18N = {
  bn: {
    appTitle: "Admission Tracker", appSubtitle: "এডমিশন প্রস্তুতির ড্যাশবোর্ড",
    navHome: "হোম", navPlanner: "প্ল্যানার", navFocus: "ফোকাস", navReports: "রিপোর্ট", navProfile: "প্রোফাইল", navRoutine: "রুটিন", navPlanner2: "প্ল্যানার দেখুন",
    routineTitle: "📅 আমার রুটিন", routineTitle2: "📅 আমার রুটিন ট্র্যাকার", routineViewAll: "রুটিন দেখুন →",
    routineHint: "প্রতিটা লেসন শেষ হলে গোল ✓ বাটনে ট্যাপ করুন — কোন তারিখে শেষ করলেন সেটাও সেভ থাকবে। কোডগুলো আপনার অফলাইন ক্লাস রুটিনের সিরিয়াল অনুযায়ী (P = পদার্থ, C = রসায়ন, M = গণিত, Bio = জীববিজ্ঞান)।",
    routineOverall: "মোট অগ্রগতি", routineLessonsDone: "{d}/{t} টি লেসন শেষ", routineTodayDone: "আজ শেষ করেছেন {n}টি লেসন",
    routineNext: "পরবর্তী লেসন", routineAllDone: "সব ৮০টি লেসন শেষ! 🎉 এখন রিভিশন ও মক টেস্টে মন দিন।",
    routineReset: "রিসেট", routineResetConfirm: "রুটিনের সব ✓ মুছে আবার শুরু থেকে করতে চান?",
    routineDoneOn: "শেষ করেছেন: {d}", routinePendingOnly: "শুধু বাকিগুলো", routineFilterAll: "সব বিষয়",
    routineHomeText: "{d}/{t} টি লেসন শেষ · আজ {n}টি শেষ করেছেন", routineMarked: "লেসন শেষ হিসেবে মার্ক হয়েছে ✓",
    cloudTitle: "☁️ ক্লাউড সিঙ্ক (Cloudflare D1)", cloudDesc: "লগইন করলে আপনার ডেটা Cloudflare ডাটাবেসে সেভ হবে — যেকোনো ডিভাইস থেকে একই ডেটা পাবেন। সেটআপ গাইড: README-CLOUD.md।",
    cloudApiField: "API ঠিকানা (workers.dev লিংক)", cloudPassField: "পাসওয়ার্ড", cloudLogin: "ক্লাউডে লগইন", cloudLogout: "লগআউট",
    cloudStatusOff: "ক্লাউড বন্ধ — ডেটা শুধু এই ব্রাউজারে আছে", cloudStatusOn: "ক্লাউড সক্রিয় ✓ শেষ সিঙ্ক: {d}", cloudStatusNever: "ক্লাউড সক্রিয় ✓ (এখনো সিঙ্ক হয়নি)",
    cloudLoginOk: "ক্লাউডে লগইন হয়েছে ✓", cloudLoginBad: "পাসওয়ার্ড বা API ঠিকানা ভুল — আবার চেষ্টা করুন", cloudSyncFail: "ক্লাউড সিঙ্ক হয়নি — ডেটা ব্রাউজারেই সেভ আছে",
    cloudApiSaved: "API ঠিকানা সেভ হয়েছে",
    routineAddTask: "আজকের টাস্ক বানান", routineSearchPh: "রুটিনে খুঁজুন… (যেমন: ভেক্টর, P-05)", routineLast7: "শেষ ৭ দিনে রুটিন লেসন সম্পন্ন",
    printRoutine: "প্রিন্ট", cloudLoginTitle: "☁️ ক্লাউডে লগইন করুন",
    cloudLoginSheetDesc: "আপনার পাসওয়ার্ড দিন — ডেটা Cloudflare `monthly` ডাটাবেসে সিঙ্ক হবে। চাইলে পরে করি বাটনেও চলা যাবে।", cloudSkip: "পরে করি", planTitle: "🎯 ২০ দিনের সিলেবাস প্ল্যান", planDay: "দিন {n}", planDayOf: "প্ল্যানের দিন {n}", planToday: "আজ", planDoneBadge: "✓ সম্পন্ন", planStartToday: "আজ থেকে শুরু করুন", planRestarted: "প্ল্যান আজ থেকে শুরু হয়েছে ✓", planRestartConfirm: "প্ল্যানটি আজ থেকে নতুন করে শুরু করতে চান? আগের ✓ গুলো থেকে যাবে।", planRemaining: "{n}টি লেসন বাকি", planAvg: "গড়ে প্রতিদিন {n}টি করে শেষ", planNeed: "শেষ করতে প্রতিদিন {n}টি করে লাগবে", planFinished: "🎉 ২০ দিনের প্ল্যান সম্পন্ন! সব লেসন শেষ", logStartField: "শুরু (ঐচ্ছিক)", logEndField: "শেষ (ঐচ্ছিক)", manualTopicField: "টপিক", topicTimeTitle: "আজকের টপিক অনুযায়ী সময়", topicTimeEmpty: "আজ এখনো কোনো টপিক লগ হয়নি — টাইমার বা ম্যানুয়াল লগে টপিক সিলেক্ট করুন", clockTitle: "ফ্লিপ ক্লক", clockHint: "F11 চাপলে ফুল-স্ক্রিন · Esc চাপলে বন্ধ · স্ক্রিন স্লিপ হবে না", clockStatsTasks: "আজ বাকি টাস্ক: {n}টি", clockStatsRoutine: "আজকের রুটিন সম্পন্ন: {n}টি",
    heroSub: "আজকের লক্ষ্য পূরণে এগিয়ে যান এক ধাপ করে", startFocusCta: "ফোকাস শুরু করুন",
    readinessLabel: "প্রস্তুতি স্কোর", readinessBreakdownTitle: "স্কোরের বিভাজন",
    todayOverview: "আজকের পড়া", tasksDoneLabel: "আজকের টাস্ক", weeklyTotalLabel: "এই সপ্তাহের মোট",
    consistencyLabel: "৭ দিনের ধারাবাহিকতা", weeklyTrendLabel: "সাপ্তাহিক ট্রেন্ড", seeAll: "সব দেখুন",
    upcomingExamLabel: "আসন্ন পরীক্ষা", addExamShort: "+ পরীক্ষা", subjectProgressLabel: "বিষয়ভিত্তিক অগ্রগতি",
    syllabusLink: "সিলেবাস →", todayTasksLabel: "আজকের টাস্ক", addTaskShort: "+ টাস্ক",
    plannerTabDaily: "দৈনিক টাস্ক", plannerTabSyllabus: "সিলেবাস", addTask: "নতুন টাস্ক যোগ করুন",
    titleField: "শিরোনাম", subjectField: "বিষয়", plannedMinField: "পরিকল্পিত মিনিট", dateField: "তারিখ",
    deadlineField: "ডেডলাইন (ঐচ্ছিক)", priorityField: "অগ্রাধিকার", priorityHigh: "বেশি", priorityMedium: "মাঝারি", priorityLow: "কম",
    add: "যোগ করুন", moveMissedTomorrow: "আগামীকাল সরান", addTopic: "নতুন টপিক যোগ করুন", chapterField: "অধ্যায়",
    starterHint: "প্রোফাইলে গিয়ে \"BUET স্টার্টার সিলেবাস লোড করুন\" চাপলে উচ্চতর গণিত, পদার্থবিজ্ঞান, রসায়ন ও ইংরেজির ক্লাসিক টপিকগুলো অটো যোগ হয়ে যাবে।",
    modePomodoro: "পোমোডোরো", modeCountdown: "কাউন্টডাউন", modeStopwatch: "স্টপওয়াচ",
    selectSubject: "বিষয় নির্বাচন করুন", selectTopicOptional: "টপিক (ঐচ্ছিক)", cdMinutes: "মিনিট",
    pomoFocusMin: "ফোকাস মিনিট", pomoBreakMin: "বিরতি মিনিট",
    timerStart: "শুরু করুন", timerPause: "থামুন", timerResume: "চালিয়ে যান", timerSave: "সেভ করুন", timerDiscard: "বাতিল",
    manualLogTitle: "ম্যানুয়াল পড়ার সময় লিখুন", minutesField: "মিনিট", notesField: "নোট (ঐচ্ছিক)", logEntry: "লগ যোগ করুন",
    recentLogsTitle: "সাম্প্রতিক লগ",
    reportsTabAnalytics: "অ্যানালিটিক্স", reportsTabAdmission: "ভর্তি ও মক টেস্ট", reportsTabAi: "AI কোচ 🤖",
    dailyAvgLabel: "দৈনিক গড় (৭ দিন)", monthlyTotalLabel: "মাসিক মোট (৩০ দিন)", last14DaysLabel: "শেষ ১৪ দিনের পড়া",
    targetVsActualLabel: "বিষয় অনুযায়ী লক্ষ্য বনাম বাস্তব (৭ দিন)", examsTitle: "ভর্তি পরীক্ষাসমূহ",
    addExam: "পরীক্ষা যোগ করুন", averageScoreLabel: "গড় স্কোর (%)", accuracyLabel: "গড় accuracy", mockCountLabel: "মোট মক টেস্ট",
    addMockTest: "মক টেস্টের ফলাফল", addMockTestBtn: "টেস্ট যোগ করুন",
    aiCoachTitle: "AI স্টাডি কোচ", aiClear: "সাফ করুন", aiCoachSubtitle: "আপনার আসল পড়ার ডেটা (সিলেবাস, টাস্ক, মক স্কোর, স্ট্রিক) বিশ্লেষণ করে পরামর্শ দেবে।",
    aiPromptWeak: "আমার দুর্বলতা কী?", aiPromptTomorrow: "আগামীকালের প্ল্যান দাও", aiPromptAudit: "এই সপ্তাহের অডিট করো", aiPromptBuet: "BUET টিপস দাও",
    aiInputPlaceholder: "কোচকে জিজ্ঞাসা করুন…", aiSend: "পাঠান",
    dailyReviewTitle: "আজকের রিভিউ", dailyReviewSubtitle: "ঘুমানোর আগে ১ মিনিট — আজ কী শেষ করলেন, কাল কী করবেন লিখে রাখুন।",
    moodField: "মুড", completedChaptersLabel: "আজ শেষ করা অধ্যায়/টপিক", pendingSummaryLabel: "বাকি আছে",
    tomorrowGoalLabel: "আগামীকালের টপ গোল", saveReview: "রিভিউ সেভ করুন",
    settingsTitle: "সেটিংস", displayNameField: "আপনার নাম", targetExamField: "লক্ষ্য পরীক্ষা",
    dailyTargetSetting: "দৈনিক পড়ার লক্ষ্য (ঘণ্টা)", languageLabel: "ভাষা", themeLabel: "থিম", themeDark: "ডার্ক", themeLight: "লাইট",
    save: "সেভ করুন", cancel: "বাতিল", delete: "মুছুন", edit: "সম্পাদনা", updated: "আপডেট হয়েছে ✓", loadStarterCta: "BUET স্টার্টার সিলেবাস লোড করুন",
    manageSubjectsLabel: "বিষয়সমূহ", subjectNameEn: "নাম (English)", subjectNameBn: "নাম (বাংলা)",
    weeklyHoursField: "সাপ্তাহিক ঘণ্টা", colorField: "রঙ", addSubject: "বিষয় যোগ করুন",
    exportReportLabel: "ডেটা এক্সপোর্ট / রিসেট", dataNote: "ডেটা এই ব্রাউজারেই (localStorage) সেভ থাকে — ক্লাউড সিঙ্ক চালু করলে Cloudflare D1 ডাটাবেসেও যাবে। ব্যাকআপ নিতে JSON ডাউনলোড করে রাখুন।",
    exportJson: "JSON ব্যাকআপ", importJson: "JSON ইমপোর্ট", resetDemo: "ডেমো ডেটা রিসেট", clearAll: "সব ডেটা মুছুন",
    greetMorning: "সুপ্রভাত", greetAfternoon: "শুভ অপরাহ্ন", greetEvening: "শুভ সন্ধ্যা", greetNight: "শুভ রাত্রি",
    targetToday: "লক্ষ্যের {p}%", remainingToday: "আরো {m} বাকি", goalDoneToday: "লক্ষ্য পূরণ! 🎉",
    tasksSub: "{d}টি শেষ · {t}টি বাকি", weekAvgSub: "গড় {m}/দিন", streakSub: "🔥 {n} দিনের স্ট্রিক", noStreak: "আজ পড়লেই স্ট্রিক শুরু!",
    noExam: "এখনো কোনো পরীক্ষা যোগ হয়নি। \"ভর্তি পরীক্ষা\" ট্যাব থেকে যোগ করুন।",
    daysLeft: "{n} দিন বাকি", examToday: "আজই পরীক্ষা! 🔥", examPast: "পরীক্ষা শেষ",
    noTasksToday: "আজকের কোনো টাস্ক নেই — প্ল্যানার থেকে যোগ করুন।", noTasks: "কোনো টাস্ক নেই।",
    taskDone: "শেষ", taskPending: "বাকি", taskMissed: "মিস", moveTomorrow: "আগামীকাল", markDone: "শেষ হয়েছে",
    noTopicsYet: "এই বিষয়ে এখনো টপিক নেই — উপরে যোগ করুন।", markRevised: "রিভিশন ✓",
    statusNotStarted: "শুরু হয়নি", statusInProgress: "চলছে", statusCompleted: "শেষ", statusRevisionRequired: "রিভিশন দরকার",
    noLogsYet: "এখনো কোনো লগ নেই। ফোকাস টাইমার চালান বা ম্যানুয়াল লগ যোগ করুন।",
    noSubjectsYet: "এখনো কোনো বিষয় নেই — নিচে যোগ করুন।", noMocksYet: "এখনো কোনো মক টেস্ট যোগ হয়নি।",
    noReviewsYet: "এখনো কোনো রিভিউ নেই।", noExamsYet: "কোনো পরীক্ষা যোগ হয়নি।",
    phaseFocus: "ফোকাস", phaseBreak: "বিরতি", pausedLabel: "থামানো আছে", readyLabel: "প্রস্তুত",
    cyclesDone: "সম্পন্ন সাইকেল: {n}", timerTooShort: "কমপক্ষে ৩০ সেকেন্ড পড়ুন, তারপর সেভ করুন।",
    savedSession: "সেশন সেভ হয়েছে ✓", savedManual: "ম্যানুয়াল লগ যোগ হয়েছে ✓", savedTask: "টাস্ক যোগ হয়েছে ✓",
    savedTopic: "টপিক যোগ হয়েছে ✓", savedExam: "পরীক্ষা যোগ হয়েছে ✓", savedMock: "মক টেস্ট যোগ হয়েছে ✓",
    savedSubject: "বিষয় যোগ হয়েছে ✓", savedReview: "রিভিউ সেভ হয়েছে ✓", savedSettings: "সেটিংস সেভ হয়েছে ✓",
    deleted: "মুছে ফেলা হয়েছে", starterLoaded: "স্টার্টার সিলেবাস লোড হয়েছে 📚", dataReset: "ডেমো ডেটা রিসেট হয়েছে",
    dataCleared: "সব ডেটা মোছা হয়েছে", importOk: "ডেটা ইমপোর্ট হয়েছে ✓", importBad: "ভুল ফাইল — সঠিক JSON ব্যাকআপ দিন।",
    exportedCsv: "CSV ডাউনলোড হয়েছে", exportedJson: "JSON ব্যাকআপ ডাউনলোড হয়েছে",
    confirmTitle: "নিশ্চিত করুন", confirmDelete: "সত্যিই মোছতে চান? এই কাজটি ফেরানো যাবে না।",
    confirmClearAll: "সব ডেটা মুছে ফেলতে চান? ব্যাকআপ না থাকলে আর ফিরে পাবেন না।",
    confirmReset: "ডেমো ডেটা দিয়ে আবার শুরু করতে চান? বর্তমান ডেটা বদলে যাবে।",
    examNameField: "পরীক্ষার নাম", categoryField: "ক্যাটাগরি", targetScoreField: "লক্ষ্য স্কোর (%)",
    mockTitleField: "মক টেস্টের নাম", totalMarksField: "মোট নম্বর", obtainedField: "পাওয়া নম্বর",
    correctField: "সঠিক উত্তর", wrongField: "ভুল উত্তর", mistakesField: "ভুলের নোট (কোন টপিকে ভুল হলো)",
    scoreLabel: "স্কোর", sourceTimer: "⏱️ টাইমার", sourceManual: "✍️ ম্যানুয়াল",
    todayWord: "আজ", noWeak: "সব বিষয়েই ভালো অগ্রগতি — এভাবেই চালিয়ে যান! 💪",
    weakLine: "⚠️ সবচেয়ে বেশি মনোযোগ দরকার: {s} — {r}% রিভিশন বাকি",
    aiThinking: "বিশ্লেষণ করছি…", aiWelcome: "স্বাগতম! 👋 আমি আপনার AI স্টাডি কোচ। নিচের বাটনে চাপুন বা প্রশ্ন লিখুন — আমি আপনার আসল পড়ার ডেটা দেখে উত্তর দেব।",
    dayNames: "রবিবার,সোমবার,মঙ্গলবার,বুধবার,বৃহস্পতিবার,শুক্রবার,শনিবার",
    monthNames: "জানুয়ারি,ফেব্রুয়ারি,মার্চ,এপ্রিল,মে,জুন,জুলাই,আগস্ট,সেপ্টেম্বর,অক্টোবর,নভেম্বর,ডিসেম্বর",
    dayShort: "রবি,সোম,মঙ্গল,বুধ,বৃহস্পতি,শুক্র,শনি",
    rbSyllabus: "সিলেবাস অগ্রগতি", rbTarget: "লক্ষ্য পূরণ (৭ দিন)", rbConsistency: "ধারাবাহিকতা", rbMock: "মক accuracy",
    topicsDoneOf: "{d}/{t} টপিক শেষ", todayMinSub: "আজ {m}", weekTargetSub: "সাপ্তাহিক লক্ষ্য {h}ঘণ্টা",
    revisionsLeft: "{n}টি রিভিশন বাকি", goalMetBadge: "লক্ষ্য পূরণ ✓", moodWord: "মুড",
    pendingTasksWord: "বাকি টাস্ক", missedTasksWord: "মিস হওয়া টাস্ক", plannedWord: "পরিকল্পিত",
    deleteSubjectConfirm: "\"{s}\" বিষয়টি মুছলে এর সব টপিক, টাস্ক ও লগও মুছে যাবে। নিশ্চিত?",
    allSubjects: "সব বিষয়", timerAutoSaved: "সময় শেষ! সেশন অটো-সেভ হয়েছে ✓", breakDone: "বিরতি শেষ — পরের ফোকাস শুরু করতে ▶️ চাপুন।",
    focusDoneNext: "ফোকাস শেষ! এখন {n} মিনিটের বিরতি চলছে 🍵",
    navQuiz: "কুইজ", quizTitle: "❓ প্রশ্ন ব্যাংক ও দৈনিক কুইজ",
    quizUni: "বিশ্ববিদ্যালয়", quizSubject: "বিষয়", quizCount: "প্রশ্ন সংখ্যা",
    quizStart: "কুইজ শুরু করুন", quizAgain: "আবার চেষ্টা", quizNewQuiz: "নতুন কুইজ",
    quizPracticeNote: "বিগত বছরের প্রশ্নের ধরন ও টপিক-গুরুত্ব অনুযায়ী তৈরি অনুশীলনী প্রশ্ন — প্রতিটি উত্তরের ব্যাখ্যাসহ যাচাই করা।",
    quizBankTitle: "প্রশ্ন ব্যাংক", quizAllSubjects: "সব বিষয়",
    quizNoQuestions: "এই মিলে কোনো প্রশ্ন নেই।",
    quizHotTitle: "🔥 সবচেয়ে বেশি প্রশ্ন আসা টপিক",
    quizAnsCorrect: "✓ সঠিক উত্তর!", quizAnsWrong: "✕ ভুল উত্তর। সঠিক উত্তর: {a}",
    quizExplainLabel: "ব্যাখ্যা", quizNextQ: "পরের প্রশ্ন →", quizFinish: "ফলাফল দেখুন",
    quizQuestionOf: "প্রশ্ন {c} / {t}", quizScoreWord: "স্কোর",
    quizResultTitle: "কুইজের ফলাফল", quizCorrectN: "সঠিক: {n}", quizWrongN: "ভুল: {n}",
    quizSourcePrev: "বিগত বছরের প্রশ্নের ধরন", quizSourceGen: "টপিক অনুশীলনী",
    quizTimesAsked: "{n} বার এসেছে",
    quizNextExamSoon: "পরীক্ষা কাছাকাছি! {n} দিন পর {u} — এখন থেকেই প্রশ্ন ব্যাংক সলভ করা শুরু করুন।",
    quizNextExamNote: "সামনে {u} — পরীক্ষা {d} তারিখে ({n} দিন বাকি)। কুইজে এই বিশ্ববিদ্যালয় সিলেক্ট করে প্র্যাকটিস করুন।",
    quizEmptyPool: "এই মিলে প্রশ্ন নেই — অন্য বিষয় বেছে নিন।",
    quizDoneToast: "কুইজ শেষ ✓", quizPoolCount: "এই মিলে ব্যাংকে {n}টি প্রশ্ন আছে।",
    quizLast: "শেষ কুইজ ({d}): {c}/{tt} সঠিক",
    netOffline: "অফলাইন — ডেটা ব্রাউজারেই সেভ হচ্ছে", tipTitle: "💡 আজকের টিপস", quizSearchLabel: "প্রশ্ন খুঁজুন", quizSearchPh: "টপিক বা প্রশ্নের লেখা লিখুন…",
    versionFooter: "Admission Tracker Web v12 · ডেটা এই ব্রাউজারে সেভ থাকে",
  },
  en: {
    appTitle: "Admission Tracker", appSubtitle: "Admission Prep Dashboard",
    navHome: "Home", navPlanner: "Planner", navFocus: "Focus", navReports: "Reports", navProfile: "Profile", navRoutine: "Routine", navPlanner2: "Open Planner",
    routineTitle: "📅 My Routine", routineTitle2: "📅 My Routine Tracker", routineViewAll: "Open routine →",
    routineHint: "Tap the round ✓ button when you finish a lesson — the completion date is saved too. Codes follow your offline class routine serial (P = Physics, C = Chemistry, M = Math, Bio = Biology).",
    routineOverall: "Overall progress", routineLessonsDone: "{d}/{t} lessons done", routineTodayDone: "Finished {n} lesson(s) today",
    routineNext: "Next lesson", routineAllDone: "All 80 lessons done! 🎉 Time for revision and mock tests.",
    routineReset: "Reset", routineResetConfirm: "Clear all ✓ marks and restart the routine?",
    routineDoneOn: "Finished: {d}", routinePendingOnly: "Pending only", routineFilterAll: "All subjects",
    routineHomeText: "{d}/{t} lessons done · {n} finished today", routineMarked: "Lesson marked done ✓",
    cloudTitle: "☁️ Cloud Sync (Cloudflare D1)", cloudDesc: "When logged in, your data is saved to Cloudflare D1 — same data on every device. Setup guide: README-CLOUD.md.",
    cloudApiField: "API URL (workers.dev link)", cloudPassField: "Password", cloudLogin: "Log in to cloud", cloudLogout: "Log out",
    cloudStatusOff: "Cloud off — data is only in this browser", cloudStatusOn: "Cloud active ✓ Last sync: {d}", cloudStatusNever: "Cloud active ✓ (not synced yet)",
    cloudLoginOk: "Logged in to cloud ✓", cloudLoginBad: "Wrong password or API URL — try again", cloudSyncFail: "Cloud sync failed — data is safe in this browser",
    cloudApiSaved: "API URL saved",
    routineAddTask: "Add today's task", routineSearchPh: "Search routine… (e.g. vector, P-05)", routineLast7: "Routine lessons done (last 7 days)",
    printRoutine: "Print", cloudLoginTitle: "☁️ Log in to cloud",
    cloudLoginSheetDesc: "Enter your password — your data will sync to the Cloudflare `monthly` database. You can also continue offline and log in later.", cloudSkip: "Later", planTitle: "🎯 20-Day Syllabus Plan", planDay: "Day {n}", planDayOf: "Plan day {n}", planToday: "Today", planDoneBadge: "✓ Done", planStartToday: "Restart from today", planRestarted: "Plan restarted from today ✓", planRestartConfirm: "Restart the plan from today? Your ✓ marks stay.", planRemaining: "{n} lessons left", planAvg: "Avg {n}/day done", planNeed: "Need {n}/day to finish on time", planFinished: "🎉 20-day plan complete!", logStartField: "Start (optional)", logEndField: "End (optional)", manualTopicField: "Topic", topicTimeTitle: "Time by topic today", topicTimeEmpty: "No topic logged today yet — pick a topic in the timer/manual log", clockTitle: "Flip Clock", clockHint: "Press F11 for fullscreen · Esc to close · screen stays awake", clockStatsTasks: "Tasks left today: {n}", clockStatsRoutine: "Routine lessons done today: {n}",
    heroSub: "Hit today's target, one step at a time", startFocusCta: "Start Focusing",
    readinessLabel: "Readiness", readinessBreakdownTitle: "Score breakdown",
    todayOverview: "Studied today", tasksDoneLabel: "Today's tasks", weeklyTotalLabel: "This week total",
    consistencyLabel: "7-day consistency", weeklyTrendLabel: "Weekly trend", seeAll: "See all",
    upcomingExamLabel: "Upcoming exam", addExamShort: "+ Exam", subjectProgressLabel: "Subject progress",
    syllabusLink: "Syllabus →", todayTasksLabel: "Today's tasks", addTaskShort: "+ Task",
    plannerTabDaily: "Daily tasks", plannerTabSyllabus: "Syllabus", addTask: "Add a new task",
    titleField: "Title", subjectField: "Subject", plannedMinField: "Planned minutes", dateField: "Date",
    deadlineField: "Deadline (optional)", priorityField: "Priority", priorityHigh: "High", priorityMedium: "Medium", priorityLow: "Low",
    add: "Add", moveMissedTomorrow: "Move to tomorrow", addTopic: "Add a topic", chapterField: "Chapter",
    starterHint: "In Profile, tap \"Load BUET starter syllabus\" to auto-add classic Higher Math, Physics, Chemistry & English topics.",
    modePomodoro: "Pomodoro", modeCountdown: "Countdown", modeStopwatch: "Stopwatch",
    selectSubject: "Select subject", selectTopicOptional: "Topic (optional)", cdMinutes: "Minutes",
    pomoFocusMin: "Focus minutes", pomoBreakMin: "Break minutes",
    timerStart: "Start", timerPause: "Pause", timerResume: "Resume", timerSave: "Save", timerDiscard: "Discard",
    manualLogTitle: "Log study time manually", minutesField: "Minutes", notesField: "Note (optional)", logEntry: "Add log",
    recentLogsTitle: "Recent logs",
    reportsTabAnalytics: "Analytics", reportsTabAdmission: "Admission & Mocks", reportsTabAi: "AI Coach 🤖",
    dailyAvgLabel: "Daily average (7d)", monthlyTotalLabel: "Monthly total (30d)", last14DaysLabel: "Last 14 days",
    targetVsActualLabel: "Target vs actual by subject (7d)", examsTitle: "Admission exams",
    addExam: "Add exam", averageScoreLabel: "Average score (%)", accuracyLabel: "Avg accuracy", mockCountLabel: "Total mock tests",
    addMockTest: "Mock test results", addMockTestBtn: "Add test",
    aiCoachTitle: "AI Study Coach", aiClear: "Clear", aiCoachSubtitle: "Analyzes your real study data (syllabus, tasks, mock scores, streak) to advise you.",
    aiPromptWeak: "What's my weakness?", aiPromptTomorrow: "Plan my tomorrow", aiPromptAudit: "Audit my week", aiPromptBuet: "BUET tips please",
    aiInputPlaceholder: "Ask the coach…", aiSend: "Send",
    dailyReviewTitle: "Today's review", dailyReviewSubtitle: "One minute before bed — what you finished today and tomorrow's top goal.",
    moodField: "Mood", completedChaptersLabel: "Chapters/topics finished today", pendingSummaryLabel: "Still pending",
    tomorrowGoalLabel: "Tomorrow's top goal", saveReview: "Save review",
    settingsTitle: "Settings", displayNameField: "Your name", targetExamField: "Target exam",
    dailyTargetSetting: "Daily study target (hours)", languageLabel: "Language", themeLabel: "Theme", themeDark: "Dark", themeLight: "Light",
    save: "Save", cancel: "Cancel", delete: "Delete", edit: "Edit", updated: "Updated ✓", loadStarterCta: "Load BUET starter syllabus",
    manageSubjectsLabel: "Subjects", subjectNameEn: "Name (English)", subjectNameBn: "Name (বাংলা)",
    weeklyHoursField: "Weekly hours", colorField: "Color", addSubject: "Add subject",
    exportReportLabel: "Export / reset data", dataNote: "Data is saved in this browser (localStorage) — enable Cloud Sync to also save it to Cloudflare D1. Download a JSON backup to keep it safe.",
    exportJson: "JSON backup", importJson: "Import JSON", resetDemo: "Reset demo data", clearAll: "Delete all data",
    greetMorning: "Good morning", greetAfternoon: "Good afternoon", greetEvening: "Good evening", greetNight: "Good night",
    targetToday: "{p}% of target", remainingToday: "{m} to go", goalDoneToday: "Target reached! 🎉",
    tasksSub: "{d} done · {t} left", weekAvgSub: "avg {m}/day", streakSub: "🔥 {n}-day streak", noStreak: "Study today to start a streak!",
    noExam: "No exam added yet. Add one from the Admission tab.",
    daysLeft: "{n} days left", examToday: "Exam today! 🔥", examPast: "Exam over",
    noTasksToday: "No tasks today — add one in Planner.", noTasks: "No tasks.",
    taskDone: "Done", taskPending: "Pending", taskMissed: "Missed", moveTomorrow: "Tomorrow", markDone: "Mark done",
    noTopicsYet: "No topics in this subject yet — add one above.", markRevised: "Revised ✓",
    statusNotStarted: "Not started", statusInProgress: "In progress", statusCompleted: "Completed", statusRevisionRequired: "Revision needed",
    noLogsYet: "No logs yet. Start the focus timer or add a manual entry.",
    noSubjectsYet: "No subjects yet — add one below.", noMocksYet: "No mock tests added yet.",
    noReviewsYet: "No reviews yet.", noExamsYet: "No exams added.",
    phaseFocus: "Focus", phaseBreak: "Break", pausedLabel: "Paused", readyLabel: "Ready",
    cyclesDone: "Cycles done: {n}", timerTooShort: "Study at least 30 seconds before saving.",
    savedSession: "Session saved ✓", savedManual: "Manual log added ✓", savedTask: "Task added ✓",
    savedTopic: "Topic added ✓", savedExam: "Exam added ✓", savedMock: "Mock test added ✓",
    savedSubject: "Subject added ✓", savedReview: "Review saved ✓", savedSettings: "Settings saved ✓",
    deleted: "Deleted", starterLoaded: "Starter syllabus loaded 📚", dataReset: "Demo data reset",
    dataCleared: "All data deleted", importOk: "Data imported ✓", importBad: "Invalid file — please use a valid JSON backup.",
    exportedCsv: "CSV downloaded", exportedJson: "JSON backup downloaded",
    confirmTitle: "Please confirm", confirmDelete: "Really delete? This cannot be undone.",
    confirmClearAll: "Delete ALL data? Without a backup it cannot be recovered.",
    confirmReset: "Restart with demo data? Current data will be replaced.",
    examNameField: "Exam name", categoryField: "Category", targetScoreField: "Target score (%)",
    mockTitleField: "Mock test name", totalMarksField: "Total marks", obtainedField: "Marks obtained",
    correctField: "Correct answers", wrongField: "Wrong answers", mistakesField: "Mistake notes (which topics went wrong)",
    scoreLabel: "Score", sourceTimer: "⏱️ Timer", sourceManual: "✍️ Manual",
    todayWord: "Today", noWeak: "Great progress in every subject — keep it up! 💪",
    weakLine: "⚠️ Needs most attention: {s} — {r}% revision pending",
    aiThinking: "Analyzing…", aiWelcome: "Welcome! 👋 I'm your AI study coach. Tap a button below or type a question — I'll answer from your real study data.",
    dayNames: "Sunday,Monday,Tuesday,Wednesday,Thursday,Friday,Saturday",
    monthNames: "January,February,March,April,May,June,July,August,September,October,November,December",
    dayShort: "Sun,Mon,Tue,Wed,Thu,Fri,Sat",
    rbSyllabus: "Syllabus progress", rbTarget: "Target hit (7d)", rbConsistency: "Consistency", rbMock: "Mock accuracy",
    topicsDoneOf: "{d}/{t} topics done", todayMinSub: "Today {m}", weekTargetSub: "Weekly target {h}h",
    revisionsLeft: "{n} revisions pending", goalMetBadge: "Goal met ✓", moodWord: "Mood",
    pendingTasksWord: "pending tasks", missedTasksWord: "missed tasks", plannedWord: "planned",
    deleteSubjectConfirm: "Deleting \"{s}\" also deletes its topics, tasks and logs. Sure?",
    allSubjects: "All subjects", timerAutoSaved: "Time's up! Session auto-saved ✓", breakDone: "Break over — press ▶️ to start the next focus.",
    focusDoneNext: "Focus done! {n}-minute break running 🍵",
    navQuiz: "Quiz", quizTitle: "❓ Question Bank & Daily Quiz",
    quizUni: "University", quizSubject: "Subject", quizCount: "Questions",
    quizStart: "Start Quiz", quizAgain: "Try Again", quizNewQuiz: "New Quiz",
    quizPracticeNote: "Practice questions built from past-year patterns and topic weightage — every answer verified with explanation.",
    quizBankTitle: "Question Bank", quizAllSubjects: "All subjects",
    quizNoQuestions: "No questions match this filter.",
    quizHotTitle: "🔥 Most-asked topics",
    quizAnsCorrect: "✓ Correct!", quizAnsWrong: "✕ Wrong. Correct answer: {a}",
    quizExplainLabel: "Explanation", quizNextQ: "Next question →", quizFinish: "See Result",
    quizQuestionOf: "Question {c} / {t}", quizScoreWord: "Score",
    quizResultTitle: "Quiz Result", quizCorrectN: "Correct: {n}", quizWrongN: "Wrong: {n}",
    quizSourcePrev: "Past-year pattern", quizSourceGen: "Topic practice",
    quizTimesAsked: "Asked {n} times",
    quizNextExamSoon: "Exam is near! {u} is in {n} day(s) — start solving its question bank now.",
    quizNextExamNote: "Up next: {u} on {d} ({n} days left). Select this university in the quiz to practice.",
    quizEmptyPool: "No questions for this filter — pick another subject.",
    quizDoneToast: "Quiz finished ✓", quizPoolCount: "Bank has {n} question(s) for this filter.",
    quizLast: "Last quiz ({d}): {c}/{tt} correct",
    netOffline: "Offline — data is saved in your browser", tipTitle: "💡 Daily Tip", quizSearchLabel: "Search questions", quizSearchPh: "Type a topic or question text…",
    versionFooter: "Admission Tracker Web v12 · Data stays in this browser",
  },
};
let S = null; // app state
function lang() { return (S && S.profile && S.profile.language) || "bn"; }
function isBn() { return lang() === "bn"; }
function t(key, vars) {
  let s = (I18N[lang()] && I18N[lang()][key]) || I18N.bn[key] || key;
  if (vars) for (const k in vars) s = s.split("{" + k + "}").join(vars[k]);
  return s;
}
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
function num(v) {
  const s = String(v);
  return isBn() ? s.replace(/[0-9]/g, (c) => BN_DIGITS[Number(c)]) : s;
}
function fmtClockHM(ms) { const d = new Date(ms); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }
function fmtMin(min) {
  min = Math.round(Number(min) || 0);
  const h = Math.floor(min / 60), m = min % 60;
  if (isBn()) return h > 0 ? num(h) + "ঘা " + num(String(m).padStart(2, "0")) + "মি" : num(m) + "মি";
  return h > 0 ? h + "h " + String(m).padStart(2, "0") + "m" : m + "m";
}
function fmtHoursShort(min) {
  const h = (Number(min) || 0) / 60;
  if (h < 1) return fmtMin(min);
  const v = h >= 10 ? String(Math.round(h)) : (Math.round(h * 10) / 10).toString().replace(/\.0$/, "");
  return num(v) + (isBn() ? "ঘণ্টা" : "h");
}

/* ---------------- dates (local, no UTC shift) ---------------- */
function keyOf(d) {
  const p = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}
function parseKey(k) { const a = k.split("-").map(Number); return new Date(a[0], (a[1] || 1) - 1, a[2] || 1); }
function todayKey() { return keyOf(new Date()); }
function addDaysKey(k, n) { const d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); }
function daysBetween(a, b) { return Math.round((parseKey(b) - parseKey(a)) / 86400000); }
function lastNDays(n) { const out = []; for (let i = n - 1; i >= 0; i--) out.push(addDaysKey(todayKey(), -i)); return out; }
function dateLong(k) {
  const d = parseKey(k);
  const days = t("dayNames").split(","), months = t("monthNames").split(",");
  return days[d.getDay()] + ", " + num(d.getDate()) + " " + months[d.getMonth()] + " " + num(d.getFullYear());
}
function dayShort(k) { return t("dayShort").split(",")[parseKey(k).getDay()]; }

/* ---------------- state ---------------- */
const LS_KEY = "admission_tracker_v2";
const TIMER_KEY = "admission_tracker_timer_v1";

/* ---------------- admission exam schedule 2026-27 (user's chart + BUTEX) ---------------- */
const EXAM_SCHEDULE = [
  // Verified against official circulars/portals on 2026-12-26.
  ["মেডিকেল-ডেন্টাল", "2026-12-18", "MEDICAL", "10:00 AM – 11:15 AM"],
  ["জগন্নাথ বিশ্ববিদ্যালয় A Unit", "2027-01-01", "PUBLIC_UNI", "10:00 AM – 11:00 AM"],
  ["জাবি(A)- বিজ্ঞান", "2027-01-12", "PUBLIC_UNI", "সকাল ৯টা থেকে শিফটে · ছাত্রী ১২ জানু, ছাত্র ১৩ জানু"],
  ["কৃষি গুচ্ছ", "2027-01-02", "OTHER", "11:00 AM – 12:00 PM"],
  ["KUET", "2027-01-08", "ENGINEERING", "9:30 AM – 12:30 PM"],
  ["জাবি D Unit (১০-১১ জানুয়ারি)", "2027-01-10", "PUBLIC_UNI", "সকাল ৯টা থেকে শিফটে"],
  ["SUST A", "2027-01-17", "PUBLIC_UNI", "2:30 PM – 4:00 PM"],
  ["RUET", "2027-01-28", "ENGINEERING", "9:30 AM – 12:00 PM"],
  ["বুটেক্স (BUTEX)", "2027-01-29", "PUBLIC_UNI", "10:00 AM – 12:00 PM"],
  ["চবি(A)- বিজ্ঞান", "2027-01-30", "PUBLIC_UNI", "10:30 AM"],
  ["হাবিপ্রবি (২-৫ ফেব্রুয়ারি)", "2027-02-02", "PUBLIC_UNI", "শিফট অনুযায়ী (কার্ডে দেখুন)"],
  ["খুবি(A)- বিজ্ঞান", "2027-02-04", "PUBLIC_UNI", "10:00 AM – 11:30 AM"],
  ["কুমিল্লা বিশ্ববিদ্যালয় A Unit", "2027-02-05", "PUBLIC_UNI", "11:00 AM – 12:00 PM"],
  ["রাবি(C)- বিজ্ঞান", "2027-02-13", "PUBLIC_UNI", "11:00 AM – 12:00 PM (শিফট ১)"],
  ["গুচ্ছ(A)- বিজ্ঞান", "2027-03-27", "OTHER", "11:00 AM – 12:00 PM"],
];
// Preset names from v1 that were renamed/removed in the v2 verification —
// used by ensureExamSchedule() to clean old rows on existing installs.
const OLD_PRESET_EXAM_NAMES = ["জাবি (১০-১১ জানুয়ারি)", "কৃষি(A)", "BUET (বুয়েট)", "CUET"];
function ensureExamSchedule() {
  if (!S) return false;
  const norm = (x) => String(x || "").toLowerCase().replace(/\s+/g, " ").trim();
  let changed = false;
  const refreshing = !S.examScheduleV3;
  if (refreshing) {
    // v3: drop preset rows (old + new names) and re-add
    // corrected dates below; user-added exams are untouched.
    const drop = new Set(EXAM_SCHEDULE.map((e) => norm(e[0])));
    OLD_PRESET_EXAM_NAMES.forEach((n) => drop.add(norm(n)));
    const kept = S.exams.filter((e) => !drop.has(norm(e.name)));
    if (kept.length !== S.exams.length) changed = true;
    S.exams = kept;
    S.examScheduleV2 = 1;
    S.examScheduleV3 = 1;
    changed = true;
  }
  if (refreshing || !S.examScheduleV1) {
    const have = new Set(S.exams.map((e) => norm(e.name)));
    EXAM_SCHEDULE.forEach((x) => {
      if (have.has(norm(x[0]))) return;
      S.exams.push({ id: uid("exam"), name: x[0], category: x[2], examDate: x[1], targetScore: 80, notes: "⏰ " + x[3], createdAtMillis: Date.now() });
      changed = true;
    });
  }
  if (!S.examScheduleV1) { S.examScheduleV1 = 1; changed = true; }
  return changed;
}
function seedState() {
  // Clean start — no demo entries. The exam schedule (EXAM_SCHEDULE) is
  // added once by ensureExamSchedule() at init.
  return {
    v: 1,
    profile: { displayName: "শিক্ষার্থী", targetExam: "BUET", dailyTargetMinutes: 360, language: "bn", themeMode: "dark" },
    subjects: [], topics: [], tasks: [], sessions: [], manual: [], exams: [], mocks: [], reviews: [], routine: {},
  };
}
function emptyState() {
  return {
    v: 1,
    profile: { displayName: "শিক্ষার্থী", targetExam: "BUET", dailyTargetMinutes: 360, language: "bn", themeMode: "dark" },
    subjects: [], topics: [], tasks: [], sessions: [], manual: [], exams: [], mocks: [], reviews: [], routine: {}, examScheduleV1: 1, examScheduleV2: 1, examScheduleV3: 1,
  };
}
function save() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) {}
  if (!cloudApplying) {
    const m = cloudMeta(); m.localUpdatedAt = new Date().toISOString(); saveCloudMeta(m);
    scheduleCloudPush();
  }
}
function normalizeState(p) {
  if (!p || typeof p !== "object" || !p.profile) return null;
  const arr = (x) => (Array.isArray(x) ? x : []);
  const out = {
    v: 1,
    profile: { displayName: "শিক্ষার্থী", targetExam: "BUET", dailyTargetMinutes: 360, language: "bn", themeMode: "dark", ...p.profile },
    subjects: arr(p.subjects), topics: arr(p.topics), tasks: arr(p.tasks),
    sessions: arr(p.sessions), manual: arr(p.manual), exams: arr(p.exams),
    mocks: arr(p.mocks), reviews: arr(p.reviews),
    routine: (p.routine && typeof p.routine === "object") ? p.routine : {},
  };
  if (p.examScheduleV1) out.examScheduleV1 = 1;
  if (p.examScheduleV2) out.examScheduleV2 = 1;
  if (p.examScheduleV3) out.examScheduleV3 = 1;
  return out;
}
function load() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) { const n = normalizeState(JSON.parse(raw)); if (n) return n; }
  } catch (e) {}
  return null;
}

/* ---------------- cloud sync (Cloudflare D1 via Worker API) ---------------- */
const CLOUD_META_KEY = "at_cloud_meta_v2";
let cloudApplying = false;
let cloudPushTimer = null;
function cloudMeta() {
  try { const m = JSON.parse(localStorage.getItem(CLOUD_META_KEY) || "{}"); return { apiBase: m.apiBase || "", updatedAt: m.updatedAt || "", localUpdatedAt: m.localUpdatedAt || "" }; } catch (e) { return { apiBase: "", updatedAt: "", localUpdatedAt: "" }; }
}
function saveCloudMeta(m) { try { localStorage.setItem(CLOUD_META_KEY, JSON.stringify(m)); } catch (e) {} }
function cloudApiBase() {
  try { const q = new URLSearchParams(location.search).get("api"); if (q) return q.replace(/\/+$/, ""); } catch (e) {}
  const m = cloudMeta().apiBase;
  if (m) return m.replace(/\/+$/, "");
  return (window.AT_API_BASE || "").replace(/\/+$/, "");
}
function cloudToken() { try { return sessionStorage.getItem("at_token") || ""; } catch (e) { return ""; } }
function cloudHeaders() { return { "Content-Type": "application/json", Authorization: "Bearer " + cloudToken() }; }
async function cloudLoginReq(apiBase, password) {
  const r = await fetch(apiBase + "/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.token) throw new Error("login failed");
  return j.token;
}
async function cloudPull() {
  const base = cloudApiBase();
  if (!base || !cloudToken()) return { hasState: false, applied: false };
  const r = await fetch(base + "/api/state", { headers: cloudHeaders() });
  if (!r.ok) throw new Error("pull failed");
  const j = await r.json();
  const meta = cloudMeta();
  const cloudAt = j.updatedAt || "";
  if (j.state && meta.updatedAt && meta.localUpdatedAt > meta.updatedAt && meta.localUpdatedAt > cloudAt) {
    await cloudPushNow().catch(() => {});
    return { hasState: true, applied: false };
  }
  if (j.state && cloudAt && (!meta.updatedAt || cloudAt > meta.updatedAt)) {
    const ns = normalizeState(j.state);
    if (ns) {
      cloudApplying = true;
      S = ns;
      save();
      cloudApplying = false;
      meta.updatedAt = cloudAt; meta.localUpdatedAt = cloudAt; saveCloudMeta(meta);
      { const __ep = ensurePlanStart(), __ee = ensureExamSchedule(); if (__ep || __ee) save(); }
      M = computeMetrics();
      renderAll();
      return { hasState: true, applied: true };
    }
  }
  if (cloudAt && cloudAt !== meta.updatedAt) { meta.updatedAt = cloudAt; saveCloudMeta(meta); }
  renderProfile();
  return { hasState: !!j.state, applied: false };
}
async function cloudPushNow() {
  const base = cloudApiBase();
  if (!base || !cloudToken()) return false;
  const r = await fetch(base + "/api/state", { method: "PUT", headers: cloudHeaders(), body: JSON.stringify({ state: S }) });
  if (!r.ok) throw new Error("push failed");
  const j = await r.json().catch(() => ({}));
  const meta = cloudMeta();
  if (j.updatedAt) { meta.updatedAt = j.updatedAt; meta.localUpdatedAt = j.updatedAt; saveCloudMeta(meta); }
  renderProfile();
  return true;
}
function scheduleCloudPush() {
  if (!cloudApiBase() || !cloudToken()) return;
  if (cloudPushTimer) clearTimeout(cloudPushTimer);
  cloudPushTimer = setTimeout(() => {
    cloudPushTimer = null;
    cloudPushNow().catch(() => { /* offline: local copy stays safe */ });
  }, 700);
}
function maybePromptCloudLogin() {
  if (!cloudApiBase() || cloudToken()) return;
  openSheet(t("cloudLoginTitle"), `<p class="muted small" style="margin-bottom:12px">${esc(t("cloudLoginSheetDesc"))}</p>
    <form id="cloudLoginForm" class="form-grid col">
      <label class="field grow"><span>${esc(t("cloudPassField"))}</span><input type="password" id="cl_sheetPass" autocomplete="current-password" /></label>
      <div class="btn-row" style="justify-content:flex-end">
        <button class="btn" type="button" id="cl_sheetSkip">${esc(t("cloudSkip"))}</button>
        <button class="btn primary" type="submit">☁️ ${esc(t("cloudLogin"))}</button>
      </div>
    </form>`);
  const skip = $("#cl_sheetSkip"); if (skip) skip.addEventListener("click", () => closeSheet());
  const form = $("#cloudLoginForm");
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const pw = $("#cl_sheetPass").value;
      try {
        const tok = await cloudLoginReq(cloudApiBase(), pw);
        try { sessionStorage.setItem("at_token", tok); } catch (err) {}
        closeSheet();
        const r = await cloudPull();
        if (!r.hasState) await cloudPushNow();
        { const __ep = ensurePlanStart(), __ee = ensureExamSchedule(); if (__ep || __ee) save(); }
        renderAll();
        toast(t("cloudLoginOk"));
      } catch (err) { toast(t("cloudLoginBad")); }
    });
    const passIn = $("#cl_sheetPass"); if (passIn) { try { passIn.focus(); } catch (err) {} }
  }
}
function fillCloudUI() {
  const st = $("#cl_status"); if (!st) return;
  const base = cloudApiBase(), tok = cloudToken(), meta = cloudMeta();
  const apiIn = $("#cl_api"); if (apiIn && document.activeElement !== apiIn) apiIn.value = base;
  const lg = $("#cl_login"), lo = $("#cl_logout");
  if (lg) lg.hidden = !!tok;
  if (lo) lo.hidden = !tok;
  if (!base || !tok) st.textContent = t("cloudStatusOff");
  else if (meta.updatedAt && /^\d{4}-\d{2}-\d{2}/.test(meta.updatedAt)) st.textContent = t("cloudStatusOn", { d: dateLong(meta.updatedAt.slice(0, 10)) });
  else st.textContent = t("cloudStatusNever");
}

/* ---------------- routine (offline class / marathon live chart) ---------------- */
const ROUTINE_SUBJECTS = [
  { id: "physics", bn: "পদার্থবিজ্ঞান", en: "Physics", color: "#0EA5E9", items: [
    ["P-01", "১ম পত্র অধ্যায়-০২: ভেক্টর।", "১ম পত্র অধ্যায়-০৩: গতিবিদ্যা।"],
    ["P-02", "১ম পত্র অধ্যায়-০১: ভৌতজগৎ ও পরিমাপ। ১ম পত্র অধ্যায়-০৪: নিউটনীয় বলবিদ্যা [বল-ভরবেগের সংরক্ষণ পর্যন্ত]", "১ম পত্র অধ্যায়-০৪: নিউটনীয় বলবিদ্যা [ঘর্ষণ–ব্যাংকিং কোণ]"],
    ["P-03", "১ম পত্র অধ্যায়-০৫: কাজ, শক্তি ও ক্ষমতা।", "১ম পত্র অধ্যায়-০৬: মহাকর্ষ ও অভিকর্ষ।"],
    ["P-04", "১ম পত্র অধ্যায়-০৭: পদার্থের গাঠনিক ধর্ম।", "১ম পত্র অধ্যায়-১০: আদর্শ গ্যাস ও গ্যাসের গতিতত্ত্ব।"],
    ["P-05", "১ম পত্র অধ্যায়-০৮: পর্যায়বৃত্ত গতি।", "১ম পত্র অধ্যায়-০৯: তরঙ্গ।"],
    ["P-06", "২য় পত্র অধ্যায়-০১: তাপগতিবিদ্যা।", "২য় পত্র অধ্যায়-০৯: পরমাণুর মডেল ও নিউক্লিয়ার পদার্থবিজ্ঞান। ২য় পত্র অধ্যায়-১১: জ্যোতির্বিজ্ঞান।"],
    ["P-07", "২য় পত্র অধ্যায়-০২: স্থির তড়িৎ।", "২য় পত্র অধ্যায়-০৮: আধুনিক পদার্থবিজ্ঞানের সূচনা।"],
    ["P-08", "২য় পত্র অধ্যায়-০৩: চল তড়িৎ [রোধ – কোষের সমবায়]", "২য় পত্র অধ্যায়-০৩: চল তড়িৎ [কির্শফের সূত্র – পোস্ট অফিস বক্স]। ২য় পত্র অধ্যায়-১০: সেমিকন্ডাক্টর ও ইলেকট্রনিক্স।"],
    ["P-09", "২য় পত্র অধ্যায়-০৪: তড়িৎ প্রবাহের চৌম্বক ক্রিয়া ও চুম্বকত্ব [চৌম্বকক্ষেত্রে ইলেকট্রনের গতির জন্য সৃষ্ট চৌম্বকক্ষেত্র]", "২য় পত্র অধ্যায়-০৪: তড়িৎ প্রবাহের চৌম্বক ক্রিয়া ও চুম্বকত্ব [ভূ-চৌম্বকত্ব – চুম্বক ও চৌম্বক পদার্থ] + ২য় পত্র অধ্যায়-০৫: তড়িৎচৌম্বকীয় আবেশ ও পরিবর্তী প্রবাহ।"],
    ["P-10", "২য় পত্র অধ্যায়-০৬: জ্যামিতিক আলোকবিজ্ঞান।", "২য় পত্র অধ্যায়-০৭: ভৌত আলোকবিজ্ঞান।"],
  ]},
  { id: "chemistry", bn: "রসায়ন", en: "Chemistry", color: "#10B981", items: [
    ["C-01", "২য় পত্র অধ্যায়-০৩: পরিমাণগত রসায়ন [মোল, রাসায়নিক বিক্রিয়া, সহগানুপাত সূত্র, ঘনমাত্রা]।", "২য় পত্র অধ্যায়-০৩: পরিমাণগত রসায়ন [জারণ-বিজারণ, অম্ল-ক্ষার টাইট্রেশন, বিয়ার ল্যামবার্ট, শোষণ বর্ণালি]। ১ম পত্র অধ্যায়-০১: ল্যাবরেটরির নিরাপদ ব্যবহার।"],
    ["C-02", "১ম পত্র অধ্যায়-০৪: রাসায়নিক পরিবর্তন [গ্রিন কেমিস্ট্রি, রাসায়নিক সাম্যাবস্থা, Kp, Kc, রাসায়নিক গতিবিদ্যা, বিক্রিয়ার তত্ত্ব, আরহেনিয়াসের সমীকরণ, বিক্রিয়ার ক্রম, প্রভাবক]।", "১ম পত্র অধ্যায়-০৪: রাসায়নিক পরিবর্তন [অম্ল-ক্ষার সাম্যাবস্থা, বাফার]। ২য় পত্র অধ্যায়-০১: পরিবেশ রসায়ন [এসিড বৃষ্টির তত্ত্ব]।"],
    ["C-03", "১ম পত্র অধ্যায়-০২: গুণগত রসায়ন [পরমাণু মডেল, ইলেকট্রন বিন্যাসের নীতি, কোয়ান্টাম সংখ্যা, বর্ণালি]।", "১ম পত্র অধ্যায়-০২: গুণগত রসায়ন [দ্রাব্যতা, দ্রাব্যতার গুণফল, আয়ন শনাক্তকরণ, গুণগত বিশ্লেষণ, ক্রোমাটোগ্রাফি, দ্রাবক নিষ্কাশন]। ২য় পত্র অধ্যায়-০৩: পরিমাণগত রসায়ন (ক্রোমাটোগ্রাফিক অংশ)।"],
    ["C-04", "১ম পত্র অধ্যায়-০৩: মৌলের পর্যায়বৃত্ত ধর্ম ও রাসায়নিক বন্ধন (পর্যায়বৃত্ত ধর্ম পর্যন্ত) [পর্যায় সারণি, ব্লক মৌলসমূহের ধর্ম, জটিল যৌগের সংকরায়ণ, অম্ল-ক্ষারক ধর্ম, পর্যায়বৃত্ত ধর্ম]।", "১ম পত্র অধ্যায়-০৩: মৌলের পর্যায়বৃত্ত ধর্ম ও রাসায়নিক বন্ধন (রাসায়নিক বন্ধন পর্যন্ত) [আয়নিক বন্ধন, সমযোজী বন্ধন, হাইব্রিডাইজেশন, পোলারিটি, পোলারায়ন, হাইড্রোজেন বন্ধন, ভ্যানডার ওয়ালস বন্ধন]।"],
    ["C-05", "২য় পত্র অধ্যায়-০৪: তড়িৎ রসায়ন [পরিবাহিতা, তড়িৎ বিশ্লেষণ কোষ, ফ্যারাডের সূত্র]।", "২য় পত্র অধ্যায়-০৪: তড়িৎ রসায়ন [তড়িৎ রাসায়নিক কোষ, কোষ বিভব, নার্নস্টের সমীকরণ, ব্যাটারি ও ফুয়েল সেল]। ১ম পত্র অধ্যায়-০৫: কর্মমুখী রসায়ন।"],
    ["C-06", "২য় পত্র অধ্যায়-০১: পরিবেশ রসায়ন [গ্যাস সূত্রসমূহ, আদর্শ ও বাস্তব গ্যাস]", "২য় পত্র অধ্যায়-০১: পরিবেশ রসায়ন [ব্যাপন সূত্র, ডাল্টনের আংশিক চাপ সূত্র, গ্যাসের গতিতত্ত্ব, পানির বিশুদ্ধতার মানদণ্ড, দূষক]। ২য় পত্র অধ্যায়-০৫: অর্থনৈতিক রসায়ন।"],
    ["C-07", "২য় পত্র অধ্যায়-০২: জৈব রসায়ন [জৈব যৌগ ও তার শ্রেণিবিভাগ, সমগোত্রীয় শ্রেণি, কার্যকরীমূলক, নামকরণ, গাঠনিক সমাণুতা]", "২য় পত্র অধ্যায়-০২: জৈব রসায়ন [স্টেরিও সমাণুতা, বিকারক ও বন্ধন বিভাজন]"],
    ["C-08", "২য় পত্র অধ্যায়-০২: জৈব রসায়ন [অ্যালকেন, অ্যালকিন, অ্যালকাইন]", "২য় পত্র অধ্যায়-০২: জৈব রসায়ন [অ্যারোমেটিসিটি, হাকেল তত্ত্ব, বেনজিন ও তার জাতক, টলুইন]"],
    ["C-09", "২য় পত্র অধ্যায়-০২: জৈব রসায়ন [অ্যালকাইল হ্যালাইড, অ্যারাইল হ্যালাইড]", "২য় পত্র অধ্যায়-০২: জৈব রসায়ন [অ্যালকোহল, ইথার ও ফেনল]"],
    ["C-10", "২য় পত্র অধ্যায়-০২: জৈব রসায়ন [অ্যালডিহাইড, কিটোন]", "২য় পত্র অধ্যায়-০২: জৈব রসায়ন [জৈব এসিড ও এর জাতকসমূহ, অ্যামিন, বায়োপলিমার, IR Spectroscopy, পলিমার]"],
  ]},
  { id: "math", bn: "গণিত", en: "Math", color: "#6366F1", items: [
    ["M-01", "১ম পত্র অধ্যায়-০৩: সরলরেখা [স্থানাঙ্ক ব্যবস্থা থেকে সরলরেখার সমীকরণ পর্যন্ত]।", "১ম পত্র অধ্যায়-০৩: সরলরেখা [বাকি অংশ]। ২য় পত্র অধ্যায়-০২: যোগাশ্রয়ী প্রোগ্রাম।"],
    ["M-02", "১ম পত্র অধ্যায়-০৪: বৃত্ত।", "২য় পত্র অধ্যায়-০৩: জটিল সংখ্যা।"],
    ["M-03", "২য় পত্র অধ্যায়-০৬: কনিক [কনিক শনাক্তকরণ, পরাবৃত্ত, উপবৃত্ত]।", "২য় পত্র অধ্যায়-০৬: কনিক [অধিবৃত্ত, অসীমতট, স্পর্শক]। ১ম পত্র অধ্যায়-০১: বাস্তব সংখ্যা ও অসমতা।"],
    ["M-04", "১ম পত্র অধ্যায়-০৫: বিন্যাস ও সমাবেশ।", "২য় পত্র অধ্যায়-১০: বিস্তার পরিমাপ ও সম্ভাবনা।"],
    ["M-05", "২য় পত্র অধ্যায়-০৪: বহুপদী ও বহুপদী সমীকরণ।", "২য় পত্র অধ্যায়-০৫: দ্বিপদী বিস্তৃতি।"],
    ["M-06", "১ম পত্র অধ্যায়-০৭: সংযুক্ত কোণের ত্রিকোণমিতিক অনুপাত।", "১ম পত্র অধ্যায়-০৬: ত্রিকোণমিতিক অনুপাত। ২য় পত্র অধ্যায়-০৭: বিপরীত ত্রিকোণমিতিক ফাংশন ও ত্রিকোণমিতিক সমীকরণ।"],
    ["M-07", "১ম পত্র অধ্যায়-০৯: অন্তরীকরণ [সীমার অস্তিত্ব থেকে শুরু করে পর্যায়ক্রমিক অন্তরীকরণের আগ পর্যন্ত]", "১ম পত্র অধ্যায়-০৯: অন্তরীকরণ [পর্যায়ক্রমিক অন্তরীকরণ থেকে শুরু করে গুরুমান ও লঘুমান পর্যন্ত]"],
    ["M-08", "১ম পত্র অধ্যায়-১০: যোগজীকরণ [অনির্দিষ্ট যোগজের সকল টাইপ]", "১ম পত্র অধ্যায়-১০: যোগজীকরণ [নির্দিষ্ট যোগজ ও যোগজীকরণের মাধ্যমে ক্ষেত্রফল নির্ণয়]"],
    ["M-09", "১ম পত্র অধ্যায়-০১: ম্যাট্রিক্স ও নির্ণায়ক।", "১ম পত্র অধ্যায়-০৮: স্থিতিবিদ্যা।"],
    ["M-10", "১ম পত্র অধ্যায়-০২: ভেক্টর, ১ম পত্র অধ্যায়-০৮: ফাংশন ও ফাংশনের লেখচিত্র। ২য় পত্র অধ্যায়-০৯: সমতলে বস্তুকণার গতি [বেগের সামান্তরিকের সূত্র থেকে নদী পারাপার পর্যন্ত]", "২য় পত্র অধ্যায়-০৯: সমতলে বস্তুকণার গতি [গতির সূত্রাবলি থেকে প্রাস পর্যন্ত]"],
  ]},
  { id: "biology", bn: "জীববিজ্ঞান", en: "Biology", color: "#F59E0B", items: [
    ["Bio-01", "২য় পত্র অধ্যায়-০৪: মানব শারীরতত্ত্ব — রক্ত ও সঞ্চালন (হৃদরোগের আগ পর্যন্ত)।", "২য় পত্র অধ্যায়-০৪: মানব শারীরতত্ত্ব — রক্ত ও সঞ্চালন (হৃদরোগ থেকে শেষ পর্যন্ত)। ২য় পত্র অধ্যায়-০৫: মানব শারীরতত্ত্ব — শ্বসন ও শ্বাসক্রিয়া।"],
    ["Bio-02", "২য় পত্র অধ্যায়-০২: প্রাণীর পরিচিতি (হাইড্রা, রুই মাছ)।", "২য় পত্র অধ্যায়-০২: প্রাণীর পরিচিতি (ঘাসফড়িং)।"],
    ["Bio-03", "১ম পত্র অধ্যায়-০৯: উদ্ভিদ শারীরতত্ত্ব (খনিজ লবণ পরিশোষণ, প্রস্বেদন, সালোকসংশ্লেষণ)।", "১ম পত্র অধ্যায়-০৯: উদ্ভিদ শারীরতত্ত্ব (শ্বসন)। ১ম পত্র অধ্যায়-১০: উদ্ভিদ প্রজনন।"],
    ["Bio-04", "২য় পত্র অধ্যায়-০১: প্রাণীর বিভক্ততা ও শ্রেণিবিন্যাস। ২য় পত্র অধ্যায়-১১: জিনতত্ত্ব ও বিবর্তন (বিবর্তন অংশ)।", "২য় পত্র অধ্যায়-১০: মানবদেহের প্রতিরক্ষা। ২য় পত্র অধ্যায়-১১: জিনতত্ত্ব ও বিবর্তন (জিনতত্ত্ব অংশ)।"],
    ["Bio-05", "১ম পত্র অধ্যায়-০৩: কোষ রসায়ন।", "১ম পত্র অধ্যায়-০৭: নগ্নবীজী ও আবৃতবীজী উদ্ভিদ। ১ম পত্র অধ্যায়-০৮: টিস্যু ও টিস্যুতন্ত্র।"],
    ["Bio-06", "২য় পত্র অধ্যায়-০৩: মানব শারীরতত্ত্ব — পরিপাক ও শোষণ (পরিপাকে স্নায়ুতন্ত্র ও হরমোনের ভূমিকার আগ পর্যন্ত)।", "২য় পত্র অধ্যায়-০৩: মানব শারীরতত্ত্ব — পরিপাক ও শোষণ (পরিপাকে স্নায়ুতন্ত্র ও হরমোনের ভূমিকা থেকে শেষ পর্যন্ত)। ২য় পত্র অধ্যায়-০৬: মানব শারীরতত্ত্ব — বর্জ্য ও নিষ্কাশন।"],
    ["Bio-07", "২য় পত্র অধ্যায়-০৮: মানব শারীরতত্ত্ব — সমন্বয় ও নিয়ন্ত্রণ (স্নায়বিক সমন্বয়, চোখ)।", "২য় পত্র অধ্যায়-০৮: মানব শারীরতত্ত্ব — সমন্বয় ও নিয়ন্ত্রণ (কান, রাসায়নিক সমন্বয়)। ২য় পত্র অধ্যায়-১২: প্রাণীর আচরণ।"],
    ["Bio-08", "১ম পত্র অধ্যায়-০১: কোষ ও এর গঠন (ট্রান্সক্রিপশনের আগ পর্যন্ত)", "১ম পত্র অধ্যায়-০১: কোষ ও এর গঠন (ট্রান্সক্রিপশন, ট্রান্সলেশন, জিন)। ১ম পত্র অধ্যায়-০২: কোষ বিভাজন। ১ম পত্র অধ্যায়-১২: জীবের পরিবেশ, বিস্তার ও সংরক্ষণ।"],
    ["Bio-09", "১ম পত্র অধ্যায়-০৪: অণুজীব।", "১ম পত্র অধ্যায়-০৫: শৈবাল ও ছত্রাক। ১ম পত্র অধ্যায়-০৬: ব্রায়োফাইটা ও টেরিডোফাইটা।"],
    ["Bio-10", "২য় পত্র অধ্যায়-০৭: মানব শারীরতত্ত্ব — চলন ও অঙ্গচালনা।", "২য় পত্র অধ্যায়-০৯: মানব জীবনের ধারাবাহিকতা। ১ম পত্র অধ্যায়-১১: জীবপ্রযুক্তি।"],
  ]},
];
const ROUTINE_LESSONS = [];
ROUTINE_SUBJECTS.forEach((sub) => {
  sub.items.forEach((it) => {
    ROUTINE_LESSONS.push({ id: it[0] + "-1", code: it[0], part: 1, partLabel: "Part-01", subjectId: sub.id, topic: it[1] });
    ROUTINE_LESSONS.push({ id: it[0] + "-2", code: it[0], part: 2, partLabel: "Part-02", subjectId: sub.id, topic: it[2] });
  });
});
function routineSubject(id) { return ROUTINE_SUBJECTS.find((x) => x.id === id); }
function routineSubjectName(sub) { return isBn() ? sub.bn : sub.en; }
function routineStats() {
  const tk = todayKey();
  const bySub = {}; let done = 0, today = 0, next = null;
  ROUTINE_SUBJECTS.forEach((s) => { bySub[s.id] = { done: 0, total: s.items.length * 2 }; });
  if (!S.routine || typeof S.routine !== "object") S.routine = {};
  for (const l of ROUTINE_LESSONS) {
    const rec = S.routine[l.id];
    if (rec) { done++; bySub[l.subjectId].done++; if (rec.dateKey === tk) today++; }
    else if (!next) next = l;
  }
  return { done, total: ROUTINE_LESSONS.length, today, next, bySub, pct: ROUTINE_LESSONS.length ? Math.round((done / ROUTINE_LESSONS.length) * 100) : 0 };
}

/* ---------------- metrics (mirrors the Android StudyMetrics) ---------------- */
function subjectById(id) { return S.subjects.find((x) => x.id === id); }
function subjectName(s) { if (!s) return "—"; return isBn() && s.nameBn ? s.nameBn : s.name; }
function topicById(id) { return S.topics.find((x) => x.id === id); }
function minutesOn(dateKey, subjectId) {
  let sec = 0, man = 0;
  for (const s of S.sessions) if (s.dateKey === dateKey && (!subjectId || s.subjectId === subjectId)) sec += Number(s.durationSeconds) || 0;
  for (const m of S.manual) if (m.dateKey === dateKey && (!subjectId || m.subjectId === subjectId)) man += Number(m.durationMinutes) || 0;
  return sec / 60 + man;
}
function lastNDaysMinutes(n, subjectId) { return lastNDays(n).map((k) => ({ key: k, minutes: minutesOn(k, subjectId) })); }
function computeMetrics() {
  const tk = todayKey();
  const target = Number(S.profile.dailyTargetMinutes) || 360;
  const todayMin = minutesOn(tk);
  const series7 = lastNDaysMinutes(7);
  const weekly = series7.reduce((a, x) => a + x.minutes, 0);
  const monthly = lastNDaysMinutes(30).reduce((a, x) => a + x.minutes, 0);
  let streak = 0, cursor = tk;
  if (minutesOn(cursor) <= 0) cursor = addDaysKey(cursor, -1);
  while (minutesOn(cursor) > 0) { streak++; cursor = addDaysKey(cursor, -1); }
  const consistency7 = series7.filter((x) => x.minutes > 0).length;
  const todayTasks = S.tasks.filter((x) => x.scheduledDate === tk);
  const subjSums = S.subjects.map((sub) => {
    const myTopics = S.topics.filter((x) => x.subjectId === sub.id);
    const done = myTopics.filter((x) => x.status === "COMPLETED").length;
    const rev = myTopics.filter((x) => x.status === "REVISION_REQUIRED").length;
    const w7 = lastNDaysMinutes(7, sub.id).reduce((a, x) => a + x.minutes, 0);
    return { subject: sub, last7: w7, today: minutesOn(tk, sub.id), totalTopics: myTopics.length, completedTopics: done, revisionTopics: rev };
  });
  const totalTopics = S.topics.length;
  const completedTopics = S.topics.filter((x) => x.status === "COMPLETED").length;
  const revisionTopics = S.topics.filter((x) => x.status === "REVISION_REQUIRED").length;
  let avgAcc = 0, avgScore = 0;
  if (S.mocks.length) {
    avgScore = S.mocks.reduce((a, m) => a + (m.totalMarks > 0 ? (m.obtainedMarks / m.totalMarks) * 100 : 0), 0) / S.mocks.length;
    const withAtt = S.mocks.filter((m) => (m.correctCount + m.wrongCount) > 0);
    avgAcc = withAtt.length ? withAtt.reduce((a, m) => a + (m.correctCount / (m.correctCount + m.wrongCount)) * 100, 0) / withAtt.length : avgScore;
  }
  const syllabusScore = totalTopics ? completedTopics / totalTopics : 0;
  const weeklyTarget = Math.max(target * 7, 60);
  const targetScore = Math.min(1, weekly / weeklyTarget);
  const consistencyScore = consistency7 / 7;
  const mockScore = S.mocks.length ? Math.min(1, Math.max(0, avgAcc / 100)) : 0;
  let weighted;
  if (S.mocks.length && totalTopics > 0) weighted = syllabusScore * 0.35 + targetScore * 0.30 + consistencyScore * 0.15 + mockScore * 0.20;
  else if (totalTopics > 0) weighted = syllabusScore * 0.40 + targetScore * 0.40 + consistencyScore * 0.20;
  else weighted = targetScore * 0.65 + consistencyScore * 0.35;
  const readiness = Math.round(weighted * 100);
  let weakest = null, weakestVal = Infinity;
  for (const sm of subjSums) {
    const tm = Math.max((Number(sm.subject.targetHoursWeekly) || 0) * 60, 60);
    const adherence = Math.min(2, sm.last7 / tm);
    const v = adherence - sm.revisionTopics * 0.25;
    if (v < weakestVal) { weakestVal = v; weakest = sm; }
  }
  const upcoming = S.exams.filter((e) => daysBetween(tk, e.examDate) >= 0).sort((a, b) => a.examDate.localeCompare(b.examDate));
  return {
    tk, target, todayMin, streak, consistency7, series7, weekly, monthly,
    todayTasksTotal: todayTasks.length, todayTasksDone: todayTasks.filter((x) => x.status === "COMPLETED").length,
    subjSums, totalTopics, completedTopics, revisionTopics, avgAcc, avgScore,
    readiness, weakest, nextExam: upcoming[0] || null,
    parts: { syllabus: syllabusScore * 100, target: targetScore * 100, consistency: consistencyScore * 100, mock: mockScore * 100 },
  };
}
let M = null;

/* ---------------- toast & sheet ---------------- */
let toastTimer = null;
function toast(msg) {
  const el = $("#toast"); el.textContent = msg; el.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}
function openSheet(title, html) {
  $("#sheetTitle").textContent = title;
  $("#sheetBody").innerHTML = html;
  $("#sheetBackdrop").hidden = false;
}
function closeSheet() { $("#sheetBackdrop").hidden = true; $("#sheetBody").innerHTML = ""; }
let confirmResolver = null;
function openConfirm(msg) {
  return new Promise((res) => {
    confirmResolver = res;
    openSheet(t("confirmTitle"), `<p style="margin:4px 0 16px">${esc(msg)}</p>
      <div class="btn-row" style="justify-content:flex-end">
        <button class="btn" type="button" id="cfNo">${esc(t("cancel"))}</button>
        <button class="btn primary" type="button" id="cfYes">${esc(t("delete"))}</button>
      </div>`);
    $("#cfYes").addEventListener("click", () => { closeSheet(); const r = confirmResolver; confirmResolver = null; r && r(true); });
    $("#cfNo").addEventListener("click", () => { closeSheet(); const r = confirmResolver; confirmResolver = null; r && r(false); });
  });
}

/* ---------------- i18n apply & theme ---------------- */
function applyI18n() {
  document.documentElement.lang = isBn() ? "bn" : "en";
  $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $$("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  document.title = isBn() ? "Admission Tracker — এডমিশন ট্র্যাকার" : "Admission Tracker";
}
function applyTheme(mode) {
  S.profile.themeMode = mode;
  document.documentElement.dataset.theme = mode === "light" ? "light" : "dark";
  $("#btnTheme").textContent = mode === "light" ? "☀️" : "🌙";
  setSeg("setTheme", mode === "light" ? "light" : "dark");
}
function segVal(id) { const el = document.getElementById(id); const on = el && el.querySelector("button.on"); return on ? on.dataset.val : ""; }
function setSeg(id, val) { const el = document.getElementById(id); if (!el) return; $$("button", el).forEach((b) => b.classList.toggle("on", b.dataset.val === val)); }
function wireSeg(id, onChange) {
  const el = document.getElementById(id); if (!el) return;
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-val]"); if (!b) return;
    $$("button", el).forEach((x) => x.classList.toggle("on", x === b));
    if (onChange) onChange(b.dataset.val);
  });
}

/* ---------------- selects ---------------- */
function fillSubjectSelect(el, includeEmpty) {
  if (!el) return;
  const cur = el.value;
  el.innerHTML = (includeEmpty ? `<option value="">${esc(t("allSubjects"))}</option>` : "") +
    S.subjects.map((s) => `<option value="${esc(s.id)}">${esc(subjectName(s))}</option>`).join("") +
    (S.subjects.length ? "" : `<option value="">${esc(t("noSubjectsYet"))}</option>`);
  if (cur && S.subjects.some((s) => s.id === cur)) el.value = cur;
}
function fillAllSelects() {
  fillSubjectSelect($("#t_subject")); fillSubjectSelect($("#top_subject"));
  fillSubjectSelect($("#timerSubject")); fillSubjectSelect($("#m_subject"));
  fillTopicSelect();
  fillManualTopics();
}
function fillTopicSelect() {
  const subj = $("#timerSubject"), top = $("#timerTopic");
  if (!subj || !top) return;
  const cur = top.value;
  const mine = S.topics.filter((x) => x.subjectId === subj.value);
  top.innerHTML = `<option value="">${esc(t("selectTopicOptional"))}</option>` +
    mine.map((x) => `<option value="${esc(x.id)}">${esc(x.chapterName)} — ${esc(x.title)}</option>`).join("");
  if (cur && mine.some((x) => x.id === cur)) top.value = cur;
}

/* ---------------- ring helper ---------------- */
const CIRC = 326.7;
function ringSet(circleEl, frac) {
  if (!circleEl) return;
  const f = Math.max(0, Math.min(1, Number(frac) || 0));
  circleEl.style.strokeDashoffset = String(CIRC * (1 - f));
}

/* ---------------- dashboard ---------------- */
function greeting() {
  const h = new Date().getHours();
  if (h < 12) return t("greetMorning"); if (h < 17) return t("greetAfternoon"); if (h < 20) return t("greetEvening"); return t("greetNight");
}
function renderDashboard() {
  const tk = M.tk;
  $("#greetDate").textContent = dateLong(tk);
  $("#greetName").textContent = greeting() + ", " + (S.profile.displayName || "");
  $("#todayChip").textContent = dateLong(tk);
  $("#heroExamChip").textContent = "🎯 " + (S.profile.targetExam || "BUET");
  $("#heroStreakChip").textContent = "🔥 " + num(M.streak) + (isBn() ? " দিনের স্ট্রিক" : "-day streak");
  const _sc = $("#streakChipTop"); if (_sc) _sc.textContent = "🔥 " + num(M.streak);
  $("#readinessScore").textContent = num(M.readiness);
  ringSet($("#readinessRing"), M.readiness / 100);
  const rb = [
    [t("rbSyllabus"), M.parts.syllabus], [t("rbTarget"), M.parts.target],
    [t("rbConsistency"), M.parts.consistency], [t("rbMock"), M.parts.mock],
  ];
  $("#readinessBars").innerHTML = rb.map((r) =>
    `<div class="rb-row"><span>${esc(r[0])}</span><div class="bar"><div class="bar-fill" style="width:${Math.round(r[1])}%"></div></div><span class="rb-val">${num(Math.round(r[1]))}%</span></div>`).join("");
  $("#weakLine").textContent = M.weakest
    ? t("weakLine", { s: subjectName(M.weakest.subject), r: num(M.weakest.totalTopics ? Math.round((M.weakest.revisionTopics / M.weakest.totalTopics) * 100) : 0) })
    : t("noWeak");
  // stats
  const pct = M.target > 0 ? Math.min(100, Math.round((M.todayMin / M.target) * 100)) : 0;
  $("#statTodayMin").textContent = fmtMin(M.todayMin);
  $("#statTodayBar").style.width = pct + "%";
  $("#statTodayTarget").textContent = M.todayMin >= M.target ? t("goalDoneToday") : t("targetToday", { p: num(pct) }) + " · " + t("remainingToday", { m: fmtMin(M.target - M.todayMin) });
  $("#statTasks").textContent = num(M.todayTasksDone) + "/" + num(M.todayTasksTotal);
  $("#statTasksBar").style.width = (M.todayTasksTotal ? Math.round((M.todayTasksDone / M.todayTasksTotal) * 100) : 0) + "%";
  $("#statTasksSub").textContent = t("tasksSub", { d: num(M.todayTasksDone), t: num(Math.max(0, M.todayTasksTotal - M.todayTasksDone)) });
  $("#statWeek").textContent = fmtHoursShort(M.weekly);
  $("#statWeekAvg").textContent = t("weekAvgSub", { m: fmtMin(M.weekly / 7) });
  $("#statConsistency").textContent = num(M.consistency7) + "/7";
  $("#statStreakSub").textContent = M.streak > 0 ? t("streakSub", { n: num(M.streak) }) : t("noStreak");
  // weekly chart
  const max7 = Math.max(60, ...M.series7.map((x) => x.minutes));
  $("#weekChart").innerHTML = M.series7.map((x) => {
    const hgt = Math.max(3, Math.round((x.minutes / max7) * 100));
    return `<div class="wbar-wrap"><span class="wbar-val">${x.minutes > 0 ? fmtHoursShort(x.minutes) : ""}</span><div class="wbar${x.key === tk ? " today" : ""}" style="height:${hgt}%"></div></div>`;
  }).join("");
  $("#weekLabels").innerHTML = M.series7.map((x) => `<span>${esc(dayShort(x.key))}</span>`).join("");
  // next exam
  const ne = $("#nextExamCard");
  if (M.nextExam) {
    const dl = daysBetween(tk, M.nextExam.examDate);
    const label = dl === 0 ? t("examToday") : t("daysLeft", { n: num(dl) });
    ne.innerHTML = `<div class="row-item"><div class="row-main"><div class="row-title">${esc(M.nextExam.name)}</div>
      <div class="row-sub">${esc(M.nextExam.category)} · ${esc(dateLong(M.nextExam.examDate))}${M.nextExam.notes ? " · " + esc(M.nextExam.notes) : ""}</div></div>
      <div class="exam-days">${label}<small>${esc(num(M.nextExam.examDate.split("-")[2]))} ${esc(t("monthNames").split(",")[Number(M.nextExam.examDate.split("-")[1]) - 1])}</small></div></div>`;
  } else ne.innerHTML = `<p class="empty">${esc(t("noExam"))}</p>`;
  // subject list
  const sl = $("#subjectList");
  if (!M.subjSums.length) sl.innerHTML = `<p class="empty">${esc(t("noSubjectsYet"))} <button class="link-btn" type="button" data-goto="profile">${esc(t("loadStarterCta"))}</button></p>`;
  else sl.innerHTML = M.subjSums.map((sm) => {
    const pctS = sm.totalTopics ? Math.round((sm.completedTopics / sm.totalTopics) * 100) : 0;
    return `<div class="row-item"><span class="dot" style="background:${esc(sm.subject.colorHex)}"></span>
      <div class="row-main"><div class="row-title">${esc(subjectName(sm.subject))}</div>
      <div class="row-sub">${esc(t("topicsDoneOf", { d: num(sm.completedTopics), t: num(sm.totalTopics) }))} · ${esc(t("todayMinSub", { m: fmtMin(sm.today) }))}${sm.revisionTopics ? " · " + esc(t("revisionsLeft", { n: num(sm.revisionTopics) })) : ""}</div>
      <div class="subj-bar"><div style="width:${pctS}%;background:${esc(sm.subject.colorHex)}"></div></div></div>
      <b>${num(pctS)}%</b></div>`;
  }).join("");
  // today's tasks
  const tt = S.tasks.filter((x) => x.scheduledDate === tk).sort((a, b) => b.createdAtMillis - a.createdAtMillis);
  $("#todayTasksList").innerHTML = tt.length ? tt.map(taskRowHtml).join("") : `<p class="empty">${esc(t("noTasksToday"))}</p>`;
}

/* ---------------- routine tracker ---------------- */
let routineFilter = "all";
let routinePendingOnly = false;
let routineQuery = "";
function renderRoutine() {
  const list = $("#routineList"); if (!list) return;
  if (!S.routine || typeof S.routine !== "object") S.routine = {};
  const st = routineStats();
  // summary card (routine view)
  const op = $("#routineOverallPct"); if (op) op.textContent = num(st.pct) + "%";
  const ob = $("#routineOverallBar"); if (ob) ob.style.width = st.pct + "%";
  $("#routineOverallText").textContent = t("routineLessonsDone", { d: num(st.done), t: num(st.total) }) + " · " + num(st.pct) + "%";
  $("#routineTodayText").textContent = t("routineTodayDone", { n: num(st.today) });
  const nxBox = $("#routineNextBox");
  if (st.next) {
    const next3 = ROUTINE_LESSONS.filter((l) => !S.routine[l.id]).slice(0, 3);
    nxBox.innerHTML = `<span class="pill">${esc(t("routineNext"))}</span>` + next3.map((l) => {
      const s2 = routineSubject(l.subjectId);
      return `<div class="rt-next-row"><button type="button" class="rt-check sm" data-action="routine-toggle" data-id="${esc(l.id)}" aria-label="${esc(l.partLabel)}"></button><div class="rt-topic"><b>${esc(l.code)} · ${esc(l.partLabel)}</b> <span class="muted">— ${esc(routineSubjectName(s2))}: ${esc(l.topic)}</span></div></div>`;
    }).join("");
  } else nxBox.innerHTML = `<span class="pill done">✓</span> ${esc(t("routineAllDone"))}`;
  // home widget
  const hp = $("#routineHomePct");
  if (hp) {
    hp.textContent = num(st.pct) + "%";
    $("#routineHomeBar").style.width = st.pct + "%";
    $("#routineHomeText").textContent = t("routineHomeText", { d: num(st.done), t: num(st.total), n: num(st.today) }) + planHomeSuffix();
    $("#routineNextText").innerHTML = st.next
      ? `${esc(t("routineNext"))}: <b>${esc(st.next.code)} ${esc(st.next.partLabel)}</b> — ${esc(st.next.topic)}`
      : esc(t("routineAllDone"));
  }
  // filter chips
  const fc = $("#routineFilters");
  if (fc) {
    fc.innerHTML = [`<button type="button" class="chip${routineFilter === "all" ? " on" : ""}" data-rt-filter="all">${esc(t("routineFilterAll"))}</button>`]
      .concat(ROUTINE_SUBJECTS.map((s) => `<button type="button" class="chip${routineFilter === s.id ? " on" : ""}" data-rt-filter="${s.id}"><span class="dot" style="background:${s.color}"></span>${esc(routineSubjectName(s))}</button>`))
      .concat([`<button type="button" class="chip${routinePendingOnly ? " on" : ""}" data-rt-pending="1">☐ ${esc(t("routinePendingOnly"))}</button>`]).join("");
  }
  // subject sections
  let html = "";
  ROUTINE_SUBJECTS.forEach((sub) => {
    if (routineFilter !== "all" && routineFilter !== sub.id) return;
    const bs = st.bySub[sub.id];
    const spct = bs.total ? Math.round((bs.done / bs.total) * 100) : 0;
    const q = routineQuery;
    const subMatch = !!q && (sub.bn.includes(q) || sub.en.toLowerCase().includes(q));
    let groups = "";
    sub.items.forEach((it) => {
      const rows = it.slice(1).map((topic, i) => {
        const lid = it[0] + "-" + (i + 1);
        return { lid, partLabel: i === 0 ? "Part-01" : "Part-02", topic, rec: S.routine[lid] };
      }).filter((r) => !(routinePendingOnly && r.rec)).filter((r) => !q || subMatch || r.topic.toLowerCase().includes(q) || it[0].toLowerCase().includes(q));
      if (!rows.length) return;
      const doneN = it.slice(1).filter((_, i) => S.routine[it[0] + "-" + (i + 1)]).length;
      groups += `<div class="rt-code-group">
        <div class="rt-code-head"><span class="rt-code">${esc(it[0])}</span><span class="pill${doneN === 2 ? " done" : ""}">${num(doneN)}/2 ✓</span></div>
        ${rows.map((r) => `<div class="rt-lesson${r.rec ? " done" : ""}">
          <button type="button" class="rt-check${r.rec ? " on" : ""}" data-action="routine-toggle" data-id="${esc(r.lid)}" aria-label="${esc(r.partLabel)}">${r.rec ? "✓" : ""}</button>
          <span class="pill rt-part">${esc(r.partLabel)}</span>
          <div class="rt-topic">${esc(r.topic)}${r.rec ? `<div class="rt-date">✓ ${esc(t("routineDoneOn", { d: dateLong(r.rec.dateKey) }))}</div>` : ""}</div>
          <button type="button" class="mini-btn" data-action="routine-task" data-id="${esc(r.lid)}" title="${esc(t("routineAddTask"))}">＋</button>
        </div>`).join("")}
      </div>`;
    });
    if (!groups) return;
    html += `<div class="card rt-subject">
      <div class="card-head"><h2><span class="dot" style="background:${sub.color}"></span>${esc(routineSubjectName(sub))}</h2><span class="pill">${num(bs.done)}/${num(bs.total)} ${esc(isBn() ? "শেষ" : "done")}</span></div>
      <div class="bar"><div class="bar-fill" style="width:${spct}%;background:${sub.color}"></div></div>
      ${groups}
    </div>`;
  });
  list.innerHTML = html || `<div class="card"><p class="empty">${esc(t("routineAllDone"))}</p></div>`;
}

/* ---------------- tasks ---------------- */
function taskRowHtml(x) {
  const sub = subjectById(x.subjectId);
  const priCls = x.priority === "HIGH" ? "high" : "";
  const stPill = x.status === "COMPLETED" ? `<span class="pill done">✓ ${esc(t("taskDone"))}</span>`
    : x.status === "MISSED" ? `<span class="pill missed">✕ ${esc(t("taskMissed"))}</span>`
    : `<span class="pill ${priCls}">${x.priority === "HIGH" ? "🔴" : x.priority === "LOW" ? "🟢" : "🟡"} ${esc(t("taskPending"))}</span>`;
  return `<div class="row-item">
    <div class="row-main"><div class="row-title${x.status === "COMPLETED" ? " done" : ""}">${esc(x.title)}</div>
    <div class="row-sub">${sub ? esc(subjectName(sub)) + " · " : ""}${esc(fmtMin(x.plannedMinutes))}${x.deadlineDate ? " · ⏰ " + esc(x.deadlineDate) : ""}</div></div>
    ${stPill}
    <div class="row-actions">
      ${x.status !== "COMPLETED" ? `<button class="mini-btn ok" type="button" data-action="task-complete" data-id="${esc(x.id)}" title="${esc(t("markDone"))}">✓</button>` : ""}
      ${x.status === "MISSED" ? `<button class="mini-btn" type="button" data-action="task-tomorrow" data-id="${esc(x.id)}" title="${esc(t("moveTomorrow"))}">↻</button>` : ""}
      <button class="mini-btn" type="button" data-action="task-edit" data-id="${esc(x.id)}" title="${esc(t("edit"))}">✏️</button>
      <button class="mini-btn del" type="button" data-action="task-delete" data-id="${esc(x.id)}">🗑️</button>
    </div></div>`;
}
function renderTasks() {
  const dateVal = $("#t_date").value || M.tk;
  const list = S.tasks.filter((x) => x.scheduledDate === dateVal).sort((a, b) => {
    const rank = (s) => (s === "PENDING" ? 0 : s === "MISSED" ? 1 : 2);
    return rank(a.status) - rank(b.status) || b.createdAtMillis - a.createdAtMillis;
  });
  $("#taskListTitle").textContent = dateLong(dateVal) + " — " + t("todayTasksLabel");
  $("#taskList").innerHTML = list.length ? list.map(taskRowHtml).join("") : `<p class="empty">${esc(t("noTasks"))}</p>`;
  const missedToday = S.tasks.filter((x) => x.status === "MISSED" && x.scheduledDate <= M.tk);
  const banner = $("#missedBanner");
  if (missedToday.length) { banner.hidden = false; $("#missedText").textContent = num(missedToday.length) + " " + t("missedTasksWord") + " — " + t("moveMissedTomorrow"); }
  else banner.hidden = true;
}

/* ---------------- syllabus ---------------- */
let sylSubjectId = "";
function renderSyllabus() {
  const chips = $("#sylSubjectChips");
  const all = [{ id: "", name: t("allSubjects"), colorHex: "#94a3b8" }, ...S.subjects];
  chips.innerHTML = all.map((s) => `<button type="button" class="chip${s.id === sylSubjectId ? " on" : ""}" data-action="syl-subject" data-id="${esc(s.id)}"><span class="dot" style="display:inline-block;background:${esc(s.colorHex)}"></span> ${esc(s.name === t("allSubjects") ? s.name : subjectName(s))}</button>`).join("");
  const topSub = $("#top_subject"); if (topSub && sylSubjectId) topSub.value = sylSubjectId;
  let topics = S.topics.slice().sort((a, b) => a.subjectId.localeCompare(b.subjectId) || a.chapterName.localeCompare(b.chapterName) || a.createdAtMillis - b.createdAtMillis);
  if (sylSubjectId) topics = topics.filter((x) => x.subjectId === sylSubjectId);
  const wrap = $("#topicList");
  if (!topics.length) { wrap.innerHTML = `<p class="empty">${esc(t("noTopicsYet"))}</p>`; return; }
  const groups = {};
  topics.forEach((x) => { const k = x.subjectId + "|" + x.chapterName; (groups[k] = groups[k] || []).push(x); });
  wrap.innerHTML = Object.keys(groups).sort().map((k) => {
    const parts = k.split("|"), sub = subjectById(parts[0]);
    const rows = groups[k].map((x) => {
      const stCls = x.status === "COMPLETED" ? "done" : x.status === "REVISION_REQUIRED" ? "rev" : x.status === "IN_PROGRESS" ? "prog" : "";
      const stTxt = x.status === "COMPLETED" ? t("statusCompleted") : x.status === "REVISION_REQUIRED" ? t("statusRevisionRequired") : x.status === "IN_PROGRESS" ? t("statusInProgress") : t("statusNotStarted");
      return `<div class="row-item"><div class="row-main"><div class="row-title">${esc(x.title)}</div>
        <div class="row-sub">↻ ${esc(num(x.revisionCount))} ${esc(t("markRevised"))}${x.notes ? " · " + esc(x.notes) : ""}</div></div>
        <button class="pill ${stCls}" type="button" data-action="topic-cycle" data-id="${esc(x.id)}" title="Status">${esc(stTxt)}</button>
        <div class="row-actions"><button class="mini-btn ok" type="button" data-action="topic-rev" data-id="${esc(x.id)}" title="${esc(t("markRevised"))}">↻</button>
        <button class="mini-btn" type="button" data-action="topic-edit" data-id="${esc(x.id)}" title="${esc(t("edit"))}">✏️</button>
        <button class="mini-btn del" type="button" data-action="topic-delete" data-id="${esc(x.id)}">🗑️</button></div></div>`;
    }).join("");
    return `<div class="card" style="margin-top:12px"><div class="card-head"><h2><span class="dot" style="display:inline-block;background:${esc(sub ? sub.colorHex : "#94a3b8")}"></span> ${esc(sub ? subjectName(sub) : "")} · ${esc(parts[1])}</h2><span class="pill">${esc(num(groups[k].length))}</span></div>${rows}</div>`;
  }).join("");
}

/* ---------------- focus timer ---------------- */
let timer = null;
function defaultTimer() {
  return { mode: "POMODORO", phase: "focus", running: false, startedAt: 0, accumSec: 0, targetSec: 25 * 60, focusMin: 25, breakMin: 5, cycles: 0, subjectId: "", topicId: "" };
}
function timerTargetSec() {
  if (timer.mode === "STOPWATCH") return Infinity;
  if (timer.mode === "COUNTDOWN") return Math.max(60, (Number($("#cdMinutes").value) || 60) * 60);
  return (timer.phase === "break" ? timer.breakMin : timer.focusMin) * 60;
}
function timerElapsed() {
  if (!timer) return 0;
  return timer.accumSec + (timer.running ? Math.max(0, (Date.now() - timer.startedAt) / 1000) : 0);
}
function saveTimerDraft() { try { localStorage.setItem(TIMER_KEY, JSON.stringify(timer)); } catch (e) {} }
function loadTimerDraft() {
  try {
    const raw = localStorage.getItem(TIMER_KEY);
    if (!raw) return defaultTimer();
    const d = JSON.parse(raw);
    if (!d || !d.mode) return defaultTimer();
    const t = Object.assign(defaultTimer(), d);
    if (t.running) { t.accumSec = Math.min(t.targetSec || Infinity, timerElapsedOf(t)); t.running = false; t.startedAt = 0; }
    return t;
  } catch (e) { return defaultTimer(); }
}
function timerElapsedOf(t) { return (t.accumSec || 0) + (t.running ? Math.max(0, (Date.now() - (t.startedAt || 0)) / 1000) : 0); }
let timerInt = null;
function fmtClock(sec) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const p = (n) => String(n).padStart(2, "0");
  return (h > 0 ? h + ":" : "") + p(m) + ":" + p(s);
}
function updateTimerUI() {
  if (!timer) return;
  const el = timerElapsed();
  const tgt = timer.mode === "STOPWATCH" ? Infinity : timerTargetSec();
  const remain = timer.mode === "STOPWATCH" ? el : Math.max(0, tgt - el);
  $("#timerText").textContent = fmtClock(remain);
  const frac = timer.mode === "STOPWATCH" ? Math.min(1, el / 3600) : (tgt > 0 ? el / tgt : 0);
  ringSet($("#timerRingFg"), frac);
  const phaseEl = $("#timerPhase");
  if (timer.mode === "POMODORO") phaseEl.textContent = timer.phase === "break" ? t("phaseBreak") + " 🍵" : t("phaseFocus") + " 🍅";
  else if (timer.mode === "COUNTDOWN") phaseEl.textContent = t("modeCountdown");
  else phaseEl.textContent = t("modeStopwatch");
  const started = el > 0.5 || timer.running;
  const mainBtn = $("#btnTimerMain");
  mainBtn.querySelector("span").textContent = timer.running ? t("timerPause") : (started ? t("timerResume") : t("timerStart"));
  mainBtn.firstChild.textContent = timer.running ? "⏸️ " : "▶️ ";
  $("#btnTimerSave").hidden = !started;
  $("#btnTimerDiscard").hidden = !started;
  $("#cycleInfo").textContent = timer.mode === "POMODORO"
    ? t("cyclesDone", { n: num(timer.cycles) }) + (timer.running ? "" : (started ? " · " + t("pausedLabel") : " · " + t("readyLabel")))
    : (timer.running ? "▶ " + (started ? t("timerResume") : t("timerStart")) : started ? t("pausedLabel") : t("readyLabel"));
  $("#cdWrap").hidden = timer.mode !== "COUNTDOWN";
  $("#pomoWrap").hidden = timer.mode !== "POMODORO";
}
function startTicking() {
  if (timerInt) clearInterval(timerInt);
  timerInt = setInterval(() => {
    if (!timer || !timer.running) return;
    const el = timerElapsed();
    const tgt = timer.mode === "STOPWATCH" ? Infinity : timerTargetSec();
    if (el >= tgt) { onTimerComplete(); return; }
    updateTimerUI();
  }, 250);
}
function onTimerComplete() {
  const wasBreak = timer.mode === "POMODORO" && timer.phase === "break";
  timer.accumSec = timerTargetSec(); timer.running = false; timer.startedAt = 0;
  if (timer.mode === "POMODORO" && !wasBreak) {
    saveSession(true);
    timer.cycles++; timer.phase = "break"; timer.accumSec = 0; timer.startedAt = Date.now(); timer.running = true;
    toast(t("focusDoneNext", { n: num(timer.breakMin) }));
  } else if (wasBreak) {
    timer.phase = "focus"; timer.accumSec = 0;
    toast(t("breakDone"));
  } else {
    saveSession(true);
    toast(t("timerAutoSaved"));
    timer.accumSec = 0;
  }
  saveTimerDraft(); updateTimerUI(); startTicking();
}
function saveSession(auto) {
  const secs = Math.floor(timerElapsed());
  if (secs < 30) { if (!auto) toast(t("timerTooShort")); return false; }
  const complete = timer.mode === "STOPWATCH" ? true : secs >= timerTargetSec() * 0.9;
  S.sessions.push({
    id: uid("ses"), subjectId: timer.subjectId || (S.subjects[0] && S.subjects[0].id) || "",
    topicId: timer.topicId || "", mode: timer.mode, durationSeconds: secs,
    dateKey: todayKey(), status: complete ? "COMPLETED" : "INCOMPLETE", createdAtMillis: Date.now(),
  });
  if (timer.topicId) { const _tp = S.topics.find((x) => x.id === timer.topicId); if (_tp && _tp.status === "NOT_STARTED") _tp.status = "IN_PROGRESS"; }
  save(); refreshMetrics();
  if (!auto || timer.mode !== "POMODORO") toast(t("savedSession"));
  return true;
}
function timerMainToggle() {
  if (!timer) return;
  timer.subjectId = $("#timerSubject").value || timer.subjectId || "";
  timer.topicId = $("#timerTopic").value || "";
  if (timer.running) {
    timer.accumSec = timerElapsed(); timer.running = false; timer.startedAt = 0;
  } else {
    if (timer.mode !== "STOPWATCH" && timerElapsed() >= timerTargetSec()) timer.accumSec = 0;
    timer.running = true; timer.startedAt = Date.now();
  }
  saveTimerDraft(); updateTimerUI(); startTicking();
}
function timerSaveDiscard(saveIt) {
  if (saveIt) { if (saveSession(false)) { /* saved */ } }
  timer.accumSec = 0; timer.running = false; timer.startedAt = 0;
  if (timer.mode === "POMODORO") timer.phase = "focus";
  saveTimerDraft(); updateTimerUI(); startTicking();
}
function renderRecentLogs() {
  const items = [];
  S.sessions.forEach((s) => items.push({ kind: "session", id: s.id, subjectId: s.subjectId, topicId: s.topicId, dateKey: s.dateKey, minutes: (s.durationSeconds || 0) / 60, label: s.mode, createdAtMillis: s.createdAtMillis, status: s.status, range: (s.durationSeconds ? fmtClockHM(s.createdAtMillis - s.durationSeconds * 1000) + "–" + fmtClockHM(s.createdAtMillis) : "") }));
  S.manual.forEach((m) => items.push({ kind: "manual", id: m.id, subjectId: m.subjectId, topicId: m.topicId, dateKey: m.dateKey, minutes: m.durationMinutes || 0, label: m.note || m.sourceLabel || "", createdAtMillis: m.createdAtMillis, status: "", range: (m.startTime && m.endTime) ? m.startTime + "–" + m.endTime : "" }));
  items.sort((a, b) => b.createdAtMillis - a.createdAtMillis);
  const top = items.slice(0, 10);
  $("#recentLogs").innerHTML = top.length ? top.map((it) => {
    const sub = subjectById(it.subjectId), top2 = topicById(it.topicId);
    return `<div class="row-item"><span class="pill ${it.kind === "session" ? "prog" : ""}">${it.kind === "session" ? esc(t("sourceTimer")) : esc(t("sourceManual"))}</span>
      <div class="row-main"><div class="row-title">${esc(sub ? subjectName(sub) : "—")}${top2 ? " · " + esc(top2.title) : ""}</div>
      <div class="row-sub">${esc(it.dateKey === todayKey() ? t("todayWord") : it.dateKey)} · ${esc(fmtMin(it.minutes))}${it.range ? " · 🕐 " + esc(it.range) : ""}${it.label && it.kind === "manual" ? " · " + esc(it.label) : ""}${it.status === "INCOMPLETE" ? " · " + esc(t("taskPending")) : ""}</div></div>
      <div class="row-actions"><button class="mini-btn del" type="button" data-action="log-delete" data-kind="${it.kind}" data-id="${esc(it.id)}">🗑️</button></div></div>`;
  }).join("") : `<p class="empty">${esc(t("noLogsYet"))}</p>`;
}

/* ---------------- reports ---------------- */
function renderReports() {
  const tk = M.tk;
  $("#repDailyAvg").textContent = fmtMin(M.weekly / 7);
  $("#repWeekTotal").textContent = fmtHoursShort(M.weekly);
  $("#repMonthTotal").textContent = fmtHoursShort(M.monthly);
  const s14 = lastNDaysMinutes(14);
  const max14 = Math.max(60, ...s14.map((x) => x.minutes));
  $("#last14Chart").innerHTML = s14.map((x) => `<div class="wbar-wrap"><div class="wbar${x.key === tk ? " today" : ""}" style="height:${Math.max(3, Math.round((x.minutes / max14) * 100))}%"></div></div>`).join("");
  $("#last14Labels").innerHTML = s14.map((x, i) => `<span>${i % 2 === 0 || x.key === tk ? num(Number(x.key.slice(8))) : ""}</span>`).join("");
  $("#targetBars").innerHTML = M.subjSums.length ? M.subjSums.map((sm) => {
    const targetM = Math.max(60, (Number(sm.subject.targetHoursWeekly) || 0) * 60);
    const pct = Math.min(100, Math.round((sm.last7 / targetM) * 100));
    return `<div class="row-item"><span class="dot" style="background:${esc(sm.subject.colorHex)}"></span>
      <div class="row-main"><div class="row-title">${esc(subjectName(sm.subject))}</div>
      <div class="subj-bar" style="max-width:none"><div style="width:${pct}%;background:${esc(sm.subject.colorHex)}"></div></div></div>
      <b>${esc(fmtMin(sm.last7))}</b><span class="muted small">/ ${esc(fmtMin(targetM))}</span></div>`;
  }).join("") : `<p class="empty">${esc(t("noSubjectsYet"))}</p>`;
  $("#consistencyDots").innerHTML = s14.map((x) => `<span class="cdot${x.minutes > 0 ? " on" : ""}${x.key === tk ? " today" : ""}" title="${esc(x.key)}">${x.minutes > 0 ? "✓" : num(Number(x.key.slice(8)))}</span>`).join("");
  const rdots = $("#routineDots");
  if (rdots) {
    const rc = {};
    Object.values(S.routine || {}).forEach((r) => { if (r && r.dateKey) rc[r.dateKey] = (rc[r.dateKey] || 0) + 1; });
    rdots.innerHTML = lastNDays(7).map((k) => { const c = rc[k] || 0; return `<span class="cdot${c > 0 ? " on" : ""}${k === tk ? " today" : ""}" title="${esc(k)}: ${esc(num(c))}">${c > 0 ? "✓" : num(Number(k.slice(8)))}</span>`; }).join("");
  }
  // exams
  const exams = S.exams.slice().sort((a, b) => a.examDate.localeCompare(b.examDate));
  $("#examList").innerHTML = exams.length ? exams.map((e) => {
    const dl = daysBetween(tk, e.examDate);
    const daysTxt = dl < 0 ? t("examPast") : dl === 0 ? t("examToday") : t("daysLeft", { n: num(dl) });
    return `<div class="row-item"><div class="row-main"><div class="row-title">${esc(e.name)}</div>
      <div class="row-sub">${esc(e.category)} · ${esc(dateLong(e.examDate))} · ${esc(t("targetScoreField"))}: ${esc(num(e.targetScore))}%${e.notes ? " · " + esc(e.notes) : ""}</div></div>
      <span class="pill ${dl >= 0 && dl <= 7 ? "high" : "prog"}">${esc(daysTxt)}</span>
      <div class="row-actions"><button class="mini-btn" type="button" data-action="exam-edit" data-id="${esc(e.id)}" title="${esc(t("edit"))}">✏️</button><button class="mini-btn del" type="button" data-action="exam-delete" data-id="${esc(e.id)}">🗑️</button></div></div>`;
  }).join("") : `<p class="empty">${esc(t("noExamsYet"))}</p>`;
  // mocks
  $("#mockAvgScore").textContent = S.mocks.length ? num(Math.round(M.avgScore)) + "%" : "—";
  $("#mockAvgAcc").textContent = S.mocks.length ? num(Math.round(M.avgAcc)) + "%" : "—";
  $("#mockCount").textContent = num(S.mocks.length);
  const mocks = S.mocks.slice().sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  $("#mockList").innerHTML = mocks.length ? mocks.map((m) => {
    const sub = subjectById(m.subjectId);
    const acc = (m.correctCount + m.wrongCount) > 0 ? Math.round((m.correctCount / (m.correctCount + m.wrongCount)) * 100) : Math.round(m.totalMarks ? (m.obtainedMarks / m.totalMarks) * 100 : 0);
    const score = m.totalMarks > 0 ? Math.round((m.obtainedMarks / m.totalMarks) * 100) : 0;
    return `<div class="row-item"><div class="row-main"><div class="row-title">${esc(m.title)}</div>
      <div class="row-sub">${esc(m.dateKey)}${sub ? " · " + esc(subjectName(sub)) : ""} · ${esc(num(m.obtainedMarks))}/${esc(num(m.totalMarks))} · ✓${esc(num(m.correctCount))} ✕${esc(num(m.wrongCount))}${m.mistakeNotes ? " · ⚠️ " + esc(m.mistakeNotes) : ""}</div>
      <div class="subj-bar" style="max-width:110px"><div style="width:${score}%;background:${score >= 70 ? "var(--green)" : score >= 45 ? "var(--amber)" : "var(--red)"}"></div></div></div>
      <span class="pill ${acc >= 70 ? "done" : acc >= 45 ? "prog" : "high"}">${esc(t("scoreLabel"))} ${esc(num(score))}% · ${esc(t("accuracyLabel"))} ${esc(num(acc))}%</span>
      <div class="row-actions"><button class="mini-btn" type="button" data-action="mock-edit" data-id="${esc(m.id)}" title="${esc(t("edit"))}">✏️</button><button class="mini-btn del" type="button" data-action="mock-delete" data-id="${esc(m.id)}">🗑️</button></div></div>`;
  }).join("") : `<p class="empty">${esc(t("noMocksYet"))}</p>`;
}

/* ---------------- AI coach (local, from real data) ---------------- */
let aiMessages = [];
function aiReplyFor(promptKey, rawText) {
  const tk = M.tk, bn = isBn();
  const L = (b, e) => (bn ? b : e);
  const weakest = M.weakest;
  const remaining = Math.max(0, M.target - M.todayMin);
  const upcomingTasks = S.tasks.filter((x) => x.status === "PENDING" && x.scheduledDate >= tk).sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate)).slice(0, 3);
  const revTopics = S.topics.filter((x) => x.status === "REVISION_REQUIRED");
  const q = (rawText || "").toLowerCase();
  let kind = promptKey || "";
  if (!kind) {
    if (/weak|দুর্বল|দুর্বলতা/.test(q)) kind = "weak";
    else if (/tomorrow|আগামীকাল|কালকের|plan|প্ল্যান/.test(q)) kind = "tomorrow";
    else if (/audit|অডিট|week|সপ্তাহ/.test(q)) kind = "audit";
    else if (/buet|বুয়েট/.test(q)) kind = "buet";
    else if (/mock|মক/.test(q)) kind = "mock";
    else if (/revision|রিভিশন/.test(q)) kind = "revision";
    else kind = "general";
  }
  if (kind === "weak") {
    if (!weakest) return L("এখনো কোনো বিষয় যোগ হয়নি। প্রোফাইলে বিষয় যোগ করে সিলেবাস সাজান, তারপর আমি দুর্বলতা বিশ্লেষণ করতে পারব।", "No subjects yet. Add subjects in Profile and build your syllabus first.");
    const sub = weakest.subject;
    const lines = [
      L(`📊 আপনার সবচেয়ে বেশি মনোযোগ দরকার: ${subjectName(sub)}`, `📊 Needs most attention: ${subjectName(sub)}`),
      `• ${L("গত ৭ দিনে পড়া", "Last 7 days study")}: ${fmtMin(weakest.last7)} (${L("লক্ষ্য", "target")} ${fmtMin((Number(sub.targetHoursWeekly) || 0) * 60)})`,
      `• ${L("সিলেবাস অগ্রগতি", "Syllabus progress")}: ${num(weakest.completedTopics)}/${num(weakest.totalTopics)} ${L("টপিক শেষ", "topics done")}`,
      `• ${L("রিভিশন বাকি", "Revision pending")}: ${num(weakest.revisionTopics)} ${L("টি টপিক", "topics")}`,
      L(`👉 আজ অন্তত ৫০ মিনিট ${subjectName(sub)} পড়ুন — প্রথমে রিভিশন-বাকি টপিকগুলো দিয়ে শুরু করুন।`, `👉 Study ${subjectName(sub)} for at least 50 minutes today — start with revision-pending topics.`),
    ];
    return lines.join("\n");
  }
  if (kind === "tomorrow") {
    const lines = [L("🗓️ আগামীকালের পরামর্শ (আপনার আসল ডেটা থেকে):", "🗓️ Tomorrow's plan (from your real data):")];
    if (remaining > 0) lines.push(`• ${L("আজকের বাকি লক্ষ্য", "Today's remaining target")}: ${fmtMin(remaining)} — ${L("সম্ভব হলে আজই শেষ করুন", "try to finish today")}.`);
    upcomingTasks.forEach((x) => lines.push(`• ${L("টাস্ক", "Task")}: ${x.title} (${fmtMin(x.plannedMinutes)}${x.scheduledDate === tk ? "" : " · " + x.scheduledDate})`));
    if (revTopics.length) lines.push(`• ↻ ${L("রিভিশন সেশন রাখুন", "Keep a revision session")}: ${revTopics.slice(0, 2).map((x) => x.title).join(", ")}`);
    const rnx = routineStats().next;
    if (rnx) lines.push(`• 📅 ${L("রুটিনের পরবর্তী লেসন", "Next routine lesson")}: ${rnx.code} ${rnx.partLabel} — ${rnx.topic}`);
    if (M.nextExam) lines.push(`• 🎯 ${M.nextExam.name}: ${daysBetween(tk, M.nextExam.examDate)} ${L("দিন বাকি — প্রতিদিনের ছোট অগ্রগতিই মূল", "days left — small daily progress is everything")}.`);
    if (upcomingTasks.length === 0 && !revTopics.length) lines.push(L("• কালকের জন্য ২–৩টি টাস্ক প্ল্যানারে যোগ করুন (একটি উচ্চ অগ্রাধিকারের)।", "• Add 2–3 tasks for tomorrow in Planner (one high priority)."));
    return lines.join("\n");
  }
  if (kind === "audit") {
    const lines = [
      L("🔍 এই সপ্তাহের অডিট:", "🔍 This week's audit:"),
      `• ${L("মোট পড়া (৭ দিন)", "Total study (7d)")}: ${fmtHoursShort(M.weekly)} (${L("গড়", "avg")} ${fmtMin(M.weekly / 7)}/${L("দিন", "day")})`,
      `• ${L("সাপ্তাহিক লক্ষ্যের", "Of weekly target")}: ${num(Math.round((M.weekly / Math.max(60, M.target * 7)) * 100))}%`,
      `• ${L("ধারাবাহিকতা", "Consistency")}: ${num(M.consistency7)}/7 ${L("দিন পড়েছেন", "days studied")} · 🔥 ${L("স্ট্রিক", "streak")} ${num(M.streak)} ${L("দিন", "days")}`,
      `• ${L("টাস্ক শেষ", "Tasks done")}: ${num(M.todayTasksDone)}/${num(M.todayTasksTotal)} (${L("আজ", "today")})`,
      M.mocks.length ? `• ${L("মক গড় accuracy", "Mock avg accuracy")}: ${num(Math.round(M.avgAcc))}% (${L("স্কোর", "score")} ${num(Math.round(M.avgScore))}%)` : `• ${L("এই সপ্তাহে একটি মক টেস্ট দিন — নিজেকে যাচাই করুন।", "Take a mock test this week to check yourself.")}`,
    ];
    return lines.join("\n");
  }
  if (kind === "buet") {
    const dl = M.nextExam ? daysBetween(tk, M.nextExam.examDate) : null;
    const lines = [
      L("🎯 BUET প্রস্তুতির টিপস:", "🎯 BUET preparation tips:"),
      L("• গণিত + পদার্থবিজ্ঞানই স্কোরের ভিত্তি — প্রতিদিন এই দুটিতে অন্তত ২ ঘণ্টা রাখুন।", "• Math + Physics are the foundation — keep at least 2 hours daily for them."),
      L("• প্রতি সপ্তাহে অন্তত ১টি পূর্ণ মক টেস্ট সময় ধরে দিন; ভুলগুলো নোট করে রিভিশন তালিকায় যোগ করুন।", "• Take at least 1 full timed mock weekly; log mistakes and add them to your revision list."),
      dl !== null ? `• ${L("আপনার প্রস্তুতি স্কোর এখন", "Your readiness score is now")} ${num(M.readiness)}/100 · ${L("পরীক্ষার বাকি", "exam in")} ${num(dl)} ${L("দিন", "days")}` : `• ${L("আপনার প্রস্তুতি স্কোর এখন", "Your readiness score is now")} ${num(M.readiness)}/100`,
      L("• আগের বছরের প্রশ্ন (BUET) টাইমার ধরে সমাধান করুন — ফোকাস ট্যাব ব্যবহার করুন।", "• Solve past BUET questions with a timer — use the Focus tab."),
      L("• ঘুম ও খাবার ঠিক রাখুন; ক্লান্ত মস্তিষ্কে দীর্ঘ সেশন ফল দেয় না।", "• Sleep and food first; long sessions on a tired brain don't pay off."),
    ];
    return lines.filter(Boolean).join("\n");
  }
  if (kind === "mock") {
    if (!S.mocks.length) return L("📝 এখনো কোনো মক টেস্ট যোগ হয়নি। রিপোর্ট ট্যাবে একটি টেস্ট যোগ করুন — তারপর আমি স্কোর বিশ্লেষণ করব।", "📝 No mock tests yet. Add one in Reports and I'll analyze your scores.");
    const worst = S.mocks.slice().sort((a, b) => (a.obtainedMarks / Math.max(1, a.totalMarks)) - (b.obtainedMarks / Math.max(1, b.totalMarks)))[0];
    return [
      L("📝 মক টেস্ট বিশ্লেষণ:", "📝 Mock analysis:"),
      `• ${L("গড় স্কোর", "Average score")}: ${num(Math.round(M.avgScore))}% · ${L("accuracy", "accuracy")}: ${num(Math.round(M.avgAcc))}%`,
      `• ${L("সবচেয়ে খারাপ পারফরম্যান্স", "Weakest performance")}: ${worst.title} (${num(Math.round((worst.obtainedMarks / Math.max(1, worst.totalMarks)) * 100))}%)`,
      worst.mistakeNotes ? `• ⚠️ ${L("ভুলের নোট", "Mistake note")}: ${worst.mistakeNotes}` : "",
      L("👉 কম স্কোরের টপিকগুলো রিভিশন তালিকায় তুলে আগামী ৩ দিনে আবার অনুশীলন করুন।", "👉 Put low-score topics on your revision list and redo them in the next 3 days."),
    ].filter(Boolean).join("\n");
  }
  if (kind === "revision") {
    if (!revTopics.length) return L("↻ রিভিশন-বাকি কোনো টপিক নেই — দারুণ! নতুন টপিক শিখলে শেষ হলে রিভিশন মার্ক করুন।", "↻ No revision-pending topics — great! Mark topics for revision as you learn new ones.");
    return [L("↻ রিভিশন দরকার এমন টপিক:", "↻ Topics needing revision:"), ...revTopics.slice(0, 5).map((x) => `• ${x.title} (${subjectName(subjectById(x.subjectId)) || ""}) — ↻ ${num(x.revisionCount)}`)].join("\n");
  }
  return [
    L("আমি আপনার পড়ার ডেটা বিশ্লেষণ করে সাহায্য করতে পারি। চেষ্টা করুন:", "I can help analyze your study data. Try asking:"),
    L("• \"আমার দুর্বলতা কী?\"  • \"আগামীকালের প্ল্যান দাও\"  • \"এই সপ্তাহের অডিট করো\"  • \"BUET টিপস দাও\"", "• \"What's my weakness?\" • \"Plan my tomorrow\" • \"Audit my week\" • \"BUET tips please\""),
    `• ${L("আজ পড়েছেন", "Studied today")}: ${fmtMin(M.todayMin)} · ${L("প্রস্তুতি স্কোর", "readiness")}: ${num(M.readiness)}/100 · 🔥 ${num(M.streak)}`,
  ].join("\n");
}
function aiPush(role, text) {
  aiMessages.push({ role, text });
  const wrap = $("#aiChat");
  const row = document.createElement("div");
  row.className = "msg-row " + (role === "user" ? "user" : "");
  row.innerHTML = `<div class="bubble ${role === "user" ? "user" : "bot"}"></div>`;
  row.querySelector(".bubble").textContent = text;
  wrap.appendChild(row);
  wrap.scrollTop = wrap.scrollHeight;
  return row.querySelector(".bubble");
}
function aiAsk(promptKey, text) {
  $("#rtab-ai").hidden = false;
  if (text) aiPush("user", text);
  const thinking = aiPush("bot", t("aiThinking"));
  M = computeMetrics();
  setTimeout(() => { thinking.textContent = aiReplyFor(promptKey, text); $("#aiChat").scrollTop = 1e9; }, 650);
}
function renderAiWelcome() {
  const wrap = $("#aiChat");
  if (!wrap) return;
  wrap.innerHTML = "";
  aiPush("bot", t("aiWelcome"));
}

/* ---------------- profile ---------------- */
function renderProfile() {
  fillCloudUI();
  $("#profileNameShow").textContent = S.profile.displayName || "—";
  $("#profileMeta").textContent = "🎯 " + (S.profile.targetExam || "") + " · " + fmtMin(S.profile.dailyTargetMinutes) + "/" + (isBn() ? "দিন" : "day") + " · " + t("versionFooter");
  $("#setName").value = S.profile.displayName || "";
  $("#setExam").value = S.profile.targetExam || "BUET";
  $("#setTargetH").value = (Number(S.profile.dailyTargetMinutes) || 360) / 60;
  setSeg("setLang", lang()); setSeg("setTheme", S.profile.themeMode === "light" ? "light" : "dark");
  // subjects manage
  $("#subjManageList").innerHTML = S.subjects.length ? S.subjects.map((s) => `
    <div class="row-item"><span class="dot" style="background:${esc(s.colorHex)}"></span>
    <div class="row-main"><div class="row-title">${esc(subjectName(s))}</div><div class="row-sub">${esc(s.name)} · ${esc(t("weekTargetSub", { h: num(s.targetHoursWeekly) }))}</div></div>
    <div class="row-actions"><button class="mini-btn" type="button" data-action="subj-edit" data-id="${esc(s.id)}" title="${esc(t("edit"))}">✏️</button><button class="mini-btn del" type="button" data-action="subj-delete" data-id="${esc(s.id)}">🗑️</button></div></div>`).join("")
    : `<p class="empty">${esc(t("noSubjectsYet"))}</p>`;
  // reviews
  const revs = S.reviews.slice().sort((a, b) => b.dateKey.localeCompare(a.dateKey)).slice(0, 7);
  $("#reviewHistory").innerHTML = revs.length ? revs.map((r) => `
    <div class="row-item"><div class="row-main"><div class="row-title">${esc(dateLong(r.dateKey))} <span class="pill">${esc(["😞", "😐", "🙂", "😄", "🤩"][(r.moodRating || 3) - 1] || "🙂")} ${esc(t("moodWord"))} ${esc(num(r.moodRating || 3))}</span>${r.goalMet ? ` <span class="pill done">${esc(t("goalMetBadge"))}</span>` : ""}</div>
    ${r.completedChapterNote ? `<div class="row-sub">✓ ${esc(r.completedChapterNote)}</div>` : ""}
    ${r.pendingSummary ? `<div class="row-sub">• ${esc(r.pendingSummary)}</div>` : ""}
    ${r.tomorrowTopGoal ? `<div class="row-sub">🎯 ${esc(r.tomorrowTopGoal)}</div>` : ""}</div></div><div class="row-actions"><button class="mini-btn del" type="button" data-action="review-delete" data-id="${esc(r.id)}" title="${esc(t("delete"))}">🗑️</button></div></div>`).join("")
    : `<p class="empty">${esc(t("noReviewsYet"))}</p>`;
  const todayRev = S.reviews.find((r) => r.dateKey === todayKey());
  if (todayRev) {
    $("#r_done").value = todayRev.completedChapterNote || "";
    $("#r_pending").value = todayRev.pendingSummary || "";
    $("#r_tomorrow").value = todayRev.tomorrowTopGoal || "";
    setSeg("r_mood", String(todayRev.moodRating || 3));
  }
}

/* ---------------- 20-day plan + topic time ---------------- */
function ensurePlanStart() {
  if (!S.profile) S.profile = {};
  if (!S.profile.planStart) { S.profile.planStart = todayKey(); return true; }
  return false;
}
function planLessonsForDay(d) {
  const out = [];
  ROUTINE_SUBJECTS.forEach((sb) => {
    const ls = ROUTINE_LESSONS.filter((l) => l.subjectId === sb.id);
    if (ls[d - 1]) out.push(ls[d - 1]);
  });
  return out;
}
function planInfo() {
  const start = (S.profile && S.profile.planStart) || todayKey();
  const dayNum = daysBetween(start, todayKey()) + 1;
  const done = ROUTINE_LESSONS.filter((l) => S.routine && S.routine[l.id]).length;
  const elapsed = Math.max(1, Math.min(20, dayNum));
  const daysLeft = Math.max(0, 21 - Math.max(1, dayNum));
  const remaining = ROUTINE_LESSONS.length - done;
  const todayLessons = dayNum >= 1 && dayNum <= 20 ? planLessonsForDay(dayNum) : [];
  const todayDone = todayLessons.filter((l) => S.routine && S.routine[l.id]).length;
  return { start, dayNum, done, remaining, elapsed, daysLeft, todayLessons, todayDone, avg: done / elapsed, need: daysLeft > 0 ? Math.ceil(remaining / daysLeft) : remaining };
}
function planHomeSuffix() {
  const pi = planInfo();
  if (pi.dayNum < 1 || pi.dayNum > 20) return "";
  return " · " + t("planDay", { n: num(pi.dayNum) }) + " " + num(pi.todayDone) + "/" + num(pi.todayLessons.length);
}
function renderPlan() {
  const wrap = $("#planDays"), stats = $("#planStats");
  if (!wrap || !stats) return;
  const pi = planInfo();
  const pct = ROUTINE_LESSONS.length ? Math.round((pi.done / ROUTINE_LESSONS.length) * 100) : 0;
  stats.innerHTML = `<div class="plan-bar"><div class="plan-bar-fill" style="width:${pct}%"></div></div>
    <p class="plan-stats-line"><b>${esc(num(pi.done))}/${esc(num(ROUTINE_LESSONS.length))}</b> · ${esc(t("planRemaining", { n: num(pi.remaining) }))} · ${esc(t("planAvg", { n: num(Math.round(pi.avg * 10) / 10) }))} · ${esc(t("planNeed", { n: num(pi.need) }))}</p>
    ${pi.remaining === 0 ? `<p class="plan-finished">${esc(t("planFinished"))}</p>` : ""}`;
  let html = "";
  for (let d = 1; d <= 20; d++) {
    const dayKey = addDaysKey(pi.start, d - 1);
    const lessons = planLessonsForDay(d);
    const doneN = lessons.filter((l) => S.routine && S.routine[l.id]).length;
    const isToday = d === pi.dayNum;
    const cls = isToday ? " today" : (d < pi.dayNum ? " past" : "");
    const badge = isToday ? `<span class="pill prog">${esc(t("planToday"))}</span>` : (lessons.length && doneN === lessons.length ? `<span class="pill done">${esc(t("planDoneBadge"))}</span>` : "");
    html += `<div class="plan-day${cls}">
      <div class="plan-day-head"><b>${esc(t("planDay", { n: num(d) }))}</b><span class="muted small">${esc(dateLong(dayKey))}</span>${badge}<span class="pill">${esc(num(doneN))}/${esc(num(lessons.length))}</span></div>
      ${lessons.map((l) => { const sub = routineSubject(l.subjectId); const dn = !!(S.routine && S.routine[l.id]); return `<div class="plan-row"><button type="button" class="rt-check sm${dn ? " on" : ""}" data-action="routine-toggle" data-id="${esc(l.id)}" aria-label="${esc(l.code)}">${dn ? "✓" : ""}</button><div class="plan-row-main"><b><span class="dot" style="display:inline-block;background:${esc(sub.color)}"></span> ${esc(l.code)} · ${esc(l.partLabel)}</b> <span class="muted">— ${esc(routineSubjectName(sub))}: ${esc(l.topic)}</span></div><button type="button" class="mini-btn" data-action="routine-task" data-id="${esc(l.id)}" title="${esc(t("routineAddTask"))}">＋</button></div>`; }).join("")}
    </div>`;
  }
  wrap.innerHTML = html;
}
function renderTopicTimeToday() {
  const el = $("#topicTimeToday"); if (!el) return;
  const tk = todayKey();
  const map = {};
  const add = (topicId, subjectId, mins) => { const k = topicId || ("sub:" + (subjectId || "")); map[k] = map[k] || { topicId: topicId || "", subjectId: subjectId || "", mins: 0 }; map[k].mins += mins || 0; };
  S.sessions.forEach((x) => { if (x.dateKey === tk) add(x.topicId, x.subjectId, (x.durationSeconds || 0) / 60); });
  S.manual.forEach((x) => { if (x.dateKey === tk) add(x.topicId, x.subjectId, x.durationMinutes || 0); });
  const rows = Object.values(map).filter((r) => r.mins > 0.5).sort((a, b) => b.mins - a.mins);
  if (!rows.length) { el.innerHTML = `<p class="empty">${esc(t("topicTimeEmpty"))}</p>`; return; }
  el.innerHTML = rows.map((r) => {
    const tp = r.topicId ? topicById(r.topicId) : null;
    const sub = subjectById(r.subjectId) || (tp ? subjectById(tp.subjectId) : null);
    const title = tp ? tp.title : (sub ? subjectName(sub) : "—");
    return `<div class="row-item"><span class="dot" style="background:${esc(sub ? sub.colorHex : "#94a3b8")}"></span><div class="row-main"><div class="row-title">${esc(title)}</div>${sub && tp ? `<div class="row-sub">${esc(subjectName(sub))}</div>` : ""}</div><span class="pill">${esc(fmtMin(r.mins))}</span></div>`;
  }).join("");
}
function fillManualTopics() {
  const sel = $("#m_topic"); if (!sel) return;
  const subjId = $("#m_subject") ? $("#m_subject").value : "";
  const cur = sel.value;
  const list = subjId ? S.topics.filter((x) => x.subjectId === subjId) : S.topics.slice();
  sel.innerHTML = `<option value="">${esc(t("selectTopicOptional"))}</option>` + list.map((x) => `<option value="${esc(x.id)}">${esc(x.title)}</option>`).join("");
  if (list.some((x) => x.id === cur)) sel.value = cur;
}

/* ---------------- render all ---------------- */
function refreshMetrics() { M = computeMetrics(); }
function renderAll() {
  refreshMetrics();
  applyI18n(); fillAllSelects();
  renderDashboard(); renderTasks(); renderSyllabus(); renderRoutine(); renderReports(); renderProfile(); renderRecentLogs(); renderTopicTimeToday(); renderPlan(); renderQuiz(); renderTip();
  updateTimerUI();
}

/* ---------------- question bank + daily quiz ---------------- */
/* Items are built from past-year question patterns (topic weightage) and
   hand-verified; src "prev" = university-pattern set, "gen" = topic drill. */
const QB_UNI_MAP = [["জগন্নাথ", "jnu"], ["কুমিল্লা", "cou"], ["KUET", "kuet"], ["RUET", "ruet"], ["বুটেক্স", "butex"], ["BUTEX", "butex"], ["জাবি", "ju"], ["চবি", "cu"], ["SUST", "sust"], ["রাবি", "ru"], ["খুবি", "ku"], ["হাবিপ্রবি", "hstu"], ["গুচ্ছ", "gst"], ["কৃষি", "agri"]];
const QB_SUBJ = { physics: ["পদার্থবিজ্ঞান", "Physics"], chemistry: ["রসায়ন", "Chemistry"], math: ["উচ্চতর গণিত", "Math"], biology: ["জীববিজ্ঞান", "Biology"] };
const QB_RAW = [
/* ---- common high-frequency drills (all universities) ---- */
["common","physics","গতিবিদ্যা",8,"একটি বস্তুর প্রাথমিক বেগ 10 m/s, ত্বরণ 2 m/s²। 5 সেকেন্ড পর বেগ কত?","10 m/s","20 m/s","30 m/s","15 m/s",1,"v = u + at = 10 + 2×5 = 20 m/s।"],
["common","physics","কাজ-শক্তি",7,"2 kg ভরের বস্তু 10 m/s বেগে চলছে। এর গতিশক্তি কত?","50 J","100 J","200 J","20 J",1,"KE = ½mv² = ½×2×10² = 100 J।"],
["common","physics","তড়িৎ প্রবাহ",8,"12 V ব্যাটারি 4 Ω রোধকের সাথে যুক্ত হলে প্রবাহমাত্রা কত?","2 A","3 A","4 A","48 A",1,"I = V/R = 12/4 = 3 A (ওহমের সূত্র)।"],
["common","physics","শব্দ ও তরঙ্গ",6,"শব্দের বেগ 340 m/s, কম্পাঙ্ক 340 Hz হলে তরঙ্গদৈর্ঘ্য কত?","0.5 m","1 m","2 m","340 m",1,"λ = v/f = 340/340 = 1 m।"],
["common","physics","আধুনিক পদার্থবিজ্ঞান",7,"ফোটনের শক্তি কোনটি বাড়ালে বাড়ে?","তরঙ্গদৈর্ঘ্য","কম্পাঙ্ক","বিস্তার","মাধ্যমের প্রতিসরাঙ্ক",1,"E = hf — ফোটনের শক্তি কম্পাঙ্কের সমানুপাতিক।"],
["common","physics","একক",5,"বলের SI একক কোনটি?","জুল","ওয়াট","নিউটন","প্যাসকেল",2,"বলের একক নিউটন (N)। জুল শক্তির ও ওয়াট ক্ষমতার একক।"],
["common","physics","নিউটনের সূত্র",9,"নিউটনের দ্বিতীয় সূত্র অনুযায়ী সঠিক সম্পর্ক কোনটি?","F = m/a","F = ma","F = mv","F = a/m",1,"F = ma — বল ভর ও ত্বরণের গুণফল।"],
["common","physics","মহাকর্ষ",6,"চাঁদে অভিকর্ষজ ত্বরণ পৃথিবীর তুলনায় প্রায়—","অর্ধেক","1/6 ভাগ","1/3 ভাগ","6 গুণ বেশি",1,"চাঁদে g ≈ 1.6 m/s², পৃথিবীতে ≈ 9.8 m/s² — প্রায় 1/6 ভাগ।"],
["common","physics","পর্যায়কাল",7,"সরল দোলকের পর্যায়কাল দৈর্ঘ্যের সাথে যেভাবে সম্পর্কিত—","L এর সমানুপাতিক","√L এর সমানুপাতিক","1/L এর সমানুপাতিক","L² এর সমানুপাতিক",1,"T = 2π√(L/g), তাই T ∝ √L।"],
["common","physics","স্থির তড়িৎ",8,"C ধারকত্বের ধারকে সঞ্চিত শক্তি কোনটি?","CV²","½CV²","CV","½CV",1,"ধারকে সঞ্চিত শক্তি U = ½CV²।"],
["common","physics","আলো",7,"আলোর বেগ শূন্য মাধ্যমে 3×10⁸ m/s, কোনো মাধ্যমে 2×10⁸ m/s হলে প্রতিসরণাঙ্ক কত?","1.2","1.5","2.0","0.67",1,"n = c/v = 3×10⁸ / 2×10⁸ = 1.5।"],
["common","physics","কাজ",6,"বলের সাথে সরণ 90° কোণে হলে কৃত কাজ কত?","সর্বাধিক ধনাত্মক","শূন্য","ঋণাত্মক","অসীম",1,"W = Fs cosθ; cos90° = 0 বলে কাজ শূন্য।"],
["common","chemistry","পরমাণু",6,"কার্বনের পারমাণবিক সংখ্যা কত?","6","12","14","8",0,"কার্বনের প্রোটন সংখ্যা 6, তাই পারমাণবিক সংখ্যা 6।"],
["common","chemistry","pH",8,"[H⁺] = 10⁻³ M হলে দ্রবণের pH কত?","11","3","7","1",1,"pH = −log[H⁺] = −log(10⁻³) = 3।"],
["common","chemistry","আণবিক ভর",7,"CH₄ এর আণবিক ভর কত?","14 g/mol","16 g/mol","18 g/mol","12 g/mol",1,"12 + 1×4 = 16 g/mol।"],
["common","chemistry","মোল ধারণা",7,"অ্যাভোগাড্রো সংখ্যার মান কোনটি?","6.022×10²³","3.14×10²³","9.8×10²³","1.6×10⁻¹⁹",0,"1 মোল = 6.022×10²³টি কণা।"],
["common","chemistry","অ্যাসিড-ক্ষার",6,"অ্যাসিড নীল লিটমাসকে কোন বর্ণে পরিণত করে?","সবুজ","লাল","হলুদ","বর্ণহীন",1,"অ্যাসিড নীল লিটমাস লাল করে; ক্ষার লাল লিটমাস নীল করে।"],
["common","chemistry","জারণ সংখ্যা",8,"H₂O তে অক্সিজেনের জারণ সংখ্যা কত?","+2","−2","0","+1",1,"2(+1) + x = 0 → x = −2।"],
["common","chemistry","সংকরায়ণ",8,"CH₄ অণুতে কার্বনের সংকরায়ণ কোনটি?","sp","sp²","sp³","sp³d",2,"CH₄ এ কার্বন sp³ সংকরায়িত; আকার চতুস্তলকীয়।"],
["common","chemistry","পর্যায়বৃত্ত ধর্ম",7,"সবচেয়ে বেশি তড়িৎ-ঋণাত্মক মৌল কোনটি?","অক্সিজেন","ফ্লোরিন","ক্লোরিন","নাইট্রোজেন",1,"ফ্লোরিনের তড়িৎ-ঋণাত্মকতা সর্বোচ্চ (4.0)।"],
["common","chemistry","ইলেকট্রন বিন্যাস",6,"হুন্ডের নিয়ম অনুযায়ী সমশক্তির অরবিটালে ইলেকট্রন—","সবসময় জোড় বাঁধে","প্রথমে এককভাবে বসে","শুধু সর্বনিম্ন শক্তিতে যায়","নিউক্লিয়াসের সবচেয়ে কাছে থাকে",1,"হুন্ডের নিয়ম: সমশক্তির অরবিটালে ইলেকট্রন প্রথমে এককভাবে, সমান্তরাল স্পিনে বসে, পরে জোড় বাঁধে।"],
["common","chemistry","হার সমীকরণ",7,"শূন্য ক্রম বিক্রিয়ায় বিক্রিয়ার হার—","ঘনমাত্রার বর্গের সমান","ঘনমাত্রা থেকে স্বাধীন","ঘনমাত্রার সমানুপাতিক","ঘনমাত্রা বাড়লে কমে যায়",1,"শূন্য ক্রমে rate = k, তাই হার ঘনমাত্রার ওপর নির্ভর করে না।"],
["common","chemistry","যৌগ",5,"সাধারণ লবণের সংকেত কোনটি?","KCl","NaOH","NaCl","CaCO₃",2,"সাধারণ লবণ সোডিয়াম ক্লোরাইড — NaCl।"],
["common","chemistry","গ্যাস সূত্র",6,"1 mol আদর্শ গ্যাসের তাপমাত্রা 300 K ও চাপ 1 atm হলে আয়তন প্রায় কত? (R = 0.082 L·atm/mol·K)","2.46 L","24.6 L","246 L","0.246 L",1,"V = nRT/P = 1×0.082×300/1 = 24.6 L।"],
["common","math","যোগজ",8,"∫2x dx = ?","x + C","x² + C","2x² + C","ln x + C",1,"∫2x dx = x² + C।"],
["common","math","অন্তরীকরণ",8,"d/dx (sin x) = ?","sin x","−cos x","cos x","tan x",2,"sin x এর অন্তরজ cos x।"],
["common","math","দ্বিঘাত সমীকরণ",7,"x² − 5x + 6 = 0 সমীকরণের মূলদ্বয়ের যোগফল কত?","−5","5","6","−6",1,"মূলদ্বয়ের যোগফল = −b/a = 5।"],
["common","math","নির্ণায়ক",8,"ম্যাট্রিক্স [[1, 2], [3, 4]] এর নির্ণায়ক কত?","2","−2","10","−10",1,"নির্ণায়ক = 1×4 − 2×3 = 4 − 6 = −2।"],
["common","math","লিমিট",8,"lim (x→0) sinx/x = ?","0","1","∞","−1",1,"এটি ত্রিকোণমিতির মৌলিক সীমা, মান 1।"],
["common","math","লগারিদম",6,"log₁₀(1000) এর মান কত?","2","3","4","10",1,"10³ = 1000 বলে log₁₀(1000) = 3।"],
["common","math","জটিল সংখ্যা",7,"i² এর মান কত?","1","−1","i","−i",1,"i = √−1, তাই i² = −1।"],
["common","math","ক্রমবিন্যাস",7,"⁵P₂ এর মান কত?","10","20","25","120",1,"⁵P₂ = 5×4 = 20।"],
["common","math","সরলরেখা",6,"y = 3x + 2 রেখার ঢাল কত?","2","3","−3","1/3",1,"y = mx + c আকারে m = 3-ই ঢাল।"],
["common","math","জটিল সংখ্যা",7,"|3 + 4i| এর মান কত?","7","5","1","25",1,"|3+4i| = √(3²+4²) = √25 = 5।"],
["common","math","অন্তরীকরণ",7,"d/dx (eˣ) = ?","xeˣ","eˣ","ln x","1/x",1,"eˣ এর অন্তরজ eˣ নিজেই।"],
["common","math","ত্রিকোণমিতি",6,"sin²θ + cos²θ = ?","0","1","2","−1",1,"sin²θ + cos²θ = 1 — মৌলিক ত্রিকোণমিতিক অভেদ।"],
["common","biology","সালোকসংশ্লেষণ",7,"সালোকসংশ্লেষণ কোন অঙ্গাণুতে ঘটে?","মাইটোকন্ড্রিয়া","ক্লোরোপ্লাস্ট","নিউক্লিয়াস","রাইবোসোম",1,"ক্লোরোপ্লাস্টের ক্লোরোফিল আলোকশক্তি শোষণ করে সালোকসংশ্লেষণ ঘটায়।"],
["common","biology","কোষ",7,"কোষের শক্তিঘর কোনটি?","নিউক্লিয়াস","মাইটোকন্ড্রিয়া","রাইবোসোম","গলজি বস্তু",1,"মাইটোকন্ড্রিয়ায় কোষীয় শ্বসনে ATP তৈরি হয়।"],
["common","biology","DNA",7,"DNA এর দ্বি-সূত্রক মডেল প্রদান করেন—","মেন্ডেল","ওয়াটসন ও ক্রিক","ডারউইন","ল্যামার্ক",1,"1953 সালে ওয়াটসন ও ক্রিক DNA এর দ্বি-সূত্রক মডেল দেন।"],
["common","biology","রক্ত",8,"রক্তদানের ক্ষেত্রে সার্বজনীন দাতা গ্রুপ (RBC) কোনটি?","A+","O+","O−","AB+",2,"O− গ্রুপের RBC সব গ্রুপকেই দেওয়া যায় বলে O− সার্বজনীন দাতা।"],
["common","biology","হরমোন",8,"ইনসুলিন কোন কোষ থেকে নিঃসৃত হয়?","যকৃত কোষ","অগ্ন্যাশয়ের বিটা কোষ","বৃক্ক কোষ","থাইরয়েড কোষ",1,"অগ্ন্যাশয়ের আইলেটস অব ল্যাঙ্গারহ্যানসের বিটা কোষ থেকে ইনসুলিন নিঃসৃত হয়।"],
["common","biology","ক্রোমোজোম",7,"মানুষের দেহকোষে ক্রোমোজোম সংখ্যা কত?","23","46","44","48",1,"দেহকোষে 46টি (23 জোড়া) ক্রোমোজোম থাকে।"],
["common","biology","পরিপাক",6,"মুখে শ্বেতসার পরিপাক করে কোন এনজাইম?","পেপসিন","টায়ালিন","লাইপেজ","ট্রিপসিন",1,"লালারসের টায়ালিন (স্যালিভারি অ্যামাইলেজ) শ্বেতসার ভাঙে।"],
["common","biology","গ্রন্থি",6,"মানবদেহের সবচেয়ে বড় গ্রন্থি কোনটি?","অগ্ন্যাশয়","যকৃত","থাইরয়েড","পিটুইটারি",1,"যকৃত মানবদেহের সবচেয়ে বড় অভ্যন্তরীণ গ্রন্থি।"],
["common","biology","কোষ বিভাজন",7,"কোষ বিভাজনের কোন ধাপে ক্রোমোজোম সবচেয়ে স্পষ্ট দেখা যায়?","প্রোফেজ","মেটাফেজ","অ্যানাফেজ","টেলোফেজ",1,"মেটাফেজে ক্রোমোজোমগুলো বিষুবীয় তলে সাজে, তাই স্পষ্ট দেখা যায়।"],
["common","biology","রোগ",6,"ম্যালেরিয়া রোগের জীবাণু কোনটি?","ভাইরাস","প্লাজমোডিয়াম","ব্যাকটেরিয়া","ছত্রাক",1,"ম্যালেরিয়া প্লাজমোডিয়াম পরজীবী দিয়ে হয়; বাহক অ্যানোফিলিস মশা।"],
["common","biology","বৃক্ক",7,"বৃক্কের গঠন ও কাজের একক কোনটি?","নিউরন","নেফ্রন","অ্যালভিওলাস","ভিলাস",1,"নেফ্রন বৃক্কের গঠনমূলক ও কার্যকরী একক।"],
["common","biology","ভিটামিন",6,"ভিটামিন D এর অভাবে কোন রোগ হয়?","স্কার্ভি","রিকেটস","বেরিবেরি","রাতকানা রোগ",1,"ভিটামিন D এর অভাবে হাড় নরম হয়ে রিকেটস রোগ হয়।"],
/* ---- Jagannath University (A unit pattern) ---- */
["jnu","math","যোগজ",8,"∫₀¹ x² dx এর মান কত?","1","1/2","1/3","1/4",2,"∫₀¹ x² dx = [x³/3]₀¹ = 1/3।"],
["jnu","math","সংখ্যা পদ্ধতি",6,"দশমিক 25 এর বাইনারি মান কোনটি?","10101","11001","10011","11101",1,"25 = 16 + 8 + 1, তাই বাইনারি 11001₂।"],
["jnu","physics","টর্ক",8,"2 m ব্যাসার্ধে 10 N বল লম্বভাবে প্রয়োগ করলে টর্ক কত?","5 Nm","20 Nm","10 Nm","2 Nm",1,"τ = rF sin90° = 2×10×1 = 20 Nm।"],
["jnu","physics","আধুনিক পদার্থবিজ্ঞান",7,"de Broglie তরঙ্গদৈর্ঘ্য ভরবেগের সাথে কীভাবে সম্পর্কিত?","ভরবেগের সমানুপাতিক","ভরবেগের ব্যস্তানুপাতিক","ভরবেগের বর্গের সমানুপাতিক","স্বাধীন",1,"λ = h/mv = h/p, তাই λ ∝ 1/p।"],
["jnu","chemistry","মোল ধারণা",8,"18 g পানিতে মোল সংখ্যা কত? (H₂O = 18 g/mol)","0.5 mol","1 mol","2 mol","18 mol",1,"n = 18/18 = 1 mol।"],
["jnu","chemistry","pH",8,"0.01 M HCl দ্রবণের pH কত?","1","2","12","7",1,"pH = −log(10⁻²) = 2।"],
["jnu","biology","রক্ত",8,"মানুষের RBC এর আয়ুষ্কাল প্রায় কত দিন?","60 দিন","90 দিন","120 দিন","180 দিন",2,"লোহিত রক্তকণিকা প্রায় 120 দিন বাঁচে।"],
["jnu","biology","রক্ত",7,"রক্ত গ্রহণের ক্ষেত্রে সার্বজনীন গ্রহীতা গ্রুপ কোনটি?","O−","AB+","A+","B−",1,"AB+ সব গ্রুপ থেকে RBC নিতে পারে, তাই সার্বজনীন গ্রহীতা।"],
["jnu","math","জটিল সংখ্যা",7,"(1 + i)² এর মান কত?","2","−2","2i","−2i",2,"(1+i)² = 1 + 2i + i² = 1 + 2i − 1 = 2i।"],
["jnu","physics","আলো",7,"0.25 m ফোকাস দূরত্বের লেন্সের ক্ষমতা কত?","+2 D","+4 D","−4 D","+0.25 D",1,"P = 1/f = 1/0.25 = +4 D।"],
["jnu","chemistry","জারণ সংখ্যা",7,"KMnO₄ এ Mn এর জারণ সংখ্যা কত?","+2","+4","+7","0",2,"K(+1) + Mn(x) + 4×(−2) = 0 → x = +7।"],
["jnu","biology","জেনেটিক্স",6,"জেনেটিক্সের জনক কে?","ডারউইন","মেন্ডেল","ওয়াটসন","ল্যামার্ক",1,"গ্রেগর জোহান মেন্ডেলকে জেনেটিক্সের জনক বলা হয়।"],
/* ---- Cumilla University (A unit pattern) ---- */
["cou","math","সমন্বয়",7,"⁶C₃ এর মান কত?","10","15","20","30",2,"⁶C₃ = 6!/(3!3!) = 20।"],
["cou","math","অন্তরীকরণ",7,"d/dx (ln x) = ?","x","1/x","eˣ","1",1,"ln x এর অন্তরজ 1/x।"],
["cou","physics","ভরবেগ",8,"5 kg ভরের বস্তুর বেগ 4 m/s হলে ভরবেগ কত?","9 kg·m/s","20 kg·m/s","1.25 kg·m/s","45 kg·m/s",1,"p = mv = 5×4 = 20 kg·m/s।"],
["cou","physics","তাপ বিকিরণ",6,"Stefan-Boltzmann সূত্র অনুযায়ী বিকীর্ণ শক্তি তাপমাত্রার সাথে—","T এর সমানুপাতিক","T² এর সমানুপাতিক","T⁴ এর সমানুপাতিক","1/T এর সমানুপাতিক",2,"E ∝ T⁴ (Stefan-Boltzmann সূত্র)।"],
["cou","chemistry","স্থূল সংকেত",7,"গ্লুকোজের (C₆H₁₂O₆) স্থূল সংকেত কোনটি?","CHO","CH₂O","C₂H₄O₂","CO",1,"6:12:6 অনুপাতকে 6 দিয়ে ভাগ করলে CH₂O পাওয়া যায়।"],
["cou","chemistry","বাফার",7,"কোন দ্রবণ pH-এর পরিবর্তন প্রতিরোধ করে?","শক্তিশালী অ্যাসিড","বাফার দ্রবণ","সাধারণ লবণ","পাতলা ক্ষার",1,"বাফার দ্রবণ অল্প অ্যাসিড/ক্ষার যোগে pH স্থির রাখে।"],
["cou","biology","রক্ত",6,"সুস্থ প্রাপ্তবয়স্কের প্রতি মাইক্রোলিটারে WBC সংখ্যা প্রায়—","1,500","7,000","150,000","500,000",1,"স্বাভাবিক WBC সংখ্যা প্রায় 4,500–11,000/μL, গড় প্রায় 7,000।"],
["cou","biology","শ্বসন",7,"গ্লাইকোলাইসিস কোথায় ঘটে?","মাইটোকন্ড্রিয়া","সাইটোপ্লাজম","নিউক্লিয়াস","ক্লোরোপ্লাস্ট",1,"গ্লাইকোলাইসিস সাইটোপ্লাজমে ঘটে; ক্রেবস চক্র মাইটোকন্ড্রিয়ায়।"],
["cou","math","ম্যাট্রিক্স",6,"2×3 ম্যাট্রিক্সকে 3×2 ম্যাট্রিক্স দিয়ে গুণ করলে গুণফলের ক্রম হবে—","3×3","2×3","2×2","3×2",2,"গুণফলের ক্রম প্রথমটির সারি × দ্বিতীয়টির কলাম = 2×2।"],
["cou","physics","মহাকর্ষ",7,"পৃথিবীর মুক্তিবেগ কত?","7.9 km/s","11.2 km/s","9.8 km/s","3×10⁸ m/s",1,"পৃথিবীর মুক্তিবেগ প্রায় 11.2 km/s।"],
["cou","chemistry","পরমাণু",6,"অক্সিজেনের যোজ্যতা ইলেকট্রন সংখ্যা কত?","2","6","8","4",1,"O এর ইলেকট্রন বিন্যাসে শেষ কক্ষে 6টি ইলেকট্রন।"],
["cou","biology","কোষ",6,"প্রোটিন তৈরির কারখানা কোনটি?","লাইসোসোম","রাইবোসোম","নিউক্লিয়াস","ভ্যাকুওল",1,"রাইবোসোমে প্রোটিন সংশ্লেষণ হয়।"],
/* ---- other universities: pattern sets ---- */
["kuet","physics","প্রাস",8,"প্রাসের সর্বোচ্চ উচ্চতা বেগের সাথে কীভাবে সম্পর্কিত?","u এর সমানুপাতিক","u² এর সমানুপাতিক","1/u এর সমানুপাতিক","u এর বর্গমূলের সমানুপাতিক",1,"H = u²sin²θ/(2g), তাই H ∝ u²।"],
["kuet","math","যোগজ",7,"∫₁^e (dx/x) এর মান কত?","0","1","e","2",1,"[ln x]₁^e = ln e − ln 1 = 1 − 0 = 1।"],
["kuet","chemistry","গ্যাস সূত্র",7,"STP তে 1 mol গ্যাসের আয়তন কত?","24.4 L","22.4 L","44.8 L","11.2 L",1,"STP তে 1 mol আদর্শ গ্যাসের আয়তন 22.4 L।"],
["ruet","math","লিমিট",7,"lim (n→∞) (1 + 1/n)ⁿ এর মান কোনটি?","1","e","0","10",1,"(1 + 1/n)ⁿ → e (প্রায় 2.718)।"],
["ruet","physics","মাত্রা",7,"বলের মাত্রা সমীকরণ কোনটি?","[MLT⁻²]","[ML²T⁻²]","[ML⁻¹T⁻²]","[MLT⁻¹]",0,"F = ma → [M][LT⁻²] = [MLT⁻²]।"],
["ruet","chemistry","পরমাণু",6,"ক্লোরিনের যোজ্যতা ইলেকট্রন কয়টি?","5","7","3","1",1,"Cl এর বিন্যাসে শেষ কক্ষে 7টি ইলেকট্রন।"],
["butex","chemistry","ফাইবার",7,"তুলা (cotton) কোন ধরনের ফাইবার?","কৃত্রিম পলিয়েস্টার","সেলুলোজজাত প্রাকৃতিক","প্রোটিনজাত","খনিজ",1,"তুলা সেলুলোজজাত প্রাকৃতিক ফাইবার।"],
["butex","physics","ঘর্ষণ",6,"100 N লম্ব বলের উপর 20 N ঘর্ষণ বল হলে ঘর্ষণ গুণাঙ্ক কত?","0.5","0.2","2","5",1,"μ = F/N = 20/100 = 0.2।"],
["butex","biology","রেশম",5,"রেশম (silk) পাওয়া যায়—","মাছির ডিম থেকে","রেশম পোকার গুটি থেকে","গাছের পাতা থেকে","কৃষি বর্জ্য থেকে",1,"রেশম পোকার লার্ভার গুটি (cocoon) থেকে রেশম তন্তু পাওয়া যায়।"],
["ju","math","ত্রিকোণমিতি",6,"sin30° + cos60° এর মান কত?","0","1","√3","2",1,"sin30° = 1/2, cos60° = 1/2, যোগফল = 1।"],
["ju","physics","শক্তি",6,"1 kWh = কত জুল?","3.6×10⁵ J","3.6×10⁶ J","3.6×10³ J","1 J",1,"1 kWh = 1000 W × 3600 s = 3.6×10⁶ J।"],
["ju","biology","সংবহন",6,"মানুষের হৃৎপিণ্ডে প্রকোষ্ঠ কয়টি?","2","4","3","5",1,"মানুষের হৃৎপিণ্ডে 2টি অলিন্দ ও 2টি নিলয় — মোট 4টি প্রকোষ্ঠ।"],
["cu","math","ধারা",7,"2, 5, 8, 11, ... ধারার 10তম পদ কত?","32","29","26","30",1,"a₁₀ = 2 + (10−1)×3 = 29।"],
["cu","chemistry","পরমাণু ভর",6,"পারমাণবিক ভর একক (amu) কীভাবে সংজ্ঞায়িত?","H-1 এর ভর","C-12 এর ভরের 1/12 ভাগ","O-16 এর ভর","Na-23 এর ভর",1,"1 amu = C-12 পরমাণুর ভরের 1/12 ভাগ।"],
["cu","physics","গতি",6,"বেগ-সময় লেখচিত্রের ক্ষেত্রফল নির্দেশ করে—","ত্বরণ","সরণ","বল","শক্তি",1,"v-t লেখার ক্ষেত্রফল = সরণ (displacement)।"],
["sust","math","সরলরেখা",6,"মূলবিন্দুতে কেন্দ্র ও 5 একক ব্যাসার্ধের বৃত্তের সমীকরণ—","x² − y² = 25","x² + y² = 25","x² + y² = 5","x² − y² = 5",1,"বৃত্ত x² + y² = r²; এখানে r = 5, তাই x² + y² = 25।"],
["sust","chemistry","পর্যায়বৃত্ত ধর্ম",6,"নিষ্ক্রিয় গ্যাসের শেষ কক্ষে সাধারণত ইলেকট্রন থাকে—","2টি","8টি","6টি","4টি",1,"বেশিরভাগ নিষ্ক্রিয় গ্যাসের শেষ কক্ষ পূর্ণ (8টি); He এর ক্ষেত্রে 2টি।"],
["sust","physics","শব্দ",6,"Doppler ক্রিয়া কোনটি ব্যাখ্যা করে?","আলোর প্রতিসরণ","আপেক্ষিক গতির কারণে কম্পাঙ্কের পরিবর্তন","শব্দের প্রতিফলন","তরঙ্গের বিচ্ছুরণ",1,"Doppler ক্রিয়ায় উৎস ও পর্যবেক্ষকের আপেক্ষিক গতিতে শব্দের কম্পাঙ্ক বদলে যায়।"],
["ru","biology","সংবহন",7,"মানবদেহের সবচেয়ে বড় ধমনী কোনটি?","ফুসফুসীয় ধমনী","মহাধমনী (aorta)","করোনারি ধমনী","ক্যারোটিড ধমনী",1,"মহাধমনী (aorta) দেহের সবচেয়ে বড় ধমনী।"],
["ru","math","দ্বিপদী",7,"(x + 1)³ বিস্তারে x² এর সহগ কত?","1","3","6","2",1,"(x+1)³ = x³ + 3x² + 3x + 1, তাই x² এর সহগ 3।"],
["ru","chemistry","পরমাণু",6,"আইসোটোপসমূহের মধ্যে পার্থক্য—","প্রোটন সংখ্যায়","নিউট্রন সংখ্যায়","ইলেকট্রন সংখ্যায়","ভরের সমতায়",1,"আইসোটোপে প্রোটন সমান, নিউট্রন সংখ্যা ভিন্ন।"],
["ku","physics","ঘনত্ব",6,"50 g ভরের বস্তুর আয়তন 10 cm³ হলে ঘনত্ব কত?","0.2 g/cm³","5 g/cm³","50 g/cm³","500 g/cm³",1,"ঘনত্ব = ভর/আয়তন = 50/10 = 5 g/cm³।"],
["ku","math","সম্ভাবনা",6,"একটি মুদ্রা নিক্ষেপে হেড পড়ার সম্ভাবনা কত?","1/3","1/2","1/4","1",1,"মুদ্রায় 2টি সমসম্ভাব্য ফল; হেডের সম্ভাবনা 1/2।"],
["ku","biology","উদ্ভিদ",6,"উদ্ভিদে stomata খোলা-বন্ধ নিয়ন্ত্রণ করে—","মেসোফিল কোষ","রক্ষী কোষ","জাইলেম","ফ্লোয়েম",1,"রক্ষী কোষ (guard cell) stomata খোলা-বন্ধ নিয়ন্ত্রণ করে।"],
["hstu","chemistry","অ্যাসিড-ক্ষার",5,"নিচের কোনটি ক্ষার?","HCl","CH₃COOH","NaOH","H₂SO₄",2,"NaOH একটি শক্তিশালী ক্ষার।"],
["hstu","math","নির্ণায়ক",6,"2×2 একক (identity) ম্যাট্রিক্সের নির্ণায়ক কত?","0","1","2","−1",1,"একক ম্যাট্রিক্সের নির্ণায়ক 1।"],
["hstu","biology","উদ্ভিদ",6,"মূল থেকে পানি ও খনিজ পাতায় পৌঁছে দেয় কোন টিস্যু?","ফ্লোয়েম","জাইলেম","ক্যাম্বিয়াম","এপিডার্মিস",1,"জাইলেম পানি ও খনিজ লবণ ঊর্ধ্বমুখী পরিবহন করে।"],
["gst","physics","একক",5,"ক্ষমতার SI একক কোনটি?","জুল","ওয়াট","নিউটন","প্যাসকেল",1,"ক্ষমতার একক ওয়াট (W)।"],
["gst","math","ফ্যাক্টোরিয়াল",6,"5! এর মান কত?","20","60","120","25",2,"5! = 5×4×3×2×1 = 120।"],
["gst","chemistry","প্রতীক",5,"সোডিয়ামের রাসায়নিক প্রতীক কোনটি?","So","Na","N","Sd",1,"সোডিয়ামের প্রতীক Na (ল্যাটিন Natrium থেকে)।"],
["agri","biology","উদ্ভিদ পুষ্টি",7,"উদ্ভিদে নাইট্রোজেন প্রধানত কোন কাজে লাগে?","সালোকসংশ্লেষণে রঙ তৈরিতে","প্রোটিন তৈরিতে","পানি শোষণে","ফুল ফোটানোতে",1,"নাইট্রোজেন প্রোটিন ও ক্লোরোফিল তৈরিতে অপরিহার্য।"],
["agri","chemistry","সার",6,"NPK সারের তিনটি প্রধান উপাদান কোনটি?","N, P, K","Na, P, K","N, Ca, K","Zn, P, K",0,"NPK সারের তিনটি প্রধান উপাদান হলো নাইট্রোজেন, ফসফরাস ও পটাশিয়াম।"],
["agri","physics","সরল যন্ত্র",6,"লিভারের বলবাহু 40 cm ও ভারবাহু 10 cm হলে যান্ত্রিক সুবিধা কত?","0.25","4","40","10",1,"যান্ত্রিক সুবিধা = বলবাহু/ভারবাহু = 40/10 = 4।"],
];

const QBANK = QB_RAW.map((r) => ({ uni: r[0], subj: r[1], topic: r[2], freq: r[3], q: r[4], opts: [r[5], r[6], r[7], r[8]], ans: r[9], exp: r[10], src: r[0] === "common" ? "gen" : "prev" }));
function qbLetters() { return isBn() ? ["ক", "খ", "গ", "ঘ"] : ["A", "B", "C", "D"]; }
function qbCodeForName(name) { for (const pair of QB_UNI_MAP) if (String(name || "").includes(pair[0])) return pair[1]; return "common"; }
function qbUnis() {
  const seen = new Map();
  (S.exams || []).slice().sort((a, b) => String(a.examDate || "").localeCompare(String(b.examDate || ""))).forEach((e) => {
    const code = qbCodeForName(e.name);
    if (!seen.has(code)) seen.set(code, { code, name: e.name, exam: e });
  });
  if (!seen.size) seen.set("common", { code: "common", name: isBn() ? "সাধারণ প্রশ্ন ব্যাংক" : "General Bank", exam: null });
  return Array.from(seen.values());
}
function qbPool(code, subj) { return QBANK.filter((q) => (q.uni === code || q.uni === "common") && (subj === "all" || q.subj === subj)); }
function qbSubjLabel(s) { const v = QB_SUBJ[s]; return v ? (isBn() ? v[0] : v[1]) : s; }
function qbDaysLeft(dk) { return Math.round((new Date(dk + "T00:00:00") - new Date(todayKey() + "T00:00:00")) / 86400000); }
function qbFillSubj(sel, cur) {
  if (!sel) return;
  sel.innerHTML = "";
  const all = document.createElement("option"); all.value = "all"; all.textContent = t("quizAllSubjects"); sel.appendChild(all);
  Object.keys(QB_SUBJ).forEach((k) => { const o = document.createElement("option"); o.value = k; o.textContent = qbSubjLabel(k); sel.appendChild(o); });
  if (cur && sel.querySelector('option[value="' + cur + '"]')) sel.value = cur;
}
function renderQuiz() {
  const unis = qbUnis();
  const fillUni = (sel) => {
    if (!sel) return;
    const cur = sel.value;
    sel.innerHTML = unis.map((u) => `<option value="${esc(u.code)}">${esc(u.name)}</option>`).join("");
    if (cur && unis.some((u) => u.code === cur)) sel.value = cur;
  };
  fillUni($("#qzUni")); fillUni($("#qzBankUni"));
  const next = unis.find((u) => u.exam && u.examDate >= todayKey()) || unis[0];
  const zu = $("#qzUni");
  if (zu && !zu.dataset.touched && next) zu.value = next.code;
  qbFillSubj($("#qzSubject"), ($("#qzSubject") || {}).value);
  qbFillSubj($("#qzBankSubject"), ($("#qzBankSubject") || {}).value);
  const banner = $("#quizNextExam");
  if (banner) {
    if (next && next.exam) {
      const days = qbDaysLeft(next.exam.examDate);
      banner.textContent = days <= 7 ? t("quizNextExamSoon", { n: num(days), u: next.name }) : t("quizNextExamNote", { u: next.name, d: next.exam.examDate, n: num(days) });
    } else banner.textContent = "";
  }
  const poolInfo = $("#quizPoolInfo");
  if (poolInfo) {
    const code = (zu && zu.value) || "common";
    const subj = ($("#qzSubject") || {}).value || "all";
    let extra = "";
    const hist = S.quizHistory || [];
    if (hist.length) { const h = hist[hist.length - 1]; extra = " · " + t("quizLast", { d: h.dateKey, c: num(h.correct), tt: num(h.total) }); }
    poolInfo.textContent = t("quizPoolCount", { n: num(qbPool(code, subj).length) }) + extra;
  }
  renderQuizBank();
}
function renderQuizBank() {
  const sel = $("#qzBankUni"); if (!sel) return;
  const code = sel.value || "common";
  const subj = ($("#qzBankSubject") || {}).value || "all";
  const pool = qbPool(code, subj);
  const poolF = qzQuery ? pool.filter((q) => (q.q + " " + q.topic).toLowerCase().includes(qzQuery)) : pool;
  const byTopic = {};
  qbPool(code, "all").forEach((q) => { byTopic[q.topic] = (byTopic[q.topic] || 0) + (q.freq || 1); });
  const hot = Object.entries(byTopic).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const hotEl = $("#quizHotTopics");
  if (hotEl) hotEl.innerHTML = hot.length ? `<h3 class="quiz-bank-h">${esc(t("quizHotTitle"))}</h3><div class="quiz-meta-row">${hot.map((h) => `<span class="pill prog">${esc(h[0])} · ${esc(num(h[1]))}</span>`).join("")}</div>` : "";
  const letters = qbLetters();
  const list = $("#quizBankList");
  if (!list) return;
  list.innerHTML = poolF.length ? poolF.map((q, i) => `<div class="qbank-item">
      <div class="qbank-meta"><span class="pill">${esc(num(i + 1))}</span><span class="pill">${esc(qbSubjLabel(q.subj))}</span><span class="pill prog">${esc(q.topic)}</span><span class="pill ${q.src === "prev" ? "high" : ""}">${esc(q.src === "prev" ? t("quizSourcePrev") : t("quizSourceGen"))}</span><span class="pill">${esc(t("quizTimesAsked", { n: num(q.freq) }))}</span></div>
      <div class="qbank-q">${esc(q.q)}</div>
      <div class="qbank-opts">${q.opts.map((o, oi) => `<div>${esc(letters[oi])}. ${esc(o)}</div>`).join("")}</div>
      <div class="qbank-ans"><strong>${esc(t("quizExplainLabel"))}:</strong> ${esc(letters[q.ans])}. ${esc(q.opts[q.ans])} — ${esc(q.exp)}</div>
    </div>`).join("") : `<p class="empty">${esc(t("quizNoQuestions"))}</p>`;
}
let qzQuery = "";
let quizRun = null;
function shuffleArr(a) { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const tmp = x[i]; x[i] = x[j]; x[j] = tmp; } return x; }
function startQuiz() {
  const code = ($("#qzUni") || {}).value || "common";
  const subj = ($("#qzSubject") || {}).value || "all";
  const want = parseInt(($("#qzCount") || {}).value || "10", 10) || 10;
  const pool = shuffleArr(qbPool(code, subj));
  if (!pool.length) { toast(t("quizEmptyPool")); return; }
  quizRun = { code, subj, items: pool.slice(0, Math.min(want, pool.length)), idx: 0, score: 0, results: [] };
  $("#quizSetupCard").hidden = true; $("#quizResultCard").hidden = true; $("#quizRunCard").hidden = false;
  renderQuizQ();
}
function renderQuizQ() {
  const r = quizRun; if (!r) return;
  const q = r.items[r.idx];
  const letters = qbLetters();
  $("#quizProgress").innerHTML = `<div class="quiz-meta-row"><span class="pill">${esc(t("quizQuestionOf", { c: num(r.idx + 1), t: num(r.items.length) }))}</span><span class="pill done">${esc(t("quizScoreWord"))} ${esc(num(r.score))}</span><span class="pill prog">${esc(qbSubjLabel(q.subj))} · ${esc(q.topic)}</span><span class="spacer"></span><span class="pill ${q.src === "prev" ? "high" : ""}">${esc(q.src === "prev" ? t("quizSourcePrev") : t("quizSourceGen"))}</span></div>`;
  $("#quizQText").textContent = num(r.idx + 1) + ". " + q.q;
  const box = $("#quizOptions");
  box.innerHTML = q.opts.map((o, i) => `<button type="button" class="quiz-opt" data-qopt="${i}"><span class="quiz-opt-letter">${esc(letters[i])}</span><span>${esc(o)}</span></button>`).join("");
  box.querySelectorAll("[data-qopt]").forEach((b) => b.addEventListener("click", () => answerQuizQ(Number(b.dataset.qopt))));
  const ex = $("#quizExplain"); ex.hidden = true; ex.innerHTML = "";
  const nx = $("#btnQuizNext"); nx.hidden = true;
  nx.textContent = r.idx === r.items.length - 1 ? t("quizFinish") : t("quizNextQ");
}
function answerQuizQ(i) {
  const r = quizRun; if (!r) return;
  const q = r.items[r.idx];
  const ok = i === q.ans;
  if (ok) r.score++;
  r.results.push({ subj: q.subj, ok });
  const letters = qbLetters();
  $$("#quizOptions .quiz-opt").forEach((b, bi) => {
    b.disabled = true;
    if (bi === q.ans) b.classList.add("correct");
    else if (bi === i) b.classList.add("wrong");
  });
  const ex = $("#quizExplain");
  ex.innerHTML = `<div class="quiz-explain-head ${ok ? "ok" : "bad"}">${ok ? esc(t("quizAnsCorrect")) : esc(t("quizAnsWrong", { a: letters[q.ans] + ". " + q.opts[q.ans] }))}</div><div><strong>${esc(t("quizExplainLabel"))}:</strong> ${esc(q.exp)}</div>`;
  ex.hidden = false;
  $("#btnQuizNext").hidden = false;
}
function nextQuizQ() {
  const r = quizRun; if (!r) return;
  if (r.idx >= r.items.length - 1) finishQuiz(); else { r.idx++; renderQuizQ(); }
}
function finishQuiz() {
  const r = quizRun; if (!r) return;
  const total = r.items.length, sc = r.score, pct = total ? Math.round((sc / total) * 100) : 0;
  S.quizHistory = S.quizHistory || [];
  S.quizHistory.push({ dateKey: todayKey(), uni: r.code, subj: r.subj, total, correct: sc });
  if (S.quizHistory.length > 200) S.quizHistory = S.quizHistory.slice(-200);
  save();
  const bySubj = {};
  r.results.forEach((x) => { const b = bySubj[x.subj] || (bySubj[x.subj] = { c: 0, t: 0 }); b.t++; if (x.ok) b.c++; });
  $("#quizResultBody").innerHTML = `<h3>${esc(t("quizResultTitle"))}</h3>
    <div class="quiz-result-score">${esc(num(pct))}%</div>
    <p>${esc(t("quizCorrectN", { n: num(sc) }))} · ${esc(t("quizWrongN", { n: num(total - sc) }))} · ${esc(t("quizQuestionOf", { c: num(sc), t: num(total) }))}</p>
    ${Object.keys(bySubj).map((s) => { const b = bySubj[s]; const p = b.t ? Math.round((b.c / b.t) * 100) : 0; return `<div class="quiz-subj-row"><span>${esc(qbSubjLabel(s))}</span><div class="subj-bar quiz-mini-bar"><div style="width:${p}%"></div></div><span>${esc(num(b.c))}/${esc(num(b.t))}</span></div>`; }).join("")}`;
  $("#quizRunCard").hidden = true; $("#quizResultCard").hidden = false;
  quizRun = null;
  toast(t("quizDoneToast"));
}

function showView(name) {
  $$(".view").forEach((v) => { v.hidden = v.id !== "view-" + name; });
  $$(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
  if (name === "quiz") renderQuiz();
  window.scrollTo({ top: 0, behavior: "auto" });
}

/* ---------------- starter syllabus ---------------- */
function loadStarter() {
  const now = Date.now();
  const defs = [
    ["sub_math", "Mathematics", "উচ্চতর গণিত", "#6366F1", 14],
    ["sub_physics", "Physics", "পদার্থবিজ্ঞান", "#0EA5E9", 14],
    ["sub_chemistry", "Chemistry", "রসায়ন", "#10B981", 10],
    ["sub_english", "English", "ইংরেজি", "#F59E0B", 4],
  ];
  defs.forEach((d) => { if (!subjectById(d[0])) S.subjects.push({ id: d[0], name: d[1], nameBn: d[2], colorHex: d[3], targetHoursWeekly: d[4] }); });
  const starterTopics = [
    ["sub_math", "Calculus", "Limits & Differentiation"], ["sub_math", "Calculus", "Integration & Area Under Curve"],
    ["sub_math", "Conics", "Parabola, Ellipse & Hyperbola"], ["sub_math", "Matrices", "Determinants & Inverse Matrix"],
    ["sub_physics", "Mechanics", "Newtonian Mechanics & Torque"], ["sub_physics", "Thermodynamics", "First & Second Law"],
    ["sub_physics", "Electrostatics", "Gauss Law & Capacitors"], ["sub_physics", "Optics", "Physical Optics & Interference"],
    ["sub_chemistry", "Organic Chemistry", "Reaction Mechanisms & Aromaticity"], ["sub_chemistry", "Physical Chemistry", "Chemical Equilibrium & Kp/Kc"],
    ["sub_chemistry", "Electrochemistry", "Nernst Equation & Cells"], ["sub_english", "Grammar & Usage", "Conditionals, Tense & Prepositions"],
  ];
  starterTopics.forEach((x, i) => {
    const id = "top_starter_" + i;
    if (!S.topics.some((t2) => t2.id === id || (t2.subjectId === x[0] && t2.title === x[2])))
      S.topics.push({ id, subjectId: x[0], chapterName: x[1], title: x[2], status: "NOT_STARTED", revisionCount: 0, notes: "", createdAtMillis: now + i });
  });
  save(); renderAll(); toast(t("starterLoaded"));
}

/* ---------------- exports ---------------- */
function download(name, content, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function buildCsv() {
  const subMap = {}; S.subjects.forEach((s) => { subMap[s.id] = s.name; });
  const lines = ["Type,Date,Subject,DurationMinutes,StatusOrSource,Details"];
  S.sessions.slice().sort((a, b) => b.dateKey.localeCompare(a.dateKey)).forEach((s) => {
    lines.push(`Timer,${s.dateKey},"${(subMap[s.subjectId] || s.subjectId || "").replace(/"/g, "'")}",${Math.round((s.durationSeconds || 0) / 60)},"${s.mode}/${s.status}",""`);
  });
  S.manual.slice().sort((a, b) => b.dateKey.localeCompare(a.dateKey)).forEach((m) => {
    lines.push(`Manual,${m.dateKey},"${(subMap[m.subjectId] || m.subjectId || "").replace(/"/g, "'")}",${m.durationMinutes || 0},"${(m.sourceLabel || "").replace(/"/g, "'")}","${(((m.startTime && m.endTime) ? "🕐" + m.startTime + "-" + m.endTime + " " : "") + (m.note || "")).replace(/"/g, "'")}"`);
  });
  if (S.mocks.length) {
    lines.push("", "MockTest,Date,Title,ObtainedMarks,TotalMarks,AccuracyPercent,Mistakes");
    S.mocks.slice().sort((a, b) => b.dateKey.localeCompare(a.dateKey)).forEach((m) => {
      const acc = (m.correctCount + m.wrongCount) > 0 ? ((m.correctCount / (m.correctCount + m.wrongCount)) * 100).toFixed(1) : "0.0";
      lines.push(`Mock,${m.dateKey},"${(m.title || "").replace(/"/g, "'")}",${m.obtainedMarks},${m.totalMarks},${acc},"${(m.mistakeNotes || "").replace(/"/g, "'")}"`);
    });
  }
  lines.push("", "Routine,Code,Part,Subject,Status,DoneDate,Topic");
  ROUTINE_LESSONS.forEach((l) => {
    const d = S.routine && S.routine[l.id];
    const sn = (routineSubject(l.subjectId) || {}).en || l.subjectId;
    lines.push(`Routine,${l.code},${l.partLabel},"${sn}",${d ? "DONE" : "PENDING"},${d ? d.dateKey : ""},"${l.topic.replace(/"/g, "'")}"`);
  });
  return lines.join("\n");
}

/* ---------------- sheet forms (exam / mock) ---------------- */
function examFormHtml(ex0) {
  const ex = ex0 || {};
  return `<form id="examForm" class="form-grid">
    <input type="hidden" name="id" value="${esc(ex.id || "")}" />
    <label class="field"><span>${esc(t("examNameField"))}</span><input name="name" required value="${esc(ex.name || "")}" placeholder="BUET Admission" /></label>
    <label class="field"><span>${esc(t("categoryField"))}</span><select name="category">
      ${["BUET", "ENGINEERING", "PUBLIC_UNI", "MEDICAL", "OTHER"].map((c) => `<option value="${c}"${c === (ex.category || "OTHER") ? " selected" : ""}>${c === "BUET" ? "BUET" : c === "ENGINEERING" ? "Engineering (CKRUET)" : c === "PUBLIC_UNI" ? "Public University" : c === "MEDICAL" ? "Medical" : "অন্যান্য"}</option>`).join("")}</select></label>
    <label class="field"><span>${esc(t("dateField"))}</span><input name="examDate" type="date" required value="${esc(ex.examDate || addDaysKey(todayKey(), 60))}" /></label>
    <label class="field"><span>${esc(t("targetScoreField"))}</span><input name="targetScore" type="number" min="1" max="100" value="${ex.targetScore != null ? ex.targetScore : 80}" /></label>
    <label class="field"><span>${esc(t("notesField"))}</span><input name="notes" value="${esc(ex.notes || "")}" /></label>
    <button class="btn primary" type="submit">${ex.id ? "💾 " + esc(t("save")) : "➕ " + esc(t("add"))}</button></form>`;
}
function mockFormHtml(m0) {
  return `<form id="mockForm" class="form-grid">
    <input type="hidden" name="id" value="${esc((m0 || {}).id || "")}" />
    <label class="field grow"><span>${esc(t("mockTitleField"))}</span><input name="title" required value="${esc((m0 || {}).title || "")}" placeholder="Math Weekly Model Test" /></label>
    <label class="field"><span>${esc(t("subjectField"))}</span><select name="subjectId">${S.subjects.map((s) => `<option value="${esc(s.id)}"${s.id === (m0 || {}).subjectId ? " selected" : ""}>${esc(subjectName(s))}</option>`).join("")}</select></label>
    <label class="field"><span>${esc(t("dateField"))}</span><input name="dateKey" type="date" required value="${esc((m0 || {}).dateKey || todayKey())}" /></label>
    <label class="field"><span>${esc(t("totalMarksField"))}</span><input name="totalMarks" type="number" min="1" step="any" value="${(m0 || {}).totalMarks != null ? (m0 || {}).totalMarks : 100}" /></label>
    <label class="field"><span>${esc(t("obtainedField"))}</span><input name="obtainedMarks" type="number" min="0" step="any" value="${(m0 || {}).obtainedMarks != null ? (m0 || {}).obtainedMarks : ""}" required /></label>
    <label class="field"><span>${esc(t("correctField"))}</span><input name="correctCount" type="number" min="0" value="${(m0 || {}).correctCount != null ? (m0 || {}).correctCount : 0}" /></label>
    <label class="field"><span>${esc(t("wrongField"))}</span><input name="wrongCount" type="number" min="0" value="${(m0 || {}).wrongCount != null ? (m0 || {}).wrongCount : 0}" /></label>
    <label class="field grow"><span>${esc(t("mistakesField"))}</span><textarea name="mistakeNotes" rows="2">${esc((m0 || {}).mistakeNotes || "")}</textarea></label>
    <button class="btn primary" type="submit">${(m0 || {}).id ? "💾 " + esc(t("save")) : "➕ " + esc(t("add"))}</button></form>`;
}

/* ---------------- events ---------------- */
function openSubjectEditSheet(id) {
  const s = S.subjects.find((y) => y.id === id); if (!s) return;
  openSheet("✏️ " + t("edit") + " — " + subjectName(s), `
    <form id="subjEditForm" class="form-grid">
      <input type="hidden" name="id" value="${esc(s.id)}" />
      <label class="field"><span>${esc(t("subjectNameEn"))}</span><input name="name" required value="${esc(s.name || "")}" /></label>
      <label class="field"><span>${esc(t("subjectNameBn"))}</span><input name="nameBn" value="${esc(s.nameBn || "")}" /></label>
      <label class="field"><span>${esc(t("weeklyHoursField"))}</span><input name="targetHoursWeekly" type="number" min="1" max="40" value="${s.targetHoursWeekly || 10}" /></label>
      <label class="field"><span>${esc(t("colorField"))}</span><input name="colorHex" type="color" value="${esc(s.colorHex || "#6366F1")}" /></label>
      <button class="btn primary" type="submit">💾 ${esc(t("save"))}</button>
    </form>`);
  const f = $("#subjEditForm");
  if (f) f.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(f);
    Object.assign(s, { name: String(fd.get("name") || "").trim() || s.name, nameBn: String(fd.get("nameBn") || "").trim(), targetHoursWeekly: Math.max(1, Number(fd.get("targetHoursWeekly")) || 10), colorHex: fd.get("colorHex") || s.colorHex });
    save(); closeSheet(); renderAll(); toast(t("updated"));
  });
}
function openTaskEditSheet(id) {
  const x = S.tasks.find((y) => y.id === id); if (!x) return;
  const pri = (v, lbl) => `<option value="${v}"${x.priority === v ? " selected" : ""}>${lbl}</option>`;
  openSheet("✏️ " + t("edit"), `
    <form id="taskEditForm" class="form-grid">
      <input type="hidden" name="id" value="${esc(x.id)}" />
      <label class="field grow"><span>${esc(t("titleField"))}</span><input name="title" required value="${esc(x.title || "")}" /></label>
      <label class="field"><span>${esc(t("subjectField"))}</span><select name="subjectId"><option value="">—</option>${S.subjects.map((s) => `<option value="${esc(s.id)}"${s.id === x.subjectId ? " selected" : ""}>${esc(subjectName(s))}</option>`).join("")}</select></label>
      <label class="field"><span>${esc(t("priorityField"))}</span><select name="priority">${pri("HIGH", "🔴 " + t("priorityHigh"))}${pri("MEDIUM", "🟡 " + t("priorityMedium"))}${pri("LOW", "🟢 " + t("priorityLow"))}</select></label>
      <label class="field"><span>${esc(t("plannedMinField"))}</span><input name="plannedMinutes" type="number" min="1" step="5" value="${x.plannedMinutes || 60}" /></label>
      <label class="field"><span>${esc(t("dateField"))}</span><input name="scheduledDate" type="date" value="${esc(x.scheduledDate || "")}" /></label>
      <label class="field"><span>${esc(t("deadlineField"))}</span><input name="deadlineDate" type="date" value="${esc(x.deadlineDate || "")}" /></label>
      <button class="btn primary" type="submit">💾 ${esc(t("save"))}</button>
    </form>`);
  const f = $("#taskEditForm");
  if (f) f.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(f);
    Object.assign(x, { title: String(fd.get("title") || "").trim() || x.title, subjectId: fd.get("subjectId") || "", priority: fd.get("priority") || "MEDIUM", plannedMinutes: Math.max(1, Number(fd.get("plannedMinutes")) || 60), scheduledDate: fd.get("scheduledDate") || x.scheduledDate, deadlineDate: fd.get("deadlineDate") || "" });
    save(); closeSheet(); renderAll(); toast(t("updated"));
  });
}
function openTopicEditSheet(id) {
  const x = S.topics.find((y) => y.id === id); if (!x) return;
  openSheet("✏️ " + t("edit"), `
    <form id="topicEditForm" class="form-grid">
      <input type="hidden" name="id" value="${esc(x.id)}" />
      <label class="field"><span>${esc(t("subjectField"))}</span><select name="subjectId"><option value="">—</option>${S.subjects.map((s) => `<option value="${esc(s.id)}"${s.id === x.subjectId ? " selected" : ""}>${esc(subjectName(s))}</option>`).join("")}</select></label>
      <label class="field"><span>${esc(t("chapterField"))}</span><input name="chapterName" value="${esc(x.chapterName || "")}" /></label>
      <label class="field grow"><span>${esc(t("titleField"))}</span><input name="title" required value="${esc(x.title || "")}" /></label>
      <label class="field grow"><span>${esc(t("notesField"))}</span><input name="notes" value="${esc(x.notes || "")}" /></label>
      <button class="btn primary" type="submit">💾 ${esc(t("save"))}</button>
    </form>`);
  const f = $("#topicEditForm");
  if (f) f.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(f);
    Object.assign(x, { subjectId: fd.get("subjectId") || x.subjectId, chapterName: String(fd.get("chapterName") || "").trim() || "General", title: String(fd.get("title") || "").trim() || x.title, notes: String(fd.get("notes") || "") });
    save(); closeSheet(); renderAll(); toast(t("updated"));
  });
}

/* ---------------- flip clock ---------------- */
let clockTimer = null, clockWake = null, clockLastMin = "";
function buildFlipRow() {
  const row = $("#flipRow");
  if (!row || row.children.length) return;
  const digit = () => `<div class="flip-digit"><div class="half h-top"><span>0</span></div><div class="half h-bottom"><span>0</span></div><div class="half flap-top"><span>0</span></div><div class="half flap-bottom"><span>0</span></div></div>`;
  row.innerHTML = digit() + digit() + `<div class="flip-colon">:</div>` + digit() + digit() + `<div class="flip-colon">:</div>` + digit() + digit();
}
function flipDigitSet(el, val) {
  const topSpan = el.querySelector(".h-top span");
  const botSpan = el.querySelector(".h-bottom span");
  const cur = topSpan.textContent;
  if (cur === val) { botSpan.textContent = val; return; }
  const ftSpan = el.querySelector(".flap-top span");
  const fbSpan = el.querySelector(".flap-bottom span");
  ftSpan.textContent = cur;
  fbSpan.textContent = val;
  topSpan.textContent = val;
  botSpan.textContent = cur;
  if (el._flipT) clearTimeout(el._flipT);
  el.classList.remove("flipping");
  void el.offsetWidth;
  el.classList.add("flipping");
  el._flipT = setTimeout(() => { botSpan.textContent = val; el.classList.remove("flipping"); }, 620);
}
function tickClock() {
  const now = new Date();
  const p2 = (n) => String(n).padStart(2, "0");
  const str = p2(now.getHours()) + p2(now.getMinutes()) + p2(now.getSeconds());
  $$("#flipRow .flip-digit").forEach((el, i) => flipDigitSet(el, str[i]));
  $$("#flipRow .flip-colon").forEach((c) => c.classList.toggle("off", now.getSeconds() % 2 === 0));
  const mk = now.getFullYear() + "-" + (now.getMonth() + 1) + "-" + now.getDate() + "-" + now.getHours() + "-" + now.getMinutes();
  if (clockLastMin !== mk) {
    clockLastMin = mk;
    const cd = $("#clockDate"); if (cd) cd.textContent = dateLong(todayKey());
    const pend = S.tasks.filter((x) => x.scheduledDate === todayKey() && x.status !== "COMPLETED").length;
    const rDone = Object.values(S.routine || {}).filter((r) => r && r.dateKey === todayKey()).length;
    const cs = $("#clockStats"); if (cs) cs.textContent = t("clockStatsTasks", { n: num(pend) }) + " · " + t("clockStatsRoutine", { n: num(rDone) });
  }
}
function requestClockWakeLock() {
  try {
    if (navigator.wakeLock && !clockWake) navigator.wakeLock.request("screen").then((l) => { clockWake = l; }).catch(() => {});
  } catch (e) {}
}
function openClock() {
  const ov = $("#clockOverlay"); if (!ov) return;
  buildFlipRow();
  ov.hidden = false;
  clockLastMin = "";
  tickClock();
  if (clockTimer) clearInterval(clockTimer);
  clockTimer = setInterval(tickClock, 200);
  requestClockWakeLock();
}
function closeClock() {
  const ov = $("#clockOverlay"); if (ov) ov.hidden = true;
  if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
  if (clockWake) { try { clockWake.release(); } catch (e) {} clockWake = null; }
  if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) {} }
}


/* ---------------- final polish: daily tip, offline badge, "/" shortcut ---------------- */
const DAILY_TIPS = {
  bn: [
    "প্রতিদিন মাত্র ২৫ মিনিট ফোকাস করে শুরু করুন — ছোট ছোট সেশনই বড় অভ্যাস বানায়।",
    "ভুল করা প্রশ্নগুলো নোট করে রাখুন; সপ্তাহে একদিন শুধু ওগুলোই রিভিশন দিন।",
    "ঘুম কমিয়ে পড়বেন না — ঘুমই স্মৃতি মজবুত করে। রাতে ৭–৮ ঘণ্টা ঘুম দিন।",
    "একটানা না পড়ে ২৫ মিনিট পড়ুন, ৫ মিনিট বিরতি নিন (পোমোডোরো টেকনিক)।",
    "সকালে কঠিন টপিক (গণিত/পদার্থ) ধরুন, সন্ধ্যায় সহজ রিভিশন ও MCQ।",
    "স্ট্রিক ধরে রাখতে প্রতিদিন অন্তত ১০ মিনিট পড়ুন — শূন্য দিন যেন না হয়।",
    "মক টেস্টের পর শুধু স্কোর নয়, সময় ও ভুলের কারণ বিশ্লেষণ করুন।",
    "একটি টপিক শেষ হলেই সাথে সাথে ৫টি MCQ সলভ করে যাচাই করুন।",
  ],
  en: [
    "Start with just 25 focused minutes a day — small sessions build big habits.",
    "Note down the questions you get wrong; revise only those one day a week.",
    "Don't trade sleep for study — sleep consolidates memory. Get 7–8 hours.",
    "Study in 25-minute bursts with 5-minute breaks (Pomodoro technique).",
    "Tackle hard topics (Math/Physics) in the morning; easy revision in the evening.",
    "Keep your streak alive: study at least 10 minutes every day — never a zero day.",
    "After a mock test, analyse time and mistakes — not just the score.",
    "Finish a topic? Immediately solve 5 MCQs to verify it stuck.",
  ],
};
function renderTip() {
  const qs = $("#qzSearch"); if (qs) qs.placeholder = t("quizSearchPh");
  const el = $("#dailyTip"); if (!el) return;
  const now = new Date();
  const doy = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
  const arr = DAILY_TIPS[lang()] || DAILY_TIPS.bn;
  el.textContent = arr[doy % arr.length];
}
function updateNetBadge() {
  const b = $("#netBadge"); if (!b) return;
  b.hidden = !(typeof navigator !== "undefined" && navigator.onLine === false);
}
window.addEventListener("online", updateNetBadge);
window.addEventListener("offline", updateNetBadge);
document.addEventListener("keydown", (e) => {
  if (e.key !== "/") return;
  const tg = e.target, tag = tg && tg.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (tg && tg.isContentEditable)) return;
  const rs = $("#routineSearch"); if (!rs) return;
  e.preventDefault();
  showView("routine");
  setTimeout(() => { try { rs.focus(); } catch (err) {} }, 30);
});
updateNetBadge();

function bindEvents() {
  // tabs
  $("#tabbar").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) showView(b.dataset.tab); });
  document.addEventListener("keydown", (e) => {
    if (e.altKey && !e.ctrlKey && !e.metaKey && /^[1-7]$/.test(e.key)) {
      e.preventDefault();
      showView(["home", "routine", "planner", "focus", "reports", "profile", "quiz"][Number(e.key) - 1]);
    }
  });
  const rSearch = $("#routineSearch");
  if (rSearch) rSearch.addEventListener("input", (e) => { routineQuery = e.target.value.trim().toLowerCase(); renderRoutine(); });
  const bp = $("#btnRoutinePrint");
  if (bp) bp.addEventListener("click", () => { try { window.print(); } catch (err) {} });
  const qzStart = $("#btnQuizStart"); if (qzStart) qzStart.addEventListener("click", startQuiz);
  const qzNext = $("#btnQuizNext"); if (qzNext) qzNext.addEventListener("click", nextQuizQ);
  const qzAgain = $("#btnQuizAgain"); if (qzAgain) qzAgain.addEventListener("click", startQuiz);
  const qzNew = $("#btnQuizNew"); if (qzNew) qzNew.addEventListener("click", () => { $("#quizRunCard").hidden = true; $("#quizResultCard").hidden = true; $("#quizSetupCard").hidden = false; renderQuiz(); });
  ["qzUni", "qzSubject"].forEach((id) => { const el = document.getElementById(id); if (el) el.addEventListener("change", () => { el.dataset.touched = "1"; renderQuiz(); }); });
  ["qzBankUni", "qzBankSubject"].forEach((id) => { const el = document.getElementById(id); if (el) el.addEventListener("change", renderQuizBank); });
  const qzSearchEl = $("#qzSearch"); if (qzSearchEl) qzSearchEl.addEventListener("input", () => { qzQuery = qzSearchEl.value.trim().toLowerCase(); renderQuizBank(); });
  const bpr = $("#btnPlanRestart");
  if (bpr) bpr.addEventListener("click", async () => {
    if (await openConfirm(t("planRestartConfirm"))) {
      S.profile.planStart = todayKey(); save(); renderAll(); toast(t("planRestarted"));
    }
  });
  const _ms = $("#m_subject"); if (_ms) _ms.addEventListener("change", fillManualTopics);
  const bclk = $("#btnClock"); if (bclk) bclk.addEventListener("click", openClock);
  const bxc = $("#btnClockClose"); if (bxc) bxc.addEventListener("click", closeClock);
  const bfs = $("#btnClockFs"); if (bfs) bfs.addEventListener("click", () => {
    const ov = $("#clockOverlay");
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (ov && ov.requestFullscreen) ov.requestFullscreen();
    } catch (e) {}
  });
  document.addEventListener("keydown", (e) => {
    const ov = $("#clockOverlay");
    if (e.key === "Escape" && ov && !ov.hidden) closeClock();
  });
  document.addEventListener("visibilitychange", () => {
    const ov = $("#clockOverlay");
    if (ov && !ov.hidden && document.visibilityState === "visible") requestClockWakeLock();
  });
  $("#routineFilters").addEventListener("click", (e) => {
    const f = e.target.closest("[data-rt-filter]"); const p = e.target.closest("[data-rt-pending]");
    if (f) { routineFilter = f.dataset.rtFilter; renderRoutine(); }
    else if (p) { routinePendingOnly = !routinePendingOnly; renderRoutine(); }
  });
  $("#btnRoutineReset").addEventListener("click", async () => {
    if (await openConfirm(t("routineResetConfirm"))) { S.routine = {}; save(); renderAll(); toast(t("deleted")); }
  });
  document.addEventListener("click", (e) => {
    const g = e.target.closest("[data-goto]"); if (g) { showView(g.dataset.goto); return; }
    const a = e.target.closest("[data-action]"); if (!a) return;
    const act = a.dataset.action, id = a.dataset.id;
    (async () => {
      if (act === "task-complete") { const x = S.tasks.find((y) => y.id === id); if (x) { x.status = "COMPLETED"; save(); renderAll(); } }
      else if (act === "task-delete") { if (await openConfirm(t("confirmDelete"))) { S.tasks = S.tasks.filter((y) => y.id !== id); save(); renderAll(); toast(t("deleted")); } }
      else if (act === "task-tomorrow") { const x = S.tasks.find((y) => y.id === id); if (x) { x.scheduledDate = addDaysKey(todayKey(), 1); x.status = "PENDING"; save(); renderAll(); toast(t("moveTomorrow")); } }
      else if (act === "topic-cycle") {
        const x = S.topics.find((y) => y.id === id); if (!x) return;
        const order = ["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "REVISION_REQUIRED"];
        x.status = order[(order.indexOf(x.status) + 1) % order.length]; save(); renderAll();
      } else if (act === "topic-rev") {
        const x = S.topics.find((y) => y.id === id); if (!x) return;
        x.revisionCount = (x.revisionCount || 0) + 1;
        if (x.status === "REVISION_REQUIRED") x.status = "IN_PROGRESS";
        save(); renderAll();
      } else if (act === "topic-delete") { if (await openConfirm(t("confirmDelete"))) { S.topics = S.topics.filter((y) => y.id !== id); save(); renderAll(); toast(t("deleted")); } }
      else if (act === "log-delete") {
        if (await openConfirm(t("confirmDelete"))) {
          if (a.dataset.kind === "session") S.sessions = S.sessions.filter((y) => y.id !== id);
          else S.manual = S.manual.filter((y) => y.id !== id);
          save(); renderAll(); toast(t("deleted"));
        }
      } else if (act === "exam-delete") { if (await openConfirm(t("confirmDelete"))) { S.exams = S.exams.filter((y) => y.id !== id); save(); renderAll(); toast(t("deleted")); } }
      else if (act === "mock-delete") { if (await openConfirm(t("confirmDelete"))) { S.mocks = S.mocks.filter((y) => y.id !== id); save(); renderAll(); toast(t("deleted")); } }
      else if (act === "subj-delete") {
        const s = subjectById(id); if (!s) return;
        if (await openConfirm(t("deleteSubjectConfirm", { s: subjectName(s) }))) {
          S.subjects = S.subjects.filter((y) => y.id !== id);
          S.topics = S.topics.filter((y) => y.subjectId !== id);
          S.tasks = S.tasks.filter((y) => y.subjectId !== id);
          S.sessions = S.sessions.filter((y) => y.subjectId !== id);
          S.manual = S.manual.filter((y) => y.subjectId !== id);
          S.mocks = S.mocks.filter((y) => y.subjectId !== id);
          if (sylSubjectId === id) sylSubjectId = "";
          save(); renderAll(); toast(t("deleted"));
        }
      }
      else if (act === "routine-task") {
        const l = ROUTINE_LESSONS.find((x) => x.id === id); if (!l) return;
        const rsub = routineSubject(l.subjectId);
        let sub = S.subjects.find((x) => x.nameBn === rsub.bn || x.name === rsub.en);
        if (!sub) { sub = { id: uid("sub"), name: rsub.en, nameBn: rsub.bn, colorHex: rsub.color, targetHoursWeekly: 10 }; S.subjects.push(sub); }
        S.tasks.push({ id: uid("task"), title: `${l.code} ${l.partLabel}: ${l.topic}`, subjectId: sub.id, topicId: "", priority: "MEDIUM", status: "PENDING", plannedMinutes: 60, scheduledDate: todayKey(), deadlineDate: "", createdAtMillis: Date.now() });
        save(); renderAll(); toast(t("savedTask"));
      }
      else if (act === "routine-toggle") {
        if (!S.routine || typeof S.routine !== "object") S.routine = {};
        if (S.routine[id]) { delete S.routine[id]; save(); renderAll(); }
        else {
          S.routine[id] = { dateKey: todayKey() };
          const _l = ROUTINE_LESSONS.find((x) => x.id === id);
          if (_l) { const _code = _l.code + " " + _l.partLabel; S.tasks.forEach((x) => { if (x.status === "PENDING" && String(x.title || "").startsWith(_code)) x.status = "COMPLETED"; }); }
          save(); renderAll(); toast(t("routineMarked"));
        }
      }
            else if (act === "task-edit") openTaskEditSheet(id);
      else if (act === "topic-edit") openTopicEditSheet(id);
      else if (act === "subj-edit") openSubjectEditSheet(id);
      else if (act === "exam-edit") { const e0 = S.exams.find((y) => y.id === id); if (e0) openSheet("🎓 " + t("edit"), examFormHtml(e0)); }
      else if (act === "mock-edit") { const m0 = S.mocks.find((y) => y.id === id); if (m0) openSheet("📝 " + t("edit"), mockFormHtml(m0)); }
      else if (act === "review-delete") { if (await openConfirm(t("confirmDelete"))) { S.reviews = S.reviews.filter((y) => y.id !== id); save(); renderAll(); toast(t("deleted")); } }
      else if (act === "syl-subject") { sylSubjectId = id; renderSyllabus(); }
    })();
  });
  // subtabs
  $$(".subtab[data-ptab]").forEach((b) => b.addEventListener("click", () => {
    $$(".subtab[data-ptab]").forEach((x) => x.classList.toggle("active", x === b));
    $("#ptab-tasks").hidden = b.dataset.ptab !== "tasks";
    $("#ptab-syllabus").hidden = b.dataset.ptab !== "syllabus";
    if (b.dataset.ptab === "syllabus") renderSyllabus();
  }));
  $$(".subtab[data-rtab]").forEach((b) => b.addEventListener("click", () => {
    $$(".subtab[data-rtab]").forEach((x) => x.classList.toggle("active", x === b));
    ["analytics", "admission", "ai"].forEach((k) => { $("#rtab-" + k).hidden = b.dataset.rtab !== k; });
  }));
  // seg controls
  wireSeg("t_priority"); wireSeg("r_mood");
  wireSeg("setLang", (v) => { S.profile.language = v; save(); renderAll(); });
  wireSeg("setTheme", (v) => { applyTheme(v); save(); });
  wireSeg("s_color");
  // task form
  $("#taskForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const title = $("#t_title").value.trim(); if (!title) return;
    S.tasks.push({
      id: uid("task"), title, subjectId: $("#t_subject").value || "", topicId: "",
      priority: segVal("t_priority") || "MEDIUM", status: "PENDING",
      plannedMinutes: Math.max(1, Number($("#t_minutes").value) || 60),
      scheduledDate: $("#t_date").value || todayKey(), deadlineDate: $("#t_deadline").value || "",
      createdAtMillis: Date.now(),
    });
    $("#t_title").value = ""; save(); renderAll(); toast(t("savedTask"));
  });
  $("#t_date").addEventListener("change", renderTasks);
  $("#btnMoveMissed").addEventListener("click", () => {
    const tom = addDaysKey(todayKey(), 1); let n = 0;
    S.tasks.forEach((x) => { if (x.status === "MISSED" && x.scheduledDate <= todayKey()) { x.scheduledDate = tom; x.status = "PENDING"; n++; } });
    save(); renderAll(); toast(n + " → " + t("moveTomorrow"));
  });
  // topic form
  $("#topicForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const title = $("#top_title").value.trim(); if (!title) return;
    S.topics.push({ id: uid("top"), subjectId: $("#top_subject").value || "", chapterName: $("#top_chapter").value.trim() || "General", title, status: "NOT_STARTED", revisionCount: 0, notes: "", createdAtMillis: Date.now() });
    $("#top_title").value = ""; $("#top_chapter").value = "";
    save(); renderAll(); toast(t("savedTopic"));
  });
  // timer controls
  $("#timerModes").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-mode]"); if (!b) return;
    $$("#timerModes button").forEach((x) => x.classList.toggle("on", x === b));
    timer.mode = b.dataset.mode; timer.accumSec = 0; timer.running = false; timer.startedAt = 0; timer.phase = "focus";
    saveTimerDraft(); updateTimerUI(); startTicking();
  });
  $("#timerSubject").addEventListener("change", fillTopicSelect);
  $("#cdChips").addEventListener("click", (e) => { const b = e.target.closest("[data-min]"); if (b) { $("#cdMinutes").value = b.dataset.min; updateTimerUI(); } });
  $("#cdMinutes").addEventListener("input", updateTimerUI);
  ["pomoFocusMin", "pomoBreakMin"].forEach((id) => $("#" + id).addEventListener("change", () => {
    timer.focusMin = Number($("#pomoFocusMin").value) || 25;
    timer.breakMin = Number($("#pomoBreakMin").value) || 5;
    if (!timer.running && timer.accumSec === 0) timer.phase = "focus";
    saveTimerDraft(); updateTimerUI();
  }));
  $("#btnTimerMain").addEventListener("click", timerMainToggle);
  $("#btnTimerSave").addEventListener("click", () => timerSaveDiscard(true));
  $("#btnTimerDiscard").addEventListener("click", () => timerSaveDiscard(false));
  // manual form
  $("#manualForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const _st = $("#m_start") ? $("#m_start").value : "";
    const _en = $("#m_end") ? $("#m_end").value : "";
    let mins = Math.max(0, Number($("#m_minutes").value) || 0);
    if (!mins && _st && _en) { const _p = _st.split(":"), _q = _en.split(":"); mins = ((+_q[0]) * 60 + (+_q[1])) - ((+_p[0]) * 60 + (+_p[1])); }
    if (!(mins > 0)) return;
    const _topId = $("#m_topic") ? $("#m_topic").value || "" : "";
    S.manual.push({ id: uid("man"), subjectId: $("#m_subject").value || "", topicId: _topId, durationMinutes: mins, dateKey: $("#m_date").value || todayKey(), sourceLabel: "Self Study", note: $("#m_note").value.trim(), startTime: _st || "", endTime: _en || "", createdAtMillis: Date.now() });
    if (_topId) { const _tp = S.topics.find((x) => x.id === _topId); if (_tp && _tp.status === "NOT_STARTED") _tp.status = "IN_PROGRESS"; }
    $("#m_note").value = ""; save(); renderAll(); toast(t("savedManual"));
  });
  // reports: add buttons open sheets
  $("#btnAddExam").addEventListener("click", () => openSheet("🎓 " + t("addExam"), examFormHtml()));
  $("#btnAddMock").addEventListener("click", () => openSheet("📝 " + t("addMockTestBtn"), mockFormHtml()));
  document.addEventListener("submit", (e) => {
    const f = e.target;
    if (f.id === "examForm") {
      e.preventDefault();
      const fd = new FormData(f);
      const rec = { name: fd.get("name"), category: fd.get("category"), examDate: fd.get("examDate"), targetScore: Number(fd.get("targetScore")) || 80, notes: fd.get("notes") || "" };
      const eid = fd.get("id");
      if (eid) { const x = S.exams.find((y) => y.id === eid); if (x) Object.assign(x, rec); }
      else S.exams.push({ id: uid("exam"), ...rec, createdAtMillis: Date.now() });
      save(); closeSheet(); renderAll(); toast(eid ? t("updated") : t("savedExam"));
    } else if (f.id === "mockForm") {
      e.preventDefault();
      const fd = new FormData(f);
      const rec = {
        examId: "", subjectId: fd.get("subjectId") || "",
        title: fd.get("title"), dateKey: fd.get("dateKey") || todayKey(),
        totalMarks: Number(fd.get("totalMarks")) || 100, obtainedMarks: Number(fd.get("obtainedMarks")) || 0,
        totalQuestions: 0, correctCount: Number(fd.get("correctCount")) || 0, wrongCount: Number(fd.get("wrongCount")) || 0,
        mistakeNotes: fd.get("mistakeNotes") || "",
      };
      const mid = fd.get("id");
      if (mid) { const x = S.mocks.find((y) => y.id === mid); if (x) Object.assign(x, rec); }
      else S.mocks.push({ id: uid("mock"), ...rec, createdAtMillis: Date.now() });
      save(); closeSheet(); renderAll(); toast(mid ? t("updated") : t("savedMock"));
    }
  });
  // sheet close
  $("#sheetClose").addEventListener("click", () => { if (confirmResolver) { const r = confirmResolver; confirmResolver = null; r(false); } closeSheet(); });
  $("#sheetBackdrop").addEventListener("click", (e) => {
    if (e.target.id === "sheetBackdrop") { if (confirmResolver) { const r = confirmResolver; confirmResolver = null; r(false); } closeSheet(); }
  });
  // AI
  $("#aiChips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-prompt]"); if (!b) return;
    aiAsk(b.dataset.prompt, b.textContent.trim());
  });
  $("#aiForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = $("#aiInput").value.trim(); if (!v) return;
    $("#aiInput").value = "";
    aiAsk("", v);
  });
  $("#btnAiClear").addEventListener("click", () => { aiMessages = []; renderAiWelcome(); });
  // review form
  $("#reviewForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const tk = todayKey();
    const mood = Number(segVal("r_mood") || 3);
    const goalMet = M.todayMin >= M.target;
    const existing = S.reviews.find((r) => r.dateKey === tk);
    const rec = { id: existing ? existing.id : uid("rev"), dateKey: tk, moodRating: mood, completedChapterNote: $("#r_done").value.trim(), pendingSummary: $("#r_pending").value.trim(), tomorrowTopGoal: $("#r_tomorrow").value.trim(), goalMet, createdAtMillis: existing ? existing.createdAtMillis : Date.now() };
    if (existing) Object.assign(existing, rec); else S.reviews.push(rec);
    save(); renderAll(); toast(t("savedReview"));
  });
  // settings / subjects
  $("#settingsForm").addEventListener("submit", (e) => {
    e.preventDefault();
    S.profile.displayName = $("#setName").value.trim() || S.profile.displayName;
    S.profile.targetExam = $("#setExam").value;
    S.profile.dailyTargetMinutes = Math.max(30, Math.round((Number($("#setTargetH").value) || 6) * 60));
    save(); renderAll(); toast(t("savedSettings"));
  });
  $("#btnStarter").addEventListener("click", loadStarter);
  $("#subjectForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#s_name").value.trim(); if (!name) return;
    const colorBtn = $("#s_color button.on");
    S.subjects.push({ id: uid("sub"), name, nameBn: $("#s_namebn").value.trim(), colorHex: colorBtn ? colorBtn.dataset.val : "#6366F1", targetHoursWeekly: Math.max(1, Number($("#s_hours").value) || 10) });
    $("#s_name").value = ""; $("#s_namebn").value = "";
    save(); renderAll(); toast(t("savedSubject"));
  });
  $("#s_color").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-val]"); if (!b) return;
    $$("#s_color button").forEach((x) => x.classList.toggle("on", x === b));
  });
  // theme header button
  $("#btnTheme").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    applyTheme(next); save();
  });
  // data actions
  $("#btnCsv").addEventListener("click", () => { download("admission-study-report.csv", buildCsv(), "text/csv"); toast(t("exportedCsv")); });
  $("#btnJson").addEventListener("click", () => { download("admission-tracker-backup.json", JSON.stringify(S, null, 2), "application/json"); toast(t("exportedJson")); });
  $("#cl_saveApi").addEventListener("click", () => {
    const v = $("#cl_api").value.trim().replace(/\/+$/, "");
    const m = cloudMeta(); m.apiBase = v; saveCloudMeta(m);
    fillCloudUI(); toast(t("cloudApiSaved"));
  });
  $("#cl_login").addEventListener("click", async () => {
    const base = $("#cl_api").value.trim().replace(/\/+$/, "") || cloudApiBase();
    const pw = $("#cl_pass").value;
    if (!base || !pw) { toast(t("cloudLoginBad")); return; }
    const m = cloudMeta(); m.apiBase = base; saveCloudMeta(m);
    try {
      const tok = await cloudLoginReq(base, pw);
      try { sessionStorage.setItem("at_token", tok); } catch (e) {}
      $("#cl_pass").value = "";
      const r = await cloudPull();
      if (!r.hasState) await cloudPushNow();
      { const __ep = ensurePlanStart(), __ee = ensureExamSchedule(); if (__ep || __ee) save(); }
      renderAll();
      toast(t("cloudLoginOk"));
    } catch (e) { toast(t("cloudLoginBad")); renderProfile(); }
  });
  $("#cl_logout").addEventListener("click", () => {
    try { sessionStorage.removeItem("at_token"); } catch (e) {}
    renderProfile();
    toast(t("cloudLogout"));
  });
  $("#importFile").addEventListener("change", (e) => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then((txt) => {
      try {
        const p = JSON.parse(txt);
        if (!p || p.v !== 1 || !p.profile || !Array.isArray(p.subjects)) throw new Error("bad");
        const ns = normalizeState(p); if (!ns) throw new Error("bad"); S = ns; save(); M = computeMetrics(); applyTheme(S.profile.themeMode || "dark"); renderAll(); renderAiWelcome(); toast(t("importOk"));
      } catch (err) { toast(t("importBad")); }
      e.target.value = "";
    });
  });
  $("#btnResetDemo").addEventListener("click", async () => {
    if (await openConfirm(t("confirmReset"))) {
      S = seedState(); save(); M = computeMetrics(); applyTheme(S.profile.themeMode); renderAll(); renderAiWelcome(); toast(t("dataReset"));
    }
  });
  $("#btnClearAll").addEventListener("click", async () => {
    if (await openConfirm(t("confirmClearAll"))) {
      S = emptyState(); save(); M = computeMetrics(); applyTheme(S.profile.themeMode); renderAll(); renderAiWelcome(); toast(t("dataCleared"));
    }
  });
}

/* ---------------- init ---------------- */
(function init() {
  S = load() || seedState();
  if (!load()) save();
  { const __ep = ensurePlanStart(), __ee = ensureExamSchedule(); if (__ep || __ee) save(); }
  M = computeMetrics();
  const tk = todayKey();
  $("#t_date").value = tk; $("#m_date").value = tk;
  applyTheme(S.profile.themeMode || "dark");
  timer = loadTimerDraft();
  // restore timer selects after subjects filled (renderAll does); set mode seg UI
  $$("#timerModes button").forEach((b) => b.classList.toggle("on", b.dataset.mode === timer.mode));
  $("#pomoFocusMin").value = String(timer.focusMin || 25);
  $("#pomoBreakMin").value = String(timer.breakMin || 5);
  bindEvents();
  renderAll();
  // after selects filled, restore timer subject/topic
  if (timer.subjectId) $("#timerSubject").value = timer.subjectId;
  fillTopicSelect();
  if (timer.topicId) $("#timerTopic").value = timer.topicId;
  updateTimerUI(); startTicking();
  renderAiWelcome();
  if (cloudToken() && cloudApiBase()) { cloudPull().catch(() => {}); }
  maybePromptCloudLogin();
  if (timer.running) { /* restored paused by loadTimerDraft */ }
})();
