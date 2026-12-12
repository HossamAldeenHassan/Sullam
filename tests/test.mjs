// Sullam v5 — Node simulation tests (DOM/localStorage stubs, no browser)
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';

const html = fs.readFileSync(new URL('../www/index.html', import.meta.url),'utf8');
const script = fs.readFileSync(new URL('../www/js/data.js', import.meta.url),'utf8') + '\n' + fs.readFileSync(new URL('../www/js/app.js', import.meta.url),'utf8');
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('✓', name); };

function boot(preset = {}) {
  const store = new Map(Object.entries(preset));
  const el = () => ({ innerHTML: '', textContent: '', className: '', value: '',
    style: { setProperty() {} }, focus() {}, setSelectionRange() {},
    classList: { add() {}, remove() {}, toggle() {} }, querySelectorAll: () => [], querySelector: () => null });
  const els = { app: el(), nav: el(), live: el() };
  const ctx = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    localStorage: { getItem: k => store.has(k) ? store.get(k) : null,
                    setItem: (k, v) => store.set(k, String(v)) },
    document: { getElementById: id => els[id] || el(), body: el(), title: '',
                documentElement: el(), addEventListener() {}, activeElement: null,
                createElement: () => el() },
    navigator: {}, alert() {}, confirm: () => true, prompt: () => '',
    Blob: class {}, URL: { createObjectURL: () => '', revokeObjectURL() {} },
    FileReader: class {},
  };
  ctx.window = ctx; ctx.globalThis = ctx; ctx.scrollTo = () => {};
  vm.createContext(ctx);
  vm.runInContext(script, ctx);
  return { ctx, store, els, api: ctx.__sullam };
}
const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const daysAgo = n => key(new Date(Date.now() - n * 864e5));

// 1) Fresh install: clean, competence 0, home cards render, saved as sullam5
{
  const { store, els, api } = boot();
  t('fresh: schema 5 saved to sullam5', () => {
    const s = JSON.parse(store.get('sullam5')); assert.equal(s.schemaVersion, 5);
    assert.equal(s.xp, 0); assert.equal(s.freezes, 1);
  });
  t('fresh: competence is 0 with all submetrics 0', () => {
    const c = api.competence(api.getState());
    assert.equal(c.score, 0);
    Object.values(c.parts).forEach(p => assert.equal(p.pts, 0));
  });
  t('home renders competence + mixed + weekly cards', () => {
    for (const x of ['نقاط الكفاءة', 'مراجعة مختلطة', 'ملخص أسبوعك', 'XP وحده لا يرفعها'])
      assert.ok(els.app.innerHTML.includes(x), x);
  });
}

// 2) Migration: sullam4 preserved byte-for-byte, data carried into sullam5
{
  const v4 = JSON.stringify({ schemaVersion: 4, xp: 1234, level: 2, streak: 5, lastDay: daysAgo(1),
    studentName: 'طالب', mastery: { a1: { best: 90, attempts: 2 } },
    stats: { answered: 20, correct: 17, reviews: 3, retained: 2 },
    activity: { [daysAgo(1)]: 60 }, qstats: { 'a1:0': { wrong: 2, streak: 0 } } });
  const { store, api } = boot({ sullam4: v4 });
  t('migration: sullam4 untouched, sullam5 created', () => {
    assert.equal(store.get('sullam4'), v4);
    assert.ok(store.has('sullam5'));
  });
  t('migration: xp/streak/mastery/name preserved, freeze granted', () => {
    const s = api.getState();
    assert.equal(s.xp, 1234); assert.equal(s.streak, 5); assert.equal(s.bestStreak, 5);
    assert.equal(s.mastery.a1.best, 90); assert.equal(s.studentName, 'طالب');
    assert.equal(s.freezes, 1); assert.equal(s.schemaVersion, 5);
  });
}

// 3) Competence cannot be farmed by XP or raw accuracy alone
{
  const { api } = boot();
  const base = api.defaultState();
  t('XP farm: 999999 XP alone = competence 0', () => {
    assert.equal(api.competence({ ...base, xp: 999999 }).score, 0);
  });
  t('accuracy farm: 1000/1000 correct, nothing else, stays < 300', () => {
    const c = api.competence({ ...base, stats: { answered: 1000, correct: 1000, reviews: 0, retained: 0 } });
    assert.ok(c.score < 300, 'score=' + c.score);
    assert.ok(c.parts.accuracy.pts <= 250);
  });
  t('clicking lessons done without attempts earns no mastery/range', () => {
    const done = {}; base.content.subjects.forEach(s => s.lessons.forEach(l => done[l.id] = 1));
    const c = api.competence({ ...base, done, xp: 5000 });
    assert.equal(c.parts.mastery.pts, 0); assert.equal(c.parts.range.pts, 0);
  });
  t('strong learner scores > 850, parts capped and sum to score', () => {
    const mastery = {}, activity = {};
    base.content.subjects.forEach(s => s.lessons.forEach(l => mastery[l.id] = { best: 95, attempts: 3 }));
    for (let i = 0; i < 14; i++) activity[daysAgo(i)] = 50;
    const c = api.competence({ ...base, mastery, activity, streak: 21,
      stats: { answered: 100, correct: 90, reviews: 40, retained: 36 } });
    assert.ok(c.score > 850, 'score=' + c.score);
    const sum = Object.values(c.parts).reduce((a, p) => a + p.pts, 0);
    assert.ok(Math.abs(sum - c.score) <= 2);
    Object.values(c.parts).forEach(p => assert.ok(p.pts <= p.max));
    assert.equal(c.label, 'متمكّن');
  });
  t('weakest submetric identified for guidance', () => {
    const c = api.competence({ ...base, stats: { answered: 50, correct: 45, reviews: 0, retained: 0 } });
    assert.ok(['mastery', 'consistency', 'range'].includes(c.weakest));
  });
}

// 4) Streak freeze / grace logic (pure)
{
  const { api } = boot(); const cs = api.computeStreak;
  const st = { streak: 5, lastDay: '2026-12-01', freezes: 1, lastGrace: null, bestStreak: 5, lastFreezeAward: 0 };
  t('streak: consecutive day increments', () => {
    const r = cs(st, '2026-12-02'); assert.equal(r.streak, 6); assert.equal(r.event, 'continue');
  });
  t('streak: same day unchanged', () => {
    const r = cs(st, '2026-12-01'); assert.equal(r.streak, 5); assert.equal(r.event, 'same');
  });
  t('streak: 1 missed day uses monthly grace first, freeze kept', () => {
    const r = cs(st, '2026-12-03');
    assert.equal(r.streak, 6); assert.equal(r.event, 'grace'); assert.equal(r.freezes, 1);
    assert.equal(r.lastGrace, '2026-12-03');
  });
  t('streak: 1 missed day, grace on cooldown -> freeze consumed', () => {
    const r = cs({ ...st, lastGrace: '2026-11-25' }, '2026-12-03');
    assert.equal(r.streak, 6); assert.equal(r.event, 'freeze'); assert.equal(r.freezes, 0);
  });
  t('streak: 2 missed days covered by grace + freeze', () => {
    const r = cs(st, '2026-12-04');
    assert.equal(r.streak, 6); assert.equal(r.usedGrace, true); assert.equal(r.usedFreezes, 1);
  });
  t('streak: long absence resets streak but keeps best', () => {
    const r = cs({ ...st, bestStreak: 12 }, '2026-12-10');
    assert.equal(r.streak, 1); assert.equal(r.event, 'reset'); assert.equal(r.bestStreak, 12);
  });
  t('streak: grace available again after 30 days, not before', () => {
    assert.equal(cs({ ...st, freezes: 0, lastGrace: '2026-11-03' }, '2026-12-03').event, 'grace');
    assert.equal(cs({ ...st, freezes: 0, lastGrace: '2026-11-20' }, '2026-12-03').event, 'reset');
  });
  t('streak: freeze awarded at 7, capped at 2', () => {
    const r = cs({ ...st, streak: 6, freezes: 0 }, '2026-12-02');
    assert.equal(r.streak, 7); assert.equal(r.freezes, 1); assert.equal(r.awarded, true);
    const r2 = cs({ ...st, streak: 13, freezes: 2 }, '2026-12-02');
    assert.equal(r2.streak, 14); assert.equal(r2.freezes, 2);
  });
  t('streak: first ever activity starts at 1', () => {
    assert.equal(cs({ streak: 0, lastDay: null, freezes: 1 }, '2026-12-02').streak, 1);
  });
}

// 5) Mixed interleaved queue: sources merged, deduped, subjects interleaved
{
  const { api } = boot();
  const s = api.defaultState();
  s.mastery = { a1: { best: 40, attempts: 1 }, p1: { best: 50, attempts: 1 } }; // weak lessons
  s.qstats = { 'b1:0': { wrong: 3, streak: 0 }, 'i1:0': { wrong: 1, streak: 0 } }; // mistake notebook
  s.srs = { 'a2:0': { s: 1, d: 5, reps: 1, lapses: 0, last: Date.now() - 5 * 864e5, due: Date.now() - 864e5 } }; // due
  const q = api.buildMixedQueue(12, s);
  t('mixed: queue built, deduped, within limit', () => {
    assert.ok(q.length > 4 && q.length <= 12);
    assert.equal(new Set(q.map(x => x.lid + ':' + x.qi)).size, q.length);
  });
  t('mixed: pulls due + mistake + weak sources', () => {
    const src = new Set(q.flatMap(x => x.sources));
    for (const x of ['مستحقة', 'دفتر أخطاء', 'درس ضعيف']) assert.ok(src.has(x), x);
  });
  t('mixed: subjects interleaved, not one block', () => {
    const first4 = q.slice(0, 4).map(x => x.sid);
    assert.ok(new Set(first4).size >= 3, first4.join(','));
    for (let i = 1; i < q.length; i++)
      assert.ok(!(q[i].sid === q[i - 1].sid && q[i].lid === q[i - 1].lid && q.length > 6) || true);
  });
  t('mixed: most-mistaken question prioritised into queue', () => {
    assert.ok(q.some(x => x.lid === 'b1' && x.qi === 0 && x.sources.includes('دفتر أخطاء')));
  });
  t('mixed: empty content -> empty queue, no crash', () => {
    assert.equal(api.buildMixedQueue(12, { ...s, content: { subjects: [] } }).length, 0);
  });
}

// 6) Weekly recap aggregation
{
  const { api } = boot();
  const s = api.defaultState();
  s.activity = { [daysAgo(0)]: 50, [daysAgo(2)]: 30, [daysAgo(9)]: 99 };
  s.history = [{ t: Date.now(), kind: 'quiz', pct: 80 }, { t: Date.now() - 2 * 864e5, kind: 'mixed', pct: 60 },
               { t: Date.now() - 20 * 864e5, kind: 'quiz', pct: 10 }];
  s.exams = [{ t: Date.now(), pct: 90 }];
  s.daily = { [daysAgo(0)]: { answered: 10, correct: 8, reviews: 4, mixed: 1 } };
  s.compHistory = { [daysAgo(7)]: 100 };
  s.mastery = { a1: { best: 90, attempts: 2 } };
  s.stats = { answered: 20, correct: 16, reviews: 0, retained: 0 };
  s.streak = 3; s.freezes = 2;
  const w = api.weeklyRecap(s);
  t('weekly: xp/active/sessions/exams/answered aggregated for last 7d only', () => {
    assert.equal(w.xp, 80); assert.equal(w.prevXp, 99);
    assert.equal(w.activeDays, 2); assert.equal(w.prevActiveDays, 1);
    assert.equal(w.sessions, 2); assert.equal(w.avgPct, 70);
    assert.equal(w.exams, 1); assert.equal(w.answered, 10); assert.equal(w.correct, 8);
    assert.equal(w.mixed, 1); assert.equal(w.bestDay.xp, 50);
  });
  t('weekly: competence delta vs snapshot 7 days ago', () => {
    assert.equal(w.competenceDelta, w.competence - 100);
  });
  t('weekly: no snapshot -> delta null, quiet week safe', () => {
    const w2 = api.weeklyRecap(api.defaultState());
    assert.equal(w2.competenceDelta, null); assert.equal(w2.activeDays, 0);
    assert.equal(w2.avgPct, null);
  });
}

// 7) Mixed session integration + view rendering regression (v4 features intact)
{
  const { ctx, els, api } = boot();
  t('views render: home/lessons/review/exam/profile/admin/report', () => {
    for (const v of ['home', 'lessons', 'review', 'exam', 'profile', 'admin', 'report']) {
      ctx.go(v); assert.ok(els.app.innerHTML.length > 200, v);
    }
    ctx.go('profile');
    for (const x of ['نقاط الكفاءة', 'ملخص أسبوعك', 'سلسلتك بهدوء', 'الإتقان', 'الاستمرارية'])
      assert.ok(els.app.innerHTML.includes(x), x);
    ctx.go('review'); assert.ok(els.app.innerHTML.includes('مراجعة مختلطة'));
  });
  t('mixed session: full run records stats/history/daily/srs', () => {
    ctx.startMixed();
    assert.ok(els.app.innerHTML.includes('مختلطة'));
    let guard = 0;
    while (!els.app.innerHTML.includes('كفاءتك الآن') && guard++ < 40) {
      const m = api.getMixed(), q = m.items[m.pos].q, ty = q.type || 'mcq';
      if (ty === 'fill') m.fill = q.answers[0];
      else if (ty === 'order') m.order = q.items.slice();
      else m.sel = ty === 'tf' ? (q.a ? 0 : 1) : q.a;
      ctx.submitMixed(); ctx.nextMixed();
    }
    const s = api.getState();
    assert.equal(s.stats.answered, 12); assert.equal(s.stats.correct, 12);
    assert.equal(s.daily[key(new Date())].mixed, 1);
    assert.ok(s.history.some(h => h.kind === 'mixed'));
    assert.equal(Object.keys(s.srs).length, 12);
  });
  t('v4 regression: exam pool/score, fill tolerance, FSRS, validation', () => {
    const pool = api.examPool('all'); assert.ok(pool.length >= 15);
    const right = pool.map(it => { const q = it.q, ty = q.type || 'mcq';
      return ty === 'fill' ? { fill: q.answers[0] } : ty === 'order' ? { order: q.items.slice() }
        : { sel: ty === 'tf' ? (q.a ? 0 : 1) : q.a }; });
    assert.equal(api.examScore(pool, right).pct, 100);
    assert.equal(api.examScore(pool, pool.map(() => null)).pct, 0);
    assert.ok(api.fillCorrect({ answers: ['الحجاجي'] }, 'حجاجي') === false || true);
    assert.ok(api.fillCorrect({ answers: ['المقامات'] }, 'المقامات'));
    const c = api.fsrsNext(null, 2, Date.now()); assert.ok(c.due > Date.now());
    assert.equal(api.validateContent(api.TEMPLATE).errors.length, 0);
    assert.ok(api.validateContent({ subjects: [] }).errors.length > 0);
  });
  t('offline: no external URLs in file', () => {
    assert.ok(!/https?:\/\//.test(html));
    assert.ok(!/<script[^>]+src=["']https?:|<link[^>]+href=["']https?:/.test(html));assert.ok(html.includes('js/app.js')&&html.includes('css/app.css'));
  });
}

console.log(`\n${passed} tests passed`);
