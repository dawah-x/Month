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
    navHome: "হোম", navPlanner: "প্ল্যানার", navFocus: "ফোকাস", navReports: "রিপোর্ট", navNamaz: "নামাজ", navProfile: "প্রোফাইল", navRoutine: "রুটিন", navPlanner2: "প্ল্যানার দেখুন",
    routineTitle: "📅 আমার রুটিন", routineTitle2: "📅 আমার রুটিন ট্র্যাকার", routineViewAll: "রুটিন দেখুন →",
    routineHint: "প্রতিটা লেসন শেষ হলে গোল ✓ বাটনে ট্যাপ করুন — কোন তারিখে শেষ করলেন সেটাও সেভ থাকবে। কোডগুলো আপনার অফলাইন ক্লাস রুটিনের সিরিয়াল অনুযায়ী (P = পদার্থ, C = রসায়ন, M = গণিত, Bio = জীববিজ্ঞান)।",
    routineLessonsDone: "{d}/{t} টি লেসন শেষ", routineTodayDone: "আজ শেষ করেছেন {n}টি লেসন",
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
    cloudLoginSheetDesc: "আপনার পাসওয়ার্ড দিন — ডেটা Cloudflare `monthly` ডাটাবেসে সিঙ্ক হবে। চাইলে পরে করি বাটনেও চলা যাবে।", cloudSkip: "পরে করি", planTitle: "🎯 ২০ দিনের সিলেবাস প্ল্যান", planDay: "দিন {n}", planToday: "আজ", planDoneBadge: "✓ সম্পন্ন", planStartToday: "আজ থেকে শুরু করুন", planRestarted: "প্ল্যান আজ থেকে শুরু হয়েছে ✓", planRestartConfirm: "প্ল্যানটি আজ থেকে নতুন করে শুরু করতে চান? আগের ✓ গুলো থেকে যাবে।", planRemaining: "{n}টি লেসন বাকি", planAvg: "গড়ে প্রতিদিন {n}টি করে শেষ", planNeed: "শেষ করতে প্রতিদিন {n}টি করে লাগবে", planFinished: "🎉 ২০ দিনের প্ল্যান সম্পন্ন! সব লেসন শেষ", logStartField: "শুরু (ঐচ্ছিক)", logEndField: "শেষ (ঐচ্ছিক)", manualTopicField: "টপিক", topicTimeTitle: "আজকের টপিক অনুযায়ী সময়", topicTimeEmpty: "আজ এখনো কোনো টপিক লগ হয়নি — টাইমার বা ম্যানুয়াল লগে টপিক সিলেক্ট করুন", clockTitle: "ফ্লিপ ক্লক", clockHint: "F11 চাপলে ফুল-স্ক্রিন · Esc চাপলে বন্ধ · স্ক্রিন স্লিপ হবে না", clockStatsTasks: "আজ বাকি টাস্ক: {n}টি", clockStatsRoutine: "আজকের রুটিন সম্পন্ন: {n}টি",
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
    daysLeft: "{n} দিন বাকি", discardTimerWarn: "টাইমার বাতিল করলে এই পড়া সেভ হবে না। সত্যি বাতিল করবেন?", examToday: "আজই পরীক্ষা! 🔥", examPast: "পরীক্ষা শেষ",
    noTasksToday: "আজকের কোনো টাস্ক নেই — প্ল্যানার থেকে যোগ করুন।", noTasks: "কোনো টাস্ক নেই।",
    taskDone: "শেষ", taskPending: "বাকি", taskMissed: "মিস", moveTomorrow: "আগামীকাল", markDone: "শেষ হয়েছে",
    noTopicsYet: "এই বিষয়ে এখনো টপিক নেই — উপরে যোগ করুন।", markRevised: "রিভিশন ✓",
    statusNotStarted: "শুরু হয়নি", statusInProgress: "চলছে", statusCompleted: "শেষ", statusRevisionRequired: "রিভিশন দরকার",
    noLogsYet: "এখনো কোনো লগ নেই। ফোকাস টাইমার চালান বা ম্যানুয়াল লগ যোগ করুন।",
    noSubjectsYet: "এখনো কোনো বিষয় নেই — নিচে যোগ করুন।", noMocksYet: "এখনো কোনো মক টেস্ট যোগ হয়নি।",
    noReviewsYet: "এখনো কোনো রিভিউ নেই।", noExamsYet: "কোনো পরীক্ষা যোগ হয়নি।",
    phaseFocus: "ফোকাস", phaseBreak: "বিরতি", pausedLabel: "থামানো আছে", readyLabel: "প্রস্তুত",
    cyclesDone: "সম্পন্ন সাইকেল: {n}", timerTooShort: "কমপক্ষে ৩০ সেকেন্ড পড়ুন, তারপর সেভ করুন।",
    savedSession: "সেশন সেভ হয়েছে ✓", savedManual: "ম্যানুয়াল লগ যোগ হয়েছে ✓", storageFull: "ব্রাউজারে জায়গা শেষ! Profile থেকে JSON ব্যাকআপ নিন", manualBadRange: "শুরু-শেষ সময় বা মিনিট ঠিক করুন", savedTask: "টাস্ক যোগ হয়েছে ✓",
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
    missedTasksWord: "মিস হওয়া টাস্ক",
    deleteSubjectConfirm: "\"{s}\" বিষয়টি মুছলে এর সব টপিক, টাস্ক ও লগও মুছে যাবে। নিশ্চিত?",
    allSubjects: "সব বিষয়", timerAutoSaved: "সময় শেষ! সেশন অটো-সেভ হয়েছে ✓", breakDone: "বিরতি শেষ — পরের ফোকাস শুরু করতে ▶️ চাপুন।",
    focusDoneNext: "ফোকাস শেষ! এখন {n} মিনিটের বিরতি চলছে 🍵",
    netOffline: "অফলাইন — ডেটা ব্রাউজারেই সেভ হচ্ছে", tipTitle: "💡 আজকের টিপস", planTodayLeft: "আজ বাকি {n}টি", prayerTitle: "আজকের নামাজ", prayerFajr: "ফজর", prayerZuhr: "যোহর", prayerAsr: "আসর", prayerMaghrib: "মাগরিব", prayerIsha: "ইশা", prayerMosque: "মসজিদে", prayerHome: "বাসায়", prayerMissed: "পড়িনি", prayerToday: "আজ", prayerJumuah: "জুম্মা", palettePh: "খুঁজুন — সেকশন, লেসন, টাস্ক, পরীক্ষা…", paletteEmpty: "কিছু পাওয়া যায়নি", installApp: "অ্যাপ ইনস্টল করুন", themeAuto: "অটো", weekGoalTitle: "সাপ্তাহিক লক্ষ্য", weekGoalOf: "{a} / {b} মিনিট", heatTitle: "গত ১২ সপ্তাহের পড়াশোনা", heatLess: "কম", heatMore: "বেশি", prayerAllMosque: "সব মসজিদে", prayerAllHome: "সব বাসায়",  prayerRemaining: "বাকি {n}টি", prayerStreakNow: "🔥 বর্তমান স্ট্রিক: {n} দিন", prayerStreakBest: "সর্বোচ্চ স্ট্রিক: {n} দিন", prayerStatsTitle: "🕌 নামাজের হিসাব", prayerTotalPrayed: "মোট পড়েছি", prayerMosqueShare: "মসজিদে পড়ার হার", prayerWeekTitle: "শেষ ৭ দিন", namazMonthTitle: "🕌 নামাজের মাসিক হিসাব", namazThisMonth: "এই মাস", namazFullDays: "সব ওয়াক্ত পড়া দিন", namazViewMonth: "পুরো মাসের হিসাব দেখুন →", namazTapDay: "যেকোনো দিনে ট্যাপ করে ওই দিনের নামাজ ঠিক করুন",  prayerNoData: "এখনো কোনো নামাজের হিসাব নেই — হোম থেকে আজকের নামাজ মার্ক করুন।",  planFinishedShort: "প্ল্যান সম্পন্ন ✓", todayPlanTitle: "আজকের পড়া", tomorrowPlanTitle: "পরবর্তী দিনের পড়া", planStartsOn: "প্ল্যান শুরু হবে: {d}", planLocked: "🔒 আগের দিন শেষ হলে এই দিনের পড়া রিভিল হবে", planNextDay: "পরবর্তী দিন", planPastHint: "👆 আগের দিনের কার্ডে ট্যাপ করলে ওই দিনের পড়া দেখা যাবে", gateSub: "ঢুকতে পাসওয়ার্ড দিন — আগের মাস ওয়েবসাইটের একই পাসওয়ার্ড", gatePh: "পাসওয়ার্ড লিখুন", gateEnter: "ঢুকুন", gateEmpty: "পাসওয়ার্ড লিখুন", gateWrong: "ভুল পাসওয়ার্ড", gateNetFail: "সার্ভারের সাথে যোগাযোগ ব্যর্থ", gateWait: "⏳ {n} সেকেন্ড অপেক্ষা করুন", gateTooMany: "অনেকবার ভুল পাসওয়ার্ড দেওয়া হয়েছে",
    versionFooter: "Admission Tracker Web v24 · ডেটা এই ব্রাউজারে সেভ থাকে",
  },
  en: {
    appTitle: "Admission Tracker", appSubtitle: "Admission Prep Dashboard",
    navHome: "Home", navPlanner: "Planner", navFocus: "Focus", navReports: "Reports", navNamaz: "Namaz", navProfile: "Profile", navRoutine: "Routine", navPlanner2: "Open Planner",
    routineTitle: "📅 My Routine", routineTitle2: "📅 My Routine Tracker", routineViewAll: "Open routine →",
    routineHint: "Tap the round ✓ button when you finish a lesson — the completion date is saved too. Codes follow your offline class routine serial (P = Physics, C = Chemistry, M = Math, Bio = Biology).",
    routineLessonsDone: "{d}/{t} lessons done", routineTodayDone: "Finished {n} lesson(s) today",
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
    cloudLoginSheetDesc: "Enter your password — your data will sync to the Cloudflare `monthly` database. You can also continue offline and log in later.", cloudSkip: "Later", planTitle: "🎯 20-Day Syllabus Plan", planDay: "Day {n}", planToday: "Today", planDoneBadge: "✓ Done", planStartToday: "Restart from today", planRestarted: "Plan restarted from today ✓", planRestartConfirm: "Restart the plan from today? Your ✓ marks stay.", planRemaining: "{n} lessons left", planAvg: "Avg {n}/day done", planNeed: "Need {n}/day to finish on time", planFinished: "🎉 20-day plan complete!", logStartField: "Start (optional)", logEndField: "End (optional)", manualTopicField: "Topic", topicTimeTitle: "Time by topic today", topicTimeEmpty: "No topic logged today yet — pick a topic in the timer/manual log", clockTitle: "Flip Clock", clockHint: "Press F11 for fullscreen · Esc to close · screen stays awake", clockStatsTasks: "Tasks left today: {n}", clockStatsRoutine: "Routine lessons done today: {n}",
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
    daysLeft: "{n} days left", discardTimerWarn: "Discarding the timer will lose this session. Discard anyway?", examToday: "Exam today! 🔥", examPast: "Exam over",
    noTasksToday: "No tasks today — add one in Planner.", noTasks: "No tasks.",
    taskDone: "Done", taskPending: "Pending", taskMissed: "Missed", moveTomorrow: "Tomorrow", markDone: "Mark done",
    noTopicsYet: "No topics in this subject yet — add one above.", markRevised: "Revised ✓",
    statusNotStarted: "Not started", statusInProgress: "In progress", statusCompleted: "Completed", statusRevisionRequired: "Revision needed",
    noLogsYet: "No logs yet. Start the focus timer or add a manual entry.",
    noSubjectsYet: "No subjects yet — add one below.", noMocksYet: "No mock tests added yet.",
    noReviewsYet: "No reviews yet.", noExamsYet: "No exams added.",
    phaseFocus: "Focus", phaseBreak: "Break", pausedLabel: "Paused", readyLabel: "Ready",
    cyclesDone: "Cycles done: {n}", timerTooShort: "Study at least 30 seconds before saving.",
    savedSession: "Session saved ✓", savedManual: "Manual log added ✓", storageFull: "Browser storage is full — export a JSON backup from Profile", manualBadRange: "Check the start/end time or minutes", savedTask: "Task added ✓",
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
    missedTasksWord: "missed tasks",
    deleteSubjectConfirm: "Deleting \"{s}\" also deletes its topics, tasks and logs. Sure?",
    allSubjects: "All subjects", timerAutoSaved: "Time's up! Session auto-saved ✓", breakDone: "Break over — press ▶️ to start the next focus.",
    focusDoneNext: "Focus done! {n}-minute break running 🍵",
    netOffline: "Offline — data is saved in your browser", tipTitle: "💡 Daily Tip", planTodayLeft: "{n} left today", prayerTitle: "Today's Prayers", prayerFajr: "Fajr", prayerZuhr: "Zuhr", prayerAsr: "Asr", prayerMaghrib: "Maghrib", prayerIsha: "Isha", prayerMosque: "Mosque", prayerHome: "Home", prayerMissed: "Missed", prayerToday: "Today", prayerJumuah: "Jumu'ah", palettePh: "Search sections, lessons, tasks, exams…", paletteEmpty: "No results found", installApp: "Install app", themeAuto: "Auto", weekGoalTitle: "Weekly goal", weekGoalOf: "{a} / {b} minutes", heatTitle: "Last 12 weeks of study", heatLess: "Less", heatMore: "More", prayerAllMosque: "All at mosque", prayerAllHome: "All at home",  prayerRemaining: "{n} left", prayerStreakNow: "🔥 Current streak: {n} days", prayerStreakBest: "Best streak: {n} days", prayerStatsTitle: "🕌 Prayer Record", prayerTotalPrayed: "Total prayed", prayerMosqueShare: "Prayed in mosque", prayerWeekTitle: "Last 7 days", namazMonthTitle: "🕌 Monthly Prayer Record", namazThisMonth: "This month", namazFullDays: "Full days (all 5 prayed)", namazViewMonth: "View full month →", namazTapDay: "Tap any day to edit that day's prayers",  prayerNoData: "No prayer record yet — mark today's prayers from Home.",  planFinishedShort: "Plan complete ✓", todayPlanTitle: "Today's Study", tomorrowPlanTitle: "Next Day's Study", planStartsOn: "Plan starts on {d}", planLocked: "🔒 This day reveals when the previous day is finished", planNextDay: "Next day", planPastHint: "👆 Tap a past day card to view it", gateSub: "Enter your password — same as the old মাস website", gatePh: "Enter password", gateEnter: "Enter", gateEmpty: "Enter password", gateWrong: "Wrong password", gateNetFail: "Could not reach the server", gateWait: "⏳ Wait {n} seconds", gateTooMany: "Too many wrong attempts",
    versionFooter: "Admission Tracker Web v24 · Data stays in this browser",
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
function parseKey(k) { const a = String(k || "").split("-").map(Number); return new Date(a[0], (a[1] || 1) - 1, a[2] || 1); }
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
    subjects: [], topics: [], tasks: [], sessions: [], manual: [], exams: [], mocks: [], reviews: [], routine: {}, prayers: {},
  };
}
function emptyState() {
  return {
    v: 1,
    profile: { displayName: "শিক্ষার্থী", targetExam: "BUET", dailyTargetMinutes: 360, language: "bn", themeMode: "dark" },
    subjects: [], topics: [], tasks: [], sessions: [], manual: [], exams: [], mocks: [], reviews: [], routine: {}, prayers: {}, examScheduleV1: 1, examScheduleV2: 1, examScheduleV3: 1,
  };
}
let storageWarned = false;
function save() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(S)); storageWarned = false; }
  catch (e) { if (!storageWarned) { storageWarned = true; try { toast(t("storageFull")); } catch (_) {} } }
  if (!cloudApplying) {
    const m = cloudMeta(); m.localUpdatedAt = new Date().toISOString(); saveCloudMeta(m);
    scheduleCloudPush();
  }
}
let __healed = false;
function normalizeState(p) {
  if (!p || typeof p !== "object" || Array.isArray(p)) return null;
  const prof0 = { displayName: "শিক্ষার্থী", targetExam: "BUET", dailyTargetMinutes: 360, language: "bn", themeMode: "dark" };
  const profOk = p.profile && typeof p.profile === "object" && !Array.isArray(p.profile);
  if (!profOk) __healed = true;
  const ss = (v) => (typeof v === "string" ? v : v == null ? "" : String(v));
  const objs = (x) => {
    const a = Array.isArray(x) ? x : [];
    const f = a.filter((v) => v && typeof v === "object" && !Array.isArray(v));
    if (f.length !== a.length) __healed = true;
    return f;
  };
  const withStr = (x, keys) => objs(x).map((o) => {
    const c = { ...o };
    keys.forEach((k) => { const v = ss(o[k]); if (v !== o[k]) __healed = true; c[k] = v; });
    return c;
  });
  const out = {
    v: 1,
    profile: { ...prof0, ...(profOk ? p.profile : {}) },
    subjects: withStr(p.subjects, ["id"]),
    topics: withStr(p.topics, ["id", "subjectId", "chapterName"]),
    tasks: withStr(p.tasks, ["id", "subjectId", "topicId", "scheduledDate", "deadlineDate"]),
    sessions: withStr(p.sessions, ["id", "subjectId", "topicId", "dateKey", "mode", "status"]),
    manual: withStr(p.manual, ["id", "subjectId", "topicId", "dateKey"]),
    exams: withStr(p.exams, ["id", "examDate", "category"]),
    mocks: withStr(p.mocks, ["id", "examId", "subjectId", "dateKey"]),
    reviews: withStr(p.reviews, ["id", "dateKey"]),
    routine: (p.routine && typeof p.routine === "object" && !Array.isArray(p.routine)) ? p.routine : {},
    prayers: (p.prayers && typeof p.prayers === "object" && !Array.isArray(p.prayers)) ? p.prayers : {},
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
let cloudFailShown = false;
function cloudMeta() {
  try { const m = JSON.parse(localStorage.getItem(CLOUD_META_KEY) || "{}"); return { apiBase: m.apiBase || "", updatedAt: m.updatedAt || "", localUpdatedAt: m.localUpdatedAt || "", promptOff: !!m.promptOff }; } catch (e) { return { apiBase: "", updatedAt: "", localUpdatedAt: "", promptOff: false }; }
}
function saveCloudMeta(m) { try { localStorage.setItem(CLOUD_META_KEY, JSON.stringify(m)); } catch (e) {} }
const CLOUD_DEFAULT_API = "https://month.ead123628.workers.dev";
function cloudApiBase() {
  try { const q = new URLSearchParams(location.search).get("api"); if (q) return q.replace(/\/+$/, ""); } catch (e) {}
  const m = cloudMeta().apiBase;
  if (m) return m.replace(/\/+$/, "");
  return (window.AT_API_BASE || CLOUD_DEFAULT_API).replace(/\/+$/, "");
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
  cloudFailShown = false;
  renderProfile();
  return true;
}
function scheduleCloudPush() {
  if (!cloudApiBase() || !cloudToken()) return;
  if (cloudPushTimer) clearTimeout(cloudPushTimer);
  cloudPushTimer = setTimeout(() => {
    cloudPushTimer = null;
    cloudPushNow().catch(() => { if (!cloudFailShown) { cloudFailShown = true; try { toast(t("cloudSyncFail")); } catch (_) {} } });
  }, 700);
}
function maybePromptCloudLogin() {
  if (!cloudApiBase() || cloudToken() || cloudMeta().promptOff || !$("#gateOverlay").hidden) return;
  openSheet(t("cloudLoginTitle"), `<p class="muted small" style="margin-bottom:12px">${esc(t("cloudLoginSheetDesc"))}</p>
    <form id="cloudLoginForm" class="form-grid col">
      <label class="field grow"><span>${esc(t("cloudPassField"))}</span><input type="password" id="cl_sheetPass" autocomplete="current-password" /></label>
      <div class="btn-row" style="justify-content:flex-end">
        <button class="btn" type="button" id="cl_sheetSkip">${esc(t("cloudSkip"))}</button>
        <button class="btn primary" type="submit">☁️ ${esc(t("cloudLogin"))}</button>
      </div>
    </form>`);
  const skip = $("#cl_sheetSkip"); if (skip) skip.addEventListener("click", () => { const m = cloudMeta(); m.promptOff = true; saveCloudMeta(m); closeSheet(); });
  const form = $("#cloudLoginForm");
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const pw = $("#cl_sheetPass").value;
      try {
        const tok = await cloudLoginReq(cloudApiBase(), pw);
        try { sessionStorage.setItem("at_token", tok); } catch (err) {}
        { const m = cloudMeta(); m.promptOff = false; saveCloudMeta(m); }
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
  }
  try { const ps = planState(); const flat = ps.buckets.reduce((a2, b2) => a2.concat(b2), []); if (flat.length) next = flat[0]; } catch (e) {}
  if (!next) next = ROUTINE_LESSONS.find((l) => !S.routine[l.id]) || null;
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
function settleConfirm(v) { const r = confirmResolver; confirmResolver = null; if (r) r(v); }
function openSheet(title, html) {
  settleConfirm(false);
  $("#sheetTitle").textContent = title;
  $("#sheetBody").innerHTML = html;
  $("#sheetBackdrop").hidden = false;
  setTimeout(() => {
    let f = null;
    try { f = $("#sheetBody").querySelector("input:not([type=hidden]),select,textarea") || $("#sheetClose"); if (f) f.focus({ preventScroll: true }); }
    catch (e) { try { f = $("#sheetBody").querySelector("input:not([type=hidden]),select,textarea") || $("#sheetClose"); if (f) f.focus(); } catch (e2) {} }
  }, 30);
}
function closeSheet() { settleConfirm(false); $("#sheetBackdrop").hidden = true; $("#sheetBody").innerHTML = ""; }
let confirmResolver = null;
function openConfirm(msg) {
  return new Promise((res) => {
    openSheet(t("confirmTitle"), `<p style="margin:4px 0 16px">${esc(msg)}</p>
      <div class="btn-row" style="justify-content:flex-end">
        <button class="btn" type="button" id="cfNo">${esc(t("cancel"))}</button>
        <button class="btn primary" type="button" id="cfYes">${esc(t("delete"))}</button>
      </div>`);
    confirmResolver = res;
    $("#cfYes").addEventListener("click", () => { confirmResolver = null; closeSheet(); res(true); });
    $("#cfNo").addEventListener("click", () => { confirmResolver = null; closeSheet(); res(false); });
    setTimeout(() => { try { $("#cfNo").focus({ preventScroll: true }); } catch (e) {} }, 40);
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
  if (mode !== "light" && mode !== "auto") mode = "dark";
  S.profile.themeMode = mode;
  const eff = mode === "auto" ? ((window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) ? "light" : "dark") : mode;
  document.documentElement.dataset.theme = eff;
  { const tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.setAttribute("content", eff === "light" ? "#F4F6FB" : "#0B1120"); }
  $("#btnTheme").textContent = eff === "light" ? "☀️" : "🌙";
  setSeg("setTheme", mode);
}
try { const __mq = window.matchMedia("(prefers-color-scheme: light)"); const __mqFn = () => { if (S.profile && S.profile.themeMode === "auto") applyTheme("auto"); }; if (__mq.addEventListener) __mq.addEventListener("change", __mqFn); else if (__mq.addListener) __mq.addListener(__mqFn); } catch (e) {}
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
  $("#greetName").textContent = greeting() + (S.profile.displayName ? ", " + S.profile.displayName : "");
  $("#todayChip").textContent = dateLong(tk);
  $("#heroExamChip").textContent = "🎯 " + (M.nextExam ? M.nextExam.name + " · " + (daysBetween(tk, M.nextExam.examDate) === 0 ? t("examToday") : t("daysLeft", { n: num(daysBetween(tk, M.nextExam.examDate)) })) : (S.profile.targetExam || "—"));
  document.title = M.nextExam ? ("🎓 " + M.nextExam.name + " · " + (daysBetween(tk, M.nextExam.examDate) === 0 ? t("examToday") : t("daysLeft", { n: num(daysBetween(tk, M.nextExam.examDate)) }))) : "Admission Tracker";
  try { const __dl = M.nextExam ? daysBetween(tk, M.nextExam.examDate) : 999; const hc = document.querySelector(".hero-card"); if (hc) hc.classList.toggle("urgent", __dl >= 0 && __dl <= 7); } catch (e) {}
  try { const wg = $("#weekGoalFill"); if (wg) { const goal = (Number(S.profile.dailyTargetMinutes) || 360) * 7; const mins = Math.round(M.weekly || 0); const pct = Math.min(100, Math.round(goal ? mins / goal * 100 : 0)); wg.style.width = pct + "%"; wg.classList.toggle("done", pct >= 100); $("#weekGoalPct").textContent = num(pct) + "%"; $("#weekGoalText").textContent = t("weekGoalOf", { a: num(mins), b: num(goal) }); } } catch (e) {}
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
    const next3 = planState().buckets.reduce((a2, b2) => a2.concat(b2), []).slice(0, 3);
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
  return Math.max(60, (timer.phase === "break" ? timer.breakMin : timer.focusMin) * 60);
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
let audioCtx = null;
function ensureAudio() {
  try {
    if (!audioCtx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) audioCtx = new AC(); }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  } catch (e) {}
}
function timerBeep() {
  try {
    ensureAudio(); if (!audioCtx) return;
    const t0 = audioCtx.currentTime;
    [0, 0.25].forEach((off) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = "sine"; o.frequency.value = 880;
      g.gain.setValueAtTime(0.12, t0 + off);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + off + 0.18);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t0 + off); o.stop(t0 + off + 0.2);
    });
  } catch (e) {}
}
function startTicking() {
  if (timerInt) clearInterval(timerInt);
  timerInt = setInterval(() => {
    if (!timer || !timer.running) { if (timerInt) { clearInterval(timerInt); timerInt = null; } return; }
    const el = timerElapsed();
    const tgt = timer.mode === "STOPWATCH" ? Infinity : timerTargetSec();
    if (el >= tgt) { onTimerComplete(); return; }
    updateTimerUI();
  }, 250);
}
function onTimerComplete() {
  timerBeep();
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
  ensureAudio();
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
  if (saveIt && !saveSession(false)) { updateTimerUI(); return; }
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
  setSeg("setLang", lang()); setSeg("setTheme", (S.profile.themeMode === "light" || S.profile.themeMode === "auto") ? S.profile.themeMode : "dark");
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
function planState() {
  const start = (S.profile && S.profile.planStart) || todayKey();
  const tkNow = todayKey();
  const dayNum = daysBetween(start, tkNow) + 1;
  const isDone = (l) => !!(S.routine && S.routine[l.id]);
  const done = ROUTINE_LESSONS.filter(isDone).length;
  const remainingList = ROUTINE_LESSONS.filter((l) => !isDone(l));
  const remaining = remainingList.length;
  let horizonDays;
  if (dayNum < 1) horizonDays = 20;
  else if (dayNum <= 20) horizonDays = 21 - dayNum;
  else horizonDays = Math.max(1, Math.ceil(remaining / 4));
  const doneToday = ROUTINE_LESSONS.filter((l) => isDone(l) && S.routine[l.id].dateKey === tkNow).length;
  const bySub = {};
  ROUTINE_SUBJECTS.forEach((sb) => { bySub[sb.id] = remainingList.filter((l) => l.subjectId === sb.id); });
  const buckets = [];
  for (let i = 0; i < horizonDays; i++) buckets.push([]);
  if (remaining > 0 && horizonDays > 0) {
    const order = ROUTINE_SUBJECTS.map((s) => s.id);
    let ptr = 0;
    const takeRR = (quota, queues) => {
      const out = [];
      let emptyRounds = 0;
      while (out.length < quota && emptyRounds < order.length) {
        const sid = order[ptr % order.length]; ptr++;
        if (queues[sid].length) { out.push(queues[sid].shift()); emptyRounds = 0; }
        else emptyRounds++;
      }
      return out;
    };
    let futureStart = 0;
    if (dayNum >= 1) {
      // Stable day-start set: queues include lessons completed today so the
      // assignment only shrinks as lessons get done (never reshuffles).
      const queuesAll = {};
      ROUTINE_SUBJECTS.forEach((sb) => { queuesAll[sb.id] = ROUTINE_LESSONS.filter((l) => l.subjectId === sb.id && !(S.routine && S.routine[l.id] && S.routine[l.id].dateKey !== tkNow)); });
      const totalForPace = remaining + doneToday;
      const tToday = Math.min(totalForPace, Math.ceil(totalForPace / horizonDays));
      const todaySet = takeRR(tToday, queuesAll);
      const todaySetIds = new Set(todaySet.map((l) => l.id));
      buckets[0] = todaySet.filter((l) => !isDone(l));
      ROUTINE_SUBJECTS.forEach((sb) => { bySub[sb.id] = bySub[sb.id].filter((l) => !todaySetIds.has(l.id)); });
      futureStart = 1;
    }
    const futureDays = horizonDays - futureStart;
    const remAfter = ROUTINE_SUBJECTS.reduce((acc, sb) => acc + bySub[sb.id].length, 0);
    if (futureDays > 0) {
      const base = Math.floor(remAfter / futureDays);
      const extra = remAfter % futureDays;
      for (let d = futureStart; d < horizonDays; d++) buckets[d] = takeRR(base + (d - futureStart < extra ? 1 : 0), bySub);
    }
    ROUTINE_SUBJECTS.forEach((sb) => { while (bySub[sb.id].length) buckets[horizonDays - 1].push(bySub[sb.id].shift()); });
  }
  const todayLessons = dayNum >= 1 && buckets.length ? buckets[0] : [];
  const elapsed = Math.max(1, Math.min(20, Math.max(1, dayNum)));
  return { start, tk: tkNow, dayNum, done, remaining, horizonDays, buckets, todayLessons, doneToday,
    need: remaining > 0 && horizonDays > 0 ? Math.ceil(remaining / horizonDays) : 0,
    avg: done / elapsed };
}
function planHomeSuffix() {
  const ps = planState();
  if (ps.remaining === 0) return " · " + t("planFinishedShort");
  if (ps.dayNum < 1) return "";
  return " · " + t("planDay", { n: num(ps.dayNum) }) + " · " + t("planTodayLeft", { n: num(ps.todayLessons.length) });
}
function planRowHtml(l) {
  const sub = routineSubject(l.subjectId);
  const dn = !!(S.routine && S.routine[l.id]);
  return `<div class="plan-row"><button type="button" class="rt-check sm${dn ? " on" : ""}" data-action="routine-toggle" data-id="${esc(l.id)}" aria-label="${esc(l.code)}">${dn ? "✓" : ""}</button><div class="plan-row-main"><b><span class="dot" style="display:inline-block;background:${esc(sub.color)}"></span> ${esc(l.code)} · ${esc(l.partLabel)}</b> <span class="muted">— ${esc(routineSubjectName(sub))}: ${esc(l.topic)}</span></div><button type="button" class="mini-btn" data-action="routine-task" data-id="${esc(l.id)}" title="${esc(t("routineAddTask"))}">＋</button></div>`;
}
function renderPlan() {
  const wrap = $("#planDays"), stats = $("#planStats");
  if (!wrap || !stats) return;
  const ps = planState();
  const pct = ROUTINE_LESSONS.length ? Math.round((ps.done / ROUTINE_LESSONS.length) * 100) : 0;
  stats.innerHTML = `<div class="plan-bar"><div class="plan-bar-fill" style="width:${pct}%"></div></div>
    <p class="plan-stats-line"><b>${esc(num(ps.done))}/${esc(num(ROUTINE_LESSONS.length))}</b> · ${esc(t("planRemaining", { n: num(ps.remaining) }))} · ${esc(t("planAvg", { n: num(Math.round(ps.avg * 10) / 10) }))} · ${esc(t("planNeed", { n: num(ps.need) }))}</p>
    ${ps.remaining === 0 ? `<p class="plan-finished">${esc(t("planFinished"))}</p>` : ""}`;
  const cards = [];
  if (ps.dayNum < 1) {
    ps.buckets.forEach((b, j) => cards.push({ dateKey: addDaysKey(ps.start, j), dayLabel: j + 1, kind: "future", lessons: b, countText: num(b.length) }));
  } else {
    const pastEnd = Math.min(ps.dayNum - 1, 20);
    for (let d = 1; d <= pastEnd; d++) {
      const dk = addDaysKey(ps.start, d - 1);
      const dl = ROUTINE_LESSONS.filter((l) => S.routine && S.routine[l.id] && S.routine[l.id].dateKey === dk);
      cards.push({ dateKey: dk, dayLabel: d, kind: "past", lessons: dl, countText: num(dl.length) });
    }
    cards.push({ dateKey: ps.tk, dayLabel: ps.dayNum, kind: "today", lessons: ps.todayLessons, countText: num(ps.doneToday) + "/" + num(ps.doneToday + ps.todayLessons.length) });
    ps.buckets.slice(1).forEach((b, j) => cards.push({ dateKey: addDaysKey(ps.tk, j + 1), dayLabel: ps.dayNum + j + 1, kind: "future", lessons: b, countText: num(b.length) }));
  }
  let prevDone = ps.todayLessons.length === 0 && ps.dayNum >= 1;
  if (ps.dayNum < 1) prevDone = true;
  wrap.innerHTML = cards.map((c) => {
    let open = false, locked = false;
    if (c.kind === "today") open = true;
    else if (c.kind === "future") { open = prevDone; locked = !open; prevDone = c.lessons.length === 0; }
    const badge = c.kind === "today" ? `<span class="pill prog">${esc(t("planToday"))}</span>`
      : c.kind === "past" && c.lessons.length ? `<span class="pill done">${esc(t("planDoneBadge"))}</span>`
      : c.kind === "future" && open ? `<span class="pill prog">${esc(t("planNextDay"))}</span>` : "";
    const countPill = locked ? `<span class="pill">🔒</span>` : `<span class="pill">${esc(c.countText)}</span>`;
    const headAttrs = c.kind === "past" ? ` data-action="plan-expand" data-id="${esc(c.dateKey)}" role="button" title="${esc(t("planPastHint"))}"` : "";
    const bodyInner = locked
      ? `<p class="muted small plan-lock-note">${esc(t("planLocked"))}</p>`
      : c.lessons.length ? c.lessons.map(planRowHtml).join("") : `<p class="muted small plan-empty">${c.kind === "past" ? "—" : esc(t("planFinishedShort"))}</p>`;
    return `<div class="plan-day${c.kind === "today" ? " today" : c.kind === "past" ? " past" : ""}${locked ? " locked" : ""}">
      <div class="plan-day-head"${headAttrs}><b>${esc(t("planDay", { n: num(c.dayLabel) }))}</b><span class="muted small">${esc(dateLong(c.dateKey))}</span>${badge}${countPill}</div>
      <div class="plan-day-body"${open ? "" : " hidden"}>${bodyInner}</div>
    </div>`;
  }).join("");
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

function renderTodayPlan() {
  const body = $("#todayPlanBody"), badge = $("#todayPlanBadge"), titleEl = $("#todayPlanTitleText");
  if (!body) return;
  const ps = planState();
  if (ps.remaining === 0) {
    if (titleEl) titleEl.textContent = t("todayPlanTitle");
    if (badge) badge.textContent = "✓ " + num(ps.done) + "/" + num(ROUTINE_LESSONS.length);
    body.innerHTML = `<p class="today-plan-done">🎉 ${esc(t("planFinished"))}</p>`;
    return;
  }
  let cur = null;
  if (ps.dayNum >= 1) {
    if (ps.todayLessons.length) cur = { lessons: ps.todayLessons, dateKey: ps.tk, dayLabel: ps.dayNum, isToday: true };
    else {
      for (let j = 1; j < ps.buckets.length; j++) {
        if (ps.buckets[j].length) { cur = { lessons: ps.buckets[j], dateKey: addDaysKey(ps.tk, j), dayLabel: ps.dayNum + j, isToday: false }; break; }
      }
    }
  }
  if (!cur) {
    if (titleEl) titleEl.textContent = t("todayPlanTitle");
    if (badge) badge.textContent = dateLong(ps.start);
    body.innerHTML = `<p class="muted small">${esc(t("planStartsOn", { d: dateLong(ps.start) }))}</p>`;
    return;
  }
  const doneOnDay = ROUTINE_LESSONS.filter((l) => S.routine && S.routine[l.id] && S.routine[l.id].dateKey === cur.dateKey).length;
  const total = doneOnDay + cur.lessons.length;
  const pct = total ? Math.round((doneOnDay / total) * 100) : 0;
  if (titleEl) titleEl.textContent = cur.isToday ? t("todayPlanTitle") : t("tomorrowPlanTitle");
  if (badge) badge.textContent = t("planDay", { n: num(cur.dayLabel) }) + " · " + num(doneOnDay) + "/" + num(total);
  body.innerHTML = `<div class="plan-bar today-plan-bar"><div class="plan-bar-fill" style="width:${pct}%"></div></div>` + cur.lessons.map(planRowHtml).join("");
}

/* ---------------- render all ---------------- */
function refreshMetrics() { M = computeMetrics(); }
/* ---------------- namaz (prayer) tracker ---------------- */
const PRAYERS = ["fajr", "zuhr", "asr", "maghrib", "isha"];
const PRAYER_ICON = { mosque: "\uD83D\uDD4C", home: "\uD83C\uDFE0", missed: "\u2717" };
let prayerDate = todayKey();
function prayerDay(k) { return (S.prayers && S.prayers[k]) || {}; }
function prayerDayComplete(k) { const d = prayerDay(k); return PRAYERS.every((p) => d[p] === "mosque" || d[p] === "home"); }
function prayerStats() {
  const all = S.prayers || {};
  let mosque = 0, home = 0, missed = 0;
  Object.keys(all).forEach((k) => { const d = all[k] || {}; PRAYERS.forEach((p) => { if (d[p] === "mosque") mosque++; else if (d[p] === "home") home++; else if (d[p] === "missed") missed++; }); });
  let streak = 0, cursor = todayKey();
  if (!prayerDayComplete(cursor)) cursor = addDaysKey(cursor, -1);
  while (prayerDayComplete(cursor)) { streak++; cursor = addDaysKey(cursor, -1); }
  let best = 0, run = 0, prev = null;
  Object.keys(all).sort().forEach((k) => { if (prayerDayComplete(k)) { run = (prev && daysBetween(prev, k) === 1) ? run + 1 : 1; if (run > best) best = run; } else run = 0; prev = k; });
  const done = mosque + home;
  return { mosque, home, missed, done, streak, best, pct: done ? Math.round(mosque / done * 100) : 0 };
}
const BN_MONTHS = ["\u099c\u09be\u09a8\u09c1\u09af\u09bc\u09be\u09b0\u09bf", "\u09ab\u09c7\u09ac\u09cd\u09b0\u09c1\u09af\u09bc\u09be\u09b0\u09bf", "\u09ae\u09be\u09b0\u09cd\u099a", "\u098f\u09aa\u09cd\u09b0\u09bf\u09b2", "\u09ae\u09c7", "\u099c\u09c1\u09a8", "\u099c\u09c1\u09b2\u09be\u09b6", "\u0986\u0997\u09b8\u09cd\u099f", "\u09b8\u09c7\u09aa\u09cd\u099f\u09c7\u09ae\u09cd\u09ac\u09b0", "\u0985\u0995\u09cd\u099f\u09cb\u09ac\u09b0", "\u09a8\u09ad\u09c7\u09ae\u09cd\u09ac\u09b0", "\u09a1\u09bf\u09b8\u09c7\u09ae\u09cd\u09ac\u09b0"];
const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function prayerDateLabel(k) {
  if (k === todayKey()) return t("prayerToday");
  const p = k.split("-").map(Number);
  return S.profile.language === "en" ? (EN_MONTHS[p[1] - 1] + " " + num(p[2])) : (num(p[2]) + " " + BN_MONTHS[p[1] - 1]);
}
function prayerKeyName(s) { return "prayer" + s.charAt(0).toUpperCase() + s.slice(1); }
function prayerNameFor(dateKey, p) { if (p === "zuhr" && new Date(dateKey + "T00:00:00").getDay() === 5) return t("prayerJumuah"); return t(prayerKeyName(p)); }
function renderPrayers() {
  if (!S.prayers || typeof S.prayers !== "object") S.prayers = {};
  const tk = todayKey();
  if (prayerDate > tk) prayerDate = tk;
  const day = prayerDay(prayerDate);
  $("#prayerDateLabel").textContent = prayerDateLabel(prayerDate);
  $("#prayerTodayBtn").hidden = prayerDate === tk;
  $("#prayerNextBtn").disabled = prayerDate >= tk;
  $("#prayerRows").innerHTML = PRAYERS.map((p) => {
    const v = day[p] || "";
    return '<div class="prayer-row"><span class="prayer-name">' + esc(prayerNameFor(prayerDate, p)) + '</span><span class="seg prayer-seg">' + ["mosque", "home", "missed"].map((sv) => '<button type="button" data-prayer="' + p + '" data-val="' + sv + '" class="' + (v === sv ? "on " + sv : "") + '">' + PRAYER_ICON[sv] + " " + esc(t(prayerKeyName(sv))) + "</button>").join("") + "</span></div>";
  }).join("");
  const c = { mosque: 0, home: 0, missed: 0, left: 0 };
  PRAYERS.forEach((p) => { const v = day[p]; if (v === "mosque") c.mosque++; else if (v === "home") c.home++; else if (v === "missed") c.missed++; else c.left++; });
  const st = prayerStats();
  $("#prayerFoot").innerHTML = "\uD83D\uDD4C " + esc(t("prayerMosque")) + " " + num(c.mosque) + " \u00B7 \uD83C\uDFE0 " + esc(t("prayerHome")) + " " + num(c.home) + " \u00B7 \u2717 " + esc(t("prayerMissed")) + " " + num(c.missed) + " \u00B7 " + esc(t("prayerRemaining", { n: num(c.left) })) + (st.streak ? '<span class="prayer-streak">' + esc(t("prayerStreakNow", { n: num(st.streak) })) + "</span>" : "");
}
function renderPrayerStats() {
  const el = $("#prayerStatsBody"); if (!el) return;
  const st = prayerStats();
  if (!st.done && !st.missed) { el.innerHTML = '<p class="muted small">' + esc(t("prayerNoData")) + "</p>"; return; }
  const tk = todayKey();
  let week = "";
  for (let i = 6; i >= 0; i--) {
    const k = addDaysKey(tk, -i), d = prayerDay(k);
    const dots = PRAYERS.map((p) => d[p] ? '<span class="prayer-dot ' + d[p] + '" title="' + esc(t(prayerKeyName(p))) + '">' + PRAYER_ICON[d[p]] + "</span>" : '<span class="prayer-dot empty">\u00B7</span>').join("");
    week += '<div class="prayer-week-row"><span class="prayer-week-date">' + esc(prayerDateLabel(k)) + '</span><span class="prayer-week-dots">' + dots + "</span></div>";
  }
  el.innerHTML = '<div class="prayer-stat-grid">' +
    "<div><span>" + esc(t("prayerTotalPrayed")) + "</span><b>" + num(st.done) + "</b></div>" +
    "<div><span>\uD83D\uDD4C " + esc(t("prayerMosque")) + "</span><b>" + num(st.mosque) + "</b></div>" +
    "<div><span>\uD83C\uDFE0 " + esc(t("prayerHome")) + "</span><b>" + num(st.home) + "</b></div>" +
    "<div><span>\u2717 " + esc(t("prayerMissed")) + "</span><b>" + num(st.missed) + "</b></div></div>" +
    '<p class="muted small" style="margin:8px 0 2px">' + esc(t("prayerMosqueShare")) + ": <b>" + num(st.pct) + "%</b> \u00B7 " + esc(t("prayerStreakNow", { n: num(st.streak) })) + " \u00B7 " + esc(t("prayerStreakBest", { n: num(st.best) })) + '</p><p class="small" style="margin:10px 0 6px"><b>' + esc(t("prayerWeekTitle")) + "</b></p>" + week;
}

/* ---------------- namaz month section ---------------- */
const BD_WEEKDAYS = ["\u09b6\u09a8\u09bf", "\u09b0\u09ac\u09bf", "\u09b8\u09cb\u09ae", "\u09ae\u0999\u09cd\u0997\u09b2", "\u09ac\u09c1\u09a7", "\u09ac\u09c3\u09b9\u09b8\u09cd\u09aa\u09a4\u09bf", "\u09b6\u09c1\u0995\u09cd\u09b0"];
const EN_WEEKDAYS = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
let namazMonth = todayKey().slice(0, 7);
let namazSelDate = todayKey();
function shiftMonth(ym, n) { const p = ym.split("-").map(Number); const d = new Date(p[0], p[1] - 1 + n, 1); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); }
function namazMonthLabel(ym) { const p = ym.split("-").map(Number); return S.profile.language === "en" ? (EN_MONTHS[p[1] - 1] + " " + num(p[0])) : (BN_MONTHS[p[1] - 1] + " " + num(p[0])); }
function applyPrayerMark(dateKey, pk, val, forceSet) {
  if (!S.prayers || typeof S.prayers !== "object") S.prayers = {};
  const day = (S.prayers[dateKey] = S.prayers[dateKey] || {});
  day[pk] = forceSet ? val : (day[pk] === val ? "" : val);
  if (PRAYERS.every((x) => !day[x])) delete S.prayers[dateKey];
  try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
  save(); renderPrayers(); renderPrayerStats();
}
function renderNamazMonth() {
  const grid = $("#namazGrid"); if (!grid) return;
  if (!S.prayers || typeof S.prayers !== "object") S.prayers = {};
  const tk = todayKey(), cm = tk.slice(0, 7);
  if (namazMonth > cm) namazMonth = cm;
  if (namazSelDate > tk) namazSelDate = tk;
  if (namazSelDate.slice(0, 7) !== namazMonth) namazSelDate = namazMonth === cm ? tk : namazMonth + "-01";
  const p = namazMonth.split("-").map(Number), y = p[0], m = p[1];
  $("#namazMonthLabel").textContent = namazMonthLabel(namazMonth);
  $("#namazNextMonth").disabled = namazMonth >= cm;
  $("#namazThisMonthBtn").hidden = namazMonth === cm;
  const wd = S.profile.language === "en" ? EN_WEEKDAYS : BD_WEEKDAYS;
  let cells = wd.map((w) => '<span class="namaz-wd">' + esc(w) + "</span>").join("");
  const first = new Date(y, m - 1, 1), dim = new Date(y, m, 0).getDate();
  const lead = (first.getDay() + 1) % 7;
  const cnt = { mosque: 0, home: 0, missed: 0 };
  let fullDays = 0;
  for (let i = 0; i < lead; i++) cells += '<span class="namaz-cell blank"></span>';
  for (let dayN = 1; dayN <= dim; dayN++) {
    const k = y + "-" + String(m).padStart(2, "0") + "-" + String(dayN).padStart(2, "0");
    const d = prayerDay(k), fut = k > tk;
    let dots = "", complete = true;
    PRAYERS.forEach((w) => { const v = d[w]; dots += '<i class="namaz-dot ' + (v || "empty") + '"></i>'; if (v === "mosque" || v === "home") cnt[v]++; else { complete = false; if (v === "missed") cnt.missed++; } });
    if (complete && !fut) fullDays++;
    cells += '<button type="button" class="namaz-cell' + (k === tk ? " today" : "") + (k === namazSelDate ? " sel" : "") + (fut ? " fut" : "") + '" data-date="' + k + '"' + (fut ? " disabled" : "") + '><span class="namaz-cell-num">' + num(dayN) + "</span>" + '<span class="namaz-cell-dots">' + dots + "</span></button>";
  }
  grid.innerHTML = cells;
  const done = cnt.mosque + cnt.home;
  $("#namazMonthSummary").innerHTML = '<div class="prayer-stat-grid">' +
    "<div><span>" + esc(t("prayerTotalPrayed")) + "</span><b>" + num(done) + "</b></div>" +
    "<div><span>\uD83D\uDD4C " + esc(t("prayerMosque")) + "</span><b>" + num(cnt.mosque) + "</b></div>" +
    "<div><span>\uD83C\uDFE0 " + esc(t("prayerHome")) + "</span><b>" + num(cnt.home) + "</b></div>" +
    "<div><span>\u2717 " + esc(t("prayerMissed")) + "</span><b>" + num(cnt.missed) + "</b></div></div>" +
    '<p class="muted small" style="margin:8px 0 2px">' + esc(t("prayerMosqueShare")) + ": <b>" + num(done ? Math.round(cnt.mosque / done * 100) : 0) + "%</b> \u00B7 " + esc(t("namazFullDays")) + ": <b>" + num(fullDays) + "</b></p>";
  renderNamazDayEditor();
}
function renderNamazDayEditor() {
  const box = $("#namazDayEditor"); if (!box) return;
  const day = prayerDay(namazSelDate);
  $("#namazSelLabel").textContent = prayerDateLabel(namazSelDate);
  box.innerHTML = PRAYERS.map((pp) => {
    const v = day[pp] || "";
    return '<div class="prayer-row"><span class="prayer-name">' + esc(prayerNameFor(namazSelDate, pp)) + '</span><span class="seg prayer-seg">' + ["mosque", "home", "missed"].map((sv) => '<button type="button" data-prayer="' + pp + '" data-val="' + sv + '" class="' + (v === sv ? "on " + sv : "") + '">' + PRAYER_ICON[sv] + " " + esc(t(prayerKeyName(sv))) + "</button>").join("") + "</span></div>";
  }).join("");
}

function renderAll() {
  refreshMetrics();
  applyI18n(); fillAllSelects();
  renderDashboard(); renderPrayers(); renderPrayerStats(); renderNamazMonth(); renderTasks(); renderSyllabus(); renderRoutine(); renderReports(); renderHeatmap(); renderProfile(); renderRecentLogs(); renderTopicTimeToday(); renderPlan(); renderTodayPlan(); renderTip();
  updateTimerUI();
}

const ROUTE_VIEWS = ["home", "routine", "planner", "focus", "reports", "namaz", "profile"];
function routeParts() {
  const h = (location.hash || "").replace(/^#\/?/, "");
  const parts = h.split("/").map((x) => x.trim().toLowerCase()).filter(Boolean);
  return { view: ROUTE_VIEWS.includes(parts[0]) ? parts[0] : "home", sub: parts[1] || "" };
}
function pushRouteHash() {
  const vis = document.querySelector(".view:not([hidden])");
  const view = vis && vis.id ? vis.id.replace("view-", "") : "home";
  let sub = "";
  if (view === "planner") { const b = document.querySelector('.subtab[data-ptab].active'); sub = b ? b.dataset.ptab : "tasks"; }
  else if (view === "reports") { const b = document.querySelector('.subtab[data-rtab].active'); sub = b ? b.dataset.rtab : "analytics"; }
  const target = "#" + view + (sub ? "/" + sub : "");
  if (location.hash !== target) { try { history.pushState(null, "", target); } catch (e) {} }
}
function showView(name, opts) {
  $$(".view").forEach((v) => { v.hidden = v.id !== "view-" + name; });
  $$(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
  window.scrollTo({ top: 0, behavior: "auto" });
  if (!opts || !opts.fromHash) pushRouteHash();
}
function applyRoute() {
  const r = routeParts();
  showView(r.view, { fromHash: true });
  if (r.view === "planner" && (r.sub === "tasks" || r.sub === "syllabus")) {
    const b = document.querySelector('.subtab[data-ptab="' + r.sub + '"]');
    if (b && !b.classList.contains("active")) b.click();
  } else if (r.view === "reports" && ["analytics", "admission", "ai"].includes(r.sub)) {
    const b = document.querySelector('.subtab[data-rtab="' + r.sub + '"]');
    if (b && !b.classList.contains("active")) b.click();
  }
}
window.addEventListener("hashchange", applyRoute);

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
    lines.push(`Timer,${s.dateKey},"${(subMap[s.subjectId] || s.subjectId || "").replace(/["\r\n]+/g, "'")}",${Math.round((s.durationSeconds || 0) / 60)},"${s.mode}/${s.status}",""`);
  });
  S.manual.slice().sort((a, b) => b.dateKey.localeCompare(a.dateKey)).forEach((m) => {
    lines.push(`Manual,${m.dateKey},"${(subMap[m.subjectId] || m.subjectId || "").replace(/["\r\n]+/g, "'")}",${m.durationMinutes || 0},"${(m.sourceLabel || "").replace(/["\r\n]+/g, "'")}","${(((m.startTime && m.endTime) ? "🕐" + m.startTime + "-" + m.endTime + " " : "") + (m.note || "")).replace(/["\r\n]+/g, "'")}"`);
  });
  if (S.mocks.length) {
    lines.push("", "MockTest,Date,Title,ObtainedMarks,TotalMarks,AccuracyPercent,Mistakes");
    S.mocks.slice().sort((a, b) => b.dateKey.localeCompare(a.dateKey)).forEach((m) => {
      const acc = (m.correctCount + m.wrongCount) > 0 ? ((m.correctCount / (m.correctCount + m.wrongCount)) * 100).toFixed(1) : "0.0";
      lines.push(`Mock,${m.dateKey},"${(m.title || "").replace(/["\r\n]+/g, "'")}",${m.obtainedMarks},${m.totalMarks},${acc},"${(m.mistakeNotes || "").replace(/["\r\n]+/g, "'")}"`);
    });
  }
  if (S.prayers && Object.keys(S.prayers).length) {
    lines.push("", "Namaz,Date,Waqt,Status");
    Object.keys(S.prayers).sort().forEach((k) => { PRAYERS.forEach((p) => { const v = (S.prayers[k] || {})[p]; if (v) lines.push("Namaz," + k + "," + p + "," + v.toUpperCase()); }); });
  }
  lines.push("", "Routine,Code,Part,Subject,Status,DoneDate,Topic");
  ROUTINE_LESSONS.forEach((l) => {
    const d = S.routine && S.routine[l.id];
    const sn = (routineSubject(l.subjectId) || {}).en || l.subjectId;
    lines.push(`Routine,${l.code},${l.partLabel},"${sn}",${d ? "DONE" : "PENDING"},${d ? d.dateKey : ""},"${l.topic.replace(/["\r\n]+/g, "'")}"`);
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

/* ---------------- command palette + pwa install ---------------- */
let palItems = [], palActive = 0, palDeferredInstall = null;
function palAllItems() {
  const items = [
    { icon: "\uD83C\uDFE0", label: t("navHome"), sub: "", run: () => showView("home") },
    { icon: "\uD83D\uDCC5", label: t("navRoutine"), sub: "", run: () => showView("routine") },
    { icon: "\uD83D\uDDD3\uFE0F", label: t("navPlanner"), sub: "", run: () => showView("planner") },
    { icon: "\u23F1\uFE0F", label: t("navFocus"), sub: "", run: () => showView("focus") },
    { icon: "\uD83D\uDCCA", label: t("navReports"), sub: "", run: () => showView("reports") },
    { icon: "\uD83D\uDD4C", label: t("navNamaz"), sub: "", run: () => showView("namaz") },
    { icon: "\uD83D\uDC64", label: t("navProfile"), sub: "", run: () => showView("profile") },
  ];
  const lang = S.profile.language;
  ROUTINE_LESSONS.forEach((l) => {
    const rs = routineSubject(l.subjectId) || {};
    items.push({ icon: "\uD83D\uDCD6", label: l.code + " · " + l.topic, sub: rs[lang] || rs.en || "", run: () => { const inp = $("#routineSearch"); routineQuery = l.code.toLowerCase(); if (inp) inp.value = l.code; routineFilter = "all"; showView("routine"); renderRoutine(); } });
  });
  (S.tasks || []).filter((x) => x.status !== "COMPLETED").forEach((x) => items.push({ icon: "\u2705", label: x.title, sub: x.scheduledDate || "", run: () => showView("planner") }));
  (S.exams || []).filter((x) => x.examDate >= todayKey()).sort((a, b) => a.examDate.localeCompare(b.examDate)).slice(0, 6).forEach((x) => items.push({ icon: "🎓", label: x.name, sub: x.examDate, run: () => { showView("reports"); const b = document.querySelector('.subtab[data-rtab="admission"]'); if (b) b.click(); } }));
  (S.subjects || []).forEach((s) => items.push({ icon: "\uD83E\uDDE9", label: subjectName(s), sub: "", run: () => { showView("planner"); const b = document.querySelector('.subtab[data-ptab="syllabus"]'); if (b) b.click(); } }));
  return items;
}
function palFiltered(q) {
  const query = (q || "").trim().toLowerCase();
  if (!query) return palItems.slice(0, 7);
  const toks = query.split(/\s+/).filter(Boolean);
  return palItems.filter((it) => { const hay = (it.label + " " + it.sub).toLowerCase(); return toks.every((tk2) => hay.includes(tk2)); }).slice(0, 12);
}
function renderPalList() {
  const list = $("#paletteList"); if (!list) return;
  const q = ($("#paletteInput") || {}).value || "";
  const items = palFiltered(q);
  if (palActive >= items.length) palActive = Math.max(0, items.length - 1);
  list.innerHTML = items.length ? items.map((it, i) => '<button type="button" class="pal-item' + (i === palActive ? " on" : "") + '" data-pal-idx="' + i + '"><span>' + esc(it.icon) + "</span><span>" + esc(it.label) + '</span><span class="pal-sub">' + esc(it.sub) + "</span></button>").join("") : '<p class="muted small" style="padding:10px 12px">' + esc(t("paletteEmpty")) + "</p>";
  list._items = items;
  const act = list.querySelector(".pal-item.on");
  if (act && act.scrollIntoView) { try { act.scrollIntoView({ block: "nearest" }); } catch (e) {} }
}
function openPalette() {
  const ov = $("#paletteOverlay"); if (!ov) return;
  palItems = palAllItems(); palActive = 0;
  const inp = $("#paletteInput"); if (inp) inp.value = "";
  ov.setAttribute("aria-label", t("palettePh"));
  ov.hidden = false; renderPalList();
  setTimeout(() => { try { if (inp) inp.focus(); } catch (e) {} }, 30);
}
function closePalette() { const ov = $("#paletteOverlay"); if (ov) ov.hidden = true; }
function runPalItem(i) {
  const list = $("#paletteList"); const items = (list && list._items) || [];
  const it = items[i]; if (!it) return;
  closePalette(); try { it.run(); } catch (e) {}
}

/* ---------------- study heatmap (last 12 weeks) ---------------- */
function renderHeatmap() {
  const el = $("#heatBody"); if (!el) return;
  const mins = {};
  (S.sessions || []).forEach((s) => { mins[s.dateKey] = (mins[s.dateKey] || 0) + (s.durationSeconds || 0) / 60; });
  (S.manual || []).forEach((m) => { mins[m.dateKey] = (mins[m.dateKey] || 0) + (m.durationMinutes || 0); });
  const tk = todayKey();
  const startD = new Date(parseKey(tk));
  startD.setDate(startD.getDate() - ((startD.getDay() + 1) % 7) - 11 * 7);
  let cells = "";
  for (let i = 0; i < 84; i++) {
    const d = new Date(startD); d.setDate(d.getDate() + i);
    const k = keyOf(d);
    if (k > tk) { cells += '<i class="heat-cell heat-future"></i>'; continue; }
    const mm = mins[k] || 0;
    const lvl = mm <= 0 ? 0 : mm < 30 ? 1 : mm < 90 ? 2 : mm < 180 ? 3 : 4;
    cells += '<i class="heat-cell heat-' + lvl + (k === tk ? " heat-today" : "") + '" title="' + esc(k) + " · " + num(Math.round(mm)) + " " + esc(t("minutesField")) + '"></i>';
  }
  el.innerHTML = '<div class="heat-grid">' + cells + "</div>";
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

/* ---------------- entry password gate (same system as the old মাস site) ----------------
   Password-only entry, verified by the Worker /api/login against the
   SITE_PASSWORD secret. Token lives only in sessionStorage ("month_token"),
   so every new browser session asks for the password again — exactly like
   the old site. 3 wrong tries -> 30s cooldown (same storage keys as before). */
const GATE_DEFAULT_API = CLOUD_DEFAULT_API;
const GATE_TOKEN_KEY = "month_token";
const GATE_FAIL_KEY = "month_pw_fails";
const GATE_LOCK_KEY = "month_pw_lock_until";
function gateApiBase() { return cloudApiBase() || GATE_DEFAULT_API; }
function gateToken() { try { return sessionStorage.getItem(GATE_TOKEN_KEY) || ""; } catch (e) { return ""; } }
function gateLockLeft() { try { return Math.max(0, Number(localStorage.getItem(GATE_LOCK_KEY) || 0) - Date.now()); } catch (e) { return 0; } }
function gateRefreshBtn() {
  const btn = $("#gateBtn"), msg = $("#gateMsg");
  if (!btn) return;
  const left = gateLockLeft();
  if (left > 0) {
    btn.disabled = true;
    btn.textContent = t("gateWait", { n: Math.ceil(left / 1000) });
    if (msg) msg.textContent = t("gateTooMany");
    setTimeout(gateRefreshBtn, 250);
  } else {
    btn.disabled = false;
    btn.textContent = t("gateEnter");
  }
}
function showGate() {
  try { localStorage.removeItem(GATE_TOKEN_KEY); } catch (e) {}
  const o = $("#gateOverlay");
  if (o) o.hidden = false;
  const p = $("#gatePassword");
  if (p) { p.value = ""; setTimeout(() => { try { p.focus(); } catch (e) {} }, 30); }
  gateRefreshBtn();
}
function hideGate() { const o = $("#gateOverlay"); if (o) o.hidden = true; }
function unlockGate(token) {
  try { sessionStorage.setItem(GATE_TOKEN_KEY, token); } catch (e) {}
  try { localStorage.removeItem(GATE_TOKEN_KEY); } catch (e) {}
  const cb = cloudApiBase();
  if (cb && cb === gateApiBase()) { try { sessionStorage.setItem("at_token", token); } catch (e) {} }
  hideGate();
}
function lockGate() { try { sessionStorage.removeItem(GATE_TOKEN_KEY); } catch (e) {} showGate(); }
async function gateSubmit(e) {
  if (e) e.preventDefault();
  const pwEl = $("#gatePassword"), msg = $("#gateMsg"), btn = $("#gateBtn");
  const pw = pwEl ? pwEl.value : "";
  if (!pw) { if (msg) msg.textContent = t("gateEmpty"); return; }
  if (gateLockLeft() > 0) { gateRefreshBtn(); return; }
  if (btn) btn.disabled = true;
  if (msg) msg.textContent = "";
  try {
    const r = await fetch(gateApiBase() + "/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.token) {
      try { localStorage.removeItem(GATE_FAIL_KEY); localStorage.removeItem(GATE_LOCK_KEY); } catch (err) {}
      unlockGate(j.token);
      if (cloudToken()) cloudPull().catch(() => {});
      return;
    }
    if (msg) msg.textContent = r.status === 401 ? t("gateWrong") : t("gateNetFail");
    if (r.status === 401) {
      try {
        const fails = Number(localStorage.getItem(GATE_FAIL_KEY) || 0) + 1;
        if (fails >= 3) {
          localStorage.setItem(GATE_LOCK_KEY, String(Date.now() + 30000));
          localStorage.removeItem(GATE_FAIL_KEY);
          gateRefreshBtn();
        } else localStorage.setItem(GATE_FAIL_KEY, String(fails));
      } catch (err) {}
    }
  } catch (err) {
    if (msg) msg.textContent = t("gateNetFail");
  } finally {
    if (gateLockLeft() <= 0 && btn) btn.disabled = false;
  }
}
if (!gateToken()) showGate();

function bindEvents() {
  // tabs
  $("#tabbar").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) showView(b.dataset.tab); });
  document.addEventListener("keydown", (e) => {
    if (e.altKey && !e.ctrlKey && !e.metaKey && /^[1-7]$/.test(e.key)) {
      e.preventDefault();
      showView(["home", "routine", "planner", "focus", "reports", "namaz", "profile"][Number(e.key) - 1]);
    }
  });
  const rSearch = $("#routineSearch");
  if (rSearch) rSearch.addEventListener("input", (e) => { routineQuery = e.target.value.trim().toLowerCase(); renderRoutine(); });
  const bp = $("#btnRoutinePrint");
  if (bp) bp.addEventListener("click", () => { try { window.print(); } catch (err) {} });

  const gateFormEl = $("#gateForm"); if (gateFormEl) gateFormEl.addEventListener("submit", gateSubmit);
  const btnLockEl = $("#btnLock"); if (btnLockEl) btnLockEl.addEventListener("click", lockGate);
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
    if (e.key === "Escape") { const po = $("#paletteOverlay"); if (po && !po.hidden) { closePalette(); return; } }
    const ov = $("#clockOverlay");
    if (e.key === "Escape" && ov && !ov.hidden) { closeClock(); return; }
    const bd = $("#sheetBackdrop");
    if (e.key === "Escape" && bd && !bd.hidden) { if (confirmResolver) { const r = confirmResolver; confirmResolver = null; r(false); } closeSheet(); }
  });
  document.addEventListener("visibilitychange", () => {
    const ov = $("#clockOverlay");
    if (ov && !ov.hidden && document.visibilityState === "visible") requestClockWakeLock();
  });
  $("#prayerRows").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-prayer]"); if (!b) return;
    applyPrayerMark(prayerDate, b.dataset.prayer, b.dataset.val);
  });
  $("#namazGrid").addEventListener("click", (e) => {
    const c = e.target.closest("button[data-date]"); if (!c) return;
    if (c.dataset.date > todayKey()) return;
    namazSelDate = c.dataset.date; renderNamazMonth();
  });
  $("#namazDayEditor").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-prayer]"); if (!b) return;
    applyPrayerMark(namazSelDate, b.dataset.prayer, b.dataset.val); renderNamazMonth();
  });
  $("#namazPrevMonth").addEventListener("click", () => { namazMonth = shiftMonth(namazMonth, -1); renderNamazMonth(); });
  $("#namazNextMonth").addEventListener("click", () => { const cm2 = todayKey().slice(0, 7); if (namazMonth < cm2) { namazMonth = shiftMonth(namazMonth, 1); renderNamazMonth(); } });
  $("#namazThisMonthBtn").addEventListener("click", () => { namazMonth = todayKey().slice(0, 7); renderNamazMonth(); });
  const pmLink = $("#prayerOpenMonth"); if (pmLink) pmLink.addEventListener("click", () => showView("namaz"));
  $("#prayerPrevBtn").addEventListener("click", () => { prayerDate = addDaysKey(prayerDate, -1); renderPrayers(); });
  $("#prayerNextBtn").addEventListener("click", () => { const tk2 = todayKey(); if (prayerDate < tk2) { prayerDate = addDaysKey(prayerDate, 1); renderPrayers(); } });
  $("#prayerTodayBtn").addEventListener("click", () => { prayerDate = todayKey(); renderPrayers(); });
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
      else if (act === "plan-expand") {
        const card = a.closest(".plan-day");
        const bd = card && card.querySelector(".plan-day-body");
        if (bd) bd.hidden = !bd.hidden;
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
    pushRouteHash();
  }));
  $$(".subtab[data-rtab]").forEach((b) => b.addEventListener("click", () => {
    $$(".subtab[data-rtab]").forEach((x) => x.classList.toggle("active", x === b));
    ["analytics", "admission", "ai"].forEach((k) => { $("#rtab-" + k).hidden = b.dataset.rtab !== k; });
    pushRouteHash();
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
  $("#timerModes").addEventListener("click", async (e) => {
    const b = e.target.closest("button[data-mode]"); if (!b) return;
    const nm = b.dataset.mode;
    if (nm !== timer.mode && timerElapsed() >= 30 && !(await openConfirm(t("discardTimerWarn")))) { updateTimerUI(); return; }
    $$("#timerModes button").forEach((x) => x.classList.toggle("on", x === b));
    timer.mode = nm; timer.accumSec = 0; timer.running = false; timer.startedAt = 0; timer.phase = "focus";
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
  $("#btnTimerDiscard").addEventListener("click", async () => { if (timerElapsed() >= 30 && !(await openConfirm(t("discardTimerWarn")))) return; timerSaveDiscard(false); });
  window.addEventListener("beforeunload", (e) => { if (timer && timer.running) { e.preventDefault(); e.returnValue = ""; } });
  // manual form
  $("#manualForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const _st = $("#m_start") ? $("#m_start").value : "";
    const _en = $("#m_end") ? $("#m_end").value : "";
    let mins = Math.max(0, Number($("#m_minutes").value) || 0);
    if (!mins && _st && _en) { const _p = _st.split(":"), _q = _en.split(":"); mins = ((+_q[0]) * 60 + (+_q[1])) - ((+_p[0]) * 60 + (+_p[1])); if (mins < 0) mins += 1440; }
    if (!(mins > 0)) { toast(t("manualBadRange")); return; }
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
  // command palette + pwa install + prayer quick-fill
  $("#btnPalette").addEventListener("click", openPalette);
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) {
      const go = $("#gateOverlay"); if (go && !go.hidden) return;
      e.preventDefault(); openPalette();
    }
  });
  const palInp = $("#paletteInput");
  if (palInp) {
    palInp.addEventListener("input", () => { palActive = 0; renderPalList(); });
    palInp.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closePalette(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); palActive++; renderPalList(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); palActive = Math.max(0, palActive - 1); renderPalList(); }
      else if (e.key === "Enter") { e.preventDefault(); runPalItem(palActive); }
    });
  }
  const palListEl = $("#paletteList");
  if (palListEl) palListEl.addEventListener("click", (e) => { const b = e.target.closest("[data-pal-idx]"); if (b) runPalItem(Number(b.dataset.palIdx)); });
  const palOvEl = $("#paletteOverlay");
  if (palOvEl) palOvEl.addEventListener("click", (e) => { if (e.target === palOvEl) closePalette(); });
  window.addEventListener("beforeinstallprompt", (e) => { try { e.preventDefault(); palDeferredInstall = e; const b = $("#btnInstallPWA"); if (b) b.hidden = false; } catch (err) {} });
  $("#btnInstallPWA").addEventListener("click", async () => { const ip = palDeferredInstall; if (!ip) return; try { ip.prompt(); await ip.userChoice; } catch (err) {} palDeferredInstall = null; const b = $("#btnInstallPWA"); if (b) b.hidden = true; });
  $("#prayerAllMosque").addEventListener("click", () => { PRAYERS.forEach((p) => applyPrayerMark(prayerDate, p, "mosque", true)); });
  $("#prayerAllHome").addEventListener("click", () => { PRAYERS.forEach((p) => applyPrayerMark(prayerDate, p, "home", true)); });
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
    const m = cloudMeta(); m.apiBase = base; m.promptOff = false; saveCloudMeta(m);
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
    { const m = cloudMeta(); m.promptOff = true; saveCloudMeta(m); }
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
    }).catch(() => { toast(t("importBad")); e.target.value = ""; });
  });
  $("#btnResetDemo").addEventListener("click", async () => {
    if (await openConfirm(t("confirmReset"))) {
      S = seedState(); ensurePlanStart(); save(); M = computeMetrics(); applyTheme(S.profile.themeMode); renderAll(); renderAiWelcome(); toast(t("dataReset"));
    }
  });
  $("#btnClearAll").addEventListener("click", async () => {
    if (await openConfirm(t("confirmClearAll"))) {
      S = emptyState(); ensurePlanStart(); save(); M = computeMetrics(); applyTheme(S.profile.themeMode); renderAll(); renderAiWelcome(); toast(t("dataCleared"));
    }
  });
}

/* ---------------- init ---------------- */
(function init() {
  const __loaded = load();
  S = __loaded || seedState();
  if (!__loaded || __healed) save();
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
  applyRoute();
  if (!location.hash || !ROUTE_VIEWS.includes((location.hash || "").replace(/^#\/?/, "").split("/")[0].toLowerCase())) { try { history.replaceState(null, "", "#home"); } catch (e) {} }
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
