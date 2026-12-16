# Sullam — System Design Spec

Scope: a **general** lessons/sessions platform (lessons, quizzes, spaced review,
students/teachers/subscriptions/attendance for any subject). Quran teaching /
halaqat management is a separate future app — never a Sullam feature, table, or
field. Today Sullam is **local-first, single-device, no server**: nothing here
pretends a backend exists. Supabase appears only as a triggered future plan (§3/§5).

## 1. Scale
- Design point: one teacher/center on one device (phone APK or browser), offline.
  Tested in Node simulation at 2,000 students / 20,000 sessions with exact
  stats/remaining counts (academy JSON ≈3.5 MB UTF-8); not device-proven.
- Hard ceiling is browser `localStorage` (typically ~5 MB, browser-dependent):
  every `save()` rewrites the whole state JSON, so cost is O(state) per edit.
  Quota failure is announced, never silent; export a backup before it bites.
- Scale-out trigger (any one): staff on >1 device, live parent reports,
  repeated quota warnings, or data approaching the ceiling → §3 online plan.
  Until then, adding a server is cost/risk with no user benefit.

## 2. Atomicity
- One state object, one key (`sullam10`), one `setItem` per save: a save lands
  whole or not at all; there is no multi-key partial write to reconcile.
- Migrations copy forward (`sullam2…sullam9` → `sullam10`) and never overwrite
  older keys. A corrupt/wrong-type newest key falls back to the newest valid
  older copy instead of wiping to defaults.
- Attendance is idempotent by `(studentId, date)`: duplicate/rapid QR scans,
  and a scan after a manual attended/absent record that day, consume exactly
  one session. IDs carry a monotonic counter, so rapid creation cannot collide.
- Honest limit: no multi-tab transaction. Another tab's save is adopted via the
  `storage` event rather than clobbered by a stale copy, but simultaneous
  typing in two tabs is last-write-wins — work in one tab. Online, this becomes
  a DB unique constraint on `(owner_id, student_id, date)` + one transaction.

## 3. Data
- Entities (in-state): content (subjects/lessons/questions), learner progress
  (mastery/SRS/streak/competence), academy (students, teachers, sessions,
  attendance, holidays, waitlist, rates, templates), games. `schemaVersion: 10`.
- Parent link = capped snapshot inside the URL (≤8 sessions, truncated fields,
  no phone/PIN), dated at generation; it is not live and not an account. Its
  checksum detects corruption/casual edits only — it is **not** a signature;
  anyone holding the link can read (and recompute) it, so send it privately
  and regenerate for fresh data. Links issued before the checksum are rejected.
- The academy PIN and QR checksum are local privacy/typo guards, not auth or
  encryption. No secrets in the frontend/repo (see `SECURITY.md`).
- Future online (trigger in §1, not built): Supabase tables mirroring the
  entities above, **RLS deny-by-default on every table**, policies scoped to
  `auth.uid() = owner_id`, `service_role` server-only, DB constraints
  re-validating totals/roles/amounts (frontend checks are UX only), and
  rate-limited public endpoints (parent report, login). Free tier first.

## 4. Index / cache / queue
- No database indexes locally: lookups are in-memory scans, kept honest by
  one-pass aggregates (students list builds a single `usedMap`), pagination
  (students 50/page, schedule 40, parent sessions 8), and 150 ms-debounced
  lesson search. If a scan ever needs an index at local scale, that is a
  §1 trigger signal, not a reason to fake one.
- Cache: service worker stale-while-revalidate (`www/sw.js`, versioned cache
  name bumped whenever `app.js` changes) so the web build works offline and
  updates in the background; the APK bundles the same `www/`.
- Queue: none today — writes are synchronous and local, messages/links are
  sent manually by the teacher (no fake automation). Online phase adds an
  offline outbox: queued mutations with idempotency keys (attendance key
  above), ordered replay, server-wins on constraint conflict, visible
  pending/failed state. No queue is simulated before a server exists.
- Future DB indexes: `(owner_id, student_id, date)` unique on attendance,
  `(owner_id, teacher_id, date)` and `(owner_id, student_id, date)` on sessions.

## 5. Modular monolith
- One deployable, clear internal modules by section in `www/js/app.js`
  (learning/progress, academy, QR/kiosk, parent snapshot, triage) over shared
  state + `save()`, content isolated in `www/js/data.js`, styles in
  `www/css/app.css`. No microservices, no build step, Capacitor wraps `www/`.
- Domain functions stay pure-ish and testable (`recordQrAttendance`,
  `parentReportData`, `findConflicts`, …) — they are the seam where a future
  Supabase data layer replaces `localStorage` without rewriting the UI.
- Split a module into its own file/service only when it has a separate owner,
  deploy cadence, or scale need; "modular" is boundaries + tests, not folders.
- Worst-day tests (`tests/test.mjs`, section 13): 50 rapid duplicate QR scans
  consume once; QR after manual attended/absent does not double-consume;
  5,000 rapid IDs unique; other-tab save adopted; 200 rapid scans persist;
  corrupt/wrong-type `sullam10` falls back; 2,000/20,000 large-data exactness;
  parent snapshot bounded, phone-free, tamper/truncation rejected.
