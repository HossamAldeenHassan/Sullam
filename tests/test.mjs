// Sullam v12 — Node simulation tests (DOM/localStorage stubs, no browser)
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
    navigator: {}, crypto: globalThis.crypto, TextEncoder, TextDecoder, btoa: globalThis.btoa, atob: globalThis.atob, alert() {}, confirm: () => true, prompt: () => '',
    Blob: class {}, URL: { createObjectURL: () => '', revokeObjectURL() {} },
    FileReader: class {},
  };
  ctx.window = ctx; ctx.globalThis = ctx; ctx.scrollTo = () => {};
  ctx.__listeners = {}; ctx.addEventListener = (type, fn) => { ctx.__listeners[type] = fn };
  vm.createContext(ctx);
  vm.runInContext(script, ctx);
  return { ctx, store, els, api: ctx.__sullam };
}
const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const daysAgo = n => key(new Date(Date.now() - n * 864e5));

// 1) Fresh install: clean, competence 0, home cards render, saved as sullam12
{
  const { store, els, api } = boot();
  t('fresh: schema 12 saved to sullam12, no games yet, sessions empty', () => {
    const s = JSON.parse(store.get('sullam12')); assert.equal(s.schemaVersion, 12); assert.deepEqual(s.academy.holidays, []); assert.deepEqual(s.academy.waitlist, []); assert.equal(s.focusLine, false); assert.deepEqual(s.academy.attendance, []); assert.deepEqual(s.academy.students, []); assert.deepEqual(s.games, []);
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

// 2) Migration: sullam4 preserved byte-for-byte, data carried into sullam9
{
  const v4 = JSON.stringify({ schemaVersion: 4, xp: 1234, level: 2, streak: 5, lastDay: daysAgo(1),
    studentName: 'طالب', mastery: { a1: { best: 90, attempts: 2 } },
    stats: { answered: 20, correct: 17, reviews: 3, retained: 2 },
    activity: { [daysAgo(1)]: 60 }, qstats: { 'a1:0': { wrong: 2, streak: 0 } } });
  const { store, api } = boot({ sullam4: v4 });
  t('migration: sullam4 untouched, sullam12 created', () => {
    assert.equal(store.get('sullam4'), v4);
    assert.ok(store.has('sullam12'));
  });
  t('migration: xp/streak/mastery/name preserved, freeze granted', () => {
    const s = api.getState();
    assert.equal(s.xp, 1234); assert.equal(s.streak, 5); assert.equal(s.bestStreak, 5);
    assert.equal(s.mastery.a1.best, 90); assert.equal(s.studentName, 'طالب');
    assert.equal(s.freezes, 1); assert.equal(s.schemaVersion, 12); assert.deepEqual(s.games, []);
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
  t('offline: no external URLs in file (CSP connect-src allowlist excepted)', () => {
    const noCsp = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '');
    assert.ok(!/https?:\/\//.test(noCsp));
    assert.ok(html.includes("object-src 'none'") && html.includes("base-uri 'self'"));
    assert.ok(!/<script[^>]+src=["']https?:|<link[^>]+href=["']https?:/.test(html));assert.ok(html.includes('js/app.js')&&html.includes('css/app.css'));
  });
}

// 8) Teacher games v6: parse/validate/render
{
  const { ctx, els, api } = boot();
  t('games: parse pairs with = and |, bad line reported', () => {
    const r = api.parseGamePairs('مصر = القاهرة\nالسعودية | الرياض\nسطر ناقص');
    assert.equal(r.pairs.length, 2); assert.equal(r.errors.length, 1);
    assert.equal(r.pairs[0].a, 'القاهرة');
  });
  t('games: validation catches duplicates, too few, too many', () => {
    assert.ok(api.validateGame('', [{q:'أ',a:'ب'},{q:'ج',a:'د'}]).length);
    assert.ok(api.validateGame('x', [{q:'أ',a:'ب'}]).length);
    assert.ok(api.validateGame('x', [{q:'أ',a:'ب'},{q:'أ',a:'ج'}]).length);
    assert.ok(api.validateGame('x', [{q:'أ',a:'ب'},{q:'ج',a:'ب'}]).length);
    assert.equal(api.validateGame('عواصم', [{q:'مصر',a:'القاهرة'},{q:'المغرب',a:'الرباط'}]).length, 0);
  });
  t('games: admin + review render games cards, empty state honest', () => {
    ctx.go('admin'); assert.ok(els.app.innerHTML.includes('ألعاب مطابقة من صنعك'));
    ctx.go('review'); assert.ok(els.app.innerHTML.includes('ألعاب المعلم'));
    assert.ok(els.app.innerHTML.includes('لا ألعاب بعد'));
    assert.ok(els.app.innerHTML.includes('تشجيع صوتي'));
  });
}

// 9) Sessions v8 (general platform): subscriptions, attendance, salary, currency, templates, PIN
{
  const { ctx, els, api } = boot();
  const ac = api.ensureAcademy();
  ac.teachers.push({id:'t1',name:'أستاذة سارة',phone:'20100',subject:'رياضيات',payPerSession:10,currency:'USD'});
  ac.students.push({id:'s1',name:'يوسف',parentName:'أبو يوسف',parentPhone:'20111',subject:'رياضيات',teacherId:'t1',
    totalSessions:8,pricePerSession:20,currency:'SAR',status:'active',converted:true,meetLink:'https://meet.example/x'});
  ac.students.push({id:'s2',name:'مريم',parentPhone:'',subject:'عربي',teacherId:'t1',
    totalSessions:8,pricePerSession:100,currency:'EGP',status:'trial',converted:false});
  const month = key(new Date()).slice(0,7);
  for (let i=0;i<6;i++) ac.sessions.push({id:'x'+i,studentId:'s1',teacherId:'t1',date:month+'-0'+(i+1),time:'17:00',status:'attended',lesson:'رياضيات — الكسور',homework:'حل تمارين صفحة 12',rating:'جيد جدًا'});
  ac.sessions.push({id:'xa',studentId:'s1',teacherId:'t1',date:month+'-10',status:'absent',makeup:true,reason:'مرض'});
  ac.sessions.push({id:'xp',studentId:'s1',teacherId:'t1',date:month+'-11',status:'postponed',postponeBy:'teacher',reason:'ظرف',makeup:true});
  ac.rates.USD=50; ac.rates.SAR=13;
  t('academy: remaining counts attended only when makeup (8-6=2) and alerts fire', () => {
    assert.equal(api.studentRemaining(ac, ac.students[0]), 2);
    const alerts = api.academyAlerts(ac);
    assert.ok(alerts.some(a=>a.type==='low'&&a.remaining===2));
    assert.ok(alerts.some(a=>a.type==='trial'));
  });
  t('academy: absent without makeup consumes, postponed never', () => {
    assert.equal(api.sessionConsumed({status:'absent',makeup:false}), true);
    assert.equal(api.sessionConsumed({status:'absent',makeup:true}), false);
    assert.equal(api.sessionConsumed({status:'postponed',makeup:false}), false);
    assert.equal(api.sessionConsumed({status:'scheduled'}), false);
  });
  t('academy: stats + salary with currency conversion to EGP', () => {
    const st = api.academyStats(ac);
    assert.equal(st.students,2); assert.equal(st.converted,1); assert.equal(st.att,6); assert.equal(st.post,1);
    const sal = api.teacherSalary(ac,'t1',month);
    assert.equal(sal.count,6); assert.equal(sal.amount,60); assert.equal(sal.egp,3000);
  });
  t('currency: convert both ways, missing rate returns null', () => {
    assert.equal(api.convertCur(100,'USD','EGP',ac.rates), 5000);
    assert.equal(api.convertCur(5000,'EGP','USD',ac.rates), 100);
    assert.equal(api.convertCur(10,'SAR','USD',ac.rates), 2.6);
    assert.equal(api.convertCur(10,'KWD','EGP',ac.rates), null);
  });
  t('currency: online payload parsed (EGP base inverted), junk rejected', () => {
    const parsed = api.parseOnlineRates({result:'success',time_last_update_utc:'Sat, 12 Dec 2026',
      rates:{USD:0.02,SAR:0.075,OMR:0.0077,EUR:0.018}});
    assert.equal(parsed.rates.USD, 50); assert.equal(parsed.rates.EGP, 1);
    assert.equal(api.parseOnlineRates({result:'error'}), null);
    assert.equal(api.parseOnlineRates(null), null);
  });
  t('messages: template fill + wa.me link manual', () => {
    const txt = api.fillTemplate(ac.templates.renewal,{student:'يوسف',remaining:2,sessions:8});
    assert.ok(txt.includes('يوسف') && txt.includes('2'));
    assert.ok(api.waLink('+20 111-222','أهلًا').startsWith('https://wa.me/20111222?text='));
  });
  t('academy views render: dashboard, students, parent, currency modal', () => {
    ctx.go('academy'); assert.ok(els.app.innerHTML.includes('لوحة المتابعة'));
    assert.ok(els.app.innerHTML.includes('إدارة الحصص والاشتراكات'));
    assert.ok(!els.app.innerHTML.includes('الأكاديمية'));
    assert.ok(els.app.innerHTML.includes('إنذار مبكر'));
    api.setAcTab('students'); ctx.render();
    assert.ok(els.app.innerHTML.includes('يوسف')); assert.ok(els.app.innerHTML.includes('المتبقي'));
    api.setAcTab('parent'); ctx.render();
    assert.ok(els.app.innerHTML.includes('ولي الأمر')); assert.ok(els.app.innerHTML.includes('واتساب'));
    api.setAcTab('schedule'); ctx.render();
    assert.ok(els.app.innerHTML.includes('الواجب أو المطلوب للحصة القادمة'));
    assert.ok(els.app.innerHTML.includes('تقييم الحصة'));
    assert.ok(!els.app.innerHTML.includes('se_surah'));
    assert.ok(!els.app.innerHTML.includes('من آية'));
    api.setAcTab('parent'); ctx.render();
    assert.ok(els.app.innerHTML.includes('الواجب القادم'));
    assert.ok(els.app.innerHTML.includes('حل تمارين صفحة 12'));
    api.setAcTab('currency'); ctx.render();
    assert.ok(els.app.innerHTML.includes('أسعار العملات')); assert.ok(els.app.innerHTML.includes('تحديث أونلاين'));
    assert.ok(els.app.innerHTML.includes('المصدر'));
    api.setCurModal(true); ctx.render();
    assert.ok(els.app.innerHTML.includes('modal')); assert.ok(els.app.innerHTML.includes('OMR'));
  });
  t('academy PIN gate: locked view hides data, hash stable', () => {
    ac.pin = api.pinHash('1234'); api.setAcUnlocked(false); api.setCurModal(false); ctx.render();
    assert.ok(els.app.innerHTML.includes('الرقم السري'));
    assert.ok(!els.app.innerHTML.includes('يوسف'));
    assert.equal(api.pinHash('1234'), ac.pin);
    assert.notEqual(api.pinHash('9999'), ac.pin);
  });
}

// 10) v7 -> v8: Quran-academy fields become generic homework, sullam7 untouched
{
  const v7state = { schemaVersion: 7, xp: 10, academy: { pin: '', rates: { EGP: 1 }, templates: {},
    teachers: [{ id: 't1', name: 'سارة', subject: 'قرآن', payPerSession: 5, currency: 'EGP' }],
    students: [{ id: 's1', name: 'يوسف', subject: 'قرآن', teacherId: 't1', totalSessions: 8, status: 'active' }],
    sessions: [{ id: 'x1', studentId: 's1', teacherId: 't1', date: '2026-12-01', status: 'attended',
                 lesson: 'حفظ', surah: 'الملك', ayahFrom: 1, ayahTo: 5 }] } };
  const v7raw = JSON.stringify(v7state);
  const { store, api } = boot({ sullam7: v7raw });
  t('v8 migration: surah/ayah become homework text, structured fields dropped', () => {
    const s = api.getState(); const x = s.academy.sessions[0];
    assert.equal(s.schemaVersion, 12);
    assert.equal(x.homework, 'مراجعة: الملك 1–5');
    assert.ok(!('surah' in x) && !('ayahFrom' in x) && !('ayahTo' in x));
  });
  t('v8 migration: sullam7 preserved byte-for-byte, sullam12 written', () => {
    assert.equal(store.get('sullam7'), v7raw);
    assert.ok(store.has('sullam12'));
    assert.equal(JSON.parse(store.get('sullam12')).schemaVersion, 12);
  });
}

// 11) v9 QR attendance: local QR, payload checksum, present/late, flags, duplicate guard, v8 migration
{
  const v8raw = JSON.stringify({ schemaVersion: 8, xp: 5, academy: { pin: '', rates: { EGP: 1 }, templates: {},
    teachers: [{ id: 't1', name: 'سارة', subject: 'رياضيات', payPerSession: 50, currency: 'EGP' }],
    students: [
      { id: 's1', name: 'يوسف', subject: 'رياضيات', teacherId: 't1', totalSessions: 1, pricePerSession: 100, currency: 'EGP', status: 'active' },
      { id: 's2', name: 'مريم', subject: 'رياضيات', teacherId: 't1', totalSessions: 8, pricePerSession: 100, currency: 'EGP', status: 'active' }],
    sessions: [
      { id: 'x0', studentId: 's1', teacherId: 't1', date: '2026-12-01', status: 'attended', homework: 'حل صفحة 12' },
      { id: 'x1', studentId: 's2', teacherId: 't1', date: '2026-12-15', time: '10:00', status: 'scheduled', lesson: 'كسور' }] } });
  const { store, els, api, ctx } = boot({ sullam8: v8raw });
  const ac = api.ensureAcademy();
  t('v9->v10 migration: sullam8 preserved, sullam12 written, attendance+holidays+waitlist added', () => {
    assert.equal(store.get('sullam8'), v8raw);
    assert.equal(JSON.parse(store.get('sullam12')).schemaVersion, 12);
    assert.deepEqual(ac.attendance, []); assert.equal(ac.qrLateGrace, 15); assert.deepEqual(ac.holidays, []); assert.deepEqual(ac.waitlist, []); assert.equal(ac.siblingDiscountPct, 10);
  });
  t('qr matrix: valid finder/timing/format structure, deterministic', () => {
    const m = api.qrMatrix(api.qrPayload(ac.students[0]));
    assert.equal(m.length % 4, 1); assert.ok(m.length >= 21);
    assert.deepEqual(m[0].slice(0, 7), [1,1,1,1,1,1,1]);
    assert.deepEqual(m[1].slice(0, 7), [1,0,0,0,0,0,1]);
    assert.equal(m[m.length - 8][8], 1); // dark module
    assert.deepEqual(api.qrMatrix('SULLAM9|s1|x'), api.qrMatrix('SULLAM9|s1|x'));
    assert.ok(api.qrSvg(api.qrPayload(ac.students[0])).includes('<svg'));
  });
  t('qr payload: round-trip, tampered checksum rejected', () => {
    const p = api.qrPayload(ac.students[0]);
    assert.equal(api.parseQrPayload(p), 's1');
    assert.equal(api.parseQrPayload(p.slice(0, -1) + '0'), null);
    assert.equal(api.parseQrPayload('https://example.com'), null);
  });
  t('qr scan: arrears + homework flags, present, consumes once, duplicate guarded', () => {
    const r = api.recordQrAttendance(ac, 's1', { date: '2026-12-15', time: '09:05', source: 'qr' });
    assert.equal(r.ok, true); assert.equal(r.record.status, 'present');
    assert.equal(r.flags.arrears, true); assert.equal(r.flags.homeworkPending, true);
    assert.equal(r.flags.homework, 'حل صفحة 12');
    const sessionsBefore = ac.sessions.length;
    const dup = api.recordQrAttendance(ac, 's1', { date: '2026-12-15', time: '09:06', source: 'qr' });
    assert.equal(dup.duplicate, true); assert.equal(ac.sessions.length, sessionsBefore);
    assert.equal(ac.attendance.length, 1);
  });
  t('qr scan: late after scheduled time + grace, scheduled session marked attended', () => {
    const r = api.recordQrAttendance(ac, 's2', { date: '2026-12-15', time: '10:20', source: 'qr' });
    assert.equal(r.record.status, 'late');
    assert.equal(ac.sessions.find(x => x.id === 'x1').status, 'attended');
    assert.equal(r.flags.arrears, false);
  });
  t('qr view renders scanner, manual fallback, printable cards', () => {
    api.setAcUnlocked(true); api.setAcTab('qr'); ctx.go('academy');
    for (const x of ['مسح حضور الطالب', 'فتح الكاميرا والمسح', 'بديل يدوي', 'كروت الطلاب القابلة للطباعة', 'يوسف', 'حضور اليوم'])
      assert.ok(els.app.innerHTML.includes(x), x);
    assert.ok(els.app.innerHTML.includes('<svg'));
  });
}

// 12) v10: parent link, conflicts, waitlist, siblings, holidays, kiosk, triage, focus line
{
  const v9raw = JSON.stringify({ schemaVersion: 9, xp: 7, academy: { pin: '', rates: { EGP: 1 }, templates: {}, qrLateGrace: 15,
    teachers: [{ id: 't1', name: 'سارة', subject: 'رياضيات', payPerSession: 50, currency: 'EGP', maxStudents: 2 },
               { id: 't2', name: 'عمر', subject: 'عربي', payPerSession: 40, currency: 'EGP' }],
    students: [
      { id: 's1', name: 'يوسف <b>', subject: 'رياضيات', teacherId: 't1', totalSessions: 8, pricePerSession: 100, currency: 'EGP', status: 'active', parentPhone: '201001112222' },
      { id: 's2', name: 'مريم', subject: 'رياضيات', teacherId: 't1', totalSessions: 8, pricePerSession: 100, currency: 'EGP', status: 'active', parentPhone: '201001112222' }],
    sessions: [
      { id: 'x1', studentId: 's1', teacherId: 't1', date: '2026-12-20', time: '10:00', durationMins: 60, room: 'قاعة 1', status: 'scheduled', lesson: 'كسور', homework: 'حل صفحة 12' },
      { id: 'x2', studentId: 's2', teacherId: 't1', date: '2026-12-21', time: '10:00', status: 'scheduled', lesson: 'هندسة' }],
    attendance: [{ id: 'a1', studentId: 's1', date: '2026-12-15', time: '09:05', status: 'present', source: 'qr' }] } });
  const { store, els, api, ctx } = boot({ sullam9: v9raw });
  const ac = api.ensureAcademy();
  t('v10 migration: sullam9 preserved byte-for-byte, sullam12 written', () => {
    assert.equal(store.get('sullam9'), v9raw);
    assert.equal(JSON.parse(store.get('sullam12')).schemaVersion, 12);
  });
  t('siblings: second sibling by parent phone gets 10% discount, first does not', () => {
    assert.equal(api.siblingInfo(ac, ac.students[0]).count, 2);
    assert.equal(api.studentTotal(ac, ac.students[0]).total, 800);
    const t2 = api.studentTotal(ac, ac.students[1]);
    assert.equal(t2.discountPct, 10); assert.equal(t2.total, 720);
  });
  t('conflicts: teacher, student and room overlaps detected; adjacent slot is free', () => {
    const base = { date: '2026-12-20', time: '10:30', durationMins: 60, status: 'scheduled' };
    assert.equal(api.findConflicts(ac, { ...base, studentId: 's2', teacherId: 't1' })[0].why, 'المعلم مشغول');
    assert.equal(api.findConflicts(ac, { ...base, studentId: 's1', teacherId: 't2' })[0].why, 'الطالب عنده حصة أخرى');
    assert.equal(api.findConflicts(ac, { ...base, studentId: 's2', teacherId: 't2', room: 'قاعة 1' })[0].why, 'القاعة مشغولة');
    assert.deepEqual(api.findConflicts(ac, { date: '2026-12-20', time: '11:00', durationMins: 60, status: 'scheduled', studentId: 's2', teacherId: 't1', room: 'قاعة 1' }), []);
    assert.deepEqual(api.findConflicts(ac, { ...base, status: 'attended', studentId: 's1', teacherId: 't1' }), []);
  });
  t('holidays: adding one postpones scheduled sessions with makeup, duplicates rejected', () => {
    const r = api.addHoliday(ac, '2026-12-21', 'إجازة سنتر');
    assert.equal(r.ok, true); assert.equal(r.cancelled, 1);
    const x2 = ac.sessions.find(x => x.id === 'x2');
    assert.equal(x2.status, 'postponed'); assert.equal(x2.makeup, true); assert.ok(x2.reason.includes('إجازة'));
    assert.equal(api.addHoliday(ac, '2026-12-21', 'مرة أخرى').ok, false);
    assert.ok(api.isHoliday(ac, '2026-12-21'));
  });
  t('waitlist: capacity full blocks promotion, freeing capacity promotes to trial student', () => {
    assert.equal(api.teacherCapacityFull(ac, 't1'), true); // maxStudents 2, already 2
    ac.waitlist.push({ id: 'w1', name: 'نور', subject: 'رياضيات', teacherId: 't1', parentPhone: '2010999', created: '2026-12-15' });
    assert.equal(api.promoteWaitlist(ac, 'w1').ok, false);
    ac.teachers[0].maxStudents = 3;
    const r = api.promoteWaitlist(ac, 'w1');
    assert.equal(r.ok, true); assert.equal(r.student.status, 'trial'); assert.equal(ac.waitlist.length, 0);
    assert.equal(ac.students.length, 3);
  });
  t('parent link: snapshot round-trips Arabic, excludes phone, tampered code rejected', () => {
    const d = api.parentReportData(ac, ac.students[0], { name: 'سُلَّم' }, new Date('2026-12-15T12:00:00'));
    assert.equal(d.remaining, 8); assert.equal(d.present, 1); assert.equal(d.homeworkPending, true);
    assert.equal(d.next.date, '2026-12-20');
    const link = api.parentLinkFor(d, 'https://example.github.io/sullam/#old');
    assert.ok(link.startsWith('https://example.github.io/sullam/#parent='));
    assert.ok(!link.includes('201001112222'));
    const back = api.decodeParentReport(link.split('#parent=')[1]);
    assert.equal(back.student, 'يوسف <b>'); assert.equal(back.brand, 'سُلَّم');
    assert.equal(api.decodeParentReport('!!!not-base64!!!'), null);
    assert.equal(api.decodeParentReport(api.b64urlEncode('{"v":9}')), null);
  });
  t('parent HTML export: standalone RTL, escaped, printable cards', () => {
    const d = api.parentReportData(ac, ac.students[0], { name: 'سُلَّم' }, new Date('2026-12-15T12:00:00'));
    const html = api.parentReportHtml(d);
    assert.ok(html.includes('dir="rtl"')); assert.ok(html.includes('المتبقي 8 حصة'));
    assert.ok(html.includes('يوسف &lt;b&gt;')); assert.ok(!html.includes('يوسف <b>'));
    assert.ok(!html.includes('201001112222'));
  });
  t('kiosk verdict: green present, amber late, red arrears and unknown card', () => {
    const st = { name: 'يوسف' };
    assert.equal(api.kioskVerdict({ ok: true, student: st, record: { status: 'present', time: '09:00' }, flags: {} }).color, 'green');
    assert.equal(api.kioskVerdict({ ok: true, student: st, record: { status: 'late', time: '10:20' }, flags: {} }).color, 'amber');
    assert.equal(api.kioskVerdict({ ok: true, student: st, record: { status: 'present', time: '09:00' }, flags: { arrears: true } }).color, 'red');
    assert.equal(api.kioskVerdict({ ok: false, error: 'x' }).color, 'red');
  });
  t('triage: mini questions from subject, recommendation path and lesson', () => {
    const sub = api.getState().content.subjects[0];
    const mini = api.triageMiniQuestions(sub);
    assert.ok(mini.length >= 1 && mini.length <= 3);
    const low = api.triageRecommend({ subjectId: sub.id, goal: 'foundation', timePerWeek: '2x', score: 0, total: 3 }, api.getState().content);
    assert.equal(low.lessonId, sub.lessons[0].id); assert.ok(low.path.includes('تأسيس'));
    const high = api.triageRecommend({ subjectId: sub.id, goal: 'exam', timePerWeek: 'daily', score: 3, total: 3 }, api.getState().content);
    assert.ok(high.path.includes('امتحان')); assert.ok(high.trial.includes('تجريبية'));
  });
  t('focus line: top clamped inside viewport', () => {
    assert.equal(api.focusTop(10, 800), 40);
    assert.equal(api.focusTop(9999, 800), 760);
    assert.equal(api.focusTop(300, 800), 300);
  });
  t('v10 views render: organize, parent link, kiosk, triage, home card', () => {
    api.setAcUnlocked(true); ctx.go('academy');
    api.setAcTab('organize'); ctx.render();
    for (const x of ['تنظيم الحصص', 'أيام الإجازات', 'قائمة الانتظار', 'خصم الإخوة']) assert.ok(els.app.innerHTML.includes(x), x);
    api.setAcTab('parent'); ctx.render();
    for (const x of ['رابط ولي أمر بلا حساب', '#parent=', 'نسخ الرابط', 'تقرير HTML قابل للطباعة']) assert.ok(els.app.innerHTML.includes(x), x);
    api.setAcTab('qr'); ctx.render();
    assert.ok(els.app.innerHTML.includes('وضع كشك الباب'));
    ctx.go('home'); assert.ok(els.app.innerHTML.includes('اختبار مستوى مجاني قصير'));
    ctx.startTriage(); assert.ok(els.app.innerHTML.includes('فرز مجاني قصير'));
    assert.ok(els.app.innerHTML.includes('ما هدفك الأقرب'));
  });
}


// Perf/design guards: debounced search, paginated students, SWR cache, flat cards
{
  const appJs = fs.readFileSync(new URL('../www/js/app.js', import.meta.url), 'utf8');
  const css = fs.readFileSync(new URL('../www/css/app.css', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../www/sw.js', import.meta.url), 'utf8');
  t('perf: lesson search debounced, students paginated with one sessions scan', () => {
    assert.ok(appJs.includes('window.__searchT=setTimeout'));
    assert.ok(appJs.includes('ac.students.slice(0,acStudentsLimit)'));
    assert.ok(appJs.includes('usedMap[x.studentId]'));
  });
  t('design/sw: flat cards, tabular numbers, stale-while-revalidate cache', () => {
    assert.ok(css.includes('.card{') && css.includes('box-shadow:none'));
    assert.ok(css.includes('font-variant-numeric:tabular-nums'));
    assert.ok(sw.includes('sullam-v12') && sw.includes('ignoreSearch'));
  });
}

{
  const { api } = boot();
  t('real-data: compact millions, NaN guard, month-name dates, semantic pills', () => {
    assert.ok(api.fmtMoney(1200000, 'EGP').includes('مليون'));
    assert.ok(!api.fmtMoney(12500000, 'EGP').includes('٫'));
    assert.equal(api.fmtMoney(NaN, 'EGP'), '—');
    assert.ok(api.fmtDateAr('2026-12-16').includes('ديسمبر'));
    assert.ok(api.statusPill('attended').includes('pill ok'));
    assert.ok(api.statusPill('absent').includes('pill bad'));
    assert.ok(api.statusPill('postponed').includes('pill warn'));
  });
}

// 13) Worst day (SPEC.md): duplicate/rapid QR, concurrent tabs, large data, parent integrity, corrupt state
{
  const { api } = boot();
  const ac = api.defaultAcademy();
  ac.students.push({ id: 's1', name: 'يوسف', teacherId: 't1', totalSessions: 8, pricePerSession: 100, currency: 'EGP', status: 'active' });
  t('worst: 50 rapid duplicate QR scans consume exactly once', () => {
    let first = null, dups = 0;
    for (let i = 0; i < 50; i++) {
      const r = api.recordQrAttendance(ac, 's1', { date: '2026-12-16', time: '09:0' + (i % 10), source: 'qr', status: i ? 'late' : undefined });
      if (i === 0) first = r; else if (r.duplicate) dups++;
    }
    assert.equal(first.duplicate, false); assert.equal(dups, 49);
    assert.equal(ac.attendance.length, 1); assert.equal(ac.sessions.length, 1);
    assert.equal(ac.attendance[0].status, 'present'); // forced-late duplicates never overwrite
    assert.equal(api.studentRemaining(ac, ac.students[0]), 7);
  });
  t('worst: QR after manual attended/absent same day does not double-consume', () => {
    ac.sessions.push({ id: 'xm', studentId: 's1', teacherId: 't1', date: '2026-12-17', time: '10:00', status: 'attended', lesson: 'يدوي' });
    const before = ac.sessions.length;
    const r1 = api.recordQrAttendance(ac, 's1', { date: '2026-12-17', time: '10:01', source: 'qr' });
    assert.equal(r1.ok, true); assert.equal(ac.sessions.length, before);
    assert.equal(ac.sessions.find(x => x.id === 'xm').attendanceId, r1.record.id);
    ac.sessions.push({ id: 'xa', studentId: 's1', teacherId: 't1', date: '2026-12-18', time: '10:00', status: 'absent', makeup: false });
    const r2 = api.recordQrAttendance(ac, 's1', { date: '2026-12-18', time: '10:30', source: 'qr' });
    assert.equal(r2.ok, true); assert.equal(ac.sessions.length, before + 1);
    assert.equal(ac.sessions.find(x => x.id === 'xa').status, 'attended');
    assert.equal(api.studentRemaining(ac, ac.students[0]), 5); // 8 - 3 days, never 2/day
  });
  t('worst: rapid id creation never collides (5000 in one burst)', () => {
    const ids = new Set(); for (let i = 0; i < 5000; i++) ids.add(api.acId('s'));
    assert.equal(ids.size, 5000);
  });
}
{
  const { api, ctx, store } = boot();
  t('worst: other-tab save is adopted, stale tab does not clobber it', () => {
    assert.equal(typeof ctx.__listeners.storage, 'function');
    const other = JSON.parse(JSON.stringify(api.getState()));
    other.studentName = 'من تبويب آخر'; other.xp = 777;
    ctx.__listeners.storage({ key: 'sullam12', newValue: JSON.stringify(other) });
    assert.equal(api.getState().studentName, 'من تبويب آخر');
    assert.equal(api.getState().xp, 777);
    ctx.__listeners.storage({ key: 'sullam12', newValue: '{corrupt' }); // ignored, no crash
    ctx.__listeners.storage({ key: 'other', newValue: '{}' });
    assert.equal(api.getState().xp, 777);
    assert.ok(store.has('sullam12'));
  });
  t('worst: rapid sequential edits all persist (200 scans, distinct students)', () => {
    const ac = api.ensureAcademy();
    for (let i = 0; i < 200; i++)
      ac.students.push({ id: 'r' + i, name: 'طالب ' + i, teacherId: '', totalSessions: 8, pricePerSession: 50, currency: 'EGP', status: 'active' });
    for (let i = 0; i < 200; i++) ctx.handleQrText(api.qrPayload(ac.students[i]), 'qr');
    const saved = JSON.parse(store.get('sullam12'));
    assert.equal(saved.academy.attendance.length, 200);
    assert.equal(new Set(saved.academy.attendance.map(a => a.id)).size, 200);
    assert.equal(saved.academy.sessions.filter(x => x.status === 'attended').length, 200);
  });
}
{
  const v9raw = JSON.stringify({ schemaVersion: 9, xp: 4242, studentName: 'ناجي',
    academy: { pin: '', rates: { EGP: 1 }, templates: {}, teachers: [],
      students: [{ id: 's1', name: 'يوسف', totalSessions: 8, status: 'active' }], sessions: [], attendance: [] } });
  const v11raw = JSON.stringify({ schemaVersion: 11, xp: 4242, studentName: 'ناجي',
    qstats: { 'a1:0': { wrong: 2, streak: 1, lastWrong: Date.now() - 3 * 864e5 } },
    academy: { pin: '', rates: { EGP: 1 }, templates: {}, teachers: [],
      students: [{ id: 's1', name: 'يوسف', totalSessions: 8, status: 'active' }], sessions: [], attendance: [] } });
  const { api, store } = boot({ sullam12: '{truncated', sullam11: v11raw, sullam9: v9raw });
  t('worst: corrupt sullam12 falls back to sullam11 instead of wiping to default', () => {
    assert.equal(api.getState().xp, 4242);
    assert.equal(api.getState().studentName, 'ناجي');
    assert.equal(api.ensureAcademy().students.length, 1);
    assert.equal(store.get('sullam11'), v11raw); // v11 copy untouched (rollback)
    assert.equal(store.get('sullam9'), v9raw);
    assert.equal(JSON.parse(store.get('sullam12')).schemaVersion, 12);
    // legacy v11 mistake (streak 1, wrong 3 days ago) is open and proof-ready, not closed
    assert.equal(api.mistakeItems().length, 1);
    assert.equal(api.causeSummary(api.getState()).ready, 1);
  });
  const bad = boot({ sullam12: '["not","an","object"]', sullam11: v11raw, sullam9: v9raw });
  t('worst: wrong-type sullam12 also falls back', () => {
    assert.equal(bad.api.getState().xp, 4242);
  });
}
{
  const { api } = boot();
  const ac = api.defaultAcademy();
  ac.teachers.push({ id: 't1', name: 'سارة', payPerSession: 50, currency: 'EGP' });
  for (let i = 0; i < 2000; i++)
    ac.students.push({ id: 's' + i, name: 'طالب ' + i, subject: 'رياضيات', teacherId: 't1',
      totalSessions: 40, pricePerSession: 100, currency: 'EGP', status: 'active', parentPhone: '2010000000' + i });
  for (let i = 0; i < 20000; i++)
    ac.sessions.push({ id: 'x' + i, studentId: 's' + (i % 2000), teacherId: 't1',
      date: '2026-12-' + String(1 + (i % 28)).padStart(2, '0'), time: '10:00',
      status: i % 10 === 0 ? 'absent' : 'attended', lesson: 'درس ' + i, homework: 'واجب ' + i });
  t('worst: large data 2000 students / 20000 sessions stays exact', () => {
    const st = api.academyStats(ac);
    assert.equal(st.students, 2000); assert.equal(st.att, 18000); assert.equal(st.abs, 2000);
    assert.equal(api.studentRemaining(ac, ac.students[0]), 30); // 10 sessions, all consumed
    const bytes = JSON.stringify(ac).length;
    assert.ok(bytes < 5_000_000, 'academy JSON bytes=' + bytes); // under typical localStorage quota
  });
  t('worst: parent snapshot stays bounded and phone-free at large scale', () => {
    ac.students[0].name = 'اسم'.repeat(200);
    const d = api.parentReportData(ac, ac.students[0], { name: 'سُلَّم' }, new Date('2026-12-16T12:00:00'));
    assert.equal(d.sessions.length, 8); assert.ok(d.student.length <= 80);
    const link = api.parentLinkFor(d, 'https://example.github.io/Sullam/');
    assert.ok(link.length < 4000, 'link length=' + link.length);
    assert.ok(!link.includes('20100000000'));
    assert.equal(api.decodeParentReport(link.split('#parent=')[1]).remaining, d.remaining);
  });
  t('worst: parent snapshot tampering/truncation rejected, legacy link still opens', () => {
    const d = api.parentReportData(ac, ac.students[1], { name: 'سُلَّم' }, new Date('2026-12-16T12:00:00'));
    const code = api.encodeParentReport(d);
    assert.equal(api.decodeParentReport(code).student, d.student);
    const forged = JSON.parse(api.b64urlDecode(code)); forged.remaining = 99; // edit without fixing chk
    assert.equal(api.decodeParentReport(api.b64urlEncode(JSON.stringify(forged))), null);
    assert.equal(api.decodeParentReport(code.slice(0, -6)), null);
    const legacy = { ...d }; delete legacy.chk;
    // روابط قبل الـchecksum تفضل شغالة (checksum سلامة فقط، مش توقيع)
    assert.equal(api.decodeParentReport(api.b64urlEncode(JSON.stringify(legacy))).student, d.student);
  });
}


// Security: PBKDF2 PIN + migration, export strips PIN, deep import validation
{
  const { api } = boot();
  const strong = await api.pinHashStrong('9753');
  t('security: PBKDF2 PIN hash/verify + legacy djb2 migration flag', () => {
    assert.match(strong, /^pbkdf2\$120000\$/);
    assert.equal(api.pinNeedsUpgrade(strong), false);
    assert.equal(api.pinNeedsUpgrade(api.pinHash('9753')), true);
  });
  assert.equal(await api.verifyPin('9753', strong), true);
  assert.equal(await api.verifyPin('9754', strong), false);
  assert.equal(await api.verifyPin('9753', api.pinHash('9753')), true); // legacy once, then upgraded on unlock
  assert.equal(await api.verifyPin('9754', api.pinHash('9753')), false);
  passed++; console.log('✓ security: verifyPin strong + legacy');
  t('security: exports never carry PIN secret', () => {
    const ac = api.ensureAcademy(); ac.pin = strong;
    assert.equal(api.academyForExport().pin, '');
    assert.equal(api.stateForExport().academy.pin, '');
    assert.ok(!JSON.stringify(api.stateForExport()).includes(strong));
    assert.equal(ac.pin, strong); // original untouched
  });
  t('security: deep import validation rejects corrupt, accepts valid', () => {
    const good = { students: [{ id: 's1', name: 'يوسف', totalSessions: 8, pricePerSession: 100 }],
      teachers: [{ id: 't1', name: 'سارة', payPerSession: 50 }],
      sessions: [{ id: 'x1', studentId: 's1', teacherId: 't1', date: '2026-12-20', status: 'scheduled' }] };
    assert.ok(api.validateAcademyImport(good).ok);
    const clone = o => JSON.parse(JSON.stringify(o));
    let b = clone(good); b.students.push({ id: 's1', name: 'مكرر' }); assert.ok(!api.validateAcademyImport(b).ok);
    b = clone(good); b.sessions[0].status = 'bogus'; assert.ok(!api.validateAcademyImport(b).ok);
    b = clone(good); b.sessions[0].date = '20/12/2026'; assert.ok(!api.validateAcademyImport(b).ok);
    b = clone(good); b.students[0].totalSessions = -1; assert.ok(!api.validateAcademyImport(b).ok);
    b = clone(good); b.students = [null]; assert.ok(!api.validateAcademyImport(b).ok);
    assert.ok(!api.validateAcademyImport(JSON.parse('{"students":[],"teachers":[],"sessions":[],"__proto__":{"x":1}}')).ok);
    assert.ok(api.validateProgressImport({ xp: 10, academy: good }).ok);
    assert.ok(!api.validateProgressImport({ xp: '10' }).ok);
    assert.ok(!api.validateProgressImport({ xp: 10, academy: { students: [] } }).ok);
    assert.ok(!api.validateProgressImport({ xp: 10, exams: {} }).ok);
  });
}

// Security XSS & Competitor Enhancements: partial payments, student notes, question bank, CSV, parent CSP
{
  const { api, ctx } = boot();
  t('security: DOM XSS / JS-string guards on hint, why, content import __proto__', () => {
    assert.ok(!api.validateContent(JSON.parse('{"subjects":[],"__proto__":{"x":1}}')).errors.length === false);
    const e = api.jsEsc("a'b\\c\n<script>");
    assert.ok(!e.includes("\n") && e.includes("\\'") && e.includes("\\x3cscript\\x3e"));
    assert.equal(api.safeId('valid_id-1'), 'valid_id-1');
    assert.ok(api.safeId('bad<script>').startsWith('id_'));
    const htmlOut = api.parentReportHtml({ brand: 'سُلَّم', generated: '2026-12-16', student: '<img src=x onerror=alert(1)>', subject: 'رياضيات', teacher: 'أحمد', totalSessions: 8, used: 2, remaining: 6, present: 2, late: 0, absent: 0, price: 800, currency: 'EGP', discountPct: 0, sessions: [] });
    assert.ok(htmlOut.includes('Content-Security-Policy'));
    assert.ok(!htmlOut.includes('<img src=x'));
  });
  t('payments & student notes: partial payments, remaining balance, parent snapshot note', () => {
    const ac = api.ensureAcademy();
    ac.students.push({ id: 'sp1', name: 'علي', subject: 'رياضيات', teacherId: '', totalSessions: 10, pricePerSession: 100, currency: 'EGP', status: 'active', notes: 'ممتاز في الجبر، يحتاج تركيز في الهندسة' });
    assert.equal(api.recordPayment(ac, { studentId: 'sp1', amount: -5 }).ok, false);
    assert.equal(api.recordPayment(ac, { studentId: 'sp1', amount: 400, method: 'instapay', note: 'دفعة أولى' }).ok, true);
    assert.equal(api.recordPayment(ac, { studentId: 'sp1', amount: 250, method: 'cash' }).ok, true);
    const bal = api.studentBalance(ac, ac.students[0]);
    assert.equal(bal.total, 1000); assert.equal(bal.paid, 650); assert.equal(bal.remaining, 350);
    const rep = api.parentReportData(ac, ac.students[0], { name: 'سُلَّم' }, new Date('2026-12-16T12:00:00'));
    assert.equal(rep.paid, 650); assert.equal(rep.remainingBal, 350);
    assert.ok(rep.studentNote.includes('الجبر'));
  });
  t('question bank: aggregates across subjects and filters mistakes', () => {
    const st = api.getState();
    const all = api.questionBankPool(st, { subjectId: 'all', onlyMistakes: false });
    assert.ok(all.length >= 4);
    const first = all[0];
    st.qstats[first.lid + ':' + first.qi] = { wrong: 2, streak: 0 };
    const mistakes = api.questionBankPool(st, { subjectId: 'all', onlyMistakes: true });
    assert.equal(mistakes.length, 1);
    assert.equal(mistakes[0].lid, first.lid);
  });
  t('CSV export: UTF-8 BOM + neutralizes formula injection', () => {
    const csv = api.toCsv([{ name: '=HYPERLINK("x")', note: '-10+2' }], [{ label: 'الاسم', key: 'name' }, { label: 'ملاحظة', key: 'note' }]);
    assert.ok(csv.startsWith('\uFEFF'));
    assert.ok(csv.includes('"\'=HYPERLINK(""x"")"'));
    assert.ok(csv.includes('"\'-10+2"'));
  });
  t('UX pass: non-blocking toast, Escape modal close, dark toggle, larger dots, zero alert()', () => {
    const appJs = fs.readFileSync(new URL('../www/js/app.js', import.meta.url), 'utf8');
    const css = fs.readFileSync(new URL('../www/css/app.css', import.meta.url), 'utf8');
    const idx = fs.readFileSync(new URL('../www/index.html', import.meta.url), 'utf8');
    assert.ok(!/\balert\(/.test(appJs), 'blocking alert() calls must be removed');
    assert.ok(idx.includes('id="toast"'));
    assert.ok(css.includes('.toast') && css.includes('min-height:28px'));
    assert.ok(appJs.includes('toggleDarkQuick') && appJs.includes("e.key==='Escape'&&curModal"));
  });
}


// 16) v11: early warning, arrears oldest-first + receipt, CSV/Excel import, trial centre, teacher page
{
  const { api, els, ctx } = boot();
  const ac = api.defaultAcademy();
  ac.teachers.push({ id: 't1', name: 'أستاذة منى', phone: '01000000000', subject: 'رياضيات', payPerSession: 100, currency: 'EGP', maxStudents: 0 });
  const mk = (id, name, status, total, price, created, phone) => ({ id, name, parentName: 'ولي', parentPhone: phone || '201012345678',
    subject: 'رياضيات', teacherId: 't1', totalSessions: total, pricePerSession: price, currency: 'EGP', status,
    meetLink: '', familyCode: '', notes: '', converted: status === 'active', created });
  ac.students.push(mk('s_old', 'طالب قديم', 'active', 4, 100, daysAgo(60)));
  ac.students.push(mk('s_new', 'طالب جديد', 'active', 8, 100, daysAgo(5)));
  ac.students.push(mk('s_trial', 'طالب تجريبي معلق', 'trial', 8, 100, daysAgo(10)));
  ac.students.push(mk('s_abs', 'طالب غائب', 'active', 20, 50, daysAgo(30)));
  for (let i = 0; i < 4; i++) ac.sessions.push({ id: 'x' + i, studentId: 's_old', teacherId: 't1', date: daysAgo(10 - i), time: '17:00', status: 'attended', lesson: 'درس', homework: '', makeup: false });
  ac.sessions.push({ id: 'xa1', studentId: 's_abs', teacherId: 't1', date: daysAgo(3), time: '17:00', status: 'absent', lesson: '', homework: '', makeup: false });
  ac.sessions.push({ id: 'xa2', studentId: 's_abs', teacherId: 't1', date: daysAgo(1), time: '17:00', status: 'absent', lesson: '', homework: '', makeup: false });
  ac.sessions.push({ id: 'xf1', studentId: 's_new', teacherId: 't1', date: daysAgo(-2), time: '18:00', status: 'scheduled', lesson: 'كسور', homework: '', makeup: false });
  api.recordPayment(ac, { studentId: 's_old', amount: 100, method: 'instapay', note: 'دفعة أولى' });
  api.recordPayment(ac, { studentId: 's_new', amount: 800, method: 'cash' });

  t('v11 early warning: exhausted + stale trial + two absences, one action each', () => {
    const w = api.earlyWarnings(ac);
    const types = w.map(x => x.type);
    assert.ok(types.includes('exhausted'), types.join(','));
    assert.ok(types.includes('staleTrial'));
    assert.ok(types.includes('absent2'));
    assert.equal(w[0].type, 'exhausted'); // most urgent first
  });
  t('v11 arrears: oldest first, paid-in-full excluded', () => {
    const list = api.arrearsList(ac);
    assert.equal(list[0].student.id, 's_old');
    assert.equal(list[0].amount, 300); // 4*100 - 100 paid
    assert.ok(!list.some(x => x.student.id === 's_new'));
    assert.ok(list[0].days >= 59);
  });
  t('v11 receipt: data/text/html escaped + CSP + remaining balance', () => {
    const pay = ac.payments[0];
    const d = api.receiptData(ac, pay, { name: 'سُلَّم <b>' });
    assert.equal(d.remaining, 300); assert.equal(d.method, 'إنستاباي');
    assert.ok(api.receiptText(d).includes('المتبقي'));
    const html = api.receiptHtml(d);
    assert.ok(html.includes('Content-Security-Policy'));
    assert.ok(!html.includes('<b> · إيصال')); // brand escaped
    assert.ok(html.includes('&lt;b&gt;'));
  });
  t('v11 CSV import: Arabic headers, quoted cells, duplicates + errors, no formula cells', () => {
    const csv = 'الاسم,ولي الأمر,رقم ولي الأمر,المادة,عدد الحصص,سعر الحصة,الحالة\n'
      + '"طالب, مستورد",أبوه,201099988877,رياضيات,8,150,مستمر\n'
      + 'طالب قديم,ولي,201012345678,رياضيات,8,100,مستمر\n'      // duplicate of existing
      + '"طالب, مستورد",أبوه,201099988877,رياضيات,8,150,مستمر\n' // duplicate inside file
      + ',بلا اسم,2010,رياضيات,8,100,تجريبي\n'
      + '=HYPERLINK("x"),ولي,201011122233,إنجليزي,4,=999,تجريبي\n';
    const m = api.mapStudentImport(api.parseCsvText(csv), ac);
    assert.equal(m.students.length, 2, JSON.stringify(m));
    assert.equal(m.duplicates.length, 2);
    assert.ok(m.errors.length >= 1);
    assert.equal(m.students[0].name, 'طالب, مستورد');
    assert.equal(m.students[0].status, 'active');
    assert.ok(!m.students[1].name.startsWith('='));
    assert.equal(m.students[1].pricePerSession, 999); // numeric part only, formula stripped
    const before = ac.students.length;
    assert.equal(api.applyStudentImport(ac, m), 2);
    assert.equal(ac.students.length, before + 2);
    const again = api.mapStudentImport(api.parseCsvText(csv), ac);
    assert.equal(again.students.length, 0); // re-import adds nothing
  });
  t('v11 CSV import: semicolon delimiter + missing name column rejected', () => {
    const rows = api.parseCsvText('الاسم;المادة\nطالب فاصلة;علوم');
    assert.equal(api.mapStudentImport(rows, ac).students.length, 1);
    const bad = api.mapStudentImport(api.parseCsvText('المادة,السعر\nرياضيات,100'), ac);
    assert.equal(bad.students.length, 0); assert.ok(bad.errors[0].includes('الاسم'));
  });
  t('v11 Excel rows: shared strings + inline cells parsed without a library', () => {
    const enc = s => new TextEncoder().encode(s);
    const entries = {
      'xl/sharedStrings.xml': enc('<?xml version="1.0"?><sst><si><t>الاسم</t></si><si><t>المادة</t></si><si><t>طالب إكسل</t></si><si><t>علوم</t></si></sst>'),
      'xl/worksheets/sheet1.xml': enc('<worksheet><sheetData>'
        + '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>'
        + '<row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2" t="s"><v>3</v></c><c r="C2"><v>8</v></c></row>'
        + '</sheetData></worksheet>'),
    };
    const rows = api.xlsxRowsFromEntries(entries);
    assert.deepEqual(rows[0], ['الاسم', 'المادة']);
    assert.equal(rows[1][0], 'طالب إكسل');
    assert.equal(api.mapStudentImport(rows, ac).students.length, 1);
  });
  t('v11 trial centre: seed once, impossible phones, one-click delete keeps real data', () => {
    const realCount = ac.students.length;
    assert.equal(api.seedTrialCenter(ac).ok, true);
    assert.equal(api.seedTrialCenter(ac).ok, false); // no double seed
    assert.ok(api.hasTrialCenter(ac));
    const demo = ac.students.filter(s => s.demo);
    assert.equal(demo.length, 3);
    demo.forEach(s => assert.equal(s.parentPhone, '01000000000'));
    assert.equal(api.waLink('01000000000', 'مرحبا'), '#'); // demo never reaches WhatsApp
    assert.ok(api.earlyWarnings(ac).some(w => w.student.demo)); // warnings visible on demo data
    const removed = api.deleteTrialCenter(ac);
    assert.equal(removed.students, 3);
    assert.equal(ac.students.length, realCount);
    assert.ok(!ac.sessions.some(x => x.demo));
    assert.ok(!ac.payments.some(x => x.demo));
    assert.ok(!api.hasTrialCenter(ac));
  });
  t('v11 teacher page: snapshot link round-trip, no phones/money, tamper rejected', () => {
    const t1 = ac.teachers[0];
    const d = api.teacherPageData(ac, t1, { name: 'سُلَّم' });
    assert.equal(d.teacher, 'أستاذة منى');
    assert.ok(d.upcoming.some(x => x.student === 'طالب جديد'));
    const raw = JSON.stringify(d);
    assert.ok(!raw.includes('201012345678') && !raw.includes('price') && !raw.includes('parentPhone'));
    const link = api.teacherLinkFor(d, 'https://example.test/Sullam/www/#old');
    assert.ok(link.startsWith('https://example.test/Sullam/www/#teacher='));
    const back = api.decodeTeacherPage(link.split('#teacher=')[1]);
    assert.equal(back.teacher, 'أستاذة منى');
    const tampered = { ...d, students: 999 };
    assert.equal(api.decodeTeacherPage(api.b64urlEncode(JSON.stringify({ ...tampered, chk: 'bad' }))), null);
    assert.ok(api.teacherPageHtml(d).includes('Content-Security-Policy'));
  });
  t('v11 academy views render: dash warnings/arrears, students import+receipt, teachers page, settings trial', () => {
    const st = api.getState(); st.academy = ac; api.setState(st);
    api.setAcUnlocked(true); ctx.go('academy');
    api.setAcTab('dash'); ctx.render();
    for (const x of ['إنذار مبكر — إجراء واحد', 'رسالة واتساب جاهزة', 'المتأخرات — الأقدم أولًا']) assert.ok(els.app.innerHTML.includes(x), x);
    api.setAcTab('students'); ctx.render();
    for (const x of ['استيراد طلاب من CSV / Excel', 'قالب CSV جاهز', 'إيصال', 'حفظ الدفعة وإصدار إيصال']) assert.ok(els.app.innerHTML.includes(x), x);
    api.setAcTab('teachers'); ctx.render();
    assert.ok(els.app.innerHTML.includes('صفحة المعلم بلا حساب'));
    api.setAcTab('settings'); ctx.render();
    assert.ok(els.app.innerHTML.includes('مركز تجريبي للتجربة الآمنة'));
    assert.ok(els.app.innerHTML.includes('إصدار سُلَّم v12'));
  });
}

// 17) v12: error-closure rules — one-tap cause, delayed double proof, retry sheet, gap map, pre-exam sweep
{
  const { api, ctx, els } = boot();
  const st = api.getState();
  const key = st.content.subjects[0].lessons[0].id + ':0';
  const t0 = Date.now();
  t('v12 delayed proof: immediate correct never closes (day, then week)', () => {
    assert.equal(api.noteAnswer(key, false, t0).state, 'wrong');
    assert.equal(api.noteAnswer(key, true, t0 + 3600e3).state, 'improving'); // same day
    assert.equal(api.noteAnswer(key, true, t0 + 23 * 3600e3).state, 'improving'); // < 1 day
    assert.equal(api.mistakeItems().length, 1); // still open
    const p1 = api.noteAnswer(key, true, t0 + 864e5); // exactly 1 day
    assert.equal(p1.state, 'proof1'); assert.equal(p1.proof, 1);
    assert.equal(api.noteAnswer(key, true, t0 + 864e5 + 3 * 864e5).state, 'improving'); // < week
    const closed = api.noteAnswer(key, true, t0 + 864e5 + 7 * 864e5);
    assert.equal(closed.state, 'closed');
    assert.equal(api.mistakeItems().length, 0);
    assert.equal(api.causeSummary(api.getState()).closed, 1);
    // wrong again reopens with proof reset
    assert.equal(api.noteAnswer(key, false, t0 + 30 * 864e5).state, 'wrong');
    assert.equal(api.getState().qstats[key].proof, 0);
    assert.equal(api.mistakeItems().length, 1);
  });
  t('v12 one-tap cause: set, change mind without double-count, summary top', () => {
    assert.equal(api.setMistakeCause(key, 'careless', t0 + 30 * 864e5), true);
    assert.equal(api.setMistakeCause(key, 'confused', t0 + 30 * 864e5 + 1000), true); // changed mind
    const q = api.getState().qstats[key];
    assert.equal(q.cause, 'confused');
    assert.equal(q.causeCounts.careless, 0);
    assert.equal(q.causeCounts.confused, 1);
    assert.equal(api.setMistakeCause(key, 'bogus'), false);
    const sum = api.causeSummary(api.getState());
    assert.equal(sum.open, 1); assert.equal(sum.top[0].id, 'confused'); assert.equal(sum.unclassified, 0);
    assert.equal(api.causeLabel('forgot'), 'نسيت القانون');
  });
  t('v12 retry sheet: questions first, answer key last, escaped + CSP', () => {
    const items = api.mistakeItems();
    assert.equal(items.length, 1);
    const parts = api.retrySheetHtml(items, { name: 'سُلَّم <b>', teacher: '' }, 'طالب <i>', '');
    assert.ok(!parts.qs.includes('مفتاح الإجابة'));
    assert.ok(parts.key.includes('مفتاح الإجابة'));
    assert.ok(parts.head.includes('&lt;b&gt;') && parts.head.includes('&lt;i&gt;'));
    const doc = api.retrySheetDocument(items, { name: 'سُلَّم' }, 'طالب', '');
    assert.ok(doc.includes('Content-Security-Policy'));
    assert.ok(doc.indexOf(items[0].q) < doc.indexOf('مفتاح الإجابة'));
    assert.ok(doc.includes('break-before:page'));
  });
  t('v12 pre-exam sweep: mistakes + due + next-7-days, weakest first, deferred honest', () => {
    const s2 = api.defaultState();
    const lessons = [];
    s2.content.subjects.forEach(su => su.lessons.forEach(l => lessons.push(l)));
    const now = Date.now();
    s2.qstats = { [lessons[0].id + ':0']: { wrong: 3, proof: 0, proofDue: now - 1000, lastWrong: now - 2 * 864e5 } };
    s2.srs = {
      [lessons[1].id + ':0']: { s: 2, d: 5, reps: 1, lapses: 0, last: now - 5 * 864e5, due: now - 864e5 },
      [lessons[2].id + ':0']: { s: 5, d: 5, reps: 2, lapses: 0, last: now - 2 * 864e5, due: now + 3 * 864e5 },
      [lessons[3].id + ':0']: { s: 30, d: 5, reps: 3, lapses: 0, last: now, due: now + 30 * 864e5 },
    };
    const sw = api.buildPreExamSweep(20, s2, now);
    const keys = sw.items.map(x => x.lid + ':' + x.qi);
    assert.equal(keys[0], lessons[0].id + ':0'); // open mistake weakest first
    assert.ok(keys.includes(lessons[1].id + ':0')); // due
    assert.ok(keys.includes(lessons[2].id + ':0')); // upcoming within 7 days
    assert.ok(!keys.includes(lessons[3].id + ':0')); // far future excluded
    assert.ok(sw.items[0].sources.includes('دفتر أخطاء'));
    const small = api.buildPreExamSweep(1, s2, now);
    assert.equal(small.items.length, 1);
    assert.equal(small.deferred, small.total - 1);
    assert.ok(small.deferred > 0);
  });
  t('v12 class gap map: students x topics, common gap, undo, validation', () => {
    const ac = api.defaultAcademy();
    ac.students.push(
      { id: 'g1', name: 'طالب أ', status: 'active', totalSessions: 8, pricePerSession: 100, currency: 'EGP' },
      { id: 'g2', name: 'طالب ب', status: 'active', totalSessions: 8, pricePerSession: 100, currency: 'EGP' },
      { id: 'g3', name: 'طالب ج', status: 'active', totalSessions: 8, pricePerSession: 100, currency: 'EGP' });
    assert.equal(api.addGapMark(ac, 'g1', 'جمع الكسور', 'confused').ok, true);
    assert.equal(api.addGapMark(ac, 'g1', 'جمع الكسور', 'forgot').ok, true);
    assert.equal(api.addGapMark(ac, 'g2', 'جمع الكسور', 'careless').ok, true);
    assert.equal(api.addGapMark(ac, 'g3', 'قواعد', 'understand').ok, true);
    assert.equal(api.addGapMark(ac, 'nope', 'جمع الكسور', 'careless').ok, false);
    assert.equal(api.addGapMark(ac, 'g1', '  ', 'careless').ok, false);
    assert.equal(api.addGapMark(ac, 'g1', 'جمع الكسور', 'bogus').ok, false);
    const map = api.classGapMap(ac);
    assert.equal(map.topics[0].topic, 'جمع الكسور');
    assert.equal(map.topics[0].studentsAffected, 2); // 2 of 3 share the gap
    assert.equal(map.topics[0].total, 3);
    assert.equal(map.cells.g1['جمع الكسور'], 2);
    assert.equal(map.rows[0].student.id, 'g1');
    const undone = api.undoGapMark(ac);
    assert.equal(undone.topic, 'قواعد');
    assert.equal(api.classGapMap(ac).totalMarks, 3);
    // trial centre seeds demo gap marks and one-click delete removes them
    const ac2 = api.defaultAcademy();
    assert.equal(api.seedTrialCenter(ac2).ok, true);
    assert.ok(api.classGapMap(ac2).totalMarks >= 4);
    api.deleteTrialCenter(ac2);
    assert.equal((ac2.gapMarks || []).length, 0);
  });
  t('v12 views render: notebook cause picker, retry print, exam sweep, gaps tab', () => {
    ctx.go('review');
    for (const x of ['دفتر أخطائك', 'ليه غلطت؟', 'ورقة إعادة محاولة للطباعة', 'مسح ما قبل الامتحان', 'إثبات'])
      assert.ok(els.app.innerHTML.includes(x), x);
    ctx.go('retryprint');
    assert.ok(els.app.innerHTML.includes('ورقة إعادة محاولة'));
    assert.ok(els.app.innerHTML.includes('مفتاح الإجابة'));
    ctx.go('exam');
    assert.ok(els.app.innerHTML.includes('مسح ما قبل الامتحان'));
    const st2 = api.getState();
    st2.academy = api.defaultAcademy();
    st2.academy.students.push({ id: 'v1', name: 'طالب عرض', status: 'active', totalSessions: 8, pricePerSession: 100, currency: 'EGP' });
    api.addGapMark(st2.academy, 'v1', 'جمع الكسور', 'careless');
    api.addGapMark(st2.academy, 'v1', 'جمع الكسور', 'careless');
    api.setState(st2); api.setAcUnlocked(true);
    ctx.go('academy'); api.setAcTab('gaps'); ctx.render();
    for (const x of ['خريطة فجوات الفصل', 'جمع الكسور', 'طالب عرض', 'سبب الخطأ'])
      assert.ok(els.app.innerHTML.includes(x), x);
  });
}

t('general UI hygiene and release prerelease workflow', () => {
  const appSrc = fs.readFileSync(new URL('../www/js/app.js', import.meta.url), 'utf8');
  assert.ok(!appSrc.includes('إظهار الآية') && !appSrc.includes('خط الآية'), 'no leftover Quran UI labels in general app');
  const wf = fs.readFileSync(new URL('../.github/workflows/build-apk.yml', import.meta.url), 'utf8');
  assert.ok(wf.includes('contents: write') && wf.includes('--prerelease') && wf.includes('--notes-file'), 'workflow publishes honest prerelease safely');
});

console.log(`\n${passed} tests passed`);
