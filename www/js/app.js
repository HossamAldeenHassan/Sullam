
'use strict';
/* سُلَّم v5 — ملف واحد أوفلاين، بلا مكتبات خارجية. نقاط كفاءة + مراجعة مختلطة + تجميد سلسلة + ملخص أسبوعي. */
/* المحتوى الافتراضي في js/data.js */
/* ---------- الحالة والترحيل من v2 ---------- */
function todayKey(d){d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function defaultState(){return{schemaVersion:5,freezes:1,bestStreak:0,lastGrace:null,lastFreezeAward:0,freezeLog:[],streakNote:'',daily:{},compHistory:{},studentName:'',grade:'',brand:{name:'سُلَّم',tagline:'تعلّم يصعد بك، درجة درجة',teacher:'',theme:''},xp:0,level:1,streak:0,done:{},dark:false,hc:false,rm:false,spaced:false,fs:16,reminder:'18:37',dailyGoal:50,content:SAMPLE,titles:[],srs:{},mastery:{},progress:{},activity:{},stats:{answered:0,correct:0,reviews:0,retained:0},backup:null,lastDay:null,exams:[],certificates:[],history:[],qstats:{}}}
let S;
try{
  const v5=JSON.parse(localStorage.getItem('sullam5')||'null');
  const v4=JSON.parse(localStorage.getItem('sullam4')||'null');
  const v3=JSON.parse(localStorage.getItem('sullam3')||'null');
  const v2=JSON.parse(localStorage.getItem('sullam2')||'null');
  S=Object.assign(defaultState(),v5||v4||v3||v2||{}); /* نسخ لا نقل: sullam4 وsullam3 يبقيان سليمين للرجوع */
  if(v2&&!v3){/* ترحيل: المحتوى القديم بلا أنواع أسئلة جديدة يبقى صالحًا، والأسئلة القديمة تُعامل اختيارًا من متعدد */}
}catch(e){S=defaultState()}
S.srs=S.srs||{};S.mastery=S.mastery||{};S.progress=S.progress||{};S.activity=S.activity||{};
S.stats=Object.assign({answered:0,correct:0,reviews:0,retained:0},S.stats||{});
S.brand=Object.assign({name:'سُلَّم',tagline:'تعلّم يصعد بك، درجة درجة',teacher:'',theme:''},S.brand||{});
S.exams=S.exams||[];S.certificates=S.certificates||[];S.history=S.history||[];S.qstats=S.qstats||{};S.studentName=S.studentName||'';S.grade=S.grade||'';
S.schemaVersion=5;if(S.freezes==null)S.freezes=1;S.bestStreak=Math.max(S.bestStreak||0,S.streak||0);S.freezeLog=S.freezeLog||[];S.daily=S.daily||{};S.compHistory=S.compHistory||{};
const save=()=>{try{const ck=todayKey();S.compHistory=S.compHistory||{};S.compHistory[ck]=competence(S).score;
  [S.compHistory,S.daily||{}].forEach(o=>{const ks=Object.keys(o).sort();while(ks.length>200)delete o[ks.shift()]});
  localStorage.setItem('sullam5',JSON.stringify(S))}catch(e){announce('تعذّر الحفظ: مساحة التخزين ممتلئة، صدّر نسخة احتياطية من حسابي')}};
let view='home',curSub=null,curLesson=null,hideVerse=false,vsize=22,searchQ='',readAll=false;
let flashFlip=false,matchSel=null,pendingImport=null,importReport=null,showKey=false,importText='';
let Q=null; /* جلسة اختبار */
let E=null,examTimer=null,certData=null; /* جلسة امتحان مؤقت */
let M=null; /* جلسة مراجعة مختلطة v5 */
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function announce(t){const el=$('live');if(el)el.textContent=t}
function addXP(n){S.xp+=n;const k=todayKey();S.activity[k]=(S.activity[k]||0)+n;
  if(S.lastDay!==k){const r=computeStreak(S,k);
    S.streak=r.streak;S.freezes=r.freezes;S.lastGrace=r.lastGrace;S.bestStreak=r.bestStreak;S.lastFreezeAward=r.lastFreezeAward;S.lastDay=k;
    S.streakNote=r.event==='freeze'?'🧊 استُخدم تجميد لحماية سلسلتك عن يوم غياب — واصل بهدوء.'
      :r.event==='grace'?'🌿 يوم سماح شهري حمى سلسلتك — الغياب يومًا لا يمحو تقدمك.'
      :r.event==='reset'?'🌱 بداية سلسلة جديدة اليوم — تقدمك وإتقانك محفوظان، بلا لوم.'
      :r.awarded?'🧊 كسبت تجميد سلسلة جديدًا (عندك '+S.freezes+') ليحميك في يوم غياب قادم.':'';
    if(r.event==='freeze'||r.event==='grace'){S.freezeLog=(S.freezeLog||[]).concat([{date:k,missed:r.missed,usedFreezes:r.usedFreezes,usedGrace:r.usedGrace}]).slice(-50)}}
  S.level=1+Math.floor(S.xp/1000);save()}
function findSub(id){return S.content.subjects.find(x=>x.id===id)}
function findLesson(sid,lid){const s=findSub(sid);return s?s.lessons.find(x=>x.id===lid):null}
function allLessons(){const out=[];S.content.subjects.forEach(s=>s.lessons.forEach(l=>out.push({s,l})));return out}

/* ---------- الإتقان (مستويات على نهج Khan، بصياغة أصلية) ---------- */
const MASTERY=['لم يبدأ','حاول','مألوف','متقن','متمكّن'];
function masteryLevel(lid){const m=S.mastery[lid];if(!m||!m.attempts)return S.done[lid]?1:0;
  if(m.best>=90)return 4;if(m.best>=80)return 3;if(m.best>=60)return 2;return 1}
function masteryStars(lid){const n=masteryLevel(lid);return '★'.repeat(n)+'☆'.repeat(4-n)}
function subjectMastery(s){if(!s.lessons.length)return 0;
  return Math.round(s.lessons.reduce((a,l)=>a+masteryLevel(l.id),0)/(s.lessons.length*4)*100)}
function lessonUnlocked(s,idx){if(idx===0)return true;const prev=s.lessons[idx-1];
  return !!(S.done[prev.id]||masteryLevel(prev.id)>=2)}

/* ---------- تطبيع عربي لإجابات ملء الفراغ ---------- */
function normAr(s){return String(s||'').trim().toLowerCase()
  .replace(/[ً-ٰٟ]/g,'')           /* تشكيل */
  .replace(/[إأآا]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي')
  .replace(/[.,،؛:!?؟«»"']/g,'').replace(/\s+/g,' ')}
function fillCorrect(q,val){const v=normAr(val);if(!v)return false;
  return (q.answers||[]).some(a=>normAr(a)===v)}

/* ---------- مراجعة متباعدة: نموذج DSR مبسّط مستوحى من FSRS (أصلي، ليس نسخًا) ----------
   D صعوبة 1..10 · S استقرار بالأيام (الزمن حتى تهبط قابلية الاسترجاع إلى 90%)
   R(t) = (1 + t/(9S))^-1  → عند t=S تكون R=0.9 تمامًا. الفاصل التالي = S عند هدف احتفاظ 90%. */
function retrievability(card,now){if(!card||!card.last||!card.s)return 1;
  const t=Math.max(0,(now-card.last)/864e5);return Math.pow(1+t/(9*card.s),-1)}
function fsrsNext(card,rating,now){ /* rating: 0 نسيتها 1 صعبة 2 جيدة 3 سهلة */
  now=now||Date.now();const c=Object.assign({s:0,d:5,reps:0,lapses:0,last:0,due:now},card||{});
  const R=c.reps?retrievability(c,now):1;
  if(rating===0){c.lapses++;c.d=Math.min(10,c.d+1.2);c.s=Math.max(.3,(c.s||1)*.35);
    c.due=now+10*60e3;c.state='relearning'}
  else if(!c.reps){c.s=[0,1.2,3,7][rating];c.d=[0,6.5,5,3.5][rating];
    c.due=now+c.s*864e5;c.state='review'}
  else{const growth=[0,1.25,1.9+(1-R)*1.2,2.8+(1-R)*1.2][rating];
    c.s=Math.min(365,c.s*growth*((11-c.d)/10+.4));
    c.d=Math.max(1,Math.min(10,c.d+[0,.6,-.15,-.7][rating]));
    const fuzz=1+((c.reps*37)%11-5)/100; /* اهتزاز حتمي ±5% حتى لا تتكدس البطاقات */
    c.due=now+c.s*fuzz*864e5;c.state='review'}
  c.reps++;c.last=now;return c}
function fmtInterval(ms){const m=ms/6e4;if(m<90)return Math.round(m)+' دقيقة';
  const h=m/60;if(h<36)return Math.round(h)+' ساعة';const d=h/24;
  if(d<30)return (Math.round(d*10)/10)+' يوم';return Math.round(d/30)+' شهر'}

/* ---------- بطاقات المراجعة من كل أنواع الأسئلة ---------- */
function answerText(q){const t=q.type||'mcq';
  if(t==='fill')return (q.answers||[])[0]||'';
  if(t==='tf')return q.a?'صح':'خطأ';
  if(t==='order')return (q.items||[]).join(' ← ');
  return (q.o||[])[q.a]||''}
function allCards(){const out=[];S.content.subjects.forEach(su=>su.lessons.forEach(l=>(l.quiz||[]).forEach((q,i)=>
  out.push({k:l.id+':'+i,q:q.q,a:answerText(q),lesson:l.title,sub:su.name}))));
  return out.filter(c=>c.q&&c.a)}
function dueCards(){const now=Date.now();
  return allCards().filter(c=>{const st=S.srs[c.k];return !st||st.due<=now})
    .sort((a,b)=>retrievability(S.srs[a.k],now)-retrievability(S.srs[b.k],now))}
function forecast(){const days=[0,0,0,0,0,0,0];const now=Date.now();
  allCards().forEach(c=>{const st=S.srs[c.k];if(!st){days[0]++;return}
    const d=Math.floor((st.due-now)/864e5);if(d<0)days[0]++;else if(d<7)days[d]++});
  return days}

/* ---------- التحقق من محتوى المعلم/الإدارة ---------- */
const ID_RE=/^[A-Za-z0-9_-]+$/;
function validateContent(d){
  const errors=[],warnings=[];
  if(!d||typeof d!=='object'||!Array.isArray(d.subjects)||!d.subjects.length){
    return{errors:['الجذر يجب أن يكون كائنًا فيه subjects: مصفوفة غير فارغة.'],warnings}}
  const subIds=new Set(),lesIds=new Set();
  d.subjects.forEach((s,si)=>{const sp='subjects['+si+']';
    if(!s||typeof s!=='object'){errors.push(sp+': ليست كائنًا.');return}
    if(!s.id||!ID_RE.test(s.id))errors.push(sp+'.id: مطلوب، حروف إنجليزية/أرقام/-/_ فقط.');
    else if(subIds.has(s.id))errors.push(sp+'.id: مكرر «'+s.id+'».');else subIds.add(s.id);
    if(!s.name||!String(s.name).trim())errors.push(sp+'.name: اسم المادة مطلوب.');
    if(!s.icon)warnings.push(sp+': بلا أيقونة icon (ستظهر 📚).');
    if(!Array.isArray(s.lessons)||!s.lessons.length){errors.push(sp+'.lessons: مصفوفة دروس غير فارغة مطلوبة.');return}
    s.lessons.forEach((l,li)=>{const lp=sp+'.lessons['+li+']';
      if(!l||typeof l!=='object'){errors.push(lp+': ليس كائنًا.');return}
      if(!l.id||!ID_RE.test(l.id))errors.push(lp+'.id: مطلوب بصيغة آمنة.');
      else if(lesIds.has(l.id))errors.push(lp+'.id: مكرر «'+l.id+'» (يجب أن يكون فريدًا عبر كل المواد).');else lesIds.add(l.id);
      if(!l.title||!String(l.title).trim())errors.push(lp+'.title: عنوان الدرس مطلوب.');
      if(l.mins!=null&&(!(l.mins>0)||l.mins>600))errors.push(lp+'.mins: مدة غير منطقية (1..600).');
      if(l.xp!=null&&(!(l.xp>=0)||l.xp>1000))errors.push(lp+'.xp: نقاط غير منطقية (0..1000).');
      if(!Array.isArray(l.objectives)||!l.objectives.length)warnings.push(lp+': بلا أهداف تعلم objectives.');
      if(!Array.isArray(l.blocks)||!l.blocks.length)errors.push(lp+'.blocks: كتل محتوى مطلوبة.');
      else l.blocks.forEach((b,bi)=>{const bp=lp+'.blocks['+bi+']';
        const types=['concept','warn','eq','mind','check','verse','example','summary'];
        if(!b||!types.includes(b.t))errors.push(bp+'.t: نوع غير معروف (المسموح: '+types.join('، ')+').');
        else if(b.t==='check'){if(!b.q||!Array.isArray(b.o)||b.o.length<2)errors.push(bp+': سؤال فحص يحتاج q وخيارين o على الأقل.');
          else if(!(b.a>=0&&b.a<b.o.length))errors.push(bp+'.a: مؤشر الإجابة خارج الخيارات.')}
        else if(!b.x||!String(b.x).trim())errors.push(bp+'.x: نص الكتلة فارغ.')});
      if(!Array.isArray(l.quiz)||!l.quiz.length)warnings.push(lp+': بلا أسئلة quiz — لن يُحتسب إتقان ولا مراجعة.');
      else l.quiz.forEach((q,qi)=>{const qp=lp+'.quiz['+qi+']';
        if(!q||!q.q||!String(q.q).trim()){errors.push(qp+'.q: نص السؤال مطلوب.');return}
        const t=q.type||'mcq';
        if(t==='mcq'){if(!Array.isArray(q.o)||q.o.length<2)errors.push(qp+'.o: خياران على الأقل.');
          else{if(!(q.a>=0&&q.a<q.o.length))errors.push(qp+'.a: مؤشر الإجابة خارج الخيارات.');
            if(new Set(q.o.map(normAr)).size!==q.o.length)warnings.push(qp+': خيارات مكررة بعد التطبيع.')}}
        else if(t==='tf'){if(typeof q.a!=='boolean')errors.push(qp+'.a: في صح/خطأ يجب أن يكون true أو false.')}
        else if(t==='fill'){if(!Array.isArray(q.answers)||!q.answers.filter(a=>String(a).trim()).length)
          errors.push(qp+'.answers: إجابة مقبولة واحدة على الأقل (أضف البدائل الشائعة).')}
        else if(t==='order'){if(!Array.isArray(q.items)||q.items.length<3)errors.push(qp+'.items: 3 عناصر على الأقل بالترتيب الصحيح.');
          else if(new Set(q.items.map(normAr)).size!==q.items.length)errors.push(qp+'.items: عناصر مكررة تربك الترتيب.')}
        else errors.push(qp+'.type: نوع سؤال غير معروف «'+t+'» (mcq/tf/fill/order).');
        if(!q.why)warnings.push(qp+': بلا شرح why — الشرح بعد الإجابة يرفع التعلم.')});
    })});
  return{errors,warnings}}
function contentStats(d){let lessons=0,questions=0,types={};
  (d.subjects||[]).forEach(s=>(s.lessons||[]).forEach(l=>{lessons++;
    (l.quiz||[]).forEach(q=>{questions++;const t=q.type||'mcq';types[t]=(types[t]||0)+1})}));
  return{subjects:(d.subjects||[]).length,lessons,questions,types}}

/* ---------- الواجهات ---------- */
function nav(){const items=[['home','🏠 الرئيسية'],['lessons','📚 الدروس'],['review','🃏 المراجعة'],['exam','📝 الامتحان'],['profile','👤 حسابي'],['admin','🛠 الإدارة']];
  const due=dueCards().length;
  $('nav').innerHTML=items.map(([v,l])=>`<button class="${view===v?'on':''}" aria-current="${view===v?'page':'false'}" onclick="go('${v}')">${l}${v==='review'&&due?' ('+due+')':''}</button>`).join('')}
function go(v){view=v;render();const a=$('app');if(a)a.focus({preventScroll:true});window.scrollTo(0,0)}
function head(){const b=S.brand;return `<div class="brand"><div class="logo" aria-hidden="true">${esc((b.name||'س').trim()[0]||'س')}</div><div><h1>${esc(b.name)}</h1><p>${esc(b.tagline)}</p></div></div>`}
function continueTarget(){ /* آخر درس بدأته ولم تكمله، وإلا أول درس غير مكتمل */
  for(const {s,l} of allLessons())if(S.progress[l.id]>0&&!S.done[l.id])return{s,l};
  for(const {s,l} of allLessons())if(!S.done[l.id])return{s,l};
  const f=allLessons()[0];return f||null}
function home(){const pct=Math.round((S.xp%1000)/10),due=dueCards().length,tgt=continueTarget();
  const todayXP=S.activity[todayKey()]||0,goalPct=Math.min(100,Math.round(todayXP/(S.dailyGoal||50)*100));
  const days=[...Array(7)].map((_,i)=>{const d=new Date(Date.now()-(6-i)*864e5);
    return{label:'أحد اثنين ثلاثاء أربعاء خميس جمعة سبت'.split(' ')[d.getDay()],xp:S.activity[todayKey(d)]||0}});
  const max=Math.max(10,...days.map(d=>d.xp));
  return head()+`<section class="card hero"><div class="row"><span>المستوى ${S.level} · المثابر 1</span><span>🔥 ${S.streak} يوم · 🧊 ${S.freezes||0} تجميد</span></div>
  <div class="big">${S.xp} نقطة خبرة</div><div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="تقدم المستوى"><i style="width:${pct}%"></i></div>
  <p class="mut">${1000-(S.xp%1000)} نقطة للمستوى التالي · ${pct}%</p>
  <div class="row"><span>🎯 هدف اليوم: ${todayXP}/${S.dailyGoal} XP</span><span>${goalPct}%</span></div>
  <div class="bar" role="progressbar" aria-valuenow="${goalPct}" aria-valuemin="0" aria-valuemax="100" aria-label="هدف اليوم"><i style="width:${goalPct}%"></i></div></section>
  ${competenceCard()}
  ${S.streakNote?`<section class="card"><p>${esc(S.streakNote)}</p><p class="mut">${esc(streakStatus())}</p></section>`:''}
  ${mixedEntryCard()}
  ${due?`<section class="card"><h2>🃏 ${due} بطاقة مراجعة مستحقة</h2><p class="mut">مراجعة قصيرة الآن تثبّت ما تعلمته قبل أن يتبخر.</p><button class="btn blue" onclick="go('review')">ابدأ المراجعة</button></section>`:''}
  ${tgt?`<section class="card"><h2>تابع من حيث توقفت</h2><p><b>${esc(tgt.l.title)}</b><br><span class="mut">${esc(tgt.s.name)} · إتقان: ${MASTERY[masteryLevel(tgt.l.id)]} <span class="stars" aria-hidden="true">${masteryStars(tgt.l.id)}</span></span></p>
  <button class="btn" onclick="openLesson('${tgt.s.id}','${tgt.l.id}')">▶ ${S.progress[tgt.l.id]>0?'تابع الدرس':'ابدأ الدرس'}</button></section>`:''}
  <section class="card"><h2>نشاط آخر 7 أيام</h2><div class="week" role="img" aria-label="نقاط كل يوم: ${days.map(d=>d.label+' '+d.xp).join('، ')}">
  ${days.map(d=>`<div><i style="height:${Math.max(4,Math.round(d.xp/max*64))}px"></i>${d.label}<br>${d.xp}</div>`).join('')}</div></section>
  ${weeklyCard()}
  ${!S.studentName?`<section class="card"><h2>👋 أهلًا بك في ${esc(S.brand.name)}</h2><p class="mut">اكتب اسم الطالب ليظهر في التقرير والشهادة.</p><label for="stname">اسم الطالب</label><input id="stname" autocomplete="name" placeholder="مثال: أحمد محمد"><button class="btn" onclick="S.studentName=document.getElementById('stname').value.trim();save();render()">حفظ الاسم</button></section>`:''}
  <section class="card"><h2>📝 امتحان محاكي مؤقّت</h2><p class="mut">أسئلة مخلوطة من موادك، بلا تلميح ولا تغذية حتى التسليم، ثم نتيجة مفصلة ودفتر أخطاء.</p><div class="row"><button class="btn blue" onclick="go('exam')">ابدأ الامتحان</button><button class="btn alt" onclick="view='report';render()">📊 تقرير ولي الأمر</button></div></section>
  <section class="card"><h2>المهام اليومية</h2>
  ${[['أنهِ تحدي درس واحد','+40',Object.keys(S.mastery).some(k=>S.mastery[k].attempts)],
     ['اجمع '+S.dailyGoal+' نقطة خبرة اليوم','+25',todayXP>=S.dailyGoal],
     ['راجع بطاقاتك المستحقة','+30',due===0&&S.stats.reviews>0]]
    .map(t=>`<div class="task"><span>${t[2]?'✅':'⬜'} ${t[0]}</span><b>${t[1]} ⚡</b></div>`).join('')}</section>`}
function lessons(){if(!curSub){
  const q=normAr(searchQ);
  const hits=q?allLessons().filter(({s,l})=>normAr(l.title+' '+s.name).includes(q)):[];
  return head()+`<h2>دروسي</h2>
  <label class="sr" for="search">ابحث عن درس</label>
  <input id="search" type="search" placeholder="🔎 ابحث عن درس أو مادة…" value="${esc(searchQ)}" oninput="searchQ=this.value;render();const el=document.getElementById('search');el.focus();el.setSelectionRange(el.value.length,el.value.length)">
  ${q?`<section class="card"><h3>نتائج البحث (${hits.length})</h3>${hits.length?hits.map(({s,l})=>`<div class="task"><span><b>${esc(l.title)}</b><br><span class="mut">${esc(s.name)} · ${MASTERY[masteryLevel(l.id)]}</span></span><button class="btn small" onclick="openLesson('${s.id}','${l.id}')">افتح</button></div>`).join(''):'<p class="mut">لا نتائج. جرّب كلمة أخرى.</p>'}</section>`:''}
  <div class="grid">${S.content.subjects.map(s=>{const m=subjectMastery(s);return `
  <button class="card subject" onclick="curSub='${s.id}';render()"><div class="ic" aria-hidden="true">${esc(s.icon||'📚')}</div>
  <h3>${esc(s.name)}</h3><p class="mut">${s.lessons.length} درس · إتقان المادة ${m}%</p>
  <div class="bar light" role="progressbar" aria-valuenow="${m}" aria-valuemin="0" aria-valuemax="100" aria-label="إتقان ${esc(s.name)}"><i style="width:${m}%"></i></div></button>`}).join('')}</div>`}
  const s=findSub(curSub);if(!s){curSub=null;return lessons()}
  return head()+`<button class="btn alt" onclick="curSub=null;render()">← كل المواد</button>
  <h2>${esc(s.icon||'📚')} ${esc(s.name)} <span class="pill">إتقان ${subjectMastery(s)}%</span></h2>
  <div class="path">${s.lessons.map((l,i)=>{const un=lessonUnlocked(s,i),ml=masteryLevel(l.id);return `
  <div class="step"><button class="node ${S.done[l.id]?'done':''} ${un?'':'lock'} ${ml===4?'m4':''}" ${un?'':'aria-disabled="true"'}
    aria-label="${esc(l.title)}، إتقان ${MASTERY[ml]}${un?'':'، مقفل حتى تتقن الدرس السابق'}"
    onclick="${un?`openLesson('${s.id}','${l.id}')`:`announce('أكمل الدرس السابق أولًا');alert('🔒 أكمل الدرس السابق أو حقق فيه 60% على الأقل لتفتح هذا الدرس')`}">
    ${un?(S.done[l.id]?'✓':'▶'):'🔒'}</button>
  <span>${esc(l.title)}<br><small class="mut">${l.mins||15} دقيقة · ${l.xp||40} XP · ${MASTERY[ml]}</small>
  <br><span class="stars" aria-hidden="true">${masteryStars(l.id)}</span></span></div>`}).join('')}</div>`}
function openLesson(sid,lid){curSub=sid;curLesson=lid;view='lesson';readAll=false;render();window.scrollTo(0,0)}
function blockHTML(b){if(b.t==='verse')return `<div class="block concept"><div class="row no-print">
  <button class="btn alt small" onclick="hideVerse=!hideVerse;render()">${hideVerse?'إظهار الآية':'إخفاء للحفظ'}</button>
  <span><button class="btn alt small" aria-label="تكبير خط الآية" onclick="vsize=Math.min(34,vsize+2);render()">A+</button>
  <button class="btn alt small" aria-label="تصغير خط الآية" onclick="vsize=Math.max(16,vsize-2);render()">A-</button></span></div>
  <p class="verse ${hideVerse?'blur':''}" style="font-size:${vsize}px" ${hideVerse?'aria-hidden="true"':''}>${esc(b.x)}</p></div>`;
  if(b.t==='check')return `<div class="block check"><b>❓ ${esc(b.h||'افحص فهمك')}</b><p>${esc(b.q)}</p>
  ${b.o.map((o,i)=>`<button class="opt" onclick="checkBlock(this,${i},${b.a},'${esc(b.why||'').replace(/'/g,'')}')">${esc(o)}</button>`).join('')}
  <div class="checkmsg" aria-live="polite"></div></div>`;
  const icons={warn:'⚠',concept:'💡',mind:'🧠',example:'✏️',summary:'📌',eq:'∑'};
  return `<div class="block ${b.t}">${b.h?`<b>${icons[b.t]||'•'} ${esc(b.h)}</b>`:''}<p>${esc(b.x)}</p></div>`}
function checkBlock(el,i,a,why){const box=el.closest('.block');const ok=i===a;
  box.querySelectorAll('.opt').forEach((o,j)=>{o.classList.toggle('ok',j===a);o.classList.toggle('bad',j===i&&!ok)});
  el.classList.add(ok?'pop':'shake');
  box.querySelector('.checkmsg').innerHTML=`<div class="feedback ${ok?'ok':'bad'}">${ok?'✓ أحسنت!':'✗ ليست الإجابة الصحيحة.'} ${esc(why)}</div>`;
  announce(ok?'إجابة صحيحة':'إجابة غير صحيحة')}
function lesson(){const s=findSub(curSub),l=findLesson(curSub,curLesson);
  if(!s||!l)return head()+'<section class="card"><p>الدرس غير موجود.</p><button class="btn" onclick="go(\'lessons\')">الدروس</button></section>';
  const steps=(l.objectives&&l.objectives.length?[{t:'objectives'}]:[]).concat(l.blocks,[{t:'end'}]);
  let idx=Math.min(S.progress[l.id]||0,steps.length-1);if(idx<0)idx=0;
  const pct=Math.round(idx/(steps.length-1)*100),ml=masteryLevel(l.id);
  const head2=head()+`<div class="row no-print"><button class="btn alt small" onclick="go('lessons')">← المسار</button>
  <span><button class="btn alt small" onclick="readAll=!readAll;render()">${readAll?'وضع الخطوات':'قراءة كاملة'}</button>
  <button class="btn alt small" onclick="view='print';render()">🖨 طباعة / ورقة عمل</button></span></div>
  <section class="card"><p class="mut">${esc(s.name)} · ${l.mins||15} دقيقة · ${l.xp||40} XP ·
  <span class="pill ${ml>=3?'gold':'blue'}">إتقان: ${MASTERY[ml]} ${masteryStars(l.id)}</span></p><h2>${esc(l.title)}</h2>`;
  if(readAll)return head2+
    (l.objectives?`<div class="block mind"><b>🎯 أهداف التعلم</b><ul>${l.objectives.map(o=>`<li>${esc(o)}</li>`).join('')}</ul></div>`:'')+
    l.blocks.map(blockHTML).join('')+lessonEnd(l)+'</section>';
  const st=steps[idx];let body='';
  if(st.t==='objectives')body=`<div class="block mind"><b>🎯 في نهاية هذا الدرس ستكون قادرًا على:</b>
    <ul>${l.objectives.map(o=>`<li>${esc(o)}</li>`).join('')}</ul></div>`;
  else if(st.t==='end')body=lessonEnd(l);
  else body=blockHTML(st);
  return head2+`<div class="bar light" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="تقدم الدرس"><i style="width:${pct}%"></i></div>
  <p class="mut">خطوة ${idx+1} من ${steps.length}</p>${body}
  <div class="dots no-print" role="tablist" aria-label="خطوات الدرس">${steps.map((_,i)=>
    `<button class="dot ${i===idx?'on':i<idx?'done':''}" aria-label="الخطوة ${i+1}" onclick="gotoStep(${i})"></button>`).join('')}</div>
  <div class="row no-print"><button class="btn alt" ${idx===0?'disabled':''} onclick="gotoStep(${idx-1})">→ السابق</button>
  ${idx<steps.length-1?`<button class="btn" onclick="gotoStep(${idx+1})">التالي ←</button>`:''}</div>
  <p class="mut no-print"><small>تلميح: استخدم سهمي ← → في لوحة المفاتيح للتنقل بين الخطوات.</small></p></section>`}
function lessonEnd(l){return `<div class="block summary"><b>🏁 وصلت لنهاية الدرس</b>
  <p>اختبر نفسك الآن بأنواع أسئلة متنوعة، وستعود أخطاؤك في نهاية التحدي لتصححها، ثم تدخل بطاقات الدرس في مراجعتك المتباعدة.</p></div>
  <div class="row no-print"><button class="btn blue" onclick="startQuiz()">🏆 تحدي الدرس (${(l.quiz||[]).length} أسئلة)</button>
  <button class="btn alt" onclick="finishLesson('${l.id}',${l.xp||40})">${S.done[l.id]?'أنهيت الدرس ✓':'إنهاء الدرس'}</button></div>`}
function gotoStep(i){const l=findLesson(curSub,curLesson);if(!l)return;
  const total=(l.objectives&&l.objectives.length?1:0)+l.blocks.length+1;
  S.progress[l.id]=Math.max(0,Math.min(total-1,i));save();render()}
function finishLesson(id,xp){if(!S.done[id]){S.done[id]=1;addXP(xp);announce('اكتمل الدرس')}
  save();alert('🎉 أحسنت! اكتمل الدرس'+(S.done[id]?'':'')+' — جرّب التحدي لرفع إتقانك.');go('lessons')}

/* ---------- محرك الاختبار: اختيار / صح-خطأ / ملء فراغ / ترتيب + إعادة الأخطاء ---------- */
function shuffled(arr,seed){const a=arr.slice();let s=seed||7;
  for(let i=a.length-1;i>0;i--){s=(s*9301+49297)%233280;const j=Math.floor(s/233280*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  if(a.length>1&&a.every((v,i)=>v===arr[i]))a.push(a.shift());return a}
function startQuiz(){const l=findLesson(curSub,curLesson);if(!l||!(l.quiz||[]).length){alert('لا أسئلة في هذا الدرس بعد.');return}
  Q={queue:l.quiz.map((_,i)=>i),pos:0,firstTotal:l.quiz.length,firstCorrect:0,streak:0,bestStreak:0,
     sel:null,fill:'',order:[],feedback:null,retried:new Set(),done:false};
  view='quiz';render();window.scrollTo(0,0)}
function curQ(){const l=findLesson(curSub,curLesson);return l.quiz[Q.queue[Q.pos]]}
function quiz(){const l=findLesson(curSub,curLesson);
  if(!Q)return head()+'<section class="card"><button class="btn" onclick="go(\'lessons\')">الدروس</button></section>';
  if(Q.done){const pct=Math.round(Q.firstCorrect/Q.firstTotal*100),ml=masteryLevel(l.id);
    return head()+`<section class="card ${pct>=80?'pop':''}"><h2>${pct>=90?'🏆 إتقان متمكّن!':pct>=60?'🎉 أحسنت!':'💪 محاولة جيدة — المراجعة سترفعك'}</h2>
    <p class="big">${pct}%</p><p>أصبت ${Q.firstCorrect} من ${Q.firstTotal} من أول مرة ·
    أطول سلسلة: ${Q.bestStreak} 🔥</p>
    <p>إتقان الدرس الآن: <span class="pill gold">${MASTERY[ml]} ${masteryStars(l.id)}</span>
    ${pct<90?'<br><span class="mut">أعد التحدي أو راجع البطاقات لتصل إلى «متمكّن» (90%+).</span>':''}</p>
    <div class="row"><button class="btn" onclick="startQuiz()">↻ إعادة التحدي</button>
    <button class="btn blue" onclick="go('review')">🃏 المراجعة المتباعدة</button>
    <button class="btn alt" onclick="go('lessons')">المسار</button></div></section>`}
  const q=curQ(),t=q.type||'mcq',isRetry=Q.retried.has(Q.queue[Q.pos])&&Q.pos>=Q.firstTotal;
  const total=Q.queue.length,pct=Math.round(Q.pos/total*100);
  let body='';
  if(t==='mcq'||t==='tf'){const opts=t==='tf'?['صح ✓','خطأ ✗']:q.o;
    body=opts.map((o,i)=>`<button class="opt ${Q.sel===i?'sel':''} ${Q.feedback?(isCorrectChoice(q,i)?'ok':Q.sel===i?'bad':''):''}"
      ${Q.feedback?'disabled':''} aria-pressed="${Q.sel===i}" onclick="Q.sel=${i};render()">${'ABCD'[i]||''} · ${esc(o)}</button>`).join('')
      +'<p class="mut no-print"><small>يمكنك الاختيار بمفاتيح 1..'+opts.length+'</small></p>'}
  else if(t==='fill'){body=`<label for="fillin">إجابتك</label>
    <input id="fillin" autocomplete="off" value="${esc(Q.fill)}" ${Q.feedback?'disabled':''}
      placeholder="اكتب الكلمة الناقصة…" oninput="Q.fill=this.value"
      onkeydown="if(event.key==='Enter'&&!Q.feedback)submitAnswer()">
    ${q.hint&&!Q.feedback?`<button class="btn alt small" onclick="this.outerHTML='<p class=mut>💡 ${esc(q.hint).replace(/'/g,'')}</p>'">💡 تلميح</button>`:''}`}
  else if(t==='order'){const pool=shuffled(q.items,(Q.queue[Q.pos]+1)*13).filter(x=>!Q.order.includes(x));
    body=`<p class="mut">اضغط العناصر بالترتيب الصحيح (أو استخدم أزرار ↑ ↓ بعد اختيارها):</p>
    <div>${Q.order.map((x,i)=>`<div class="orderitem"><span class="pill">${i+1}</span><b>${esc(x)}</b>
      <button class="btn alt small" aria-label="نقل لأعلى" ${Q.feedback||i===0?'disabled':''} onclick="moveOrder(${i},-1)">↑</button>
      <button class="btn alt small" aria-label="نقل لأسفل" ${Q.feedback||i===Q.order.length-1?'disabled':''} onclick="moveOrder(${i},1)">↓</button>
      <button class="btn alt small" aria-label="إزالة" ${Q.feedback?'disabled':''} onclick="Q.order.splice(${i},1);render()">✕</button></div>`).join('')||'<p class="mut">لم تختر شيئًا بعد.</p>'}</div>
    <div>${pool.map(x=>`<button class="chip" ${Q.feedback?'disabled':''} onclick="Q.order.push('${esc(x).replace(/'/g,"\\'")}');render()">${esc(x)}</button>`).join('')}</div>`}
  const canSubmit=!Q.feedback&&((t==='mcq'||t==='tf')?Q.sel!=null:t==='fill'?true:Q.order.length===q.items.length);
  return head()+`<section class="card"><div class="row">
    <span class="pill">السؤال ${Q.pos+1} من ${total}${isRetry?' · إعادة خطأ ↻':''}</span>
    <span>🔥 سلسلة: ${Q.streak}</span></div>
    <div class="bar light" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="تقدم التحدي"><i style="width:${pct}%"></i></div>
    <p><span class="pill blue">${{mcq:'اختيار من متعدد',tf:'صح أم خطأ',fill:'ملء الفراغ',order:'ترتيب'}[t]}</span></p>
    <h2>${esc(q.q)}</h2>${body}
    ${Q.feedback?`<div class="feedback ${Q.feedback.ok?'ok':'bad'} ${Q.feedback.ok?'pop':'shake'}" role="status">
      <b>${Q.feedback.ok?'✓ إجابة صحيحة! +10 XP':'✗ ليست صحيحة.'}</b>
      ${Q.feedback.ok?'':'<br>الإجابة الصحيحة: <b>'+esc(answerText(q))+'</b>'}
      ${q.why?'<br>'+esc(q.why):''}
      ${!Q.feedback.ok&&!isRetry?'<br><span class="mut">سيعود هذا السؤال في نهاية التحدي لتصححه.</span>':''}</div>
      <button class="btn" id="nextq" onclick="nextQuestion()">${Q.pos+1>=total?'عرض النتيجة':'السؤال التالي ←'}</button>`
    :`<button class="btn" ${canSubmit?'':'disabled'} onclick="submitAnswer()">تأكيد الإجابة</button>`}
    <p><button class="btn alt small" onclick="if(confirm('إنهاء التحدي الآن؟ لن تُحسب نتيجة جزئية.')){Q=null;view='lesson';render()}">إنهاء التحدي</button></p>
    </section>`}
function isCorrectChoice(q,i){return (q.type||'mcq')==='tf'?(i===0)===!!q.a:i===q.a}
function moveOrder(i,d){const j=i+d;if(j<0||j>=Q.order.length)return;
  [Q.order[i],Q.order[j]]=[Q.order[j],Q.order[i]];render()}
function checkCurrent(q){const t=q.type||'mcq';
  if(t==='mcq'||t==='tf')return Q.sel!=null&&isCorrectChoice(q,Q.sel);
  if(t==='fill')return fillCorrect(q,Q.fill);
  if(t==='order')return Q.order.length===q.items.length&&Q.order.every((x,i)=>normAr(x)===normAr(q.items[i]));
  return false}
function submitAnswer(){const l=findLesson(curSub,curLesson),q=curQ();if((q.type||'mcq')==='fill'&&!Q.fill.trim()){announce('اكتب إجابتك أولًا');const el=$('fillin');if(el)el.focus();return}const ok=checkCurrent(q),idx=Q.queue[Q.pos];
  const firstTry=!Q.retried.has(idx);
  S.stats.answered++;if(ok)S.stats.correct++;bumpDaily('answered');if(ok)bumpDaily('correct');
  if(firstTry&&ok)Q.firstCorrect++;
  if(ok){Q.streak++;Q.bestStreak=Math.max(Q.bestStreak,Q.streak);addXP(10)}
  else{Q.streak=0;if(firstTry){Q.retried.add(idx);Q.queue.push(idx)}}
  if(firstTry)noteAnswer(l.id+':'+idx,ok);
  Q.feedback={ok};save();announce(ok?'إجابة صحيحة':'إجابة غير صحيحة');render();
  const n=$('nextq');if(n)n.focus()}
function nextQuestion(){Q.pos++;Q.sel=null;Q.fill='';Q.order=[];Q.feedback=null;
  if(Q.pos>=Q.queue.length){Q.done=true;const l=findLesson(curSub,curLesson);
    const pct=Math.round(Q.firstCorrect/Q.firstTotal*100);
    const m=S.mastery[l.id]||{best:0,attempts:0};m.attempts++;m.best=Math.max(m.best,pct);
    S.mastery[l.id]=m;bumpDaily('quizzes');S.history.push({t:Date.now(),kind:'quiz',lesson:l.title,pct});if(S.history.length>200)S.history=S.history.slice(-200);if(pct>=60&&!S.done[l.id]){S.done[l.id]=1;addXP(l.xp||40)}
    save();announce('انتهى التحدي، نتيجتك '+pct+' بالمئة')}
  render();window.scrollTo(0,0)}

/* ---------- المراجعة المتباعدة + المطابقة ---------- */
function review(){const due=dueCards(),fc=forecast(),all=allCards();
  const ret=S.stats.reviews?Math.round(S.stats.retained/S.stats.reviews*100):null;
  const stats=mistakeNotebook()+`<section class="card"><h3>📈 ذاكرتك في أرقام</h3>
   <p>بطاقات كلية: <b>${all.length}</b> · مستحقة الآن: <b>${due.length}</b>
   ${ret!=null?' · نسبة الاحتفاظ: <b>'+ret+'%</b> ('+S.stats.reviews+' مراجعة)':''}</p>
   <p class="mut">توقع المستحق: ${fc.map((n,i)=>['اليوم','غدًا','بعد يومين','+3','+4','+5','+6'][i]+': '+n).join(' · ')}</p>
   <p class="mut"><small>الجدولة بنموذج صعوبة/استقرار/استرجاع (DSR) مبسّط مستوحى من FSRS، بهدف احتفاظ 90%:
   البطاقة تعود قبل أن تنساها بقليل، وكلما تذكّرتها بسهولة ابتعد موعدها.</small></p></section>`;
  if(!due.length)return head()+mixedEntryCard()+`<section class="card"><h2>🎉 لا بطاقات مستحقة الآن</h2>
    <p class="mut">راجعت كل شيء. أكمل درسًا جديدًا أو عد لاحقًا — بطاقاتك مجدولة في مواعيدها.</p>
    <button class="btn" onclick="go('lessons')">الدروس</button></section>`+matchCard()+stats;
  const c=due[0],st=S.srs[c.k],now=Date.now();
  const R=st?Math.round(retrievability(st,now)*100):null;
  const previews=[0,1,2,3].map(r=>fmtInterval(fsrsNext(st,r,now).due-now));
  return head()+`<h2>🃏 مراجعة متباعدة</h2>`+mixedEntryCard()+`
  <p class="mut">${due.length} بطاقة مستحقة · ${esc(c.sub)} · ${esc(c.lesson)}
  ${st?' · تذكّرك المتوقع الآن: '+R+'% · مراجعات سابقة: '+st.reps:' · بطاقة جديدة'}</p>
  <button class="flash ${flashFlip?'flipin':''}" onclick="flashFlip=!flashFlip;render()"
    aria-label="بطاقة مراجعة، اضغط لقلبها">${flashFlip
      ?'<span><small class="mut">الإجابة</small><br><b>'+esc(c.a)+'</b></span>'
      :'<span>'+esc(c.q)+'<br><small class="mut">فكّر أولًا… ثم اضغط لعرض الإجابة</small></span>'}</button>
  ${flashFlip?`<p class="mut">كيف كان تذكّرك؟ (الموعد التالي تحت كل زر)</p>
  <div class="grid">${[['نسيتها',0],['صعبة',1],['جيدة',2],['سهلة',3]].map(([label,r])=>
    `<button class="btn ${r>=2?'':'alt'}" onclick="rateCard('${c.k}',${r})">${label}<br><small>${previews[r]}</small></button>`).join('')}</div>`:''}
  ${matchCard()}${stats}`}
function rateCard(k,r){S.srs[k]=fsrsNext(S.srs[k],r,Date.now());
  S.stats.reviews++;if(r>0)S.stats.retained++;bumpDaily('reviews');addXP(2);flashFlip=false;save();
  announce('جُدولت البطاقة بعد '+fmtInterval(S.srs[k].due-Date.now()));render()}
function matchCard(){return `<section class="card"><h3>🧩 مطابقة سريعة</h3>
  <p class="mut">طابِق كل سؤال بإجابته — تدريب إضافي لا يؤثر في جدول المراجعة.</p>
  <div id="match"></div><button class="btn alt" onclick="startMatch()">ابدأ المطابقة</button></section>`}
function startMatch(){const pool=shuffled(allCards(),Date.now()%997).slice(0,4);matchSel=null;
  if(pool.length<2){$('match').innerHTML='<p class="mut">تحتاج بطاقتين على الأقل.</p>';return}
  $('match').innerHTML=pool.map(c=>`<button class="chip" onclick="pickMatch(this,'q','${c.k}')">${esc(c.q)}</button>`).join('')
   +'<hr>'+shuffled(pool,31).map(c=>`<button class="chip" onclick="pickMatch(this,'a','${c.k}')">${esc(c.a)}</button>`).join('')}
function pickMatch(el,side,k){if(!matchSel){matchSel={el,side,k};el.classList.add('sel');return}
  if(matchSel.el===el){el.classList.remove('sel');matchSel=null;return}
  const ok=matchSel.k===k&&matchSel.side!==side;
  if(ok){matchSel.el.disabled=el.disabled=true;matchSel.el.classList.remove('sel');addXP(5);announce('مطابقة صحيحة')}
  else{el.classList.add('shake');matchSel.el.classList.remove('sel');announce('ليست مطابقة')}
  matchSel=null;save()}

/* ---------- ورقة عمل قابلة للطباعة ---------- */
function printView(){const s=findSub(curSub),l=findLesson(curSub,curLesson);
  if(!s||!l)return head()+'<section class="card"><button class="btn" onclick="go(\'lessons\')">الدروس</button></section>';
  return head()+`<div class="row no-print"><button class="btn alt small" onclick="view='lesson';render()">← الدرس</button>
  <span><label><input type="checkbox" ${showKey?'checked':''} onchange="showKey=this.checked;render()"> إظهار مفتاح الإجابة (للمعلم)</label>
  <button class="btn small" onclick="window.print()">🖨 اطبع / احفظ PDF</button></span></div>
  <section class="card"><p class="mut">${esc(s.name)} · ${esc(S.brand.name)}</p><h2>${esc(l.title)}</h2>
  <p class="printonly">الاسم: ______________________ &nbsp; التاريخ: ______________</p>
  ${l.objectives?`<div class="block mind"><b>🎯 أهداف التعلم</b><ul>${l.objectives.map(o=>`<li>${esc(o)}</li>`).join('')}</ul></div>`:''}
  ${l.blocks.filter(b=>b.t!=='check').map(blockHTML).join('')}
  <h3>✍️ تدريبات</h3>
  ${(l.quiz||[]).map((q,i)=>{const t=q.type||'mcq';let opts='';
    if(t==='mcq')opts='<ul>'+q.o.map((o,j)=>`<li>${'ABCD'[j]}. ${esc(o)}</li>`).join('')+'</ul>';
    else if(t==='tf')opts='<p>صح / خطأ (ضع دائرة)</p>';
    else if(t==='fill')opts='<p>الإجابة: ________________________________</p>';
    else if(t==='order')opts='<ul>'+shuffled(q.items,(i+1)*13).map(x=>`<li>___ ${esc(x)}</li>`).join('')+'</ul>';
    return `<div class="block concept"><b>${i+1}. ${esc(q.q)}</b>${opts}
    ${showKey?`<p><b>المفتاح:</b> ${esc(answerText(q))}${q.why?' — '+esc(q.why):''}</p>`:''}</div>`}).join('')}
  </section>`}

/* ---------- الصدارة والحساب ---------- */
function rank(){const rows=[['aaser',2420],['أنت',S.xp],['Lubna',430],['s3jst',156],['joker',80]].sort((a,b)=>b[1]-a[1]);
  return head()+`<h2>🏆 المتصدرون</h2><p class="mut">موسم الخريف · لوحة محلية تجريبية حتى ربط الحسابات</p>
  <section class="card">${rows.map((r,i)=>`<div class="rank"><b>#${i+1}</b><div class="ava">${esc(r[0][0])}</div>
  <div style="flex:1"><b>${esc(r[0])}</b><br><span class="mut">المثابر 1</span></div><b>${r[1]} ⚡</b></div>`).join('')}</section>`}
function profile(){const dist=[0,0,0,0,0];allLessons().forEach(({l})=>dist[masteryLevel(l.id)]++);
  const acc=S.stats.answered?Math.round(S.stats.correct/S.stats.answered*100):null;
  return head()+`<section class="card"><div class="row"><div><h2>حسابي</h2>
  <p class="mut">المستوى ${S.level} · ${S.xp} XP · 🔥 ${S.streak} يوم · 🧊 ${S.freezes||0}</p></div>
  <div class="ava" style="width:64px;height:64px;font-size:28px">س</div></div>
  <h3>إتقان الدروس</h3>${MASTERY.map((m,i)=>`<div class="task"><span><span class="stars">${'★'.repeat(i)+'☆'.repeat(4-i)}</span> ${m}</span><b>${dist[i]} درس</b></div>`).join('')}
  <p>${acc!=null?'دقة إجاباتك: <b>'+acc+'%</b> من '+S.stats.answered+' سؤالًا · ':''}مراجعات منجزة: <b>${S.stats.reviews}</b></p>
  <h3>الألقاب والشارات</h3>${(S.titles||[]).map(t=>`<span class="badge">★ ${esc(t)}</span>`).join('')}
  ${dist[4]?'<span class="badge">🏆 متمكّن ×'+dist[4]+'</span>':''}</section>
  ${competenceCard(true)}${weeklyCard()}
  <section class="card"><h3>🔥 سلسلتك بهدوء</h3><p>الحالية: <b>${S.streak} يوم</b> · الأطول: <b>${S.bestStreak||S.streak} يوم</b> · تجميدات متاحة: <b>🧊 ${S.freezes||0}</b></p>
  <p class="mut">${esc(streakStatus())} تكسب تجميدًا عند كل 7 أيام سلسلة (بحد أقصى 2)، ولك يوم سماح مجاني كل 30 يومًا. الغياب لا يمسّ إتقانك ولا نقاط كفاءتك.</p></section>
  <section class="card"><h3>إمكانية الوصول والعرض</h3>
  <p><label>حجم الخط <b>${S.fs}</b><br><input type="range" min="14" max="22" value="${S.fs}" aria-label="حجم الخط"
    oninput="S.fs=+this.value;save();applyPrefs()"></label></p>
  <p><label><input type="checkbox" ${S.dark?'checked':''} onchange="S.dark=this.checked;save();render()"> الوضع الليلي</label></p>
  <p><label><input type="checkbox" ${S.hc?'checked':''} onchange="S.hc=this.checked;save();render()"> تباين عالٍ</label></p>
  <p><label><input type="checkbox" ${S.spaced?'checked':''} onchange="S.spaced=this.checked;save();render()"> تباعد أسطر أوسع (أسهل للقراءة)</label></p>
  <p><label><input type="checkbox" ${S.rm?'checked':''} onchange="S.rm=this.checked;save();render()"> تقليل الحركة والأنيميشن</label></p>
  <p><label>هدف XP اليومي<br><input type="number" min="10" max="500" step="10" value="${S.dailyGoal}"
    onchange="S.dailyGoal=Math.max(10,+this.value||50);save();render()"></label></p>
  <p><label>التذكير اليومي<br><input type="time" value="${esc(S.reminder)}" onchange="S.reminder=this.value;save()"></label></p>
  </section>
  <section class="card"><h3>الطالب والتقارير</h3>
  <p><label>اسم الطالب<br><input value="${esc(S.studentName)}" onchange="S.studentName=this.value.trim();save();render()"></label></p>
  <p><label>الصف / المرحلة<br><input value="${esc(S.grade)}" placeholder="مثال: الصف الثالث الإعدادي" onchange="S.grade=this.value.trim();save()"></label></p>
  <div class="row"><button class="btn blue" onclick="view='report';render()">📊 تقرير ولي الأمر</button>
  <button class="btn alt" onclick="go('exam')">📝 امتحان محاكي</button></div>
  ${S.exams.length?'<h3>آخر الامتحانات</h3>'+S.exams.slice(-5).reverse().map(e=>`<div class="task"><span>${new Date(e.t).toLocaleDateString('ar-EG')} · ${esc(e.scope)}</span><b>${e.pct}% (${e.correct}/${e.total})</b></div>`).join(''):''}</section>
  <section class="card"><h3>بياناتي</h3>
  <div class="row"><button class="btn alt" onclick="exportProgress()">⬇ تصدير تقدمي (نسخة احتياطية)</button>
  <button class="btn alt" onclick="if(confirm('تصفير التقدم كله؟ المحتوى والهوية والاسم يبقون.')){const c=S.content,b=S.brand,n=S.studentName,g=S.grade;S=defaultState();S.content=c;S.brand=b;S.studentName=n;S.grade=g;save();render()}">تصفير التقدم</button></div>
  <p><label for="restorefile">استعادة نسخة احتياطية (JSON صدّرتها من قبل)</label>
  <input id="restorefile" type="file" accept=".json,application/json" onchange="restoreProgress(this)"></p></section>`}
function download(name,text){const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
function exportProgress(){const copy=Object.assign({},S);delete copy.content;
  download('sullam-progress.json',JSON.stringify(copy,null,2))}


/* ---------- v4: دفتر أخطاء + امتحان مؤقت + تقرير + شهادة + استعادة ---------- */
function noteAnswer(k,ok){const q=S.qstats[k]||{wrong:0,streak:0,lastWrong:0};
  if(ok){q.streak++;if(q.streak>=2&&q.wrong>0){delete S.qstats[k];return}}
  else{q.wrong++;q.streak=0;q.lastWrong=Date.now()}
  S.qstats[k]=q}
function mistakeItems(){const out=[];S.content.subjects.forEach(su=>su.lessons.forEach(l=>(l.quiz||[]).forEach((q,i)=>{
  const st=S.qstats[l.id+':'+i];if(st&&st.wrong)out.push({sid:su.id,lid:l.id,qi:i,sub:su.name,lesson:l.title,q:q.q,wrong:st.wrong,streak:st.streak||0}) })));
  return out.sort((a,b)=>b.wrong-a.wrong)}
function mistakeNotebook(){const m=mistakeItems();if(!m.length)return '';
  return `<section class="card"><h3>📕 دفتر أخطائك (${m.length})</h3>
  <p class="mut">كل سؤال أخطأت فيه يبقى هنا حتى تجيب عنه صحيحًا مرتين متتاليتين في التحدي أو الامتحان، فيخرج من الدفتر.</p>
  ${m.slice(0,8).map(x=>`<div class="task"><span><b>${esc(x.q)}</b><br><span class="mut">${esc(x.sub)} · ${esc(x.lesson)} · أخطأت ${x.wrong} مرة${x.streak?' · صح مرة، باقي مرة':''}</span></span>
  <button class="btn small" onclick="openLesson('${x.sid}','${x.lid}')">راجع الدرس</button></div>`).join('')}</section>`}
function examPool(scope){const out=[];S.content.subjects.forEach(su=>{if(scope&&scope!=='all'&&su.id!==scope)return;
  su.lessons.forEach(l=>(l.quiz||[]).forEach((q,i)=>out.push({sid:su.id,lid:l.id,qi:i,sub:su.name,lesson:l.title,q})))});
  return out}
function examCheck(item,ans){if(!ans)return false;const q=item.q,t=q.type||'mcq';
  if(t==='mcq'||t==='tf')return ans.sel!=null&&isCorrectChoice(q,ans.sel);
  if(t==='fill')return fillCorrect(q,ans.fill||'');
  if(t==='order')return (ans.order||[]).length===q.items.length&&ans.order.every((x,i)=>normAr(x)===normAr(q.items[i]));
  return false}
function examScore(items,answers){let correct=0;const bySub={},weak={};
  items.forEach((it,i)=>{const ok=examCheck(it,answers[i]);if(ok)correct++;
    bySub[it.sub]=bySub[it.sub]||{c:0,n:0};bySub[it.sub].n++;if(ok)bySub[it.sub].c++;
    if(!ok)weak[it.lid]={sid:it.sid,lid:it.lid,sub:it.sub,lesson:it.lesson,missed:(weak[it.lid]?weak[it.lid].missed:0)+1}});
  return{correct,total:items.length,pct:items.length?Math.round(correct/items.length*100):0,
    bySub,weak:Object.values(weak).sort((a,b)=>b.missed-a.missed)}}
function weakLessons(){return allLessons().filter(({l})=>{const m=S.mastery[l.id];
    return m&&m.attempts&&m.best<60}).map(({s,l})=>({sid:s.id,lid:l.id,sub:s.name,lesson:l.title,best:S.mastery[l.id].best}))}
let examScope='all',examCount=10,examMins=0;
function examView(){
  if(E&&E.done)return examResult();
  if(E)return examRun();
  const pool=examPool(examScope);
  return head()+`<h2>📝 امتحان محاكي مؤقّت</h2>
  <section class="card"><p class="mut">امتحان تدريبي محلي: أسئلة مخلوطة، بلا تلميح ولا نتيجة حتى تسلّم. يمكنك التنقل والتعليم للمراجعة، وينتهي تلقائيًا عند نفاد الوقت. ليس امتحانًا مراقبًا.</p>
  <p><label>النطاق<br><select onchange="examScope=this.value;render()">
  <option value="all" ${examScope==='all'?'selected':''}>كل المواد</option>
  ${S.content.subjects.map(s=>`<option value="${s.id}" ${examScope===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label></p>
  <p><label>عدد الأسئلة (المتاح ${pool.length})<br><select onchange="examCount=+this.value">
  ${[5,10,15,20].map(n=>`<option value="${n}" ${examCount===n?'selected':''}>${n}</option>`).join('')}
  <option value="999" ${examCount===999?'selected':''}>الكل</option></select></label></p>
  <p><label>المدة بالدقائق (0 = دقيقة ونصف لكل سؤال)<br><input type="number" min="0" max="180" value="${examMins}" onchange="examMins=Math.max(0,+this.value||0)"></label></p>
  <button class="btn blue" ${pool.length?'':'disabled'} onclick="startExam()">ابدأ الامتحان (${Math.min(examCount,pool.length)} سؤال)</button>
  ${S.exams.length?'<h3>نتائجك السابقة</h3>'+S.exams.slice(-5).reverse().map(e=>`<div class="task"><span>${new Date(e.t).toLocaleDateString('ar-EG')} · ${esc(e.scope)}</span><b>${e.pct}%</b></div>`).join(''):''}
  </section>`}
function startExam(){const pool=shuffled(examPool(examScope),Date.now()%100003);
  const items=pool.slice(0,Math.min(examCount,pool.length));if(!items.length)return;
  const mins=examMins>0?examMins:Math.max(1,Math.round(items.length*1.5));
  E={items,answers:items.map(()=>({sel:null,fill:'',order:[],flag:false})),pos:0,
     scope:examScope==='all'?'كل المواد':(findSub(examScope)||{}).name||'',
     started:Date.now(),endsAt:Date.now()+mins*60e3,done:false,result:null};
  clearInterval(examTimer);examTimer=setInterval(tickExam,500);render();window.scrollTo(0,0)}
function tickExam(){if(!E||E.done){clearInterval(examTimer);return}
  const left=E.endsAt-Date.now();const el=$('examclock');
  if(left<=0){submitExam(true);return}
  if(el){el.textContent=fmtClock(left);el.classList.toggle('low',left<60e3)}}
function fmtClock(ms){const s=Math.max(0,Math.ceil(ms/1000));
  return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function examRun(){const it=E.items[E.pos],q=it.q,t=q.type||'mcq',ans=E.answers[E.pos];
  let body='';
  if(t==='mcq'||t==='tf'){const opts=t==='tf'?['صح ✓','خطأ ✗']:q.o;
    body=opts.map((o,i)=>`<button class="opt ${ans.sel===i?'sel':''}" aria-pressed="${ans.sel===i}"
      onclick="E.answers[E.pos].sel=${i};render()">${'ABCD'[i]||''} · ${esc(o)}</button>`).join('')}
  else if(t==='fill'){body=`<label for="examfill">إجابتك</label>
    <input id="examfill" autocomplete="off" value="${esc(ans.fill)}" placeholder="اكتب الكلمة الناقصة…"
      oninput="E.answers[E.pos].fill=this.value">`}
  else if(t==='order'){const pool=shuffled(q.items,(it.qi+1)*29).filter(x=>!ans.order.includes(x));
    body=`<p class="mut">اضغط العناصر بالترتيب الصحيح:</p>
    <div>${ans.order.map((x,i)=>`<div class="orderitem"><span class="pill">${i+1}</span><b>${esc(x)}</b>
      <button class="btn alt small" aria-label="إزالة" onclick="E.answers[E.pos].order.splice(${i},1);render()">✕</button></div>`).join('')||'<p class="mut">لم تختر شيئًا بعد.</p>'}</div>
    <div>${pool.map((x,i)=>`<button class="chip" onclick="examPickOrder(${i})">${esc(x)}</button>`).join('')}</div>`}
  const answered=E.answers.filter((a,i)=>examAnswered(i)).length;
  return head()+`<section class="card"><div class="row">
    <span class="pill">السؤال ${E.pos+1} من ${E.items.length}</span>
    <span class="clock" id="examclock" role="timer" aria-label="الوقت المتبقي">${fmtClock(E.endsAt-Date.now())}</span></div>
    <p class="mut">${esc(it.sub)} · ${esc(it.lesson)} · أجبت عن ${answered}</p>
    <div class="dots">${E.items.map((_,i)=>`<button class="dot ${i===E.pos?'on':examAnswered(i)?'done':''}"
      aria-label="السؤال ${i+1}${E.answers[i].flag?'، معلّم للمراجعة':''}" onclick="E.pos=${i};render()">${E.answers[i].flag?'⚑':''}</button>`).join('')}</div>
    <h2>${esc(q.q)}</h2>${body}
    <div class="row"><button class="btn alt" ${E.pos===0?'disabled':''} onclick="E.pos--;render()">→ السابق</button>
    <button class="btn alt" onclick="E.answers[E.pos].flag=!E.answers[E.pos].flag;render()">${ans.flag?'⚑ معلّم للمراجعة':'⚐ علّم للمراجعة'}</button>
    ${E.pos<E.items.length-1?`<button class="btn" onclick="E.pos++;render()">التالي ←</button>`:''}</div>
    <p><button class="btn blue" onclick="submitExam(false)">تسليم الامتحان</button>
    <button class="btn alt small" onclick="if(confirm('إلغاء الامتحان دون نتيجة؟')){clearInterval(examTimer);E=null;render()}">إلغاء</button></p>
    </section>`}
function examPickOrder(i){const it=E.items[E.pos],q=it.q,ans=E.answers[E.pos];
  const pool=shuffled(q.items,(it.qi+1)*29).filter(x=>!ans.order.includes(x));
  if(pool[i]!=null){ans.order.push(pool[i]);render()}}
function examAnswered(i){const a=E.answers[i],t=E.items[i].q.type||'mcq';
  return t==='fill'?!!(a.fill||'').trim():t==='order'?a.order.length===E.items[i].q.items.length:a.sel!=null}
function submitExam(auto){if(!E||E.done)return;
  if(!auto){const left=E.items.filter((_,i)=>!examAnswered(i)).length;
    if(left&&!confirm('بقي '+left+' سؤال بلا إجابة. تسليم الآن؟'))return;
    if(!left&&!confirm('تسليم الامتحان وعرض النتيجة؟'))return}
  clearInterval(examTimer);E.done=true;
  E.result=examScore(E.items,E.answers);
  E.items.forEach((it,i)=>noteAnswer(it.lid+':'+it.qi,examCheck(it,E.answers[i])));
  const secs=Math.round((Date.now()-E.started)/1000);
  bumpDaily('exams');S.exams.push({t:Date.now(),scope:E.scope,correct:E.result.correct,total:E.result.total,pct:E.result.pct,secs});
  S.history.push({t:Date.now(),kind:'exam',lesson:E.scope,pct:E.result.pct});
  if(S.history.length>200)S.history=S.history.slice(-200);
  addXP(E.result.correct*5);save();
  announce('انتهى الامتحان، نتيجتك '+E.result.pct+' بالمئة');render();window.scrollTo(0,0)}
function examResult(){const r=E.result;
  return head()+`<section class="card ${r.pct>=80?'pop':''}"><h2>${r.pct>=90?'🏆 امتياز!':r.pct>=80?'🎉 نتيجة ممتازة':r.pct>=60?'👍 جيد — واصل':'💪 لا بأس، دفتر أخطائك يرشدك'}</h2>
  <p class="big">${r.pct}%</p><p>أصبت ${r.correct} من ${r.total} · ${esc(E.scope)}</p>
  <h3>حسب المادة</h3>${Object.entries(r.bySub).map(([n,v])=>`<div class="task"><span>${esc(n)}</span><b>${v.c}/${v.n}</b></div>`).join('')}
  ${r.weak.length?'<h3>دروس تحتاج مراجعة</h3>'+r.weak.map(w=>`<div class="task"><span>${esc(w.lesson)} <span class="mut">(${esc(w.sub)} · أخطأت ${w.missed})</span></span><button class="btn small" onclick="openLesson('${w.sid}','${w.lid}')">راجع</button></div>`).join(''):''}
  <div class="row"><button class="btn" onclick="E=null;render()">امتحان جديد</button>
  ${r.pct>=80?`<button class="btn blue" onclick="issueCert('امتحان محاكي — '+E.scope,${r.pct})">🏅 شهادة إنجاز</button>`:''}
  <button class="btn alt" onclick="view='report';render()">📊 التقرير</button></div></section>
  <section class="card"><h3>مراجعة الإجابات</h3>
  ${E.items.map((it,i)=>{const ok=examCheck(it,E.answers[i]);return `<div class="block ${ok?'example':'warn'}">
    <b>${ok?'✓':'✗'} ${i+1}. ${esc(it.q.q)}</b><br>
    <span class="mut">${esc(it.sub)} · ${esc(it.lesson)}</span>
    ${ok?'':'<br>الإجابة الصحيحة: <b>'+esc(answerText(it.q))+'</b>'}
    ${it.q.why?'<br>'+esc(it.q.why):''}</div>`}).join('')}</section>`}
function issueCert(title,pct){certData={title,pct,date:new Date().toLocaleDateString('ar-EG'),
    code:'SLM-'+Date.now().toString(36).toUpperCase()};
  S.certificates.push(Object.assign({t:Date.now()},certData));save();view='cert';render()}
function certView(){const c=certData||S.certificates[S.certificates.length-1];
  if(!c)return head()+'<section class="card"><p>لا شهادة بعد — حقق 80%+ في امتحان محاكي.</p><button class="btn" onclick="go(\'exam\')">الامتحان</button></section>';
  return head()+`<div class="row no-print"><button class="btn alt small" onclick="go('profile')">← حسابي</button>
  <button class="btn small" onclick="window.print()">🖨 اطبع / احفظ PDF</button></div>
  <section class="cert"><div class="logo" style="margin:auto" aria-hidden="true">${esc((S.brand.name||'س')[0])}</div>
  <p class="mut">${esc(S.brand.name)}${S.brand.teacher?' · '+esc(S.brand.teacher):''}</p>
  <h2>🏅 شهادة إنجاز</h2><p>تشهد المنصة بأن الطالب</p>
  <p class="big">${esc(S.studentName||'— اكتب اسم الطالب من حسابي —')}</p>
  ${S.grade?'<p class="mut">'+esc(S.grade)+'</p>':''}
  <p>قد حقق <b>${c.pct}%</b> في <b>${esc(c.title)}</b></p>
  <p class="mut">التاريخ: ${esc(c.date)} · رقم الشهادة: ${esc(c.code)}</p></section>`}
function reportView(){const acc=S.stats.answered?Math.round(S.stats.correct/S.stats.answered*100):null;
  const weak=weakLessons(),due=dueCards().length,mistakes=mistakeItems();
  const lastExam=S.exams[S.exams.length-1],tgt=continueTarget();
  const recs=[];if(due)recs.push('راجع '+due+' بطاقة مستحقة في المراجعة المتباعدة.');
  if(weak.length)recs.push('أعد درس «'+weak[0].lesson+'» ('+weak[0].sub+') — أفضل نتيجة فيه '+weak[0].best+'%.');
  if(mistakes.length)recs.push('في دفتر الأخطاء '+mistakes.length+' سؤال يحتاج تدريبًا حتى يخرج منه.');
  if(tgt)recs.push('الدرس التالي المقترح: «'+tgt.l.title+'» ('+tgt.s.name+').');
  if(!recs.length)recs.push('لا مهام عاجلة — واصل التقدم في الدروس.');
  return head()+`<div class="row no-print"><button class="btn alt small" onclick="go('profile')">← حسابي</button>
  <span><button class="btn alt small" onclick="shareReport()">مشاركة نصية</button>
  <button class="btn small" onclick="window.print()">🖨 اطبع / احفظ PDF</button></span></div>
  <section class="card"><h2>📊 تقرير تقدم الطالب</h2>
  <p><b>${esc(S.studentName||'— اكتب اسم الطالب من حسابي —')}</b>${S.grade?' · '+esc(S.grade):''}<br>
  <span class="mut">${esc(S.brand.name)}${S.brand.teacher?' · '+esc(S.brand.teacher):''} · ${new Date().toLocaleDateString('ar-EG')}</span></p>
  <div class="grid"><div class="block concept"><b>${S.xp} XP</b><br><span class="mut">نقاط الخبرة · المستوى ${S.level}</span></div>
  <div class="block mind"><b>🔥 ${S.streak} يوم</b><br><span class="mut">سلسلة الأيام</span></div>
  <div class="block example"><b>${acc!=null?acc+'%':'—'}</b><br><span class="mut">دقة الإجابات (${S.stats.answered} سؤال)</span></div>
  <div class="block summary"><b>${lastExam?lastExam.pct+'%':'—'}</b><br><span class="mut">آخر امتحان محاكي${lastExam?' ('+esc(lastExam.scope)+')':''}</span></div></div>
  <p>🎯 نقاط الكفاءة: <b>${competence(S).score} / 1000</b> (${competence(S).label}) — من الإتقان والدقة والاستمرارية والاتساع، لا من XP وحده.</p>
  <h3>إتقان المواد</h3>
  ${S.content.subjects.map(s=>{const m=subjectMastery(s);return `<div class="task"><span>${esc(s.icon||'📚')} ${esc(s.name)}</span><b>${m}%</b></div>
    <div class="bar light" role="progressbar" aria-valuenow="${m}" aria-valuemin="0" aria-valuemax="100" aria-label="إتقان ${esc(s.name)}"><i style="width:${m}%"></i></div>`}).join('')}
  <h3>🎯 توصية الأسبوع</h3><ul>${recs.map(r=>'<li>'+esc(r)+'</li>').join('')}</ul>
  <p class="mut"><small>تقرير محلي من بيانات هذا الجهاز فقط — لا يُرسل لأي خادم.</small></p></section>`}
function shareReport(){const weak=weakLessons(),lastExam=S.exams[S.exams.length-1];
  const text='تقرير تقدم '+(S.studentName||'الطالب')+' — '+S.brand.name+'\n'
    +'نقاط الخبرة: '+S.xp+' · سلسلة الأيام: '+S.streak+' · نقاط الكفاءة: '+competence(S).score+'/1000 ('+competence(S).label+')\n'
    +S.content.subjects.map(s=>s.name+': إتقان '+subjectMastery(s)+'%').join('\n')
    +(lastExam?'\nآخر امتحان محاكي: '+lastExam.pct+'%':'')
    +(weak.length?'\nيحتاج مراجعة: '+weak.map(w=>w.lesson).join('، '):'');
  if(navigator.share)navigator.share({title:'تقرير تقدم الطالب',text}).catch(()=>{});
  else if(navigator.clipboard)navigator.clipboard.writeText(text).then(()=>alert('نُسخ التقرير — الصقه في واتساب أو أي مكان.'));
  else prompt('انسخ التقرير:',text)}
function restoreProgress(input){const f=input.files&&input.files[0];if(!f)return;
  const r=new FileReader();r.onload=()=>{let d;try{d=JSON.parse(String(r.result||''))}catch(e){alert('ملف غير صالح.');return}
    if(!d||typeof d!=='object'||typeof d.xp!=='number'){alert('هذا ليس ملف تقدم من سُلَّم.');return}
    if(!confirm('استعادة النسخة الاحتياطية؟ سيُستبدل تقدمك الحالي على هذا الجهاز.'))return;
    const content=S.content;S=Object.assign(defaultState(),d);
    if(!S.content||!Array.isArray(S.content.subjects))S.content=content;
    S.brand=Object.assign({name:'سُلَّم',tagline:'تعلّم يصعد بك، درجة درجة',teacher:'',theme:''},S.brand||{});
    S.exams=S.exams||[];S.certificates=S.certificates||[];S.history=S.history||[];S.qstats=S.qstats||{};
    if(S.freezes==null)S.freezes=1;S.bestStreak=Math.max(S.bestStreak||0,S.streak||0);S.freezeLog=S.freezeLog||[];S.daily=S.daily||{};S.compHistory=S.compHistory||{};S.schemaVersion=5;
    save();announce('استُعيدت النسخة الاحتياطية');render()};
  r.readAsText(f)}


/* ---------- v5: كفاءة + مراجعة مختلطة + تجميد سلسلة + ملخص أسبوعي ----------
   الأساس البحثي باختصار: مكافأة مرتبطة بالكفاءة لا بالنشاط وحده، تشابك المواد
   (interleaving) بدل كتلة واحدة، وسماح في السلسلة حتى لا يقتل يوم غياب العادة. */
function dayDiff(a,b){if(!a||!b)return 0;
  return Math.round((Date.parse(b+'T12:00:00')-Date.parse(a+'T12:00:00'))/864e5)}
function computeStreak(st,today){ /* دالة نقية قابلة للاختبار */
  let streak=st.streak||0,freezes=(st.freezes==null?1:st.freezes),lastGrace=st.lastGrace||null,
      bestStreak=Math.max(st.bestStreak||0,streak),lastFreezeAward=st.lastFreezeAward||0,
      event='continue',missed=0,usedFreezes=0,usedGrace=false,awarded=false;
  if(!st.lastDay){streak=1;event='start'}
  else{const gap=dayDiff(st.lastDay,today);
    if(gap<=0){event='same'}
    else if(gap===1){streak++}
    else{missed=gap-1;
      const graceAvail=!lastGrace||dayDiff(lastGrace,today)>=30;
      const cover=freezes+(graceAvail?1:0);
      if(missed<=cover){ /* سماح شهري أولًا، ثم التجميدات */
        if(graceAvail){usedGrace=true;lastGrace=today;missed--}
        usedFreezes=missed;freezes-=usedFreezes;missed=gap-1;
        streak++;event=usedFreezes?'freeze':'grace'}
      else{streak=1;event='reset'}}}
  if(event!=='same'&&streak>0&&streak%7===0&&lastFreezeAward!==streak){
    lastFreezeAward=streak;if(freezes<2){freezes++;awarded=true}}
  bestStreak=Math.max(bestStreak,streak);
  return{streak,freezes,lastGrace,bestStreak,lastFreezeAward,event,missed,usedFreezes,usedGrace,awarded}}
function streakStatus(){const k=todayKey();
  if(!S.lastDay)return 'ابدأ اليوم أول يوم في سلسلتك.';
  const gap=dayDiff(S.lastDay,k);
  if(gap<=0)return 'نشط اليوم ✓ — سلسلتك آمنة حتى الغد.';
  if(gap===1)return 'اليوم فرصتك للحفاظ على السلسلة بنشاط قصير واحد.';
  const missed=gap-1,graceAvail=!S.lastGrace||dayDiff(S.lastGrace,k)>=30;
  const cover=(S.freezes||0)+(graceAvail?1:0);
  return missed<=cover
    ?'غيابك مغطى ('+(graceAvail?'يوم سماح':'')+(graceAvail&&(S.freezes||0)?' + ':'')+((S.freezes||0)?'🧊 '+(S.freezes||0)+' تجميد':'')+') — أول نشاط اليوم يحفظ سلسلتك كما هي.'
    :'سلسلة جديدة تبدأ بأول نشاط اليوم — إتقانك وكفاءتك محفوظان كما هما.'}
function bumpDaily(field,n){const k=todayKey();S.daily=S.daily||{};
  const d=S.daily[k]=S.daily[k]||{answered:0,correct:0,reviews:0,quizzes:0,exams:0,mixed:0};
  d[field]=(d[field]||0)+(n||1)}
function masteryOf(st,lid){const m=(st.mastery||{})[lid];
  if(!m||!m.attempts)return{level:0,best:0,attempts:0};
  const level=m.best>=90?4:m.best>=80?3:m.best>=60?2:1;
  return{level,best:m.best||0,attempts:m.attempts}}
function competence(st){st=st||S; /* 0..1000 — XP لا يدخل الحساب إطلاقًا */
  const subjects=(st.content&&st.content.subjects)||[];
  const lessons=[];subjects.forEach(su=>(su.lessons||[]).forEach(l=>lessons.push({su,l})));
  let mSum=0,attempted=0;const subjTouched=new Set();
  lessons.forEach(({su,l})=>{const m=masteryOf(st,l.id);
    if(m.attempts){attempted++;mSum+=m.level/4*.7+m.best/100*.3;
      if(m.best>=60)subjTouched.add(su.id)}});
  const masteryPts=lessons.length?400*mSum/lessons.length:0;
  const ans=(st.stats&&st.stats.answered)||0,cor=(st.stats&&st.stats.correct)||0;
  /* دقة بانكماش بايزي × عامل أدلة: إجابات قليلة أو مكررة سهلة لا تصنع كفاءة */
  const accPts=250*((cor+4)/(ans+8))*(ans/(ans+25));
  const today=todayKey();
  const active28=Object.keys(st.activity||{}).filter(k=>(st.activity[k]||0)>0&&dayDiff(k,today)>=0&&dayDiff(k,today)<28).length;
  const consPts=200*(.65*Math.min(1,active28/14)+.35*Math.min(1,(st.streak||0)/21));
  const rangePts=150*(.65*(subjects.length?subjTouched.size/subjects.length:0)
                     +.35*(lessons.length?attempted/lessons.length:0));
  const parts={
    mastery:{label:'الإتقان',pts:Math.round(masteryPts),max:400,
      note:attempted+' من '+lessons.length+' درسًا بمحاولات حقيقية'},
    accuracy:{label:'الدقة',pts:Math.round(accPts),max:250,
      note:ans?Math.round(cor/ans*100)+'% من '+ans+' سؤالًا (تُوزن بكمية الأدلة)':'لا إجابات بعد'},
    consistency:{label:'الاستمرارية',pts:Math.round(consPts),max:200,
      note:active28+' يوم نشاط في آخر 28 · سلسلة '+(st.streak||0)},
    range:{label:'الاتساع',pts:Math.round(rangePts),max:150,
      note:subjTouched.size+' من '+subjects.length+' مواد عند 60%+ في درس على الأقل'}};
  const score=Math.max(0,Math.min(1000,Math.round(masteryPts+accPts+consPts+rangePts)));
  const label=score>=800?'متمكّن':score>=600?'متقن':score>=350?'ثابت':score>=150?'ينمو':'بداية';
  const weakest=Object.keys(parts).sort((a,b)=>parts[a].pts/parts[a].max-parts[b].pts/parts[b].max)[0];
  return{score,label,parts,weakest}}
const COMP_HINT={mastery:'أعد تحدي درس لم تصل فيه إلى 60% بعد.',
  accuracy:'راجع دفتر أخطائك في جلسة مختلطة قصيرة.',
  consistency:'نشاط قصير في أيام أكثر يرفعك أكثر من جلسة واحدة طويلة.',
  range:'جرّب درسًا من مادة لم تلمسها بعد.'};
function competenceCard(full){const c=competence(S);
  return `<section class="card"><div class="row"><h2>🎯 نقاط الكفاءة</h2><span class="pill gold">${c.label}</span></div>
  <div class="row"><span class="compnum">${c.score}</span><span class="mut">من 1000</span></div>
  <div class="bar light" role="progressbar" aria-valuenow="${c.score}" aria-valuemin="0" aria-valuemax="1000" aria-label="نقاط الكفاءة"><i style="width:${c.score/10}%"></i></div>
  ${Object.values(c.parts).map(p=>`<div class="subrow"><span>${p.label}</span>
    <span class="bar light" role="progressbar" aria-valuenow="${p.pts}" aria-valuemin="0" aria-valuemax="${p.max}" aria-label="${p.label}"><i style="width:${Math.round(p.pts/p.max*100)}%"></i></span>
    <span>${p.pts}/${p.max}</span></div>${full?'<p class="mut" style="margin:0 0 6px"><small>'+esc(p.note)+'</small></p>':''}`).join('')}
  <p class="mut"><small>تُحسب من الإتقان والدقة والاستمرارية والاتساع — <b>XP وحده لا يرفعها</b>، فتكرار السهل يجمع نقاط خبرة لا كفاءة.
  خطوتك الأقوى الآن (${c.parts[c.weakest].label}): ${COMP_HINT[c.weakest]}</small></p></section>`}
function buildMixedQueue(limit,st){st=st||S;limit=limit||12;
  const now=Date.now(),map=new Map();
  const add=(su,l,qi,source,prio)=>{const key=l.id+':'+qi,q=(l.quiz||[])[qi];if(!q)return;
    let it=map.get(key);
    if(!it){it={sid:su.id,lid:l.id,qi,sub:su.name,lesson:l.title,q,sources:[],prio:0};map.set(key,it)}
    if(!it.sources.includes(source))it.sources.push(source);
    it.prio+=prio};
  ((st.content&&st.content.subjects)||[]).forEach(su=>(su.lessons||[]).forEach(l=>{
    const m=masteryOf(st,l.id),weak=m.attempts&&m.best<60;
    (l.quiz||[]).forEach((q,i)=>{const key=l.id+':'+i,card=(st.srs||{})[key];
      if(!card)add(su,l,i,'جديدة',1.5);
      else if(card.due<=now)add(su,l,i,'مستحقة',2+(1-retrievability(card,now))*4+Math.min(2,(now-card.due)/864e5/7));
      const qs=(st.qstats||{})[key];
      if(qs&&qs.wrong)add(su,l,i,'دفتر أخطاء',qs.wrong*3);
      if(weak)add(su,l,i,'درس ضعيف',(60-m.best)/10)})}));
  /* تشابك: دورة على المواد بدل كتلة من مادة واحدة، وتجنّب درسين متتاليين ما أمكن */
  const bySub=new Map();
  [...map.values()].forEach(it=>{if(!bySub.has(it.sid))bySub.set(it.sid,[]);bySub.get(it.sid).push(it)});
  bySub.forEach(q=>q.sort((a,b)=>b.prio-a.prio||a.lid.localeCompare(b.lid)||a.qi-b.qi));
  const subs=[...bySub.keys()].sort((a,b)=>(bySub.get(b)[0].prio-bySub.get(a)[0].prio));
  const out=[];let lastLid=null;
  while(out.length<limit&&subs.some(sid=>bySub.get(sid).length)){
    for(const sid of subs){if(out.length>=limit)break;const q=bySub.get(sid);if(!q.length)continue;
      let idx=q.findIndex(it=>it.lid!==lastLid);if(idx<0)idx=0;
      const it=q.splice(idx,1)[0];out.push(it);lastLid=it.lid}}
  return out}
function mixedCounts(){return{due:dueCards().length,mistakes:mistakeItems().length,weak:weakLessons().length,
  total:buildMixedQueue(12,S).length}}
function mixedEntryCard(){const c=mixedCounts();if(!c.total)return '';
  return `<section class="card"><h2>🔀 مراجعة مختلطة (${c.total} سؤال)</h2>
  <p class="mut">جلسة واحدة تخلط المواد بدل كتلة واحدة: بطاقات مستحقة (${c.due}) + دفتر أخطائك (${c.mistakes}) + دروس ضعيفة (${c.weak}).
  الخلط يجبرك على التمييز بين الأفكار، وهو أصعب قليلًا وأثبت في الذاكرة.</p>
  <button class="btn blue" onclick="startMixed()">ابدأ الجلسة المختلطة</button></section>`}
function startMixed(){const items=buildMixedQueue(12,S);
  if(!items.length){alert('لا أسئلة للمراجعة المختلطة الآن — أكمل درسًا جديدًا أولًا.');return}
  M={items,pos:0,correct:0,sel:null,fill:'',order:[],feedback:null,done:false,results:[]};
  view='mixed';render();window.scrollTo(0,0)}
function mixedView(){
  if(!M)return head()+'<section class="card"><button class="btn" onclick="go(\'review\')">المراجعة</button></section>';
  if(M.done){const pct=Math.round(M.correct/M.items.length*100),c=competence(S);
    const bySub={};M.results.forEach(r=>{bySub[r.sub]=bySub[r.sub]||{c:0,n:0};bySub[r.sub].n++;if(r.ok)bySub[r.sub].c++});
    return head()+`<section class="card ${pct>=80?'pop':''}"><h2>${pct>=80?'🎉 جلسة قوية':pct>=50?'👍 تقدم حقيقي':'💪 الخلط صعب بطبيعته — وهذا مقصود'}</h2>
    <p class="big">${M.correct} / ${M.items.length}</p>
    ${Object.entries(bySub).map(([n,v])=>`<div class="task"><span>${esc(n)}</span><b>${v.c}/${v.n}</b></div>`).join('')}
    <p>🎯 كفاءتك الآن: <b>${c.score} / 1000</b> (${c.label}) · 🧊 تجميدات: ${S.freezes||0}</p>
    <p class="mut">أخطاؤك عادت إلى دفتر الأخطاء وبطاقاتها جُدولت أقرب، وصحيحك أبعد موعد بطاقته.</p>
    <div class="row"><button class="btn blue" onclick="startMixed()">جلسة أخرى</button>
    <button class="btn alt" onclick="go('home')">الرئيسية</button></div></section>`}
  const it=M.items[M.pos],q=it.q,t=q.type||'mcq';let body='';
  if(t==='mcq'||t==='tf'){const opts=t==='tf'?['صح ✓','خطأ ✗']:q.o;
    body=opts.map((o,i)=>`<button class="opt ${M.sel===i?'sel':''} ${M.feedback?(isCorrectChoice(q,i)?'ok':M.sel===i?'bad':''):''}"
      ${M.feedback?'disabled':''} aria-pressed="${M.sel===i}" onclick="M.sel=${i};render()">${'ABCD'[i]||''} · ${esc(o)}</button>`).join('')}
  else if(t==='fill'){body=`<label for="mixedfill">إجابتك</label>
    <input id="mixedfill" autocomplete="off" value="${esc(M.fill)}" ${M.feedback?'disabled':''}
      placeholder="اكتب الكلمة الناقصة…" oninput="M.fill=this.value"
      onkeydown="if(event.key==='Enter'&&!M.feedback)submitMixed()">
    ${q.hint&&!M.feedback?`<button class="btn alt small" onclick="this.outerHTML='<p class=mut>💡 ${esc(q.hint).replace(/'/g,'')}</p>'">💡 تلميح</button>`:''}`}
  else if(t==='order'){const pool=shuffled(q.items,(it.qi+1)*17).filter(x=>!M.order.includes(x));
    body=`<p class="mut">اضغط العناصر بالترتيب الصحيح:</p>
    <div>${M.order.map((x,i)=>`<div class="orderitem"><span class="pill">${i+1}</span><b>${esc(x)}</b>
      ${M.feedback?'':`<button class="btn alt small" aria-label="إزالة" onclick="M.order.splice(${i},1);render()">✕</button>`}</div>`).join('')||'<p class="mut">لم تختر شيئًا بعد.</p>'}</div>
    ${M.feedback?'':`<div>${pool.map((x,i)=>`<button class="chip" onclick="mixedPickOrder(${i})">${esc(x)}</button>`).join('')}</div>`}`}
  const canSubmit=t==='fill'?true:t==='order'?M.order.length===q.items.length:M.sel!=null;
  return head()+`<section class="card"><div class="row">
    <span class="pill">🔀 مختلطة · ${M.pos+1} من ${M.items.length}</span>
    <span>${it.sources.map(x=>'<span class="pill blue">'+esc(x)+'</span>').join(' ')}</span></div>
    <p class="mut">${esc(it.sub)} · ${esc(it.lesson)}</p>
    <div class="bar light" role="progressbar" aria-valuenow="${Math.round(M.pos/M.items.length*100)}" aria-valuemin="0" aria-valuemax="100" aria-label="تقدم الجلسة"><i style="width:${Math.round(M.pos/M.items.length*100)}%"></i></div>
    <h2>${esc(q.q)}</h2>${body}
    ${M.feedback?`<div class="feedback ${M.feedback.ok?'ok':'bad'}" aria-live="polite">${M.feedback.ok?'✓ أحسنت!':'✗ ليست الإجابة الصحيحة.'}
      ${M.feedback.ok?'':'<br>الإجابة الصحيحة: <b>'+esc(answerText(q))+'</b>'}
      ${q.why?'<br>'+esc(q.why):''}</div>
      <button class="btn" id="nextmixed" onclick="nextMixed()">${M.pos+1>=M.items.length?'عرض النتيجة':'السؤال التالي ←'}</button>`
    :`<button class="btn" ${canSubmit?'':'disabled'} onclick="submitMixed()">تأكيد الإجابة</button>`}
    <p><button class="btn alt small" onclick="if(confirm('إنهاء الجلسة الآن؟ ما أجبته محفوظ.')){M=null;go('review')}">إنهاء الجلسة</button></p>
    </section>`}
function mixedPickOrder(i){const it=M.items[M.pos],q=it.q;
  const pool=shuffled(q.items,(it.qi+1)*17).filter(x=>!M.order.includes(x));
  if(pool[i]!=null){M.order.push(pool[i]);render()}}
function submitMixed(){const it=M.items[M.pos],q=it.q;
  if((q.type||'mcq')==='fill'&&!M.fill.trim()){announce('اكتب إجابتك أولًا');const el=$('mixedfill');if(el)el.focus();return}
  const ok=examCheck(it,{sel:M.sel,fill:M.fill,order:M.order});
  if(ok)M.correct++;
  M.results.push({ok,sub:it.sub,sources:it.sources});
  S.stats.answered++;if(ok)S.stats.correct++;bumpDaily('answered');if(ok)bumpDaily('correct');
  noteAnswer(it.lid+':'+it.qi,ok); /* دفتر الأخطاء: خروج بعد صحيحتين متتاليتين */
  S.srs[it.lid+':'+it.qi]=fsrsNext(S.srs[it.lid+':'+it.qi],ok?2:0,Date.now());
  addXP(ok?5:1);M.feedback={ok};save();
  announce(ok?'إجابة صحيحة':'إجابة غير صحيحة');render();
  const n=$('nextmixed');if(n)n.focus()}
function nextMixed(){M.pos++;M.sel=null;M.fill='';M.order=[];M.feedback=null;
  if(M.pos>=M.items.length){M.done=true;bumpDaily('mixed');
    const pct=Math.round(M.correct/M.items.length*100);
    S.history.push({t:Date.now(),kind:'mixed',lesson:'مراجعة مختلطة',pct});
    if(S.history.length>200)S.history=S.history.slice(-200);
    save();announce('انتهت الجلسة المختلطة، أصبت '+M.correct+' من '+M.items.length)}
  render();window.scrollTo(0,0)}
function weeklyRecap(st,now){st=st||S;now=now||Date.now();
  const keys=n=>[...Array(7)].map((_,i)=>todayKey(new Date(now-(n+6-i)*864e5)));
  const cur=keys(0),prev=keys(7);
  const sum=(ks,f)=>ks.reduce((a,k)=>a+f(k),0);
  const inRange=(t,ks)=>ks.includes(todayKey(new Date(t)));
  const hist=(st.history||[]).filter(h=>inRange(h.t,cur));
  const daily=st.daily||{};
  const comp=competence(st);
  let delta=null;const snap=st.compHistory||{};
  const pastKeys=Object.keys(snap).filter(k=>dayDiff(k,cur[6])>=7&&dayDiff(k,cur[6])<=14).sort();
  if(pastKeys.length)delta=comp.score-snap[pastKeys[pastKeys.length-1]];
  const bestDay=cur.map(k=>({k,xp:(st.activity||{})[k]||0})).sort((a,b)=>b.xp-a.xp)[0];
  return{from:cur[0],to:cur[6],
    xp:sum(cur,k=>(st.activity||{})[k]||0),prevXp:sum(prev,k=>(st.activity||{})[k]||0),
    activeDays:cur.filter(k=>((st.activity||{})[k]||0)>0).length,
    prevActiveDays:prev.filter(k=>((st.activity||{})[k]||0)>0).length,
    sessions:hist.length,
    avgPct:hist.length?Math.round(hist.reduce((a,h)=>a+(h.pct||0),0)/hist.length):null,
    exams:(st.exams||[]).filter(e=>inRange(e.t,cur)).length,
    answered:sum(cur,k=>(daily[k]||{}).answered||0),
    correct:sum(cur,k=>(daily[k]||{}).correct||0),
    reviews:sum(cur,k=>(daily[k]||{}).reviews||0),
    mixed:sum(cur,k=>(daily[k]||{}).mixed||0),
    bestDay:bestDay&&bestDay.xp?bestDay:null,
    competence:comp.score,competenceLabel:comp.label,competenceDelta:delta,
    streak:st.streak||0,freezes:(st.freezes==null?1:st.freezes)}}
function weeklyCard(){const w=weeklyRecap(S);
  const acc=w.answered?Math.round(w.correct/w.answered*100)+'% ('+w.correct+'/'+w.answered+')':'—';
  const delta=w.competenceDelta==null?'':w.competenceDelta>0?' · ↑ +'+w.competenceDelta+' عن قبل أسبوع'
    :w.competenceDelta<0?' · '+w.competenceDelta+' عن قبل أسبوع':' · ثابتة عن قبل أسبوع';
  const calm=w.activeDays===0
    ?'أسبوع هادئ تمامًا — لا مشكلة. جلسة مختلطة واحدة قصيرة تعيد الإيقاع.'
    :w.activeDays>=5?'إيقاع ثابت هذا الأسبوع — الاستمرارية هي ما يبني الكفاءة.'
    :'تقدم على مهل — يوم نشاط إضافي واحد الأسبوع القادم يكفي كهدف.';
  return `<section class="card"><h2>🗓 ملخص أسبوعك</h2>
  <p class="mut">آخر 7 أيام (${esc(w.from)} ← ${esc(w.to)})</p>
  <div class="grid">
  <div class="block concept"><b>${w.activeDays} / 7 أيام نشاط</b><br><span class="mut">الأسبوع السابق: ${w.prevActiveDays}</span></div>
  <div class="block mind"><b>🎯 كفاءة ${w.competence}</b><br><span class="mut">${esc(w.competenceLabel)}${delta}</span></div>
  <div class="block example"><b>${w.sessions} جلسة</b><br><span class="mut">${w.avgPct!=null?'متوسط نتائجها '+w.avgPct+'% · ':''}${w.exams} امتحان · ${w.mixed} مختلطة</span></div>
  <div class="block summary"><b>دقة ${acc}</b><br><span class="mut">${w.reviews} مراجعة بطاقة · ${w.xp} XP</span></div></div>
  <p>${calm}</p>
  <p class="mut"><small>🔥 سلسلة ${w.streak} يوم · 🧊 ${w.freezes} تجميد متاح${w.bestDay?' · أنشط يوم: '+esc(w.bestDay.k)+' ('+w.bestDay.xp+' XP)':''}</small></p>
  <button class="btn alt" onclick="startMixed()">🔀 جلسة مختلطة الآن</button></section>`}

/* ---------- لوحة المعلم/الإدارة: استيراد مع تحقق كامل قبل التطبيق ---------- */
const TEMPLATE={subjects:[{id:'math',name:'الرياضيات',icon:'➗',lessons:[{id:'m1',title:'جمع الكسور',mins:15,xp:40,
  objectives:['أجمع كسرين بمقامين مختلفين'],
  blocks:[{t:'concept',h:'الفكرة',x:'نوّحد المقامات أولًا ثم نجمع البسطين.'},
          {t:'check',h:'افحص فهمك',q:'1/2 + 1/4 = ؟',o:['3/4','2/6'],a:0,why:'1/2 = 2/4، و2/4+1/4=3/4.'}],
  quiz:[{type:'mcq',q:'1/3 + 1/3 = ؟',o:['2/3','2/6'],a:0,why:'المقام نفسه: نجمع البسطين فقط.'},
        {type:'fill',q:'لجمع كسرين مختلفَي المقام نوّحد ___.',answers:['المقامات','المقام'],hint:'العدد أسفل الكسر.',why:'توحيد المقامات شرط الجمع.'},
        {type:'tf',q:'1/2 + 1/2 = 2/4.',a:false,why:'الناتج 1 صحيح.'},
        {type:'order',q:'رتّب خطوات الجمع:',items:['توحيد المقامات','جمع البسطين','تبسيط الناتج'],why:'التبسيط آخر خطوة.'}]}]}]};
function admin(){const st=contentStats(S.content);
  return head()+`<h2>🛠 لوحة المعلم / المحتوى</h2>
  <section class="card"><h3>🎨 هوية المنصة (نسختك الخاصة)</h3>
  <p class="mut">غيّر الاسم والشعار واسم المعلم/المركز ودرجة البنفسجي والأزرق — تظهر في التطبيق والتقرير والشهادة وورقة العمل فورًا.</p>
  <p><label>اسم المنصة<br><input value="${esc(S.brand.name)}" onchange="S.brand.name=this.value.trim()||'سُلَّم';save();render()"></label></p>
  <p><label>الشعار النصي<br><input value="${esc(S.brand.tagline)}" onchange="S.brand.tagline=this.value.trim();save();render()"></label></p>
  <p><label>اسم المعلم / المركز (يظهر في الشهادة والتقرير)<br><input value="${esc(S.brand.teacher)}" placeholder="مثال: أستاذ أحمد — مركز النور" onchange="S.brand.teacher=this.value.trim();save()"></label></p>
  <p><label>الألوان (بنفسجي وأزرق)<br><select onchange="S.brand.theme=this.value;save();render()">
  <option value="" ${!S.brand.theme?'selected':''}>بنفسجي ← أزرق (الأصلي)</option>
  <option value="blue" ${S.brand.theme==='blue'?'selected':''}>أزرق ← بنفسجي</option>
  <option value="deep" ${S.brand.theme==='deep'?'selected':''}>بنفسجي وأزرق غامقان</option></select></label></p></section>
  <section class="card"><h3>استيراد محتوى JSON</h3>
  <p class="mut">الصق JSON أو اختر ملفًا، ثم «تحقق» — لن يتغير أي محتوى قبل أن ترى تقرير الأخطاء والتحذيرات ومعاينة الأعداد وتضغط «تطبيق». تُحفظ نسخة من المحتوى الحالي للتراجع.</p>
  <label for="imp">محتوى JSON</label>
  <textarea id="imp" rows="8" placeholder='{"subjects":[...]}' oninput="importText=this.value">${esc(importText)}</textarea>
  <label for="impfile">أو من ملف</label>
  <input id="impfile" type="file" accept=".json,application/json" onchange="readImportFile(this)">
  <div class="row"><button class="btn" onclick="checkImport()">🔍 تحقق ومعاينة</button>
  <button class="btn alt" onclick="importText=JSON.stringify(TEMPLATE,null,2);document.getElementById('imp').value=importText;checkImport()">📋 مثال جاهز (رياضيات)</button>
  <button class="btn alt" onclick="download('sullam-content.json',JSON.stringify(S.content,null,2))">⬇ تصدير المحتوى الحالي</button>
  ${S.backup?'<button class="btn alt" onclick="restoreBackup()">↩ استرجاع المحتوى السابق</button>':''}</div>
  <div id="impreport" aria-live="polite">${importReport||''}</div></section>
  <section class="card"><h3>إحصائيات المحتوى الحالي</h3>
  <p>المواد: <b>${st.subjects}</b> · الدروس: <b>${st.lessons}</b> · الأسئلة: <b>${st.questions}</b>
  (${Object.entries(st.types).map(([t,n])=>({mcq:'اختيار',tf:'صح/خطأ',fill:'فراغ',order:'ترتيب'}[t]||t)+': '+n).join(' · ')})<br>
  دروس مكتملة: <b>${Object.keys(S.done).length}</b> · بطاقات مراجعة: <b>${allCards().length}</b></p>
  <p class="mut"><small>أنواع الأسئلة: mcq (o + a) · tf (a: true/false) · fill (answers: بدائل مقبولة) · order (items بالترتيب الصحيح).
  أضف why لكل سؤال وobjectives لكل درس — التحقق ينبّهك إن غابا.</small></p></section>`}
function readImportFile(input){const f=input.files&&input.files[0];if(!f)return;
  const r=new FileReader();r.onload=()=>{importText=String(r.result||'');const t=$('imp');if(t)t.value=importText;checkImport()};
  r.readAsText(f)}
function checkImport(){importText=$('imp').value;let d;try{d=JSON.parse(importText)}
  catch(e){pendingImport=null;importReport='<div class="errlist"><b>✗ JSON غير صالح نحويًا:</b> '+esc(e.message)+'</div>';render();return}
  const {errors,warnings}=validateContent(d),st=contentStats(d);
  pendingImport=errors.length?null:d;
  importReport=(errors.length
    ?'<div class="errlist"><b>✗ '+errors.length+' خطأ — لن يُطبَّق شيء:</b><ul>'+errors.map(e=>'<li>'+esc(e)+'</li>').join('')+'</ul></div>'
    :'<div class="oklist"><b>✓ صالح للتطبيق.</b> المعاينة: '+st.subjects+' مادة · '+st.lessons+' درس · '+st.questions+' سؤال.</div>')
   +(warnings.length?'<div class="warnlist"><b>⚠ '+warnings.length+' تنبيه (لا يمنع التطبيق):</b><ul>'+warnings.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul></div>':'')
   +(pendingImport?'<p><button class="btn blue" onclick="applyImport()">✅ تطبيق المحتوى الجديد</button></p>':'');
  render()}
function applyImport(){if(!pendingImport)return;
  S.backup=S.content;S.content=pendingImport;pendingImport=null;curSub=null;curLesson=null;
  importReport='<div class="oklist"><b>✓ طُبّق المحتوى الجديد.</b> المحتوى السابق محفوظ — زر «استرجاع المحتوى السابق» يعود به.</div>';
  save();announce('طُبق المحتوى الجديد');render()}
function restoreBackup(){if(!S.backup)return;const cur=S.content;S.content=S.backup;S.backup=cur;
  curSub=null;curLesson=null;importReport='<div class="oklist"><b>✓ استُرجع المحتوى السابق</b> (والمحتوى الحالي صار هو النسخة الاحتياطية).</div>';
  save();render()}

/* ---------- العرض والتهيئة ولوحة المفاتيح ---------- */
function applyPrefs(){document.body.className=[S.dark?'dark':'',S.hc?'hc':'',S.rm?'rm':'',S.spaced?'spaced':'',S.brand.theme?'theme-'+S.brand.theme:''].join(' ').trim();
  document.title=S.brand.name+' | '+S.brand.tagline;
  document.documentElement.style.setProperty('--fs',(S.fs||16)+'px')}
function render(){applyPrefs();
  const views={home,lessons,lesson,quiz,review,mixed:mixedView,exam:examView,report:reportView,cert:certView,profile,admin,print:printView};
  $('app').innerHTML=(views[view]||home)();nav()}
document.addEventListener('keydown',e=>{
  if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement&&document.activeElement.tagName||''))return;
  if(view==='lesson'&&!readAll){const l=findLesson(curSub,curLesson);if(!l)return;
    const cur=S.progress[l.id]||0;
    if(e.key==='ArrowLeft')gotoStep(cur+1);       /* RTL: اليسار = التالي */
    if(e.key==='ArrowRight')gotoStep(cur-1)}
  if(view==='quiz'&&Q&&!Q.done){const q=curQ(),t=q.type||'mcq';
    if(!Q.feedback&&(t==='mcq'||t==='tf')&&/^[1-9]$/.test(e.key)){
      const n=t==='tf'?2:q.o.length,i=+e.key-1;if(i<n){Q.sel=i;render()}}
    if(e.key==='Enter'&&Q.feedback)nextQuestion()}
  if(view==='mixed'&&M&&!M.done){const q=M.items[M.pos].q,t=q.type||'mcq';
    if(!M.feedback&&(t==='mcq'||t==='tf')&&/^[1-9]$/.test(e.key)){
      const n=t==='tf'?2:q.o.length,i=+e.key-1;if(i<n){M.sel=i;render()}}
    if(e.key==='Enter'&&M.feedback)nextMixed()}});
save();render();
/* للاختبارات الآلية فقط */
globalThis.__sullam={SAMPLE,validateContent,contentStats,normAr,fillCorrect,fsrsNext,retrievability,MASTERY,answerText,TEMPLATE,examPool,examCheck,examScore,weakLessons,defaultState,competence,computeStreak,dayDiff,buildMixedQueue,weeklyRecap,streakStatus,getState:()=>S,setState:v=>{S=v},getMixed:()=>M};
