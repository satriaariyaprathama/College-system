import test from "node:test";
import assert from "node:assert/strict";

import {
  clampTargetGraduationSks,
  currentSemesterStorageKey,
  isMissingColumnError,
  mergeUserPrefs,
  normalizePortals,
  sanitizePortalUrl,
  userPrefsStorageKey,
  validateOnboardingInput,
} from "../src/lib/user-prefs.ts";

test("sanitizePortalUrl allows only http and https URLs", () => {
  assert.equal(sanitizePortalUrl("https://sia.example.ac.id/login"), "https://sia.example.ac.id/login");
  assert.equal(sanitizePortalUrl("http://lms.example.ac.id"), "http://lms.example.ac.id");
  assert.equal(sanitizePortalUrl("  https://example.com  "), "https://example.com");
});

test("sanitizePortalUrl rejects dangerous or invalid schemes", () => {
  assert.equal(sanitizePortalUrl("javascript:alert(1)"), null);
  assert.equal(sanitizePortalUrl("data:text/html,<script>alert(1)</script>"), null);
  assert.equal(sanitizePortalUrl("ftp://files.example.com"), null);
  assert.equal(sanitizePortalUrl("not a url"), null);
  assert.equal(sanitizePortalUrl(""), null);
  assert.equal(sanitizePortalUrl(null), null);
  assert.equal(sanitizePortalUrl(42), null);
});

test("normalizePortals filters corrupt entries and validates URLs", () => {
  const result = normalizePortals([
    { id: "a", label: "  SIA  ", url: "https://sia.example.ac.id" },
    { id: "b", label: "Evil", url: "javascript:alert(1)" },
    { id: "c", label: "", url: "https://empty-label.example.com" },
    { id: "d", label: "No URL" },
    "garbage",
    null,
    { id: "e", label: "Fallback", url: "http://fallback.example.com" },
  ]);
  assert.deepEqual(result, [
    { id: "a", label: "SIA", url: "https://sia.example.ac.id" },
    { id: "e", label: "Fallback", url: "http://fallback.example.com" },
  ]);
});

test("normalizePortals dedupes by URL and caps at 20 items", () => {
  const dupes = [
    { id: "1", label: "First", url: "https://portal.example.com" },
    { id: "2", label: "Second", url: "HTTPS://PORTAL.example.com" },
    { id: "3", label: "Third", url: "https://portal.example.com/" },
  ];
  assert.equal(normalizePortals(dupes).length, 2);

  const many = Array.from({ length: 30 }, (_, i) => ({
    id: `p${i}`,
    label: `Portal ${i}`,
    url: `https://portal-${i}.example.com`,
  }));
  assert.equal(normalizePortals(many).length, 20);
  assert.equal(normalizePortals(many)[19].id, "p19");
});

test("normalizePortals trims labels to 80 chars and mints deterministic ids", () => {
  const longLabel = "x".repeat(120);
  const result = normalizePortals([{ label: longLabel, url: "https://a.example.com" }]);
  assert.equal(result.length, 1);
  assert.equal(result[0].label.length, 80);
  assert.equal(result[0].id, "portal-0");
});

test("clampTargetGraduationSks keeps valid integers and clamps garbage to fallback", () => {
  assert.equal(clampTargetGraduationSks(144), 144);
  assert.equal(clampTargetGraduationSks("160"), 160);
  assert.equal(clampTargetGraduationSks(20), 20);
  assert.equal(clampTargetGraduationSks(300), 300);
  assert.equal(clampTargetGraduationSks(144.4), 144);
  assert.equal(clampTargetGraduationSks(19), 144);
  assert.equal(clampTargetGraduationSks(301), 144);
  assert.equal(clampTargetGraduationSks(Number.NaN), 144);
  assert.equal(clampTargetGraduationSks(null), 144);
  assert.equal(clampTargetGraduationSks(undefined, 250), 250);
  assert.equal(clampTargetGraduationSks(Number.NaN, 999), 144); // out-of-range fallback ignored
});

test("mergeUserPrefs lets non-empty DB values win across devices", () => {
  const merged = mergeUserPrefs(
    {
      fullName: "DB Name",
      university: "DB University",
      program: "DB Program",
      targetGraduationSks: 120,
      portals: [{ id: "1", label: "DB Portal", url: "https://db.example.com" }],
      onboardingCompleted: false,
    },
    {
      fullName: "Cache Name",
      university: "Cache University",
      program: "Cache Program",
      targetGraduationSks: 160,
      portals: [{ id: "2", label: "Cache Portal", url: "https://cache.example.com" }],
      onboardingCompleted: true,
    }
  );
  assert.deepEqual(merged, {
    fullName: "DB Name",
    university: "DB University",
    program: "DB Program",
    targetGraduationSks: 120,
    portals: [{ id: "1", label: "DB Portal", url: "https://db.example.com" }],
    onboardingCompleted: true,
  });
});

test("mergeUserPrefs falls back to local cache when DB fields are empty", () => {
  const merged = mergeUserPrefs(
    { fullName: "DB Name" },
    {
      fullName: "",
      university: "Cache University",
      program: "Cache Program",
      targetGraduationSks: 190,
      portals: [{ id: "9", label: "Cache Portal", url: "https://cache.example.com" }],
    }
  );
  assert.equal(merged.fullName, "DB Name");
  assert.equal(merged.university, "Cache University");
  assert.equal(merged.program, "Cache Program");
  assert.equal(merged.targetGraduationSks, 190);
  assert.equal(merged.portals.length, 1);
  assert.equal(merged.portals[0].label, "Cache Portal");
  assert.equal(merged.onboardingCompleted, false);
});

test("mergeUserPrefs defaults stay campus-neutral and clamp invalid numbers", () => {
  const merged = mergeUserPrefs(null, null);
  assert.equal(merged.fullName, "");
  assert.equal(merged.university, "");
  assert.equal(merged.program, "");
  assert.equal(merged.targetGraduationSks, 144);
  assert.deepEqual(merged.portals, []);
  assert.equal(merged.onboardingCompleted, false);

  const clamped = mergeUserPrefs({ targetGraduationSks: 5000 } as never, null);
  assert.equal(clamped.targetGraduationSks, 144);
});

test("mergeUserPrefs keeps an intentional empty DB portal list when the cache is already synced", () => {
  const merged = mergeUserPrefs(
    { portals: [], targetGraduationSks: 144 },
    {
      portals: [{ id: "1", label: "Stale Portal", url: "https://stale.example.com" }],
    },
    undefined,
    { dbPortalsAuthoritative: true, portalsSynced: true }
  );
  assert.deepEqual(merged.portals, []);
});

test("mergeUserPrefs backfills a legacy unsynced local portal cache once", () => {
  const cache = {
    portals: [
      { id: "1", label: "Legacy Portal", url: "https://legacy.example.com" },
      { id: "2", label: "Legacy Portal 2", url: "https://legacy-2.example.com" },
    ],
  };

  // Before the DB has ever held portals, the pre-migration cache survives...
  const merged = mergeUserPrefs({ portals: [] }, cache, undefined, {
    dbPortalsAuthoritative: true,
    portalsSynced: false,
  });
  assert.equal(merged.portals.length, 2);
  assert.equal(merged.portals[0].label, "Legacy Portal");

  // ...so it can be backfilled to the DB, after which an empty DB list wins.
  const afterBackfill = mergeUserPrefs({ portals: merged.portals }, cache, undefined, {
    dbPortalsAuthoritative: true,
    portalsSynced: true,
  });
  assert.deepEqual(afterBackfill.portals, merged.portals);

  const afterDeletion = mergeUserPrefs({ portals: [] }, cache, undefined, {
    dbPortalsAuthoritative: true,
    portalsSynced: true,
  });
  assert.deepEqual(afterDeletion.portals, []);
});

test("mergeUserPrefs prefers non-empty DB portals regardless of sync flags", () => {
  const dbPortals = [{ id: "db", label: "DB Portal", url: "https://db.example.com" }];
  for (const options of [
    {},
    { dbPortalsAuthoritative: true, portalsSynced: false },
    { dbPortalsAuthoritative: true, portalsSynced: true },
    { dbPortalsAuthoritative: false, portalsSynced: false },
  ]) {
    const merged = mergeUserPrefs({ portals: dbPortals }, { portals: [] }, undefined, options);
    assert.deepEqual(merged.portals, dbPortals);
  }
});

test("mergeUserPrefs keeps cache portals when the DB column is unavailable", () => {
  const merged = mergeUserPrefs(
    { fullName: "DB Name" },
    { portals: [{ id: "1", label: "Cache Portal", url: "https://cache.example.com" }] },
    undefined,
    { dbPortalsAuthoritative: false, portalsSynced: false }
  );
  assert.equal(merged.portals.length, 1);
  assert.equal(merged.portals[0].label, "Cache Portal");
});

test("validateOnboardingInput accepts a complete valid submission", () => {
  const result = validateOnboardingInput({
    fullName: "Budi Santoso",
    targetGraduationSks: 144,
    academicYear: "2026/2027",
    semesterNumber: 1,
    startDate: "2026-08-01",
    endDate: "2026-12-20",
  });
  assert.deepEqual(result, { ok: true });
});

test("validateOnboardingInput reports structured errors for bad input", () => {
  const result = validateOnboardingInput({
    fullName: "   ",
    targetGraduationSks: 10,
    academicYear: "",
    semesterNumber: 15,
    startDate: "2026-12-20",
    endDate: "2026-08-01",
  });
  assert.deepEqual(result, {
    ok: false,
    errors: ["fullNameRequired", "targetSksInvalid", "academicYearRequired", "semesterNumberInvalid", "endDateBeforeStart"],
  });
});

test("validateOnboardingInput allows optional dates to be empty but rejects unparseable ones", () => {
  const bothEmpty = validateOnboardingInput({
    fullName: "A",
    targetGraduationSks: 144,
    academicYear: "2026/2027",
    semesterNumber: 1,
  });
  assert.deepEqual(bothEmpty, { ok: true });

  const badDates = validateOnboardingInput({
    fullName: "A",
    targetGraduationSks: 144,
    academicYear: "2026/2027",
    semesterNumber: 1,
    startDate: "not-a-date",
    endDate: "also-not-a-date",
  });
  assert.deepEqual(badDates, { ok: false, errors: ["dateInvalid"] });
});

test("isMissingColumnError detects unapplied schema patch errors", () => {
  assert.equal(isMissingColumnError({ code: "42703", message: 'column p.program does not exist' }), true);
  assert.equal(isMissingColumnError({ code: "PGRST204", message: "Could not find the 'campus_portals' column" }), true);
  assert.equal(
    isMissingColumnError(new Error('column profiles.onboarding_completed does not exist')),
    true
  );
  assert.equal(
    isMissingColumnError(new Error("Could not find the 'program' column of 'profiles' in the schema cache")),
    true
  );
  assert.equal(isMissingColumnError(new Error("Network request failed")), false);
  assert.equal(isMissingColumnError({ code: "23505", message: "duplicate key" }), false);
  assert.equal(isMissingColumnError(null), false);
  assert.equal(isMissingColumnError(undefined), false);
});

test("storage keys are per-user scoped", () => {
  assert.equal(userPrefsStorageKey("u-123"), "kh_user_prefs_u-123");
  assert.equal(currentSemesterStorageKey("u-123"), "kh_current_semester_id_u-123");
  assert.notEqual(currentSemesterStorageKey("u-1"), currentSemesterStorageKey("u-2"));
});
