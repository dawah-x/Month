const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");

let testEnv;
const PROJECT_ID = process.env.GCP_PROJECT || "demo-no-project";
const ALICE_UID = "alice_student_1";
const BOB_UID = "bob_student_2";

const [emulatorHost, emulatorPortStr] = (process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085").split(":");
const emulatorPort = parseInt(emulatorPortStr, 10);

before(async () => {
  const rules = fs.readFileSync("./firestore.rules", "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: emulatorHost,
      port: emulatorPort,
    },
  });
});

after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

beforeEach(async () => {
  if (testEnv) {
    await testEnv.clearFirestore();
  }
});

test("Unauthenticated users are denied across all collections", async () => {
  const unauth = testEnv.unauthenticatedContext().firestore();
  const past = new Date(Date.now() - 2000);
  await assertFails(unauth.collection("users").doc(ALICE_UID).get());
  await assertFails(unauth.collection("users").doc(ALICE_UID).collection("subjects").get());
  await assertFails(unauth.collection("users").doc(ALICE_UID).collection("study_sessions").get());
  await assertFails(
    unauth.collection("users").doc(ALICE_UID).collection("study_tasks").doc("t1").set({
      userId: ALICE_UID,
      subjectId: "math",
      title: "Calculus",
      priority: "HIGH",
      status: "PENDING",
      plannedMinutes: 60,
      scheduledDate: "2026-12-23",
      createdAt: past,
      updatedAt: past,
    })
  );
});

test("Owner can create, update, list, and delete profile and study records", async () => {
  const alice = testEnv.authenticatedContext(ALICE_UID).firestore();
  const past = new Date(Date.now() - 5000);
  const now = new Date(Date.now() - 1000);

  // User profile
  await assertSucceeds(
    alice.collection("users").doc(ALICE_UID).set({
      userId: ALICE_UID,
      displayName: "Razu",
      targetExam: "BUET",
      dailyTargetMinutes: 360,
      language: "en",
      themeMode: "dark",
      reminderEnabled: true,
      reminderHour: 21,
      reminderMinute: 0,
      createdAt: past,
      updatedAt: past,
    })
  );
  await assertSucceeds(
    alice.collection("users").doc(ALICE_UID).update({
      language: "bn",
      dailyTargetMinutes: 420,
      updatedAt: now,
    })
  );

  // Subject
  await assertSucceeds(
    alice.collection("users").doc(ALICE_UID).collection("subjects").doc("sub_math").set({
      userId: ALICE_UID,
      name: "Mathematics",
      nameBn: "গণিত",
      colorHex: "#4F46E5",
      targetHoursWeekly: 14,
      createdAt: past,
      updatedAt: past,
    })
  );
  await assertSucceeds(alice.collection("users").doc(ALICE_UID).collection("subjects").get());

  // Topic
  await assertSucceeds(
    alice.collection("users").doc(ALICE_UID).collection("topics").doc("top_1").set({
      userId: ALICE_UID,
      subjectId: "sub_math",
      chapterName: "Calculus",
      title: "Integration by Parts",
      status: "IN_PROGRESS",
      revisionCount: 1,
      notes: "Focus on definite integrals",
      createdAt: past,
      updatedAt: past,
    })
  );
  await assertSucceeds(
    alice.collection("users").doc(ALICE_UID).collection("topics").doc("top_1").update({
      status: "COMPLETED",
      revisionCount: 2,
      updatedAt: now,
    })
  );

  // Study task
  await assertSucceeds(
    alice.collection("users").doc(ALICE_UID).collection("study_tasks").doc("task_1").set({
      userId: ALICE_UID,
      subjectId: "sub_math",
      topicId: "top_1",
      title: "Solve 15 BUET past integrals",
      priority: "HIGH",
      status: "PENDING",
      plannedMinutes: 90,
      scheduledDate: "2026-12-23",
      deadlineDate: "2026-12-24",
      createdAt: past,
      updatedAt: past,
    })
  );
  await assertSucceeds(
    alice.collection("users").doc(ALICE_UID).collection("study_tasks").doc("task_1").update({
      status: "COMPLETED",
      updatedAt: now,
    })
  );

  // Study session (timer)
  await assertSucceeds(
    alice.collection("users").doc(ALICE_UID).collection("study_sessions").doc("sess_1").set({
      userId: ALICE_UID,
      subjectId: "sub_math",
      topicId: "top_1",
      mode: "POMODORO",
      durationSeconds: 1500,
      startedAtMillis: 1700000000000,
      endedAtMillis: 1700001500000,
      dateKey: "2026-12-23",
      status: "COMPLETED",
      createdAt: past,
      updatedAt: past,
    })
  );

  // Manual entry
  await assertSucceeds(
    alice.collection("users").doc(ALICE_UID).collection("manual_entries").doc("man_1").set({
      userId: ALICE_UID,
      subjectId: "sub_math",
      durationMinutes: 60,
      dateKey: "2026-12-23",
      sourceLabel: "Coaching class",
      note: "Vector problems",
      createdAt: past,
      updatedAt: past,
    })
  );

  // Exam
  await assertSucceeds(
    alice.collection("users").doc(ALICE_UID).collection("exams").doc("exam_buet").set({
      userId: ALICE_UID,
      name: "BUET Admission",
      category: "BUET",
      examDate: "2027-02-15",
      targetScore: 85,
      notes: "Engineering prep",
      createdAt: past,
      updatedAt: past,
    })
  );

  // Mock test
  await assertSucceeds(
    alice.collection("users").doc(ALICE_UID).collection("mock_tests").doc("mock_1").set({
      userId: ALICE_UID,
      examId: "exam_buet",
      subjectId: "sub_math",
      title: "BUET Model Test 01",
      dateKey: "2026-12-23",
      totalMarks: 100,
      obtainedMarks: 76.5,
      totalQuestions: 50,
      correctCount: 40,
      wrongCount: 6,
      mistakeNotes: "Missed sign in determinant expansion",
      createdAt: past,
      updatedAt: past,
    })
  );

  // Daily review
  await assertSucceeds(
    alice.collection("users").doc(ALICE_UID).collection("daily_reviews").doc("2026-12-23").set({
      userId: ALICE_UID,
      dateKey: "2026-12-23",
      actualMinutes: 275,
      targetMinutes: 360,
      goalMet: false,
      completedChapterNote: "Finished Integration by Parts",
      pendingSummary: "Physics optics left",
      tomorrowTopGoal: "Complete Electrostatics",
      moodRating: 4,
      createdAt: past,
      updatedAt: past,
    })
  );
});

test("Cross-user access, extra ghost fields, @DocumentId key, and bad timestamps are rejected", async () => {
  const alice = testEnv.authenticatedContext(ALICE_UID).firestore();
  const bob = testEnv.authenticatedContext(BOB_UID).firestore();
  const past = new Date(Date.now() - 5000);
  const future = new Date(Date.now() + 60000);

  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().collection("users").doc(BOB_UID).collection("subjects").doc("bob_sub").set({
      userId: BOB_UID,
      name: "Physics",
      colorHex: "#0891B2",
      targetHoursWeekly: 10,
      createdAt: past,
      updatedAt: past,
    });
  });

  // Cross-user isolation
  await assertFails(alice.collection("users").doc(BOB_UID).collection("subjects").get());
  await assertFails(alice.collection("users").doc(BOB_UID).collection("subjects").doc("bob_sub").get());
  await assertFails(
    alice.collection("users").doc(BOB_UID).collection("subjects").doc("bob_sub").update({
      name: "Hijacked",
      updatedAt: past,
    })
  );

  // Forbidden @DocumentId 'id' field in payload
  await assertFails(
    bob.collection("users").doc(BOB_UID).collection("subjects").doc("bad_sub").set({
      id: "bad_sub",
      userId: BOB_UID,
      name: "Chemistry",
      colorHex: "#059669",
      targetHoursWeekly: 8,
      createdAt: past,
      updatedAt: past,
    })
  );

  // Ghost field rejected
  await assertFails(
    alice.collection("users").doc(ALICE_UID).collection("subjects").doc("ghost").set({
      userId: ALICE_UID,
      name: "English",
      colorHex: "#D97706",
      targetHoursWeekly: 5,
      isVerified: true,
      createdAt: past,
      updatedAt: past,
    })
  );

  // Future timestamp rejected
  await assertFails(
    alice.collection("users").doc(ALICE_UID).collection("manual_entries").doc("fut").set({
      userId: ALICE_UID,
      subjectId: "sub_1",
      durationMinutes: 30,
      dateKey: "2026-12-23",
      sourceLabel: "Book",
      createdAt: future,
      updatedAt: future,
    })
  );

  // Immutable createdAt change rejected
  await assertFails(
    bob.collection("users").doc(BOB_UID).collection("subjects").doc("bob_sub").update({
      createdAt: new Date(Date.now() - 1000),
      updatedAt: new Date(Date.now() - 1000),
    })
  );
});
