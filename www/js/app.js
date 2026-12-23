
'use strict';
/* سُلَّم v12 — قواعد إغلاق الخطأ: سبب بضغطة واحدة + إغلاق بإثباتين مؤجلين (يوم ثم أسبوع) لا بصح فوري + ورقة إعادة محاولة للطباعة + خريطة فجوات فصل (طلاب×موضوعات) + مسح ما قبل الامتحان، فوق v11 — إنذار مبكر بإجراء واحد + متأخرات الأقدم أولًا وإيصال + استيراد طلاب CSV/Excel بلا تكرار + مركز تجريبي قابل للحذف بضغطة + صفحة معلم محلية بلا حساب، فوق v10 — رابط ولي أمر بلا حساب + تنظيم حصص + كشك باب + فرز مجاني + مسطرة تركيز، فوق v9 حضور QR أوفلاين وفوق v8 — منصة تعليمية عامة: إدارة حصص واشتراكات عامة (لا أكاديمية قرآن؛ ذلك تطبيق مستقل لاحقًا)، فوق v7. */
/* المحتوى الافتراضي في js/data.js */
/* ---------- الحالة والترحيل من v2 ---------- */
function todayKey(d){d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function defaultState(){return{schemaVersion:12,focusLine:false,focusSize:1,triage:null,academy:null,games:[],voiceEncourage:false,freezes:1,bestStreak:0,lastGrace:null,lastFreezeAward:0,freezeLog:[],streakNote:'',daily:{},compHistory:{},studentName:'',grade:'',brand:{name:'سُلَّم',tagline:'تعلّم يصعد بك، درجة درجة',teacher:'',theme:''},xp:0,level:1,streak:0,done:{},dark:false,hc:false,rm:false,spaced:false,fs:16,reminder:'18:37',dailyGoal:50,content:SAMPLE,titles:[],srs:{},mastery:{},progress:{},activity:{},stats:{answered:0,correct:0,reviews:0,retained:0},backup:null,lastDay:null,exams:[],certificates:[],history:[],qstats:{}}}
let S;
{ /* كل مفتاح يُقرأ وحده: تلف أحدث نسخة لا يمسح الكل، نرجع لأقدم نسخة سليمة (والقديمة لا تُكتب فوقها أبدًا) */
  const readKey=k=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');
    return(v&&typeof v==='object'&&!Array.isArray(v))?v:null}catch(e){return null}};
  const found=['sullam12','sullam11','sullam10','sullam9','sullam8','sullam7','sullam6','sullam5','sullam4','sullam3','sullam2']
    .map(readKey).find(Boolean);
  S=Object.assign(defaultState(),found||{});
}
S.srs=S.srs||{};S.mastery=S.mastery||{};S.progress=S.progress||{};S.activity=S.activity||{};
S.stats=Object.assign({answered:0,correct:0,reviews:0,retained:0},S.stats||{});
S.brand=Object.assign({name:'سُلَّم',tagline:'تعلّم يصعد بك، درجة درجة',teacher:'',theme:''},S.brand||{});
S.exams=S.exams||[];S.certificates=S.certificates||[];S.history=S.history||[];S.qstats=S.qstats||{};S.studentName=S.studentName||'';S.grade=S.grade||'';
S.schemaVersion=12;S.focusLine=!!S.focusLine;S.focusSize=S.focusSize===2?2:1;S.triage=S.triage||null;S.games=Array.isArray(S.games)?S.games.filter(g=>g&&g.title&&Array.isArray(g.pairs)&&g.pairs.length>=2):[];S.voiceEncourage=!!S.voiceEncourage;if(S.freezes==null)S.freezes=1;S.bestStreak=Math.max(S.bestStreak||0,S.streak||0);S.freezeLog=S.freezeLog||[];S.daily=S.daily||{};S.compHistory=S.compHistory||{};
const save=()=>{try{const ck=todayKey();S.compHistory=S.compHistory||{};S.compHistory[ck]=competence(S).score;
  [S.compHistory,S.daily||{}].forEach(o=>{const ks=Object.keys(o).sort();while(ks.length>200)delete o[ks.shift()]});
  localStorage.setItem('sullam12',JSON.stringify(S))}catch(e){announce('تعذّر الحفظ: مساحة التخزين ممتلئة، صدّر نسخة احتياطية من حسابي')}};
let view='home',curSub=null,curLesson=null,hideVerse=false,vsize=22,searchQ='',readAll=false;
/* تبويب آخر حفظ؟ نتبنّى نسخته بدل الكتابة فوقها بنسختنا القديمة (لا معاملة متعددة التبويبات محليًا) */
try{if(typeof window!=='undefined'&&window.addEventListener)window.addEventListener('storage',e=>{
  if(!e||e.key!=='sullam12'||!e.newValue)return;
  try{const v=JSON.parse(e.newValue);if(!v||typeof v!=='object'||Array.isArray(v))return;
    S=Object.assign(defaultState(),v);S.schemaVersion=12;ensureAcademy();render()}catch(err){}
})}catch(e){}
let flashFlip=false,matchSel=null,matchGameId=null,matchDone=0,matchTotal=0,matchMistakes=0,gameMsg='',pendingImport=null,importReport=null,showKey=false,importText='';
let Q=null; /* جلسة اختبار */
let E=null,examTimer=null,certData=null; /* جلسة امتحان مؤقت */
let M=null; /* جلسة مراجعة مختلطة v5 */
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const jsEsc=s=>String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;').replace(/\r/g,'\\r').replace(/\n/g,'\\n').replace(/</g,'\\x3c').replace(/>/g,'\\x3e');
const safeId=s=>/^[A-Za-z0-9_-]{1,64}$/.test(String(s||''))?String(s):'id_'+Math.random().toString(36).slice(2,10);
function revealHint(btn){if(!btn)return;const p=document.createElement('p');p.className='mut';p.textContent='💡 '+(btn.dataset.hint||'');btn.replaceWith(p)}
function announce(t){const el=$('live');if(el)el.textContent=t}
function toast(msg,kind=''){announce(msg);const t=$('toast');if(!t)return;t.textContent=msg;t.className='toast show'+(kind?' '+kind:'');if(typeof clearTimeout==='function')clearTimeout(t._h);if(typeof setTimeout==='function')t._h=setTimeout(()=>{t.className='toast'},3200)}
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
  if(!d||typeof d!=='object'||Array.isArray(d)||_dangerousKeys(d)||!Array.isArray(d.subjects)||!d.subjects.length){
    return{errors:['الجذر يجب أن يكون كائنًا آمنًا فيه subjects: مصفوفة غير فارغة.'],warnings}}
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
function nav(){const items=[['home','🏠 الرئيسية'],['lessons','📚 الدروس'],['review','🃏 المراجعة'],['exam','📝 الامتحان'],['profile','👤 حسابي'],['academy','🗓 إدارة الحصص'],['admin','🛠 الإدارة']];
  const due=dueCards().length;
  $('nav').innerHTML=items.map(([v,l])=>`<button class="${view===v?'on':''}" aria-current="${view===v?'page':'false'}" onclick="go('${v}')">${l}${v==='review'&&due?' ('+due+')':''}</button>`).join('');
  const onBtn=$('nav').querySelector&&$('nav').querySelector('button.on');if(onBtn&&typeof onBtn.scrollIntoView==='function')onBtn.scrollIntoView({inline:'center',block:'nearest'})}
function go(v){view=v;render();const a=$('app');if(a)a.focus({preventScroll:true});window.scrollTo(0,0)}
function toggleDarkQuick(){S.dark=!S.dark;save();render();toast(S.dark?'تم تفعيل الوضع الليلي':'تم تفعيل الوضع النهاري')}
function head(){const b=S.brand;return `<div class="brand"><div class="logo" aria-hidden="true">${esc((b.name||'س').trim()[0]||'س')}</div><div style="flex:1"><h1>${esc(b.name)}</h1><p>${esc(b.tagline)}</p></div><button class="btn alt small no-print" type="button" onclick="toggleDarkQuick()" aria-label="تبديل الوضع الليلي">${S.dark?'☀️':'🌙'}</button></div>`}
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
  ${due?`<section class="card"><h2>${due} بطاقة مراجعة مستحقة</h2><p class="mut">مراجعة قصيرة الآن تثبّت ما تعلمته قبل أن يتبخر.</p><button class="btn blue" onclick="go('review')">ابدأ المراجعة</button></section>`:''}
  ${tgt?`<section class="card"><h2>تابع من حيث توقفت</h2><p><b>${esc(tgt.l.title)}</b><br><span class="mut">${esc(tgt.s.name)} · إتقان: ${MASTERY[masteryLevel(tgt.l.id)]} <span class="stars" aria-hidden="true">${masteryStars(tgt.l.id)}</span></span></p>
  <button class="btn" onclick="openLesson('${jsEsc(tgt.s.id)}','${jsEsc(tgt.l.id)}')">▶ ${S.progress[tgt.l.id]>0?'تابع الدرس':'ابدأ الدرس'}</button></section>`:''}
  <section class="card"><h2>نشاط آخر 7 أيام</h2><div class="week" role="img" aria-label="نقاط كل يوم: ${days.map(d=>d.label+' '+d.xp).join('، ')}">
  ${days.map(d=>`<div><i style="height:${Math.max(4,Math.round(d.xp/max*64))}px"></i>${d.label}<br>${d.xp}</div>`).join('')}</div></section>
  ${weeklyCard()}
  ${!S.studentName?`<section class="card"><h2>أهلًا بك في ${esc(S.brand.name)}</h2><p class="mut">اكتب اسم الطالب ليظهر في التقرير والشهادة.</p><label for="stname">اسم الطالب</label><input id="stname" autocomplete="name" placeholder="مثال: أحمد محمد"><button class="btn" onclick="S.studentName=document.getElementById('stname').value.trim();save();render()">حفظ الاسم</button></section>`:''}
  <section class="card triagecard"><h2>جديد هنا؟ اختبار مستوى مجاني قصير</h2><p class="mut">٥ أسئلة في دقيقتين: هدفك ومستواك ووقتك، ثم ٣ أسئلة سريعة — ونرشّح لك نقطة بداية وخطة أسبوع. بلا حساب وبلا تشخيص أو وعود.</p><div class="row"><button class="btn" onclick="startTriage()">ابدأ الفرز المجاني</button>${S.triage?'<span class="pill blue">آخر فرز: '+esc(S.triage.subjectName||'')+' · '+esc(S.triage.path||'')+'</span>':''}</div></section>
  <section class="card"><h2>امتحان محاكي مؤقّت</h2><p class="mut">أسئلة مخلوطة من موادك، بلا تلميح ولا تغذية حتى التسليم، ثم نتيجة مفصلة ودفتر أخطاء.</p><div class="row"><button class="btn blue" onclick="go('exam')">ابدأ الامتحان</button><button class="btn alt" onclick="view='report';render()">📊 تقرير ولي الأمر</button></div></section>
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
  <input id="search" type="search" placeholder="🔎 ابحث عن درس أو مادة…" value="${esc(searchQ)}" oninput="searchQ=this.value;clearTimeout(window.__searchT);window.__searchT=setTimeout(()=>{render();const el=document.getElementById('search');if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length)}},150)">
  ${q?`<section class="card"><h3>نتائج البحث (${hits.length})</h3>${hits.length?hits.map(({s,l})=>`<div class="task"><span><b>${esc(l.title)}</b><br><span class="mut">${esc(s.name)} · ${MASTERY[masteryLevel(l.id)]}</span></span><button class="btn small" onclick="openLesson('${jsEsc(s.id)}','${jsEsc(l.id)}')">افتح</button></div>`).join(''):'<p class="mut">لا نتائج. جرّب كلمة أخرى.</p>'}</section>`:''}
  <div class="grid">${S.content.subjects.map(s=>{const m=subjectMastery(s);return `
  <button class="card subject" onclick="curSub='${jsEsc(s.id)}';render()"><div class="ic" aria-hidden="true">${esc(s.icon||'📚')}</div>
  <h3>${esc(s.name)}</h3><p class="mut">${s.lessons.length} درس · إتقان المادة ${m}%</p>
  <div class="bar light" role="progressbar" aria-valuenow="${m}" aria-valuemin="0" aria-valuemax="100" aria-label="إتقان ${esc(s.name)}"><i style="width:${m}%"></i></div></button>`}).join('')}</div>`}
  const s=findSub(curSub);if(!s){curSub=null;return lessons()}
  return head()+`<button class="btn alt" onclick="curSub=null;render()">← كل المواد</button>
  <h2>${esc(s.icon||'📚')} ${esc(s.name)} <span class="pill">إتقان ${subjectMastery(s)}%</span></h2>
  <div class="path">${s.lessons.map((l,i)=>{const un=lessonUnlocked(s,i),ml=masteryLevel(l.id);return `
  <div class="step"><button class="node ${S.done[l.id]?'done':''} ${un?'':'lock'} ${ml===4?'m4':''}" ${un?'':'aria-disabled="true"'}
    aria-label="${esc(l.title)}، إتقان ${MASTERY[ml]}${un?'':'، مقفل حتى تتقن الدرس السابق'}"
    onclick="${un?`openLesson('${jsEsc(s.id)}','${jsEsc(l.id)}')`:`toast('🔒 أكمل الدرس السابق أو حقق فيه 60% على الأقل لتفتح هذا الدرس')`}">
    ${un?(S.done[l.id]?'✓':'▶'):'🔒'}</button>
  <span>${esc(l.title)}<br><small class="mut">${l.mins||15} دقيقة · ${l.xp||40} XP · ${MASTERY[ml]}</small>
  <br><span class="stars" aria-hidden="true">${masteryStars(l.id)}</span></span></div>`}).join('')}</div>`}
function openLesson(sid,lid){curSub=sid;curLesson=lid;view='lesson';readAll=false;render();window.scrollTo(0,0)}
function blockHTML(b){if(b.t==='verse')return `<div class="block concept"><div class="row no-print">
  <button class="btn alt small" onclick="hideVerse=!hideVerse;render()">${hideVerse?'إظهار النص':'إخفاء للحفظ'}</button>
  <span><button class="btn alt small" aria-label="تكبير الخط" onclick="vsize=Math.min(34,vsize+2);render()">A+</button>
  <button class="btn alt small" aria-label="تصغير الخط" onclick="vsize=Math.max(16,vsize-2);render()">A-</button></span></div>
  <p class="verse ${hideVerse?'blur':''}" style="font-size:${vsize}px" ${hideVerse?'aria-hidden="true"':''}>${esc(b.x)}</p></div>`;
  if(b.t==='check')return `<div class="block check"><b>❓ ${esc(b.h||'افحص فهمك')}</b><p>${esc(b.q)}</p>
  ${b.o.map((o,i)=>`<button class="opt" data-why="${esc(b.why||'')}" onclick="checkBlock(this,${i},${b.a})">${esc(o)}</button>`).join('')}
  <div class="checkmsg" aria-live="polite"></div></div>`;
  const icons={warn:'⚠',concept:'💡',mind:'🧠',example:'✏️',summary:'📌',eq:'∑'};
  return `<div class="block ${b.t}">${b.h?`<b>${icons[b.t]||'•'} ${esc(b.h)}</b>`:''}<p>${esc(b.x)}</p></div>`}
function checkBlock(el,i,a){const box=el.closest('.block');const ok=i===a;const why=el.dataset.why||'';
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
  <span><button class="btn alt small" aria-pressed="${!!S.focusLine}" onclick="toggleFocusLine()">${S.focusLine?'إيقاف مسطرة التركيز':'📏 مسطرة تركيز سطر'}</button>
  <button class="btn alt small" onclick="readAll=!readAll;render()">${readAll?'وضع الخطوات':'قراءة كاملة'}</button>
  <button class="btn alt small" onclick="view='print';render()">🖨 طباعة / ورقة عمل</button></span></div>
  <section class="card"><p class="mut">${esc(s.name)} · ${l.mins||15} دقيقة · ${l.xp||40} XP ·
  <span class="pill ${ml>=3?'gold':'blue'}">إتقان: ${MASTERY[ml]} ${masteryStars(l.id)}</span></p><h2>${esc(l.title)}</h2>${focusLineHtml()}`;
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
  <button class="btn alt" onclick="finishLesson('${jsEsc(l.id)}',${l.xp||40})">${S.done[l.id]?'أنهيت الدرس ✓':'إنهاء الدرس'}</button></div>`}
function gotoStep(i){const l=findLesson(curSub,curLesson);if(!l)return;
  const total=(l.objectives&&l.objectives.length?1:0)+l.blocks.length+1;
  S.progress[l.id]=Math.max(0,Math.min(total-1,i));save();render()}
function finishLesson(id,xp){if(!S.done[id]){S.done[id]=1;addXP(xp);announce('اكتمل الدرس')}
  save();go('lessons');toast('🎉 أحسنت! اكتمل الدرس — جرّب التحدي لرفع إتقانك.','ok')}

/* ---------- محرك الاختبار: اختيار / صح-خطأ / ملء فراغ / ترتيب + إعادة الأخطاء ---------- */
function shuffled(arr,seed){const a=arr.slice();let s=seed||7;
  for(let i=a.length-1;i>0;i--){s=(s*9301+49297)%233280;const j=Math.floor(s/233280*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  if(a.length>1&&a.every((v,i)=>v===arr[i]))a.push(a.shift());return a}
function startQuiz(){const l=findLesson(curSub,curLesson);if(!l||!(l.quiz||[]).length){toast('لا أسئلة في هذا الدرس بعد.');return}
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
    ${q.hint&&!Q.feedback?`<button class="btn alt small" data-hint="${esc(q.hint)}" onclick="revealHint(this)">💡 تلميح</button>`:''}`}
  else if(t==='order'){const pool=shuffled(q.items,(Q.queue[Q.pos]+1)*13).filter(x=>!Q.order.includes(x));
    body=`<p class="mut">اضغط العناصر بالترتيب الصحيح (أو استخدم أزرار ↑ ↓ بعد اختيارها):</p>
    <div>${Q.order.map((x,i)=>`<div class="orderitem"><span class="pill">${i+1}</span><b>${esc(x)}</b>
      <button class="btn alt small" aria-label="نقل لأعلى" ${Q.feedback||i===0?'disabled':''} onclick="moveOrder(${i},-1)">↑</button>
      <button class="btn alt small" aria-label="نقل لأسفل" ${Q.feedback||i===Q.order.length-1?'disabled':''} onclick="moveOrder(${i},1)">↓</button>
      <button class="btn alt small" aria-label="إزالة" ${Q.feedback?'disabled':''} onclick="Q.order.splice(${i},1);render()">✕</button></div>`).join('')||'<p class="mut">لم تختر شيئًا بعد.</p>'}</div>
    <div>${pool.map(x=>`<button class="chip" ${Q.feedback?'disabled':''} data-val="${esc(x)}" onclick="Q.order.push(this.dataset.val);render()">${esc(x)}</button>`).join('')}</div>`}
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
      ${!Q.feedback.ok&&!isRetry?'<br><span class="mut">سيعود هذا السؤال في نهاية التحدي لتصححه، وإثباته المحسوب بعد يوم ثم أسبوع.</span>':''}
      ${Q.feedback.ok?feedbackNoteText(Q.feedback.note):''}
      ${!Q.feedback.ok?causePickerHtml(l.id+':'+Q.queue[Q.pos]):''}</div>
      <button class="btn" id="nextq" onclick="nextQuestion()">${Q.pos+1>=total?'عرض النتيجة':'السؤال التالي ←'}</button>`
    :`<button class="btn" ${canSubmit?'':'disabled'} onclick="submitAnswer()">تأكيد الإجابة</button>`}
    <p><button class="btn alt small" onclick="if(confirm('إنهاء التحدي الآن؟ لن تُحسب نتيجة جزئية.')){Q=null;view='lesson';render()}">إنهاء التحدي</button></p>
    <p class="mut kbd-hint"><small>اختصارات لوحة المفاتيح: الأرقام 1–4 للاختيار، ثم Enter للتحقق والمتابعة.</small></p>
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
  const note=firstTry?noteAnswer(l.id+':'+idx,ok):null;
  Q.feedback={ok,note};save();announce(ok?'إجابة صحيحة':'إجابة غير صحيحة');render();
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
  const stats=mistakeNotebook()+`<section class="card"><h3>ذاكرتك في أرقام</h3>
   <p>بطاقات كلية: <b>${all.length}</b> · مستحقة الآن: <b>${due.length}</b>
   ${ret!=null?' · نسبة الاحتفاظ: <b>'+ret+'%</b> ('+S.stats.reviews+' مراجعة)':''}</p>
   <p class="mut">توقع المستحق: ${fc.map((n,i)=>['اليوم','غدًا','بعد يومين','+3','+4','+5','+6'][i]+': '+n).join(' · ')}</p>
   <div class="row no-print"><button class="btn alt small" onclick="go('bank')">🗂 بنك الأسئلة والتدريب المخصّص</button></div>
   <p class="mut"><small>الجدولة بنموذج صعوبة/استقرار/استرجاع (DSR) مبسّط مستوحى من FSRS، بهدف احتفاظ 90%:
   البطاقة تعود قبل أن تنساها بقليل، وكلما تذكّرتها بسهولة ابتعد موعدها.</small></p></section>`;
  if(!due.length)return head()+mixedEntryCard()+`<section class="card"><h2>لا بطاقات مستحقة الآن</h2>
    <p class="mut">راجعت كل شيء. أكمل درسًا جديدًا أو عد لاحقًا — بطاقاتك مجدولة في مواعيدها.</p>
    <div class="row"><button class="btn" onclick="go('lessons')">الدروس</button><button class="btn alt" onclick="go('bank')">🗂 بنك الأسئلة</button></div></section>`+matchCard()+gamesCard()+stats;
  const c=due[0],st=S.srs[c.k],now=Date.now();
  const R=st?Math.round(retrievability(st,now)*100):null;
  const previews=[0,1,2,3].map(r=>fmtInterval(fsrsNext(st,r,now).due-now));
  return head()+`<h2>مراجعة متباعدة</h2>`+mixedEntryCard()+`
  <p class="mut">${due.length} بطاقة مستحقة · ${esc(c.sub)} · ${esc(c.lesson)}
  ${st?' · تذكّرك المتوقع الآن: '+R+'% · مراجعات سابقة: '+st.reps:' · بطاقة جديدة'}</p>
  <button class="flash ${flashFlip?'flipin':''}" onclick="flashFlip=!flashFlip;render()"
    aria-label="بطاقة مراجعة، اضغط لقلبها">${flashFlip
      ?'<span><small class="mut">الإجابة</small><br><b>'+esc(c.a)+'</b></span>'
      :'<span>'+esc(c.q)+'<br><small class="mut">فكّر أولًا… ثم اضغط لعرض الإجابة</small></span>'}</button>
  ${flashFlip?`<p class="mut">كيف كان تذكّرك؟ (الموعد التالي تحت كل زر)</p>
  <div class="grid">${[['نسيتها',0],['صعبة',1],['جيدة',2],['سهلة',3]].map(([label,r])=>
    `<button class="btn ${r>=2?'':'alt'}" onclick="rateCard('${jsEsc(c.k)}',${r})">${label}<br><small>${previews[r]}</small></button>`).join('')}</div>`:''}
  ${matchCard()}${gamesCard()}${stats}`}
function rateCard(k,r){S.srs[k]=fsrsNext(S.srs[k],r,Date.now());
  S.stats.reviews++;if(r>0)S.stats.retained++;bumpDaily('reviews');addXP(2);flashFlip=false;save();
  announce('جُدولت البطاقة بعد '+fmtInterval(S.srs[k].due-Date.now()));render()}

/* ---------- ألعاب المعلم القابلة للتعديل v6 (فكرة قوالب ألعاب، تنفيذ خاص) ---------- */
function parseGamePairs(text){const pairs=[],errors=[];String(text||'').split(/\n+/).forEach((line,i)=>{
  const t=line.trim();if(!t)return;const m=t.split(/\s*(?:=|\|)\s*/);
  if(m.length<2||!m[0].trim()||!m.slice(1).join('=').trim()){errors.push('السطر '+(i+1)+': اكتبه بصيغة «السؤال = الإجابة»');return}
  pairs.push({q:m[0].trim(),a:m.slice(1).join('=').trim()})});
  return{pairs,errors}}
function validateGame(title,pairs){const errors=[];
  if(!String(title||'').trim())errors.push('اكتب عنوان اللعبة');
  if(!Array.isArray(pairs)||pairs.length<2)errors.push('تحتاج اللعبة زوجين على الأقل');
  if(Array.isArray(pairs)&&pairs.length>12)errors.push('الحد الأقصى 12 زوجًا في اللعبة الواحدة');
  const qs=new Set(),as=new Set();
  (pairs||[]).forEach(p=>{const q=normAr(p.q),a=normAr(p.a);
    if(qs.has(q))errors.push('سؤال مكرر: '+p.q);qs.add(q);
    if(as.has(a))errors.push('إجابة مكررة تجعل المطابقة ملتبسة: '+p.a);as.add(a)});
  return errors}
function speakEncourage(text){if(!S.voiceEncourage)return;
  try{if(!('speechSynthesis' in window))return;const u=new SpeechSynthesisUtterance(text);
  u.lang='ar-EG';u.rate=1;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
function gamesCard(){const list=(S.games||[]).map(g=>`<div class="row"><span><b>${esc(g.title)}</b>
  <span class="mut">· ${g.pairs.length} أزواج · لُعبت ${g.plays||0} مرة${g.bestMistakes!=null?' · أفضل نتيجة: '+g.bestMistakes+' خطأ':''}</span></span>
  <button class="btn small" onclick="startCustomMatch('${jsEsc(g.id)}')">العب</button></div>`).join('');
  return `<section class="card"><h3>ألعاب المعلم</h3>
  <p class="mut">ألعاب مطابقة يصنعها المعلم من دروسه — من لوحة الإدارة، بلا حساب وبلا إنترنت.</p>
  ${list||'<p class="mut">لا ألعاب بعد. المعلم يضيف أول لعبة من «الإدارة» في دقيقة.</p>'}
  <label><input type="checkbox" ${S.voiceEncourage?'checked':''} onchange="S.voiceEncourage=this.checked;save();if(this.checked)speakEncourage('أحسنت، واصل التقدم')"> تشجيع صوتي عند إكمال اللعبة</label>
  </section>`}
function startCustomMatch(id){const g=(S.games||[]).find(x=>x.id===id);if(!g)return;
  matchSel=null;matchGameId=id;matchDone=0;matchTotal=g.pairs.length;matchMistakes=0;
  const pool=g.pairs.map((p,i)=>({k:id+':'+i,q:p.q,a:p.a}));
  const box=$('match');if(!box)return;
  box.innerHTML='<p><b>'+esc(g.title)+'</b></p>'+pool.map(c=>`<button class="chip" data-k="${esc(c.k)}" onclick="pickMatch(this,'q',this.dataset.k)">${esc(c.q)}</button>`).join('')
   +'<hr>'+shuffled(pool,Date.now()%997).map(c=>`<button class="chip" data-k="${esc(c.k)}" onclick="pickMatch(this,'a',this.dataset.k)">${esc(c.a)}</button>`).join('');
  box.scrollIntoView({behavior:'smooth',block:'center'})}
function createGame(){const title=($('gtitle')||{}).value||'',text=($('gpairs')||{}).value||'';
  const parsed=parseGamePairs(text),errors=parsed.errors.concat(validateGame(title,parsed.pairs));
  if(errors.length){gameMsg='<div class="errlist"><b>✗ لم تُحفظ اللعبة:</b><ul>'+errors.map(e=>'<li>'+esc(e)+'</li>').join('')+'</ul></div>';render();return}
  S.games.push({id:'g'+Date.now().toString(36),title:title.trim(),pairs:parsed.pairs,plays:0,bestMistakes:null,created:todayKey()});
  gameMsg='<div class="oklist"><b>✓ حُفظت اللعبة</b> — تظهر الآن في صفحة المراجعة للطالب.</div>';save();announce('حُفظت اللعبة');render()}
function deleteGame(id){S.games=S.games.filter(g=>g.id!==id);gameMsg='';save();render()}
function exportGames(){download('sullam-games.json',JSON.stringify({games:S.games},null,2))}
function importGames(input){const f=input.files&&input.files[0];if(!f)return;const r=new FileReader();
  r.onload=()=>{try{const d=JSON.parse(String(r.result||''));const arr=Array.isArray(d)?d:d.games;
    if(!Array.isArray(arr))throw new Error('الملف لا يحتوي قائمة ألعاب');
    let added=0;arr.forEach(g=>{const pairs=(g.pairs||[]).map(p=>({q:String(p.q||'').trim(),a:String(p.a||'').trim()}));
      if(!validateGame(g.title,pairs).length){S.games.push({id:'g'+Date.now().toString(36)+added,title:String(g.title).trim(),pairs,plays:0,bestMistakes:null,created:todayKey()});added++}});
    gameMsg=added?'<div class="oklist"><b>✓ استُوردت '+added+' لعبة</b> (تجاهلنا غير الصالحة).</div>'
      :'<div class="errlist"><b>✗ لا ألعاب صالحة في الملف.</b></div>';
  }catch(e){gameMsg='<div class="errlist"><b>✗ تعذّر الاستيراد:</b> '+esc(e.message)+'</div>'}
  save();render()};r.readAsText(f)}
function adminGamesCard(){const list=(S.games||[]).map(g=>`<div class="row"><span><b>${esc(g.title)}</b>
  <span class="mut">· ${g.pairs.length} أزواج · لُعبت ${g.plays||0}</span></span>
  <button class="btn alt small" data-gid="${esc(g.id)}" data-gtitle="${esc(g.title)}" onclick="if(confirm('حذف لعبة '+this.dataset.gtitle+'؟'))deleteGame(this.dataset.gid)">حذف</button></div>`).join('');
  return `<section class="card"><h3>ألعاب مطابقة من صنعك</h3>
  <p class="mut">حوّل أي درس إلى لعبة في دقيقة: عنوان، ثم كل سطر «السؤال = الإجابة» (2 إلى 12 زوجًا، بلا تكرار). تظهر للطالب في المراجعة، وتُحفظ مع تقدمه ونسخته الاحتياطية.</p>
  <p><label>عنوان اللعبة<br><input id="gtitle" placeholder="مثال: عواصم عربية"></label></p>
  <label for="gpairs">الأزواج (سطر لكل زوج)</label>
  <textarea id="gpairs" rows="6" placeholder="مصر = القاهرة&#10;السعودية = الرياض&#10;المغرب = الرباط"></textarea>
  <div class="row"><button class="btn" onclick="createGame()">✅ احفظ اللعبة</button>
  <button class="btn alt" onclick="document.getElementById('gtitle').value='عواصم عربية';document.getElementById('gpairs').value='مصر = القاهرة\\nالسعودية = الرياض\\nالمغرب = الرباط\\nالعراق = بغداد'">📋 مثال جاهز</button>
  ${S.games.length?'<button class="btn alt" onclick="exportGames()">⬇ تصدير الألعاب</button>':''}
  <label class="btn alt">⬆ استيراد ألعاب<input type="file" accept=".json,application/json" hidden onchange="importGames(this)"></label></div>
  <div aria-live="polite">${gameMsg||''}</div>${list}</section>`}

function matchCard(){return `<section class="card"><h3>مطابقة سريعة</h3>
  <p class="mut">طابِق كل سؤال بإجابته — تدريب إضافي لا يؤثر في جدول المراجعة.</p>
  <div id="match"></div><button class="btn alt" onclick="startMatch()">ابدأ المطابقة</button></section>`}
function startMatch(){matchGameId=null;matchDone=0;matchMistakes=0;const pool=shuffled(allCards(),Date.now()%997).slice(0,4);matchSel=null;matchTotal=pool.length;
  if(pool.length<2){$('match').innerHTML='<p class="mut">تحتاج بطاقتين على الأقل.</p>';return}
  $('match').innerHTML=pool.map(c=>`<button class="chip" data-k="${esc(c.k)}" onclick="pickMatch(this,'q',this.dataset.k)">${esc(c.q)}</button>`).join('')
   +'<hr>'+shuffled(pool,31).map(c=>`<button class="chip" data-k="${esc(c.k)}" onclick="pickMatch(this,'a',this.dataset.k)">${esc(c.a)}</button>`).join('')}
function pickMatch(el,side,k){if(!matchSel){matchSel={el,side,k};el.classList.add('sel');return}
  if(matchSel.el===el){el.classList.remove('sel');matchSel=null;return}
  const ok=matchSel.k===k&&matchSel.side!==side;
  if(ok){matchSel.el.disabled=el.disabled=true;matchSel.el.classList.remove('sel');addXP(5);matchDone++;
    if(matchTotal&&matchDone>=matchTotal){const g=matchGameId?(S.games||[]).find(x=>x.id===matchGameId):null;
      if(g){g.plays=(g.plays||0)+1;if(g.bestMistakes==null||matchMistakes<g.bestMistakes)g.bestMistakes=matchMistakes}
      announce('أكملت اللعبة كلها');speakEncourage(matchMistakes===0?'ممتاز، أكملت اللعبة دون أي خطأ':'أحسنت، أكملت اللعبة، واصل التقدم');
      const box=$('match');if(box)box.insertAdjacentHTML('beforeend','<p class="oklist"><b>🏆 أكملت اللعبة</b> · أخطاء: '+matchMistakes+'</p>')}
    else announce('مطابقة صحيحة')}
  else{matchMistakes++;el.classList.add('shake');matchSel.el.classList.remove('sel');announce('ليست مطابقة')}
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
  <h3>️ تدريبات</h3>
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
  return head()+`<h2>المتصدرون</h2><p class="mut">موسم الخريف · لوحة محلية تجريبية حتى ربط الحسابات</p>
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
  <section class="card"><h3>سلسلتك بهدوء</h3><p>الحالية: <b>${S.streak} يوم</b> · الأطول: <b>${S.bestStreak||S.streak} يوم</b> · تجميدات متاحة: <b>🧊 ${S.freezes||0}</b></p>
  <p class="mut">${esc(streakStatus())} تكسب تجميدًا عند كل 7 أيام سلسلة (بحد أقصى 2)، ولك يوم سماح مجاني كل 30 يومًا. الغياب لا يمسّ إتقانك ولا نقاط كفاءتك.</p></section>
  <section class="card"><h3>إمكانية الوصول والعرض</h3>
  <p><label>حجم الخط <b>${S.fs}</b><br><input type="range" min="14" max="22" value="${S.fs}" aria-label="حجم الخط"
    oninput="S.fs=+this.value;save();applyPrefs()"></label></p>
  <p><label><input type="checkbox" ${S.dark?'checked':''} onchange="S.dark=this.checked;save();render()"> الوضع الليلي</label></p>
  <p><label><input type="checkbox" ${S.hc?'checked':''} onchange="S.hc=this.checked;save();render()"> تباين عالٍ</label></p>
  <p><label><input type="checkbox" ${S.spaced?'checked':''} onchange="S.spaced=this.checked;save();render()"> تباعد أسطر أوسع (أسهل للقراءة)</label></p>
  <p><label><input type="checkbox" ${S.focusLine?'checked':''} onchange="S.focusLine=this.checked;save();render()"> 📏 مسطرة تركيز سطر في الدرس (تتبع إصبعك/المؤشر، وتتحرك بأزرار ↑ ↓)</label>
  <label>ارتفاع المسطرة<select onchange="S.focusSize=+this.value;save();render()"><option value="1" ${S.focusSize===1?'selected':''}>سطر واحد</option><option value="2" ${S.focusSize===2?'selected':''}>سطران</option></select></label></p>
  <p class="mut"><small>إصدار سُلَّم v12 · بياناتك على هذا الجهاز (مفتاح sullam12)، ونسخ v11 وما قبلها باقية للرجوع.</small></p>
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
function download(name,text,type){const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type:type||'application/json'}));a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
/* التصدير لا يحمل سر الرقم السري أبدًا (لا هاش ولا غيره) — الرقم يبقى على هذا الجهاز،
   وبعد الاستيراد على جهاز جديد يُعيَّن رقم جديد من الإعدادات. */
function academyForExport(ac){const copy=JSON.parse(JSON.stringify(ac||ensureAcademy()));copy.pin='';return copy}
function stateForExport(){const copy=JSON.parse(JSON.stringify(S));delete copy.content;
  if(copy.academy)copy.academy.pin='';return copy}
const _isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const _numOk=(v,max)=>v==null||(typeof v==='number'&&isFinite(v)&&v>=0&&v<=(max||1e9));
const _strOk=(v,max)=>v==null||(typeof v==='string'&&v.length<=(max||500));
function _dangerousKeys(v,depth){depth=depth||0;if(!v||typeof v!=='object')return false;if(depth>8)return true;
  return Object.keys(v).some(k=>k==='__proto__'||k==='constructor'||k==='prototype'||_dangerousKeys(v[k],depth+1))}
function validateAcademyImport(d){
  if(!_isObj(d))return{ok:false,error:'الملف ليس بيانات حصص صالحة'};
  if(_dangerousKeys(d))return{ok:false,error:'الملف فيه مفاتيح غير آمنة — رُفض وبياناتك الحالية كما هي'};
  for(const k of['students','teachers','sessions'])if(!Array.isArray(d[k]))return{ok:false,error:'الملف ناقص: '+k};
  for(const k of['attendance','holidays','waitlist','payments','gapMarks'])if(d[k]!=null&&!Array.isArray(d[k]))return{ok:false,error:'حقل تالف: '+k};
  if(d.students.length>5000||d.teachers.length>1000||d.sessions.length>50000
    ||(d.attendance||[]).length>100000||(d.waitlist||[]).length>5000||(d.payments||[]).length>50000||(d.gapMarks||[]).length>20000)
    return{ok:false,error:'الملف أكبر من الحد المعقول — رُفض'};
  const dup=(arr,label)=>{const seen=new Set();for(const x of arr){if(!_isObj(x)||!_strOk(x.id,80)||!x.id)
      return label+' فيه سجل تالف أو بلا معرف';
    if(seen.has(x.id))return label+' فيه معرف مكرر';seen.add(x.id)}return null};
  let e=dup(d.students,'الطلاب')||dup(d.teachers,'المعلمون')||dup(d.sessions,'الحصص');
  if(e)return{ok:false,error:e+' — رُفض الاستيراد وبياناتك الحالية كما هي'};
  for(const st of d.students)if(!_strOk(st.name,160)||!st.name||!_numOk(st.totalSessions,10000)
    ||!_numOk(st.pricePerSession)||!_strOk(st.parentPhone,40)||!_strOk(st.notes,1000))
    return{ok:false,error:'فيه طالب تالف في الملف — رُفض الاستيراد'};
  for(const p of(d.payments||[]))if(!_isObj(p)||!_strOk(p.studentId,80)||!p.studentId||!_numOk(p.amount)||!_strOk(p.note,300))
    return{ok:false,error:'فيه دفعة مالية تالفة في الملف — رُفض الاستيراد'};
  for(const t of d.teachers)if(!_strOk(t.name,160)||!t.name||!_numOk(t.payPerSession))
    return{ok:false,error:'فيه معلم تالف في الملف — رُفض الاستيراد'};
  for(const x of d.sessions){if(!_strOk(x.studentId,80)||!_strOk(x.teacherId,80)
      ||(x.date!=null&&!/^\d{4}-\d{2}-\d{2}$/.test(x.date))
      ||(x.status!=null&&!['attended','absent','postponed','scheduled'].includes(x.status))
      ||!_strOk(x.lesson,500)||!_strOk(x.homework,1000))
    return{ok:false,error:'فيه حصة تالفة في الملف — رُفض الاستيراد'}}
  for(const g of(d.gapMarks||[]))if(!_isObj(g)||!_strOk(g.studentId,80)||!g.studentId
      ||!_strOk(g.topic,120)||!g.topic||!_strOk(g.cause,30))
    return{ok:false,error:'فيه علامة فجوة تالفة في الملف — رُفض الاستيراد'};
  if(d.rates!=null&&!_isObj(d.rates))return{ok:false,error:'أسعار العملات تالفة — رُفض الاستيراد'};
  if(d.templates!=null&&!_isObj(d.templates))return{ok:false,error:'القوالب تالفة — رُفض الاستيراد'};
  return{ok:true}}
function validateProgressImport(d){
  if(!_isObj(d))return{ok:false,error:'هذا ليس ملف تقدم من سُلَّم'};
  if(_dangerousKeys(d))return{ok:false,error:'الملف فيه مفاتيح غير آمنة — رُفض وبياناتك الحالية كما هي'};
  if(!_numOk(d.xp)||d.xp==null)return{ok:false,error:'هذا ليس ملف تقدم من سُلَّم'};
  for(const k of['level','streak','bestStreak','freezes'])if(!_numOk(d[k],1e6))
    return{ok:false,error:'فيه رقم تالف في الملف — رُفض الاستيراد'};
  for(const k of['mastery','progress','activity','qstats','daily','srs','done','compHistory','brand'])
    if(d[k]!=null&&!_isObj(d[k]))return{ok:false,error:'حقل تالف: '+k+' — رُفض الاستيراد'};
  for(const k of['exams','certificates','history','games','freezeLog','titles'])
    if(d[k]!=null&&(!Array.isArray(d[k])||d[k].length>10000))
      return{ok:false,error:'حقل تالف: '+k+' — رُفض الاستيراد'};
  if(d.qstats!=null){const qk=Object.keys(d.qstats);if(qk.length>20000)
      return{ok:false,error:'دفتر الأخطاء أكبر من الحد المعقول — رُفض الاستيراد'};
    for(const k of qk){const q=d.qstats[k];
      if(!_isObj(q)||!_numOk(q.wrong,1e6)||!_numOk(q.proof,10)||!_strOk(q.cause,30))
        return{ok:false,error:'فيه سجل خطأ تالف في الملف — رُفض الاستيراد'}}}
  if(!_strOk(d.studentName,160)||!_strOk(d.grade,160))
    return{ok:false,error:'بيانات الطالب تالفة — رُفض الاستيراد'};
  if(d.academy!=null){const v=validateAcademyImport(d.academy);if(!v.ok)return v}
  return{ok:true}}
function exportProgress(){download('sullam-progress.json',JSON.stringify(stateForExport(),null,2))}


/* ---------- v4: دفتر أخطاء + امتحان مؤقت + تقرير + شهادة + استعادة ---------- */
/* ---------- v12: قواعد إغلاق الخطأ — سبب بضغطة + إثبات مؤجل مرتين ----------
   الصح الفوري لا يقفل خطأ أبدًا (إتقان كاذب): بعد الخطأ أول إثبات لا يُحتسب
   إلا بعد يوم على الأقل، والثاني بعد أسبوع من الأول. التدريب قبل الموعد
   مسموح دائمًا ويُسمى «بيتحسن» بصراحة، لكنه لا يقدّم موعد الإثبات. */
const MISTAKE_CAUSES=[['understand','ما فهمتش الفكرة'],['confused','خلطت بين حاجتين'],
  ['careless','سهو / استعجال'],['forgot','نسيت القانون'],['guess','خمّنت']];
const PROOF1_MS=864e5,PROOF2_MS=7*864e5;
function causeLabel(id){const c=MISTAKE_CAUSES.find(x=>x[0]===id);return c?c[1]:''}
function noteAnswer(k,ok,now){now=now||Date.now();
  let q=S.qstats[k];
  if(!ok){q=q||{wrong:0,streak:0,lastWrong:0};
    q.wrong=(q.wrong||0)+1;q.streak=0;q.proof=0;q.closed=false;q.closedAt=0;
    q.lastWrong=now;q.proofDue=now+PROOF1_MS;q.cause='';q.causeAt=0;
    S.qstats[k]=q;return{state:'wrong',proof:0,proofDue:q.proofDue}}
  if(!q||!q.wrong||q.closed)return{state:'correct',proof:q?(q.proof||0):0,proofDue:0};
  /* خطأ قديم من v11 بلا موعد إثبات: مستحق الآن، وصحّه القديم لا يُحتسب إثباتًا */
  if(q.proof==null)q.proof=0;
  if(!q.proofDue)q.proofDue=q.lastWrong?q.lastWrong+PROOF1_MS:0;
  if(now<q.proofDue){S.qstats[k]=q;return{state:'improving',proof:q.proof,proofDue:q.proofDue}}
  q.proof++;q.streak=q.proof;q.lastProofAt=now;
  if(q.proof>=2){q.closed=true;q.closedAt=now;q.proofDue=0;S.qstats[k]=q;
    return{state:'closed',proof:2,proofDue:0}}
  q.proofDue=now+PROOF2_MS;S.qstats[k]=q;
  return{state:'proof1',proof:1,proofDue:q.proofDue}}
function setMistakeCause(k,causeId,now){now=now||Date.now();
  if(!MISTAKE_CAUSES.some(c=>c[0]===causeId))return false;
  const q=S.qstats[k];if(!q||!q.wrong||q.closed)return false;
  q.causeCounts=q.causeCounts||{};
  /* تغيير الرأي في نفس نوبة الخطأ لا يضاعف العدّ */
  if(q.cause&&q.cause!==causeId&&q.causeFor===q.lastWrong)
    q.causeCounts[q.cause]=Math.max(0,(q.causeCounts[q.cause]||0)-1);
  if(q.cause!==causeId||q.causeFor!==q.lastWrong)
    q.causeCounts[causeId]=(q.causeCounts[causeId]||0)+1;
  q.cause=causeId;q.causeAt=now;q.causeFor=q.lastWrong;
  S.qstats[k]=q;return true}
function setCauseUi(k,causeId){if(setMistakeCause(k,causeId)){save();render();
  toast('اتسجل السبب: '+causeLabel(causeId)+' — العلاج على قد السبب.','ok')}}
function proofStatusText(x,now){now=now||Date.now();
  if(x.closed)return 'مقفول بإثباتين مؤجلين ✓';
  const due=x.proofDue||0;
  if(due&&now<due)return (x.proof?'أثبت مرة · الإثبات الثاني':'الإثبات الأول')
    +' بعد '+new Date(due).toLocaleDateString('ar-EG')+' — صح قبلها = بيتحسن، مش إغلاق';
  return x.proof?'أثبت مرة · جاهز للإثبات الثاني الآن':'جاهز للإثبات الأول الآن'}
function feedbackNoteText(note){if(!note)return '';
  if(note.state==='improving')return '<br><span class="mut">بيتحسن ✓ — ده تدريب، والإثبات المحسوب بعد '
    +new Date(note.proofDue).toLocaleDateString('ar-EG')+' (الصح الفوري لا يقفل الخطأ).</span>';
  if(note.state==='proof1')return '<br><span class="mut">إثبات أول اتحسب ✓ — الإثبات الثاني بعد '
    +new Date(note.proofDue).toLocaleDateString('ar-EG')+' ويتقفل الخطأ.</span>';
  if(note.state==='closed')return '<br><span class="mut">اتقفل الخطأ بإثباتين مؤجلين ✓ — إتقان حقيقي مش صح فوري.</span>';
  return ''}
function causePickerHtml(k){const q=S.qstats[k];if(!q||!q.wrong||q.closed)return '';
  return '<div class="causebox no-print"><b>ليه غلطت؟</b> <span class="mut">بضغطة واحدة — عشان العلاج يبقى على قد السبب:</span><br>'
    +MISTAKE_CAUSES.map(([id,label])=>'<button type="button" class="chip causechip'+(q.cause===id?' sel':'')
      +'" aria-pressed="'+(q.cause===id)+'" onclick="setCauseUi(\''+jsEsc(k)+'\',\''+id+'\')">'+esc(label)+'</button>').join('')
    +'</div>'}
function causeSummary(st){st=st||S;const counts={};let open=0,unclassified=0,ready=0,closed=0;
  const now=Date.now();
  Object.values(st.qstats||{}).forEach(q=>{if(!q||!q.wrong)return;
    if(q.closed){closed++;return}
    open++;if(q.cause&&causeLabel(q.cause))counts[q.cause]=(counts[q.cause]||0)+1;else unclassified++;
    if(!q.proofDue||now>=q.proofDue)ready++});
  const top=Object.entries(counts).sort((a,b)=>b[1]-a[1])
    .map(([id,n])=>({id,label:causeLabel(id),n}));
  return{open,closed,ready,unclassified,top}}
function mistakeItems(){const out=[];S.content.subjects.forEach(su=>su.lessons.forEach(l=>(l.quiz||[]).forEach((q,i)=>{
  const k=l.id+':'+i,st=S.qstats[k];
  if(st&&st.wrong&&!st.closed)out.push({key:k,sid:su.id,lid:l.id,qi:i,sub:su.name,lesson:l.title,
    q:q.q,question:q,wrong:st.wrong,streak:st.streak||0,proof:st.proof||0,
    proofDue:st.proofDue||(st.lastWrong?st.lastWrong+PROOF1_MS:0),lastWrong:st.lastWrong||0,
    cause:st.cause||''}) })));
  return out.sort((a,b)=>b.wrong-a.wrong||a.proof-b.proof||a.lastWrong-b.lastWrong)}
function mistakeNotebook(){const m=mistakeItems(),sum=causeSummary(S);
  if(!m.length)return sum.closed?`<section class="card"><h3>دفتر أخطائك</h3>
    <p class="mut">لا أخطاء مفتوحة الآن — وأقفلت ${sum.closed} خطأ بإثباتين مؤجلين (يوم ثم أسبوع)، مش بصح فوري. ده إتقان حقيقي.</p></section>`:'';
  return `<section class="card"><h3>دفتر أخطائك (${m.length} مفتوح)</h3>
  <p class="mut">الخطأ لا يُقفل بصح فوري: إثبات أول بعد يوم على الأقل، وإثبات ثانٍ بعد أسبوع من الأول.
  الصح قبل الموعد = «بيتحسن» وبيتحسب تدريبًا، لكنه لا يقفل ولا يقدّم الموعد.
  جاهز للإثبات الآن: <b>${sum.ready}</b>${sum.closed?' · مقفول بإثباتين: <b>'+sum.closed+'</b>':''}</p>
  ${sum.top.length?'<p>أسباب أخطائك المفتوحة: '+sum.top.map(c=>'<span class="pill blue">'+esc(c.label)+' ×'+c.n+'</span>').join(' ')
    +(sum.unclassified?' <span class="pill warn">بلا سبب ×'+sum.unclassified+'</span>':'')+'</p>':''}
  <div class="row no-print"><button class="btn blue small" onclick="view='retryprint';render()">🖨 ورقة إعادة محاولة للطباعة</button>
  <button class="btn small" onclick="startPreExam()">🎯 مسح ما قبل الامتحان</button></div>
  ${m.slice(0,8).map(x=>`<div class="task"><span><b>${esc(x.q)}</b><br><span class="mut">${esc(x.sub)} · ${esc(x.lesson)} · أخطأت ${x.wrong} مرة · ${esc(proofStatusText(x))}</span>
  ${causePickerHtml(x.key)}</span>
  <button class="btn small" onclick="openLesson('${jsEsc(x.sid)}','${jsEsc(x.lid)}')">راجع الدرس</button></div>`).join('')}
  ${m.length>8?'<p class="mut">و'+(m.length-8)+' خطأ مفتوح آخر في ورقة إعادة المحاولة ومسح ما قبل الامتحان.</p>':''}</section>`}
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
  return head()+`<h2>امتحان محاكي مؤقّت</h2>`+preExamCard()+`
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
  ${r.weak.length?'<h3>دروس تحتاج مراجعة</h3>'+r.weak.map(w=>`<div class="task"><span>${esc(w.lesson)} <span class="mut">(${esc(w.sub)} · أخطأت ${w.missed})</span></span><button class="btn small" onclick="openLesson('${jsEsc(w.sid)}','${jsEsc(w.lid)}')">راجع</button></div>`).join(''):''}
  <div class="row"><button class="btn" onclick="E=null;render()">امتحان جديد</button>
  ${r.pct>=80?`<button class="btn blue" onclick="issueCert('امتحان محاكي — '+E.scope,${r.pct})">🏅 شهادة إنجاز</button>`:''}
  <button class="btn alt" onclick="view='report';render()">📊 التقرير</button></div></section>
  <section class="card"><h3>مراجعة الإجابات</h3>
  ${E.items.map((it,i)=>{const ok=examCheck(it,E.answers[i]);return `<div class="block ${ok?'example':'warn'}">
    <b>${ok?'✓':'✗'} ${i+1}. ${esc(it.q.q)}</b><br>
    <span class="mut">${esc(it.sub)} · ${esc(it.lesson)}</span>
    ${ok?'':'<br>الإجابة الصحيحة: <b>'+esc(answerText(it.q))+'</b>'}
    ${it.q.why?'<br>'+esc(it.q.why):''}
    ${ok?'':causePickerHtml(it.lid+':'+it.qi)}</div>`}).join('')}</section>`}
function issueCert(title,pct){certData={title,pct,date:new Date().toLocaleDateString('ar-EG'),
    code:'SLM-'+Date.now().toString(36).toUpperCase()};
  S.certificates.push(Object.assign({t:Date.now()},certData));save();view='cert';render()}
function certView(){const c=certData||S.certificates[S.certificates.length-1];
  if(!c)return head()+'<section class="card"><p>لا شهادة بعد — حقق 80%+ في امتحان محاكي.</p><button class="btn" onclick="go(\'exam\')">الامتحان</button></section>';
  return head()+`<div class="row no-print"><button class="btn alt small" onclick="go('profile')">← حسابي</button>
  <button class="btn small" onclick="window.print()">🖨 اطبع / احفظ PDF</button></div>
  <section class="cert"><div class="logo" style="margin:auto" aria-hidden="true">${esc((S.brand.name||'س')[0])}</div>
  <p class="mut">${esc(S.brand.name)}${S.brand.teacher?' · '+esc(S.brand.teacher):''}</p>
  <h2>شهادة إنجاز</h2><p>تشهد المنصة بأن الطالب</p>
  <p class="big">${esc(S.studentName||'— اكتب اسم الطالب من حسابي —')}</p>
  ${S.grade?'<p class="mut">'+esc(S.grade)+'</p>':''}
  <p>قد حقق <b>${c.pct}%</b> في <b>${esc(c.title)}</b></p>
  <p class="mut">التاريخ: ${esc(c.date)} · رقم الشهادة: ${esc(c.code)}</p></section>`}
function reportView(){const acc=S.stats.answered?Math.round(S.stats.correct/S.stats.answered*100):null;
  const weak=weakLessons(),due=dueCards().length,mistakes=mistakeItems();
  const lastExam=S.exams[S.exams.length-1],tgt=continueTarget();
  const recs=[];if(due)recs.push('راجع '+due+' بطاقة مستحقة في المراجعة المتباعدة.');
  if(weak.length)recs.push('أعد درس «'+weak[0].lesson+'» ('+weak[0].sub+') — أفضل نتيجة فيه '+weak[0].best+'%.');
  if(mistakes.length)recs.push('في دفتر الأخطاء '+mistakes.length+' سؤال مفتوح — يُقفل كل واحد بإثباتين مؤجلين (يوم ثم أسبوع) لا بصح فوري.');
  if(tgt)recs.push('الدرس التالي المقترح: «'+tgt.l.title+'» ('+tgt.s.name+').');
  if(!recs.length)recs.push('لا مهام عاجلة — واصل التقدم في الدروس.');
  return head()+`<div class="row no-print"><button class="btn alt small" onclick="go('profile')">← حسابي</button>
  <span><button class="btn alt small" onclick="shareReport()">مشاركة نصية</button>
  <button class="btn small" onclick="window.print()">🖨 اطبع / احفظ PDF</button></span></div>
  <section class="card"><h2>تقرير تقدم الطالب</h2>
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
  ${(()=>{const cs=causeSummary(S);return cs.open||cs.closed?'<h3>دفتر الأخطاء وأسبابه</h3><p>أخطاء مفتوحة: <b>'+cs.open+'</b> · جاهز للإثبات الآن: <b>'+cs.ready+'</b> · مقفول بإثباتين مؤجلين: <b>'+cs.closed+'</b></p>'
    +(cs.top.length?'<p>'+cs.top.map(c=>'<span class="pill blue">'+esc(c.label)+' ×'+c.n+'</span>').join(' ')
      +(cs.unclassified?' <span class="pill warn">بلا سبب ×'+cs.unclassified+'</span>':'')+'</p>'
      +'<p class="mut">أكبر سبب الآن «'+esc(cs.top[0].label)+'» — العلاج يبدأ منه، مش من إعادة الدرس كله.</p>':''):''})()}
  <h3>توصية الأسبوع</h3><ul>${recs.map(r=>'<li>'+esc(r)+'</li>').join('')}</ul>
  <p class="mut"><small>تقرير محلي من بيانات هذا الجهاز فقط — لا يُرسل لأي خادم.</small></p></section>`}
function shareReport(){const weak=weakLessons(),lastExam=S.exams[S.exams.length-1];
  const text='تقرير تقدم '+(S.studentName||'الطالب')+' — '+S.brand.name+'\n'
    +'نقاط الخبرة: '+S.xp+' · سلسلة الأيام: '+S.streak+' · نقاط الكفاءة: '+competence(S).score+'/1000 ('+competence(S).label+')\n'
    +S.content.subjects.map(s=>s.name+': إتقان '+subjectMastery(s)+'%').join('\n')
    +(lastExam?'\nآخر امتحان محاكي: '+lastExam.pct+'%':'')
    +(weak.length?'\nيحتاج مراجعة: '+weak.map(w=>w.lesson).join('، '):'');
  if(navigator.share)navigator.share({title:'تقرير تقدم الطالب',text}).catch(()=>{});
  else if(navigator.clipboard)navigator.clipboard.writeText(text).then(()=>toast('نُسخ التقرير — الصقه في واتساب أو أي مكان.','ok'));
  else prompt('انسخ التقرير:',text)}
function restoreProgress(input){const f=input.files&&input.files[0];if(!f)return;
  const r=new FileReader();r.onload=()=>{let d;try{d=JSON.parse(String(r.result||''))}catch(e){toast('ملف غير صالح.','bad');return}
    const v=validateProgressImport(d);if(!v.ok){toast(v.error,'bad');return}
    if(!confirm('استعادة النسخة الاحتياطية؟ سيُستبدل تقدمك الحالي على هذا الجهاز.'))return;
    const content=S.content,devicePin=(S.academy&&S.academy.pin)||'';S=Object.assign(defaultState(),d);ensureAcademy();S.academy.pin=devicePin;
    if(!S.content||!Array.isArray(S.content.subjects))S.content=content;
    S.brand=Object.assign({name:'سُلَّم',tagline:'تعلّم يصعد بك، درجة درجة',teacher:'',theme:''},S.brand||{});
    S.exams=S.exams||[];S.certificates=S.certificates||[];S.history=S.history||[];S.qstats=S.qstats||{};
    if(S.freezes==null)S.freezes=1;S.bestStreak=Math.max(S.bestStreak||0,S.streak||0);S.freezeLog=S.freezeLog||[];S.daily=S.daily||{};S.compHistory=S.compHistory||{};S.schemaVersion=12;S.focusLine=!!S.focusLine;S.focusSize=S.focusSize===2?2:1;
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
  return `<section class="card"><div class="row"><h2>نقاط الكفاءة</h2><span class="pill gold">${c.label}</span></div>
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
      if(qs&&qs.wrong&&!qs.closed)add(su,l,i,'دفتر أخطاء',qs.wrong*3+(qs.proofDue&&qs.proofDue<=now?2:0));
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
  return `<section class="card"><h2>مراجعة مختلطة (${c.total} سؤال)</h2>
  <p class="mut">جلسة واحدة تخلط المواد بدل كتلة واحدة: بطاقات مستحقة (${c.due}) + دفتر أخطائك (${c.mistakes}) + دروس ضعيفة (${c.weak}).
  الخلط يجبرك على التمييز بين الأفكار، وهو أصعب قليلًا وأثبت في الذاكرة.</p>
  <button class="btn blue" onclick="startMixed()">ابدأ الجلسة المختلطة</button></section>`}
function startMixed(){const items=buildMixedQueue(12,S);
  if(!items.length){toast('لا أسئلة للمراجعة المختلطة الآن — أكمل درسًا جديدًا أولًا.');return}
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
    <p class="mut">أخطاؤك عادت إلى دفتر الأخطاء وبطاقاتها جُدولت أقرب، وصحيحك أبعد موعد بطاقته.
    ${M.kind==='preexam'?'مسح الليلة تدريب وتركيز — إغلاق أي خطأ لسه محتاج إثباتين مؤجلين (يوم ثم أسبوع)، فلا تعتبر صح الليلة إتقانًا نهائيًا.':''}
    ${M.deferred?'اتأجل '+M.deferred+' سؤال أضعف أولوية لبعد الجلسة — اعمل مسحًا تانيًا لو فيه وقت.':''}</p>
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
    ${q.hint&&!M.feedback?`<button class="btn alt small" data-hint="${esc(q.hint)}" onclick="revealHint(this)">💡 تلميح</button>`:''}`}
  else if(t==='order'){const pool=shuffled(q.items,(it.qi+1)*17).filter(x=>!M.order.includes(x));
    body=`<p class="mut">اضغط العناصر بالترتيب الصحيح:</p>
    <div>${M.order.map((x,i)=>`<div class="orderitem"><span class="pill">${i+1}</span><b>${esc(x)}</b>
      ${M.feedback?'':`<button class="btn alt small" aria-label="إزالة" onclick="M.order.splice(${i},1);render()">✕</button>`}</div>`).join('')||'<p class="mut">لم تختر شيئًا بعد.</p>'}</div>
    ${M.feedback?'':`<div>${pool.map((x,i)=>`<button class="chip" onclick="mixedPickOrder(${i})">${esc(x)}</button>`).join('')}</div>`}`}
  const canSubmit=t==='fill'?true:t==='order'?M.order.length===q.items.length:M.sel!=null;
  return head()+`<section class="card"><div class="row">
    <span class="pill">${M.kind==='preexam'?'🎯 مسح ما قبل الامتحان':'🔀 مختلطة'} · ${M.pos+1} من ${M.items.length}</span>
    <span>${it.sources.map(x=>'<span class="pill blue">'+esc(x)+'</span>').join(' ')}</span></div>
    <p class="mut">${esc(it.sub)} · ${esc(it.lesson)}</p>
    <div class="bar light" role="progressbar" aria-valuenow="${Math.round(M.pos/M.items.length*100)}" aria-valuemin="0" aria-valuemax="100" aria-label="تقدم الجلسة"><i style="width:${Math.round(M.pos/M.items.length*100)}%"></i></div>
    <h2>${esc(q.q)}</h2>${body}
    ${M.feedback?`<div class="feedback ${M.feedback.ok?'ok':'bad'}" aria-live="polite">${M.feedback.ok?'✓ أحسنت!':'✗ ليست الإجابة الصحيحة.'}
      ${M.feedback.ok?'':'<br>الإجابة الصحيحة: <b>'+esc(answerText(q))+'</b>'}
      ${q.why?'<br>'+esc(q.why):''}
      ${M.feedback.ok?feedbackNoteText(M.feedback.note):causePickerHtml(it.lid+':'+it.qi)}</div>
      <button class="btn" id="nextmixed" onclick="nextMixed()">${M.pos+1>=M.items.length?'عرض النتيجة':'السؤال التالي ←'}</button>`
    :`<button class="btn" ${canSubmit?'':'disabled'} onclick="submitMixed()">تأكيد الإجابة</button>`}
    <p><button class="btn alt small" onclick="if(confirm('إنهاء الجلسة الآن؟ ما أجبته محفوظ.')){M=null;go('review')}">إنهاء الجلسة</button></p>
    <p class="mut kbd-hint"><small>اختصارات لوحة المفاتيح: الأرقام 1–4 للاختيار، ثم Enter للتحقق والمتابعة.</small></p>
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
  const note=noteAnswer(it.lid+':'+it.qi,ok); /* دفتر الأخطاء: إغلاق بإثباتين مؤجلين */
  S.srs[it.lid+':'+it.qi]=fsrsNext(S.srs[it.lid+':'+it.qi],ok?2:0,Date.now());
  addXP(ok?5:1);M.feedback={ok,note};save();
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
  return `<section class="card"><h2>ملخص أسبوعك</h2>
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
  return head()+`<h2>لوحة المعلم / المحتوى</h2>
  <section class="card"><h3>هوية المنصة (نسختك الخاصة)</h3>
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
  ${adminGamesCard()}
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


/* ---------- v8: إدارة حصص عامة محلية (طلاب/معلمون/اشتراكات/حضور/رواتب/عملات) ----------
   سُلَّم منصة تعليمية عامة للدروس والحصص. تعليم القرآن وإدارة الحلقات تطبيق مستقل تمامًا،
   فلا حقول سورة/آيات هنا. كل شيء على الجهاز: لا سحابة، لا فيديو، لا رسائل تلقائية. */
const CUR_NAMES={EGP:'جنيه مصري',USD:'دولار أمريكي',EUR:'يورو',GBP:'جنيه إسترليني',SAR:'ريال سعودي',OMR:'ريال عماني',KWD:'دينار كويتي',QAR:'ريال قطري',AED:'درهم إماراتي',BHD:'دينار بحريني',JOD:'دينار أردني',TRY:'ليرة تركية',CNY:'يوان صيني',JPY:'ين ياباني',CAD:'دولار كندي',AUD:'دولار أسترالي',CHF:'فرنك سويسري',MAD:'درهم مغربي',DZD:'دينار جزائري',TND:'دينار تونسي',LYD:'دينار ليبي',IQD:'دينار عراقي',SDG:'جنيه سوداني',YER:'ريال يمني',SYP:'ليرة سورية',LBP:'ليرة لبنانية',PKR:'روبية باكستانية',INR:'روبية هندية',IDR:'روبية إندونيسية',MYR:'رينغيت ماليزي'};
function defaultAcademy(){return{pin:'',students:[],teachers:[],sessions:[],attendance:[],holidays:[],waitlist:[],payments:[],gapMarks:[],siblingDiscountPct:10,qrLateGrace:15,
  rates:{EGP:1,USD:0,SAR:0,OMR:0,KWD:0,QAR:0,AED:0,EUR:0,GBP:0,TRY:0,CNY:0,JPY:0},
  ratesUpdated:'',ratesSource:'يدوي — لم تُدخل أسعار بعد',
  templates:{
   welcomeTrial:'أهلًا بك يا {student} في {brand} 🌿 تم تسجيلك في الحصة التجريبية مع {teacher}. موعدنا {date} {time}. رابط اللقاء: {link}',
   terms:'أهلًا يا {student}، سعدنا بك في الحصة التجريبية. نظام الاشتراك: {sessions} حصة بسعر {price} {currency} للحصة، والإجمالي {total} {currency}. للتأكيد رد على هذه الرسالة.',
   teacherWelcome:'أهلًا بك {teacher} في فريق {brand} 🌿 تم قبولك بعد المقابلة والموافقة على شروط العمل. سيصلك جدول حصصك تباعًا.',
   renewal:'أهلًا ولي أمر {student}، اقترب موعد تجديد الاشتراك: تبقّى {remaining} حصة من {sessions}. للتجديد تواصلوا معنا.',
   lowSessions:'تنبيه: تبقّى للطالب {student} عدد {remaining} حصة فقط من اشتراكه ({sessions} حصة).'}}}
function ensureAcademy(){if(!S.academy||typeof S.academy!=='object')S.academy=defaultAcademy();
  const d=defaultAcademy();for(const k of Object.keys(d))if(S.academy[k]==null)S.academy[k]=d[k];
  S.academy.students=Array.isArray(S.academy.students)?S.academy.students:[];
  S.academy.teachers=Array.isArray(S.academy.teachers)?S.academy.teachers:[];
  S.academy.sessions=Array.isArray(S.academy.sessions)?S.academy.sessions:[];
  S.academy.attendance=Array.isArray(S.academy.attendance)?S.academy.attendance:[];
  S.academy.holidays=Array.isArray(S.academy.holidays)?S.academy.holidays.filter(h=>h&&h.date):[];
  S.academy.waitlist=Array.isArray(S.academy.waitlist)?S.academy.waitlist.filter(w=>w&&w.name):[];
  S.academy.payments=Array.isArray(S.academy.payments)?S.academy.payments.filter(p=>p&&p.studentId&&+p.amount>0):[];
  S.academy.gapMarks=Array.isArray(S.academy.gapMarks)?S.academy.gapMarks.filter(g=>g&&g.studentId&&g.topic).slice(-5000):[];
  S.academy.siblingDiscountPct=Math.max(0,Math.min(90,+S.academy.siblingDiscountPct||0));
  if(!(S.academy.qrLateGrace>=0))S.academy.qrLateGrace=15;
  S.academy.rates=Object.assign({},d.rates,S.academy.rates||{});S.academy.rates.EGP=1;
  S.academy.templates=Object.assign({},d.templates,S.academy.templates||{});
  if(S.academy.templates.teacherWelcome==='أهلًا بك أستاذة {teacher} في فريق {brand} 🌿 تم قبولك بعد المقابلة والموافقة على شروط العمل. سيصلك جدول حصصك تباعًا.')S.academy.templates.teacherWelcome=d.templates.teacherWelcome;
  /* ترحيل v7→v8: حقول السورة/الآيات تتحول لنص واجب عام حتى لا تضيع، وتُحذف من الحالة الجديدة.
     نسخة sullam7 الأصلية باقية كما هي للرجوع أو لنقلها لاحقًا لتطبيق تعليم القرآن المستقل. */
  S.academy.sessions.forEach(x=>{if(x&&x.surah){if(!x.homework)x.homework='مراجعة: '+x.surah+((x.ayahFrom||x.ayahTo)?' '+(x.ayahFrom||'')+'–'+(x.ayahTo||''):'');
    delete x.surah;delete x.ayahFrom;delete x.ayahTo}});
  return S.academy}
/* الرقم السري: PBKDF2-SHA256 بملح عشوائي. djb2 القديم باقٍ فقط للتحقق مرة واحدة
   من PIN محفوظ قبل الترقية، ثم يُستبدل فورًا عند أول دخول صحيح ولا يُستخدم بعدها. */
function pinHash(pin){let h=5381;const s='sullam7:'+String(pin);for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return 'h'+h.toString(36)}
const pinNeedsUpgrade=stored=>!!stored&&!String(stored).startsWith('pbkdf2$');
const _b64e=b=>btoa(String.fromCharCode(...b)),_b64d=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
async function _pbkdf2(pin,salt,iterations){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(String(pin)),'PBKDF2',false,['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations},key,256))}
async function pinHashStrong(pin){const salt=crypto.getRandomValues(new Uint8Array(16)),iterations=120000;
  return 'pbkdf2$'+iterations+'$'+_b64e(salt)+'$'+_b64e(await _pbkdf2(pin,salt,iterations))}
async function verifyPin(pin,stored){if(!stored)return false;const parts=String(stored).split('$');
  if(parts[0]!=='pbkdf2'||parts.length!==4)return pinHash(pin)===stored;
  try{const iterations=Math.min(600000,Math.max(10000,parseInt(parts[1],10)||0));
    const expected=_b64d(parts[3]),got=await _pbkdf2(pin,_b64d(parts[2]),iterations);
    if(got.length!==expected.length)return false;let diff=0;
    for(let i=0;i<got.length;i++)diff|=got[i]^expected[i];return diff===0}catch(e){return false}}
let acPinFails=0,acPinLockUntil=0;
async function unlockAcademy(){if(Date.now()<acPinLockUntil){acMsg='محاولات كثيرة — انتظر قليلًا وحاول مجددًا';render();return}
  const ac=ensureAcademy(),v=document.getElementById('acpin').value;
  if(await verifyPin(v,ac.pin)){acPinFails=0;
    if(pinNeedsUpgrade(ac.pin)){try{ac.pin=await pinHashStrong(v);save()}catch(e){}}
    acUnlocked=true;acMsg='';render()}
  else{acPinFails++;if(acPinFails>=5){acPinLockUntil=Date.now()+30000;acPinFails=0}
    acMsg='رقم سري غير صحيح';render()}}
async function setAcademyPin(){const p=document.getElementById('newpin').value;
  if(p.length<4){acMsg='الرقم السري 4 أرقام على الأقل';render();return}
  try{ensureAcademy().pin=await pinHashStrong(p)}catch(e){acMsg='المتصفح لا يدعم التشفير هنا — جرّب من رابط https';render();return}
  acUnlocked=true;acMsg='حُفظ الرقم السري';save();render()}
/* التحويل: rates[X] = كم جنيهًا مصريًا يساوي وحدة واحدة من X */
function convertCur(amount,from,to,rates){rates=rates||ensureAcademy().rates;
  const rf=from==='EGP'?1:+rates[from],rt=to==='EGP'?1:+rates[to];
  if(!(rf>0)||!(rt>0)||!isFinite(+amount))return null;
  return Math.round((+amount)*rf/rt*100)/100}
function fmtMoney(n,cur){const v=+n;if(n==null||!isFinite(v))return '—';
  if(Math.abs(v)>=1000000){const m=v/1000000;return (Math.abs(m)>=10?Math.round(m):Math.round(m*10)/10).toLocaleString('ar-EG')+' مليون '+(cur||'EGP')}
  return v.toLocaleString('ar-EG',{maximumFractionDigits:2})+' '+(cur||'EGP')}
const MONTHS_AR=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function fmtDateAr(iso){const p=String(iso||'').slice(0,10).split('-');if(p.length!==3)return esc(iso||'—');
  const m=+p[1];if(!(m>=1&&m<=12))return esc(iso);
  return (+p[2]).toLocaleString('ar-EG')+' '+MONTHS_AR[m-1]+' '+(+p[0]).toLocaleString('ar-EG',{useGrouping:false})}
const SES_PILL={attended:'ok',absent:'bad',postponed:'warn',scheduled:'blue'};
function statusPill(st){return '<span class="pill '+(SES_PILL[st]||'')+'">'+({attended:'حضر',absent:'غاب',postponed:'تأجلت',scheduled:'مجدولة'}[st]||esc(st||'—'))+'</span>'}
/* تحليل رد خدمة أسعار أونلاين (open.er-api: base EGP, rates = وحدات العملة مقابل جنيه واحد) */
function parseOnlineRates(payload){if(!payload||payload.result!=='success'||!payload.rates)return null;
  const out={EGP:1};let n=0;
  for(const code of Object.keys(CUR_NAMES)){if(code==='EGP')continue;
    const v=+payload.rates[code];if(v>0){out[code]=Math.round((1/v)*10000)/10000;n++}}
  return n>=3?{rates:out,date:payload.time_last_update_utc||new Date().toISOString()}:null}
function sessionConsumed(x){return x.status==='attended'||(x.status==='absent'&&!x.makeup)}
function studentUsed(ac,stId){return ac.sessions.filter(x=>x.studentId===stId&&sessionConsumed(x)).length}
function studentRemaining(ac,st){return Math.max(0,(+st.totalSessions||0)-studentUsed(ac,st.id))}
function academyAlerts(ac){const out=[];
  ac.students.filter(s=>s.status==='active').forEach(s=>{const r=studentRemaining(ac,s);
    if(r<=2)out.push({type:'low',student:s,remaining:r,text:'تبقّى لـ'+s.name+' عدد '+r+' حصة — اقترب التجديد'})});
  ac.students.filter(s=>s.status==='trial').forEach(s=>
    out.push({type:'trial',student:s,text:s.name+' في التجريبي — لم يُحسم اشتراكه بعد'}));
  return out}
function academyStats(ac){const today=todayKey();
  const done=ac.sessions.filter(x=>x.status==='attended').length;
  const trial=ac.sessions.filter(x=>x.trial).length;
  const att=ac.sessions.filter(x=>x.status==='attended').length,
        abs=ac.sessions.filter(x=>x.status==='absent').length,
        post=ac.sessions.filter(x=>x.status==='postponed').length;
  return{students:ac.students.length,teachers:ac.teachers.length,done,trial,
    converted:ac.students.filter(s=>s.converted).length,
    notConverted:ac.students.filter(s=>s.status==='trial').length,
    att,abs,post,today:ac.sessions.filter(x=>x.date===today)}}
function teacherSalary(ac,teacherId,month){const t=ac.teachers.find(x=>x.id===teacherId);if(!t)return null;
  const list=ac.sessions.filter(x=>x.teacherId===teacherId&&x.status==='attended'&&(!month||String(x.date||'').startsWith(month)));
  const amount=Math.round(list.length*(+t.payPerSession||0)*100)/100;
  return{teacher:t,count:list.length,amount,currency:t.currency||'EGP',
    egp:convertCur(amount,t.currency||'EGP','EGP',ac.rates)}}
function fillTemplate(tpl,vars){return String(tpl||'').replace(/\{(\w+)\}/g,(m,k)=>vars[k]!=null?vars[k]:m)}
function isDemoPhone(phone){const p=String(phone||'').replace(/[^\d]/g,'');
  return !p||/^0+$/.test(p)||/^0100+$/.test(p)||/^(\d)\1{6,}$/.test(p)}
function waLink(phone,text){const p=String(phone||'').replace(/[^\d]/g,'');
  if(isDemoPhone(p))return '#'; /* أرقام تجريبية مستحيلة: لا واتساب ولا اتصال أبدًا */
  return 'https://wa.me/'+p+'?text='+encodeURIComponent(text||'')}

let acTab='dash',acUnlocked=false,acMsg='',curModal=false,ratesMsg='',parentStudent='',msgStudent='',msgKind='welcomeTrial',acStudentsLimit=50;
let acSeq=0;function acId(p){return p+Date.now().toString(36)+'_'+(++acSeq).toString(36)+Math.floor(Math.random()*46656).toString(36)}
function teacherName(ac,id){const t=ac.teachers.find(x=>x.id===id);return t?t.name:'—'}
function studentName(ac,id){const s=ac.students.find(x=>x.id===id);return s?s.name:'—'}
function curOptions(sel){return Object.keys(CUR_NAMES).map(c=>`<option value="${c}" ${sel===c?'selected':''}>${c} — ${CUR_NAMES[c]}</option>`).join('')}
function academyView(){const ac=ensureAcademy();
  if(ac.pin&&!acUnlocked)return head()+`<section class="card"><h2>إدارة الحصص والاشتراكات</h2>
   <p class="mut">لوحة المتابعة محمية برقم سري على هذا الجهاز. (شاشة خصوصية محلية، ليست تشفيرًا.)</p>
   <label>الرقم السري<input id="acpin" type="password" inputmode="numeric" autocomplete="off"></label>
   <button class="btn" onclick="unlockAcademy()">دخول</button>
   ${acMsg?'<p class="errlist">'+esc(acMsg)+'</p>':''}</section>`;
  const tabs=[['dash','📊 لوحة المتابعة'],['students','🎓 الطلاب'],['teachers','👩‍🏫 المعلمون'],['schedule','🗓 الجدول والحضور'],['qr','📷 حضور QR'],['organize','🧭 التنظيم'],['parent','👨‍👩‍👧 ولي الأمر'],['gaps','🗺 خريطة الفجوات'],['messages','💬 الرسائل'],['currency','💱 العملات'],['settings','⚙ الإعدادات']];
  let body='';
  if(acTab==='dash')body=acDash(ac);else if(acTab==='students')body=acStudents(ac);
  else if(acTab==='teachers')body=acTeachers(ac);else if(acTab==='schedule')body=acSchedule(ac);else if(acTab==='qr')body=acQr(ac);else if(acTab==='organize')body=acOrganize(ac);
  else if(acTab==='parent')body=acParent(ac);else if(acTab==='gaps')body=acGaps(ac);else if(acTab==='messages')body=acMessages(ac);
  else if(acTab==='currency')body=acCurrency(ac);else body=acSettings(ac);
  return head()+`<h2>إدارة الحصص والاشتراكات</h2>
  <p class="mut">كل البيانات على هذا الجهاز دون إنترنت (v12). لا تسجيل فيديو ولا رسائل تلقائية — الرسائل والروابط ترسلها بنفسك.</p>
  <div class="row no-print" role="tablist">${tabs.map(([v,l])=>`<button class="btn ${acTab===v?'':'alt'} small" role="tab" aria-selected="${acTab===v}" onclick="acTab='${v}';render()">${l}</button>`).join('')}</div>
  ${acMsg?'<p class="oklist">'+esc(acMsg)+'</p>':''}${trialCenterBanner(ac)}${body}${curModal?currencyModal(ac):''}`}
function acDash(ac){const st=academyStats(ac),alerts=academyAlerts(ac),month=todayKey().slice(0,7);
  const salaries=ac.teachers.map(t=>teacherSalary(ac,t.id,month));
  const totalEgp=salaries.reduce((a,s)=>a+(s.egp||0),0);
  return `<section class="card"><h3>نظرة عامة</h3><div class="grid">
   <div class="block concept"><b>${st.students} طالب</b><br><span class="mut">${st.converted} اشترك بعد التجريبي · ${st.notConverted} لم يحسم</span></div>
   <div class="block mind"><b>${st.teachers} معلم</b><br><span class="mut">${st.done} حصة منفذة · ${st.trial} تجريبية</span></div>
   <div class="block example"><b>حضور ${st.att} · غياب ${st.abs}</b><br><span class="mut">تأجيل ${st.post}</span></div>
   <div class="block summary"><b>رواتب ${month}</b><br><span class="mut">${fmtMoney(Math.round(totalEgp*100)/100,'EGP')} (بالأسعار المدخلة)</span></div></div>
   ${earlyWarningCard(ac)}${arrearsCard(ac)}
   <p class="mut">🧭 قائمة الانتظار: <b>${ac.waitlist.length}</b> · إجازات قادمة: <b>${ac.holidays.filter(h=>h.date>=todayKey()).length}</b>${isHoliday(ac,todayKey())?' · <b>اليوم إجازة: '+esc(isHoliday(ac,todayKey()).label)+'</b>':''} <button class="btn alt small" onclick="acTab='organize';render()">التنظيم</button></p>
   <h3>حصص اليوم (${todayKey()})</h3>
   ${st.today.length?st.today.map(x=>`<div class="task"><span>${esc(x.time||'')} · ${esc(studentName(ac,x.studentId))} مع ${esc(teacherName(ac,x.teacherId))}</span>${statusPill(x.status)}</div>`).join(''):'<p class="mut">لا حصص مسجلة اليوم — جدول أول حصة من تبويب «الجدول» وهتظهر هنا.</p>'}
   <h3>رواتب المعلمين — ${month}</h3>
   ${salaries.length?salaries.map(s=>`<div class="task"><span>${esc(s.teacher.name)} · ${s.count} حصة منفذة</span><b>${fmtMoney(s.amount,s.currency)}${s.currency!=='EGP'?' ≈ '+fmtMoney(s.egp,'EGP'):''}</b></div>`).join(''):'<p class="mut">أضف معلمين من تبويب المعلمين.</p>'}
   <p class="mut"><small>الراتب = الحصص المنفذة (حضور) × أجر الحصة. التحويل للجنيه بأسعار تبويب العملات.</small></p></section>`}
function acStudents(ac){return `<section class="card"><h3>إضافة طالب</h3>
  <div class="grid">
  <label>اسم الطالب<input id="st_name"></label>
  <label>اسم ولي الأمر<input id="st_parent"></label>
  <label>رقم ولي الأمر (واتساب، بكود الدولة)<input id="st_phone" inputmode="tel" placeholder="2010..."></label>
  <label>المادة<input id="st_subject" placeholder="رياضيات / لغة عربية / إنجليزي..."></label>
  <label>المعلم<select id="st_teacher"><option value="">—</option>${ac.teachers.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></label>
  <label>عدد الحصص في الباقة<input id="st_sessions" type="number" min="1" value="8"></label>
  <label>سعر الحصة<input id="st_price" type="number" min="0" step="any"></label>
  <label>عملة الطالب<select id="st_cur">${curOptions('EGP')}</select></label>
  <label>الحالة<select id="st_status"><option value="trial">تجريبي</option><option value="active">مستمر</option><option value="paused">متوقف لفترة</option><option value="stopped">متوقف حتى إشعار</option></select></label>
  <label>رابط Zoom / Meet<input id="st_link" placeholder="https://..."></label>
  <label>كود العائلة للإخوة (اختياري)<input id="st_family" placeholder="مثال: عائلة-أحمد — أو اتركه فيُربط برقم ولي الأمر"></label>
  <label>ملاحظات تقدم عامة (اختياري)<input id="st_notes" placeholder="نقاط القوة أو التركيز القادم"></label></div>
  <p class="mut"><small>خصم الإخوة الحالي ${ac.siblingDiscountPct}% للطالب الثاني فأكثر في العائلة نفسها (يُعدّل من تبويب التنظيم). لو سعة المعلم ممتلئة يدخل الطالب قائمة الانتظار بدل الرفض.</small></p>
  <button class="btn" onclick="addStudent()">➕ إضافة الطالب</button></section>
  ${studentImportCard(ac)}
  <section class="card"><h3>تسجيل دفعة اشتراك (جزئية أو كاملة)</h3>
  ${ac.students.length?`<div class="grid">
  <label>الطالب<select id="pay_student">${ac.students.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select></label>
  <label>المبلغ المدفوع<input id="pay_amt" type="number" min="1" step="any" placeholder="0"></label>
  <label>الوسيلة<select id="pay_method">${PAY_METHODS.map(m=>`<option value="${m.id}">${m.label}</option>`).join('')}</select></label>
  <label>ملاحظة<input id="pay_note" placeholder="دفعة أولى / تجديد"></label></div>
  <button class="btn blue" onclick="submitPayment()">💳 حفظ الدفعة وإصدار إيصال</button>`:'<p class="mut">أضف طالبًا أولًا لتسجيل دفعات.</p>'}
  ${receiptCard(ac)}</section>
  ${arrearsCard(ac)}
  <section class="card"><h3>الطلاب (${ac.students.length})</h3>
  ${ac.students.length?(()=>{const usedMap={};ac.sessions.forEach(x=>{if(sessionConsumed(x))usedMap[x.studentId]=(usedMap[x.studentId]||0)+1});
    return ac.students.slice(0,acStudentsLimit).map(s=>{const used=usedMap[s.id]||0,rem=Math.max(0,(+s.totalSessions||0)-used);
    const bal=studentBalance(ac,s),tt=bal.totals,total=bal.total;
    return `<div class="task"><span><b>${esc(s.name)}</b> · ${esc(s.subject||'')} · ${esc(teacherName(ac,s.teacherId))}<br>
    <span class="mut">ولي الأمر: ${esc(s.parentName||'—')} ${esc(s.parentPhone||'')} · الحالة: ${{trial:'تجريبي',active:'مستمر',paused:'متوقف لفترة',stopped:'متوقف'}[s.status]||s.status}${s.converted?' · اشترك بعد التجريبي ✓':''}</span><br>
    <span class="mut">الحصص: استُخدم ${used} من ${s.totalSessions} · المتبقي <b>${rem}</b> · الإجمالي ${fmtMoney(total,s.currency)}${tt.discountPct?' (بعد خصم إخوة '+tt.discountPct+'% من '+fmtMoney(tt.base,s.currency)+')':''}${tt.siblings>1?' · إخوة: '+tt.siblings:''}${s.currency!=='EGP'?' ≈ '+fmtMoney(convertCur(total,s.currency,'EGP',ac.rates),'EGP'):''}</span>
    <br><span class="mut">المدفوع: <b>${fmtMoney(bal.paid,s.currency)}</b> · المتبقي المالي: <b>${fmtMoney(bal.remaining,s.currency)}</b></span>
    ${s.notes?'<br><span class="mut">📝 '+esc(s.notes)+'</span>':''}
    ${s.meetLink&&/^https?:\/\//i.test(s.meetLink)?'<br><a href="'+esc(s.meetLink)+'" target="_blank" rel="noopener noreferrer">▶ بدء الحصة (رابط اللقاء)</a>':''}</span>
    <span><button class="btn alt small" onclick="cycleStudentStatus('${jsEsc(s.id)}')">تغيير الحالة</button>
    <button class="btn alt small" onclick="editStudentNoteUi('${jsEsc(s.id)}')">📝 ملاحظة</button>
    <button class="btn alt small" onclick="if(confirm('حذف الطالب وحصصه؟'))deleteStudent('${jsEsc(s.id)}')">حذف</button></span></div>`}).join('')
    +(ac.students.length>acStudentsLimit?`<p style="text-align:center"><button class="btn alt" onclick="acStudentsLimit+=50;render()">عرض المزيد (${Math.min(acStudentsLimit,ac.students.length)} من ${ac.students.length})</button></p>`:'')})()
   :'<p class="mut">لا طلاب بعد. أضف أول طالب من النموذج أعلاه — الإخوة يُربطون برقم ولي الأمر نفسه أو كود عائلة واحد فيُطبق خصم الإخوة تلقائيًا.</p>'}</section>`}
function addStudent(){const ac=ensureAcademy(),v=id=>($(id)||{}).value||'';
  const name=v('st_name').trim();if(!name){acMsg='اكتب اسم الطالب أولًا';render();return}
  const rec={name,parentName:v('st_parent').trim(),parentPhone:v('st_phone').trim(),
    subject:v('st_subject').trim(),teacherId:v('st_teacher'),totalSessions:Math.max(1,+v('st_sessions')||8),
    pricePerSession:+v('st_price')||0,currency:v('st_cur')||'EGP',
    meetLink:v('st_link').trim(),familyCode:v('st_family').trim(),notes:v('st_notes').trim()};
  if(rec.teacherId&&teacherCapacityFull(ac,rec.teacherId)){
    ac.waitlist.push(Object.assign({id:acId('w'),created:todayKey()},rec));
    acMsg='سعة المعلم ممتلئة — دخل '+name+' قائمة الانتظار (تبويب التنظيم)، ولم يضع التسجيل.';save();render();return}
  ac.students.push(Object.assign({id:acId('s'),status:v('st_status')||'trial',converted:false,created:todayKey()},rec));
  acMsg='أُضيف الطالب '+name;save();render()}
function cycleStudentStatus(id){const ac=ensureAcademy(),s=ac.students.find(x=>x.id===id);if(!s)return;
  const order=['trial','active','paused','stopped'];const i=order.indexOf(s.status);
  s.status=order[(i+1)%order.length];
  if(s.status==='active'&&!s.converted)s.converted=true;
  acMsg=s.name+': الحالة الآن '+({trial:'تجريبي',active:'مستمر',paused:'متوقف لفترة',stopped:'متوقف'}[s.status]);save();render()}
function deleteStudent(id){const ac=ensureAcademy();
  ac.students=ac.students.filter(x=>x.id!==id);ac.sessions=ac.sessions.filter(x=>x.studentId!==id);
  acMsg='حُذف الطالب وحصصه';save();render()}
function acTeachers(ac){const month=todayKey().slice(0,7);
  return `<section class="card"><h3>إضافة معلم</h3><div class="grid">
  <label>الاسم<input id="tc_name"></label>
  <label>رقم الهاتف<input id="tc_phone" inputmode="tel"></label>
  <label>المادة<input id="tc_subject"></label>
  <label>أجر الحصة<input id="tc_pay" type="number" min="0" step="any"></label>
  <label>عملة الأجر<select id="tc_cur">${curOptions('EGP')}</select></label>
  <label>أقصى عدد طلاب (0 = بلا حد)<input id="tc_max" type="number" min="0" value="0"></label></div>
  <button class="btn" onclick="addTeacher()">➕ إضافة المعلم</button></section>
  <section class="card"><h3>المعلمون (${ac.teachers.length}) — رواتب ${month}</h3>
  ${ac.teachers.length?ac.teachers.map(t=>{const sal=teacherSalary(ac,t.id,month);
    const busy=ac.sessions.filter(x=>x.teacherId===t.id&&x.status==='scheduled'&&x.date>=todayKey())
      .sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(0,5);
    return `<div class="task"><span><b>${esc(t.name)}</b> · ${esc(t.subject||'')} · ${esc(t.phone||'')}<br>
    <span class="mut">طلابه: ${teacherLoad(ac,t.id)}${+t.maxStudents>0?' / '+t.maxStudents+(teacherCapacityFull(ac,t.id)?' (ممتلئ — الجدد لقائمة الانتظار)':''):''} · منفذ هذا الشهر: ${sal.count} حصة · الراتب ${fmtMoney(sal.amount,sal.currency)}${sal.currency!=='EGP'?' ≈ '+fmtMoney(sal.egp,'EGP'):''}</span>
    ${busy.length?'<br><span class="mut">مواعيد مشغولة قادمة: '+busy.map(x=>fmtDateAr(x.date)+' '+esc(x.time||'')).join(' · ')+'</span>':''}</span>
    <span><button class="btn small" onclick="copyTeacherLink('${jsEsc(t.id)}')">🔗 صفحة المعلم بلا حساب</button>
    <button class="btn alt small" onclick="downloadTeacherHtml('${jsEsc(t.id)}')">⬇ صفحة HTML</button>
    <button class="btn alt small" onclick="if(confirm('حذف المعلم؟ حصصه تبقى في السجل.')){ensureAcademy().teachers=ensureAcademy().teachers.filter(x=>x.id!=='${jsEsc(t.id)}');save();render()}">حذف</button></span></div>`}).join('')
   :'<p class="mut">لا معلمين بعد — أضف أول معلم من النموذج أعلاه عشان تقدر تسند له طلاب وحصص.</p>'}
  <p class="mut"><small>صفحة المعلم: رابط محلي بلا حساب يعرض للمعلم حصصه القادمة وحملته فقط (بلا أرقام أولياء أمور وبلا مبالغ) — لقطة داخل الرابط، أنشئ رابطًا جديدًا بعد تحديث الجدول.</small></p></section>`}
function addTeacher(){const ac=ensureAcademy(),v=id=>($(id)||{}).value||'';
  const name=v('tc_name').trim();if(!name){acMsg='اكتب اسم المعلم أولًا';render();return}
  ac.teachers.push({id:acId('t'),name,phone:v('tc_phone').trim(),subject:v('tc_subject').trim(),
    payPerSession:+v('tc_pay')||0,currency:v('tc_cur')||'EGP',maxStudents:Math.max(0,+v('tc_max')||0)});
  acMsg='أُضيفت المعلم '+name;save();render()}
function acSchedule(ac){const list=ac.sessions.slice().sort((a,b)=>(b.date+(b.time||'')).localeCompare(a.date+(a.time||''))).slice(0,40);
  return `<section class="card"><h3>تسجيل حصة / تقرير معلم</h3><div class="grid">
  <label>الطالب<select id="se_student">${ac.students.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label>
  <label>المعلم<select id="se_teacher">${ac.teachers.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></label>
  <label>التاريخ<input id="se_date" type="date" value="${todayKey()}"></label>
  <label>الوقت<input id="se_time" type="time"></label>
  <label>الحالة<select id="se_status"><option value="scheduled">مجدولة</option><option value="attended">حضور</option><option value="absent">غياب</option><option value="postponed">تأجيل</option></select></label>
  <label>التأجيل من<select id="se_by"><option value="">—</option><option value="teacher">المعلم</option><option value="student">الطالب</option></select></label>
  <label>سبب التأجيل/الغياب<input id="se_reason"></label>
  <label>المادة والدرس الجديد<input id="se_lesson" placeholder="مثال: رياضيات — الكسور"></label>
  <label>الواجب أو المطلوب للحصة القادمة<input id="se_homework" placeholder="مثال: حل تمارين صفحة 12"></label>
  <label>تقييم الحصة<select id="se_rating"><option value="">—</option><option>ممتاز</option><option>جيد جدًا</option><option>جيد</option><option>يحتاج متابعة</option></select></label>
  <label>نشاط/لعبة داخل التقرير<input id="se_activity" placeholder="اسم لعبة من ألعاب سُلَّم أو نشاط"></label>
  <label>مدة الحصة (دقيقة)<input id="se_duration" type="number" min="15" step="15" value="60"></label>
  <label>القاعة / المكان (اختياري)<input id="se_room" placeholder="قاعة 1 / أونلاين"></label></div>
  <p class="mut"><small>منع التعارض: حصة مجدولة تتداخل مع معلم/طالب/قاعة مشغولة أو تقع في يوم إجازة تُرفض برسالة واضحة ولا تُحفظ.</small></p>
  <label>ملاحظات التقرير<textarea id="se_notes" rows="3"></textarea></label>
  <p><label><input type="checkbox" id="se_makeup"> ستُعوَّض هذه الحصة (لا تُخصم من الاشتراك)</label>
  <label><input type="checkbox" id="se_trial"> حصة تجريبية</label>
  <label><input type="checkbox" id="se_hwdone"> الواجب السابق تم تسليمه</label></p>
  <button class="btn" onclick="addSession()">💾 حفظ الحصة والتقرير</button>
  <p class="mut"><small>الحضور يُخصم من الاشتراك، والغياب يُخصم إلا إذا عُلّم «ستُعوَّض»، والتأجيل لا يُخصم. ألعاب المطابقة تُصنع من لوحة الإدارة وتُلعب من المراجعة.</small></p></section>
  <section class="card"><h3>سجل الحصص</h3>
  ${list.length?list.map(x=>`<div class="task"><span><b>${fmtDateAr(x.date)} ${esc(x.time||'')}</b> · ${esc(studentName(ac,x.studentId))} مع ${esc(teacherName(ac,x.teacherId))}${x.trial?' · تجريبية':''}<br>
   <span class="mut">${esc(x.lesson||'')}${x.rating?' · التقييم: '+esc(x.rating):''}${x.homework?' · الواجب: '+esc(x.homework):''}${x.activity?' · نشاط: '+esc(x.activity):''}</span>
   ${x.notes?'<br>'+esc(x.notes):''}
   ${(x.status==='postponed'||x.status==='absent')?'<br><span class="mut">'+(x.postponeBy?'من '+(x.postponeBy==='teacher'?'المعلم':'الطالب')+' · ':'')+esc(x.reason||'')+(x.makeup?' · ستُعوَّض':' · لن تُعوَّض')+'</span>':''}</span>
   <span class="pill ${SES_PILL[x.status]||''}">${{attended:'حضر',absent:'غاب',postponed:'تأجلت',scheduled:'مجدولة'}[x.status]||x.status}${x.room?' · '+esc(x.room):''}${x.durationMins?' · '+x.durationMins+'د':''}</span></div>`).join('')
   :'<p class="mut">لا حصص مسجلة بعد.</p>'}</section>`}
function addSession(){const ac=ensureAcademy(),v=id=>($(id)||{}).value||'';
  if(!v('se_student')){acMsg='أضف طالبًا أولًا من تبويب الطلاب';render();return}
  const cand={studentId:v('se_student'),teacherId:v('se_teacher'),date:v('se_date')||todayKey(),
    time:v('se_time'),status:v('se_status')||'scheduled',durationMins:Math.max(15,+v('se_duration')||60),room:v('se_room').trim()};
  if(cand.status==='scheduled'&&isHoliday(ac,cand.date)){
    acMsg='⛔ '+cand.date+' يوم إجازة ('+isHoliday(ac,cand.date).label+') — لم تُحفظ الحصة. غيّر التاريخ أو احذف الإجازة من التنظيم.';render();return}
  const conflicts=findConflicts(ac,cand);
  if(conflicts.length){acMsg='⛔ تعارض موعد — لم تُحفظ الحصة: '+conflicts.map(c=>c.why+' ('+c.text+')').join(' · ');render();return}
  ac.sessions.push({id:acId('x'),studentId:cand.studentId,teacherId:cand.teacherId,
    date:cand.date,time:cand.time,status:cand.status,durationMins:cand.durationMins,room:cand.room,
    postponeBy:v('se_by'),reason:v('se_reason').trim(),lesson:v('se_lesson').trim(),
    homework:v('se_homework').trim(),rating:v('se_rating'),
    activity:v('se_activity').trim(),notes:v('se_notes').trim(),
    makeup:!!($('se_makeup')||{}).checked,trial:!!($('se_trial')||{}).checked,homeworkDone:!!($('se_hwdone')||{}).checked});
  acMsg='حُفظت الحصة والتقرير';save();render()}
function acOrganize(ac){const upcoming=ac.holidays.slice().sort((a,b)=>a.date.localeCompare(b.date));
  return `<section class="card"><h3>تنظيم الحصص</h3>
  <p class="mut">أدوات تشغيل محلية: إجازات تلغي حصصها المجدولة، قائمة انتظار عند امتلاء سعة معلم، وخصم إخوة تلقائي. منع التعارض يعمل عند حفظ أي حصة مجدولة من تبويب الجدول.</p>
  <h3>أيام الإجازات (${ac.holidays.length})</h3>
  <div class="grid"><label>التاريخ<input id="ho_date" type="date" value="${todayKey()}"></label>
  <label>السبب<input id="ho_label" placeholder="عيد / إجازة سنتر / صيانة"></label></div>
  <button class="btn" onclick="submitHoliday()">➕ إضافة إجازة (تؤجل حصص اليوم المجدولة وتُعوَّض)</button>
  ${upcoming.length?upcoming.map(h=>`<div class="task"><span><b>${esc(h.date)}</b> · ${esc(h.label)}${h.date<todayKey()?' <span class="mut">(مضت)</span>':''}</span>
   <button class="btn alt small" onclick="ensureAcademy().holidays=ensureAcademy().holidays.filter(x=>x.id!=='${jsEsc(h.id)}');acMsg='حُذفت الإجازة — الحصص المؤجلة تبقى مؤجلة حتى تعيد جدولتها';save();render()">حذف</button></div>`).join('')
   :'<p class="mut">لا إجازات مسجلة.</p>'}
  <h3>⏳ قائمة الانتظار (${ac.waitlist.length})</h3>
  <div class="grid"><label>اسم الطالب<input id="wl_name"></label>
  <label>رقم ولي الأمر<input id="wl_phone" inputmode="tel" placeholder="2010..."></label>
  <label>المادة<input id="wl_subject"></label>
  <label>المعلم المطلوب<select id="wl_teacher"><option value="">— أي معلم —</option>${ac.teachers.map(t=>`<option value="${t.id}">${esc(t.name)}${teacherCapacityFull(ac,t.id)?' (ممتلئ)':''}</option>`).join('')}</select></label></div>
  <button class="btn blue" onclick="addWaitlist()">➕ إضافة لقائمة الانتظار</button>
  ${ac.waitlist.length?ac.waitlist.map((w,i)=>`<div class="task"><span><b>${i+1}. ${esc(w.name)}</b> · ${esc(w.subject||'')} · ${esc(teacherName(ac,w.teacherId))}<br>
   <span class="mut">منذ ${esc(w.created||'')} ${esc(w.parentPhone||'')}</span></span>
   <span><button class="btn small" onclick="promoteWaitlistUi('${jsEsc(w.id)}')">قبول كطالب تجريبي</button>
   <button class="btn alt small" onclick="if(confirm('حذف من قائمة الانتظار؟')){ensureAcademy().waitlist=ensureAcademy().waitlist.filter(x=>x.id!=='${jsEsc(w.id)}');save();render()}">حذف</button></span></div>`).join('')
   :'<p class="mut">القائمة فارغة — عند امتلاء سعة معلم يدخل الطالب الجديد هنا تلقائيًا.</p>'}
  <h3>‍👩‍👧‍👦 خصم الإخوة</h3>
  <label>نسبة الخصم للطالب الثاني فأكثر (%)<input type="number" min="0" max="90" value="${ac.siblingDiscountPct}"
   onchange="ensureAcademy().siblingDiscountPct=Math.max(0,Math.min(90,+this.value||0));save();render()"></label>
  <p class="mut"><small>الربط برقم ولي الأمر نفسه أو «كود العائلة» في نموذج الطالب. الخصم يظهر في قائمة الطلاب وتقرير ولي الأمر، ولا يغيّر سعر الحصة الأصلي.</small></p></section>`}
function submitHoliday(){const ac=ensureAcademy();
  const r=addHoliday(ac,($('ho_date')||{}).value||'',($('ho_label')||{}).value||'');
  acMsg=r.ok?('أُضيفت إجازة '+r.holiday.date+' — أُجلت '+r.cancelled+' حصة مجدولة وستُعوَّض (لا خصم من الاشتراك)'):r.error;
  if(r.ok)save();render()}
function addWaitlist(){const ac=ensureAcademy(),v=id=>($(id)||{}).value||'';
  const name=v('wl_name').trim();if(!name){acMsg='اكتب اسم الطالب أولًا';render();return}
  ac.waitlist.push({id:acId('w'),name,parentPhone:v('wl_phone').trim(),subject:v('wl_subject').trim(),
    teacherId:v('wl_teacher'),totalSessions:8,pricePerSession:0,currency:'EGP',created:todayKey()});
  acMsg='أُضيف '+name+' لقائمة الانتظار';save();render()}
function promoteWaitlistUi(id){const r=promoteWaitlist(ensureAcademy(),id);
  acMsg=r.ok?('قُبل '+r.student.name+' كطالب تجريبي — أكمل سعره وباقته من تبويب الطلاب'):r.error;
  if(r.ok)save();render()}

function acParent(ac){const s=ac.students.find(x=>x.id===parentStudent)||ac.students[0];
  if(!s)return `<section class="card"><h3>لوحة ولي الأمر</h3><p class="mut">أضف طالبًا أولًا، وستظهر هنا صورته الكاملة لولي أمره.</p></section>`;
  parentStudent=s.id;
  const mine=ac.sessions.filter(x=>x.studentId===s.id).sort((a,b)=>(b.date+(b.time||'')).localeCompare(a.date+(a.time||'')));
  const last=mine.find(x=>x.status==='attended')||mine[0];
  const rem=studentRemaining(ac,s);
  const summary='تقرير '+s.name+' — '+S.brand.name+'\nالمادة: '+(s.subject||'')+' · المعلم: '+teacherName(ac,s.teacherId)
    +'\nالحصص: استُخدم '+studentUsed(ac,s.id)+' من '+s.totalSessions+' · المتبقي '+rem
    +(last?'\nآخر حصة: '+last.date+' — '+({attended:'حضر',absent:'غاب',postponed:'تأجلت',scheduled:'مجدولة'}[last.status]||last.status)
      +(last.lesson?'\nالدرس: '+last.lesson:'')+(last.rating?'\nتقييم الحصة: '+last.rating:'')+(last.homework?'\nالواجب القادم: '+last.homework:'')
      +(last.notes?'\nملاحظات: '+last.notes:''):'');
  return `<section class="card"><h3>‍👩‍👧 لوحة الطالب وولي الأمر</h3>
  <label>الطالب<select onchange="parentStudent=this.value;render()">${ac.students.map(x=>`<option value="${x.id}" ${x.id===s.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>
  <div class="grid">
   <div class="block concept"><b>وصل إلى</b><br>${esc(last?(last.lesson||'—'):'لا حصص بعد')}${last&&last.homework?'<br><span class="mut">الواجب القادم: '+esc(last.homework)+'</span>':''}${last&&last.rating?'<br><span class="mut">تقييم الحصة: '+esc(last.rating)+'</span>':''}</div>
   <div class="block mind"><b>المتبقي ${rem} حصة</b><br><span class="mut">من ${s.totalSessions} · تجديد الاشتراك عند انتهائها</span></div>
   <div class="block example"><b>آخر حصة</b><br>${last?esc(last.date)+' — '+({attended:'حضر ✓',absent:'غاب',postponed:'تأجلت',scheduled:'مجدولة'}[last.status]||last.status):'—'}
   ${last&&(last.status==='postponed'||last.status==='absent')?'<br><span class="mut">'+(last.postponeBy?'من '+(last.postponeBy==='teacher'?'المعلم':'الطالب')+' · ':'')+esc(last.reason||'')+(last.makeup?' · ستُعوَّض':' · لن تُعوَّض')+'</span>':''}</div>
   <div class="block summary"><b>الحالة</b><br>${{trial:'تجريبي',active:'مستمر',paused:'متوقف لفترة',stopped:'متوقف'}[s.status]||s.status}<br><span class="mut">المعلم: ${esc(teacherName(ac,s.teacherId))}</span></div></div>
  ${last&&last.notes?'<p><b>آخر تقرير:</b> '+esc(last.notes)+'</p>':''}
  <div class="row no-print"><button class="btn" onclick="navigator.clipboard&&navigator.clipboard.writeText(${JSON.stringify(summary)});announce('نُسخ التقرير')">📋 نسخ التقرير</button>
  <a class="btn blue" style="text-decoration:none" target="_blank" rel="noopener noreferrer" href="${waLink(s.parentPhone,summary)}">💬 إرسال واتساب لولي الأمر</a>
  <button class="btn alt" onclick="window.print()">🖨 طباعة</button></div>
  ${(()=>{const d=parentReportData(ac,s,S.brand);
    const base=(typeof location!=='undefined'&&location.href)?location.href:'';
    const link=parentLinkFor(d,base);
    return `<h3>رابط ولي أمر بلا حساب</h3>
  <p class="mut">رابط واحد يفتح تقرير ${esc(s.name)} (حضور/واجب/متبقي/متأخرات) بلا حساب ولا كلمة سر وبلا خادم: البيانات لقطة داخل الرابط نفسه بتاريخ ${esc(d.generated)}. من يملك الرابط يراه، فأرسله لولي الأمر فقط، وأنشئ رابطًا جديدًا بعد تحديث البيانات.</p>
  <label>رابط التقرير<input id="parent_link" readonly dir="ltr" value="${esc(link)}" onclick="this.select()"></label>
  <div class="row no-print"><button class="btn" onclick="copyParentLink()">📋 نسخ الرابط</button>
  <button class="btn blue" onclick="shareParentLink()">مشاركة</button>
  <a class="btn alt" style="text-decoration:none" target="_blank" rel="noopener noreferrer" href="${waLink(s.parentPhone,'تقرير '+s.name+' — '+S.brand.name+' (بلا حساب): '+link)}">💬 واتساب بالرابط</a>
  <button class="btn alt" onclick="downloadParentHtml()">⬇ تقرير HTML قابل للطباعة</button></div>`})()}
  <h3>سجل الحصص</h3>${mine.length?mine.slice(0,15).map(x=>`<div class="task"><span>${fmtDateAr(x.date)} ${esc(x.time||'')} · ${esc(x.lesson||'')}</span>${statusPill(x.status)}</div>`).join(''):'<p class="mut">لا حصص بعد — أول حصة تتسجل للطالب هتظهر هنا بسجلها وحالتها.</p>'}</section>`}
function currentParentData(){const ac=ensureAcademy();
  const s=ac.students.find(x=>x.id===parentStudent)||ac.students[0];
  return s?parentReportData(ac,s,S.brand):null}
function copyParentLink(){const el=$('parent_link');if(!el)return;el.select&&el.select();
  if(navigator.clipboard)navigator.clipboard.writeText(el.value).then(()=>announce('نُسخ رابط ولي الأمر'));
  else prompt('انسخ رابط ولي الأمر:',el.value)}
function shareParentLink(){const el=$('parent_link');if(!el)return;
  if(navigator.share)navigator.share({title:'تقرير ولي أمر — '+S.brand.name,url:el.value}).catch(()=>{});
  else copyParentLink()}
function downloadParentHtml(){const d=currentParentData();if(!d)return;
  download('parent-report-'+d.student.replace(/[^\p{L}\p{N}-]+/gu,'-')+'.html',parentReportHtml(d),'text/html;charset=utf-8')}

function acMessages(ac){const s=ac.students.find(x=>x.id===msgStudent)||ac.students[0];
  const kinds=[['welcomeTrial','ترحيب بالتجريبي'],['terms','شروط الاشتراك بعد التجريبي'],['teacherWelcome','ترحيب بمعلم'],['renewal','تذكير بالتجديد'],['lowSessions','تنبيه قرب انتهاء الحصص']];
  let text='',phone='';
  if(msgKind==='teacherWelcome'){const t=ac.teachers[0];
    text=fillTemplate(ac.templates.teacherWelcome,{teacher:t?t.name:'',brand:S.brand.name});phone=t?t.phone:''}
  else if(s){const rem=studentRemaining(ac,s);
    text=fillTemplate(ac.templates[msgKind],{student:s.name,teacher:teacherName(ac,s.teacherId),brand:S.brand.name,
      sessions:s.totalSessions,remaining:rem,price:s.pricePerSession,currency:s.currency,
      total:(+s.totalSessions||0)*(+s.pricePerSession||0),link:s.meetLink||'',date:'',time:''});
    phone=s.parentPhone}
  return `<section class="card"><h3>قوالب رسائل — تُرسل يدويًا</h3>
  <p class="mut">لا إرسال تلقائي: اختر القالب والطالب، عدّل النص إن شئت، ثم انسخ أو افتح واتساب وأرسلي بنفسك.</p>
  <div class="grid"><label>القالب<select onchange="msgKind=this.value;render()">${kinds.map(([v,l])=>`<option value="${v}" ${msgKind===v?'selected':''}>${l}</option>`).join('')}</select></label>
  <label>الطالب<select onchange="msgStudent=this.value;render()">${ac.students.map(x=>`<option value="${x.id}" ${s&&x.id===s.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label></div>
  <label>نص الرسالة<textarea id="msgtext" rows="5">${esc(text)}</textarea></label>
  <div class="row"><button class="btn" onclick="navigator.clipboard&&navigator.clipboard.writeText(document.getElementById('msgtext').value);announce('نُسخت الرسالة')">📋 نسخ</button>
  <a class="btn blue" style="text-decoration:none" target="_blank" rel="noopener noreferrer" href="${waLink(phone,text)}">💬 فتح واتساب</a></div>
  <h3>تعديل القوالب</h3><p class="mut"><small>المتغيرات: {student} {teacher} {brand} {sessions} {remaining} {price} {currency} {total} {link}</small></p>
  ${kinds.map(([v,l])=>`<label>${l}<textarea rows="2" onchange="ensureAcademy().templates.${v}=this.value;save()">${esc(ac.templates[v])}</textarea></label>`).join('')}</section>`}
function ratesTable(ac){const codes=Object.keys(ac.rates).filter(c=>c!=='EGP');
  return `<div class="curtable"><table><thead><tr><th>العملة</th><th>1 وحدة = كم جنيهًا؟</th><th>100 جنيه =</th></tr></thead><tbody>
  ${codes.map(c=>`<tr><td><b>${c}</b> ${CUR_NAMES[c]||''}</td>
   <td><input type="number" min="0" step="any" value="${ac.rates[c]||''}" placeholder="0" aria-label="سعر ${c} بالجنيه"
     onchange="ensureAcademy().rates.${c}=+this.value||0;ensureAcademy().ratesUpdated=new Date().toISOString().slice(0,10);ensureAcademy().ratesSource='يدوي';save();render()"></td>
   <td>${ac.rates[c]>0?fmtMoney(convertCur(100,'EGP',c,ac.rates),c):'—'}</td></tr>`).join('')}
  </tbody></table></div>
  <p class="mut"><small>المصدر: ${esc(ac.ratesSource||'يدوي')}${ac.ratesUpdated?' · آخر تحديث: '+esc(String(ac.ratesUpdated).slice(0,10)):''}. الأسعار تقريبية للإدارة الداخلية، ليست سعر صرف رسميًا.</small></p>`}
function acCurrency(ac){return `<section class="card"><h3>أسعار العملات مقابل الجنيه المصري</h3>
  <p class="mut">عدّل أي سعر يدويًا فيُحفظ فورًا ويُستخدم في اشتراكات الطلاب ورواتب المعلمين. أو حدّثي أونلاين عند توفر الإنترنت — عند الفشل تبقى أسعارك اليدوية كما هي.</p>
  <div class="row"><button class="btn" onclick="curModal=true;render()">🪟 فتح نافذة الأسعار</button>
  <button class="btn blue" onclick="fetchRatesOnline()">🌐 تحديث أونلاين</button></div>
  ${ratesMsg?'<p class="warnlist">'+esc(ratesMsg)+'</p>':''}
  ${ratesTable(ac)}
  <h3>محول سريع</h3><div class="grid">
  <label>المبلغ<input id="cv_amt" type="number" step="any" value="100"></label>
  <label>من<select id="cv_from">${curOptions('USD')}</select></label>
  <label>إلى<select id="cv_to">${curOptions('EGP')}</select></label></div>
  <button class="btn alt" onclick="const r=convertCur(document.getElementById('cv_amt').value,document.getElementById('cv_from').value,document.getElementById('cv_to').value);document.getElementById('cv_out').textContent=r==null?'أدخل سعر العملتين أولًا':fmtMoney(r,document.getElementById('cv_to').value)">حوّل</button>
  <b id="cv_out" aria-live="polite"></b>
  <h3>إضافة عملة</h3><div class="row"><select id="newcur" style="flex:1">${Object.keys(CUR_NAMES).filter(c=>!(c in ac.rates)).map(c=>`<option value="${c}">${c} — ${CUR_NAMES[c]}</option>`).join('')}</select>
  <button class="btn alt" onclick="ensureAcademy().rates[document.getElementById('newcur').value]=0;save();render()">➕ أضفها للجدول</button></div></section>`}
function currencyModal(ac){return `<div class="modalback" role="dialog" aria-modal="true" aria-label="أسعار العملات" onclick="if(event.target===this){curModal=false;render()}">
  <div class="modal"><div class="row"><h3>أسعار العملات — الجنيه المصري</h3>
  <button class="btn alt small" onclick="curModal=false;render()" aria-label="إغلاق">✕ إغلاق</button></div>
  <p class="mut">عدّل الأسعار يدويًا، أو حدّثي أونلاين. المصدر والتاريخ أسفل الجدول.</p>
  <button class="btn blue" onclick="fetchRatesOnline()">🌐 تحديث أونلاين الآن</button>
  ${ratesMsg?'<p class="warnlist">'+esc(ratesMsg)+'</p>':''}
  ${ratesTable(ac)}</div></div>`}
function fetchRatesOnline(){const ac=ensureAcademy();ratesMsg='جارٍ جلب الأسعار أونلاين…';render();
  const done=(parsed,source)=>{if(!parsed){ratesMsg='تعذّر التحديث الأونلاين — أسعارك اليدوية محفوظة كما هي.';render();return}
    Object.assign(ac.rates,parsed.rates);ac.rates.EGP=1;
    ac.ratesUpdated=String(parsed.date||'').slice(0,10)||todayKey();
    ac.ratesSource='أونلاين ('+source+') — راجعها قبل الاعتماد';
    ratesMsg='حُدّثت الأسعار أونلاين بتاريخ '+ac.ratesUpdated+'. يمكنك تعديل أي سعر يدويًا بعدها.';
    save();render()};
  if(typeof fetch!=='function'){done(null);return}
  fetch('https://open.er-api.com/v6/latest/EGP').then(r=>r.json())
   .then(j=>done(parseOnlineRates(j),'open.er-api.com'))
   .catch(()=>fetch('https://api.frankfurter.app/latest?from=EGP').then(r=>r.json())
     .then(j=>done(parseOnlineRates({result:'success',rates:j.rates,time_last_update_utc:j.date}),'frankfurter.app'))
     .catch(()=>done(null)))}
// QR byte-mode encoder, EC level M, versions 1-10, generated locally (no library, no network)
const QR_M=[[26,10,1,16,0,0],[44,16,1,28,0,0],[70,26,1,44,0,0],[100,18,2,32,0,0],[134,24,2,43,0,0],[172,16,4,27,0,0],[196,18,4,31,0,0],[242,22,2,38,2,39],[292,22,3,36,2,37],[346,26,4,43,1,44]];
const QR_ALIGN=[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];
const QR_REM=[0,7,7,7,7,7,0,0,0,0];
const GF_EXP=new Array(512),GF_LOG=new Array(256);
{let x=1;for(let i=0;i<255;i++){GF_EXP[i]=x;GF_LOG[x]=i;x<<=1;if(x&0x100)x^=0x11d}for(let i=255;i<512;i++)GF_EXP[i]=GF_EXP[i-255]}
function gfMul(a,b){return a&&b?GF_EXP[GF_LOG[a]+GF_LOG[b]]:0}
function rsDivisor(deg){const r=new Array(deg).fill(0);r[deg-1]=1;let root=1;
 for(let i=0;i<deg;i++){for(let j=0;j<r.length;j++){r[j]=gfMul(r[j],root);if(j+1<r.length)r[j]^=r[j+1]}root=gfMul(root,2)}return r}
function rsRemainder(data,div){const r=new Array(div.length).fill(0);
 for(const b of data){const f=b^r.shift();r.push(0);div.forEach((c,i)=>r[i]^=gfMul(c,f))}return r}
function qrDataCodewords(bytes,ver){
 const spec=QR_M[ver-1],dataCw=spec[2]*spec[3]+spec[4]*spec[5],cap=dataCw*8,bits=[];
 const push=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push((v>>>i)&1)};
 push(4,4);push(bytes.length,ver>=10?16:8);bytes.forEach(b=>push(b,8));
 if(bits.length>cap)throw new Error('QR payload too long');
 push(0,Math.min(4,cap-bits.length));while(bits.length%8)bits.push(0);
 const out=[];for(let i=0;i<bits.length;i+=8)out.push(parseInt(bits.slice(i,i+8).join(''),2));
 for(let p=0xec;out.length<dataCw;p^=0xec^0x11)out.push(p);
 return out}
function qrCodewords(text){
 const bytes=[...unescape(encodeURIComponent(String(text)))].map(c=>c.charCodeAt(0));let ver=0;
 for(let v=1;v<=10;v++){const s=QR_M[v-1],cap=(s[2]*s[3]+s[4]*s[5])-(v>=10?3:2);
   if(bytes.length<=cap){ver=v;break}}
 if(!ver)throw new Error('QR payload too long');
 const spec=QR_M[ver-1],data=qrDataCodewords(bytes,ver),div=rsDivisor(spec[1]),blocks=[];let k=0;
 [[spec[2],spec[3]],[spec[4],spec[5]]].forEach(([n,len])=>{for(let i=0;i<n;i++){const d=data.slice(k,k+len);k+=len;blocks.push({d,e:rsRemainder(d,div)})}});
 const out=[],maxD=Math.max(...blocks.map(b=>b.d.length));
 for(let i=0;i<maxD;i++)blocks.forEach(b=>{if(i<b.d.length)out.push(b.d[i])});
 for(let i=0;i<spec[1];i++)blocks.forEach(b=>out.push(b.e[i]));
 return{ver,codewords:out}}
function qrMatrix(text){
 const{ver,codewords}=qrCodewords(text),size=ver*4+17;
 const m=Array.from({length:size},()=>new Array(size).fill(null));
 const set=(x,y,v)=>{if(x>=0&&x<size&&y>=0&&y<size)m[y][x]=v};
 const finder=(x,y)=>{for(let dy=-1;dy<8;dy++)for(let dx=-1;dx<8;dx++){
   const xx=x+dx,yy=y+dy;if(xx<0||xx>=size||yy<0||yy>=size)continue;
   m[yy][xx]=(dx>=0&&dx<7&&(dy===0||dy===6))||(dy>=0&&dy<7&&(dx===0||dx===6))||(dx>=2&&dx<5&&dy>=2&&dy<5)?1:0}};
 finder(0,0);finder(size-7,0);finder(0,size-7);
 for(let i=8;i<size-8;i++){const v=i%2?0:1;if(m[6][i]==null)m[6][i]=v;if(m[i][6]==null)m[i][6]=v}
 const al=QR_ALIGN[ver-1];
 al.forEach(cy=>al.forEach(cx=>{
   if((cx<9&&cy<9)||(cx>size-10&&cy<9)||(cx<9&&cy>size-10))return;
   for(let dy=-2;dy<3;dy++)for(let dx=-2;dx<3;dx++)m[cy+dy][cx+dx]=Math.max(Math.abs(dx),Math.abs(dy))!==1?1:0}));
 // reserve format areas
 for(let i=0;i<9;i++){if(m[8][i]==null)m[8][i]=0;if(m[i][8]==null)m[i][8]=0}
 for(let i=0;i<8;i++){if(m[8][size-1-i]==null)m[8][size-1-i]=0;if(m[size-1-i][8]==null)m[size-1-i][8]=0}
 m[size-8][8]=1; // dark module (4*ver+9 row)
 if(ver>=7){let rem=ver;for(let i=0;i<12;i++)rem=(rem<<1)^(((rem>>>11)&1)?0x1f25:0);
   const bits=(ver<<12)|rem;
   for(let i=0;i<18;i++){const v=(bits>>>i)&1;m[Math.floor(i/3)][size-11+i%3]=v;m[size-11+i%3][Math.floor(i/3)]=v}}
 const bits=[];codewords.forEach(b=>{for(let i=7;i>=0;i--)bits.push((b>>>i)&1)});
 for(let i=0;i<QR_REM[ver-1];i++)bits.push(0);
 // try all masks, keep lowest simple penalty (runs + 2x2 + balance)
 let best=null;
 for(let mask=0;mask<8;mask++){
  const g=m.map(r=>r.slice());let bi=0;
  for(let right=size-1;right>=1;right-=2){if(right===6)right=5;
   for(let vert=0;vert<size;vert++)for(let j=0;j<2;j++){
    const x=right-j,y=((right+1)&2)?vert:size-1-vert;
    if(g[y][x]==null){let v=bi<bits.length?bits[bi++]:0;
     const inv=[(x+y)%2===0,y%2===0,x%3===0,(x+y)%3===0,(Math.floor(y/2)+Math.floor(x/3))%2===0,
       (x*y)%2+(x*y)%3===0,((x*y)%2+(x*y)%3)%2===0,((x+y)%2+(x*y)%3)%2===0][mask];
     g[y][x]=inv?v^1:v}}}
  // format info: EC M = 00
  const data5=mask;let rem=data5;for(let i=0;i<10;i++)rem=(rem<<1)^(((rem>>>9)&1)?0x537:0);
  const fmt=((data5<<10)|rem)^0x5412,fb=i=>(fmt>>>i)&1;
  for(let i=0;i<6;i++)g[8][i]=fb(i);
  g[8][7]=fb(6);g[8][8]=fb(7);g[7][8]=fb(8);
  for(let i=9;i<15;i++)g[14-i][8]=fb(i);
  for(let i=0;i<8;i++)g[size-1-i][8]=fb(i);
  for(let i=8;i<15;i++)g[8][size-15+i]=fb(i);
  g[size-8][8]=1;
  let pen=0,dark=0;
  for(let y=0;y<size;y++){let run=1;for(let x=0;x<size;x++){dark+=g[y][x];
    if(x&&g[y][x]===g[y][x-1]){run++;if(run===5)pen+=3;else if(run>5)pen++}else run=1;
    if(x&&y&&g[y][x]===g[y-1][x]&&g[y][x]===g[y][x-1]&&g[y][x]===g[y-1][x-1])pen+=3}}
  for(let x=0;x<size;x++){let run=1;for(let y=1;y<size;y++){
    if(g[y][x]===g[y-1][x]){run++;if(run===5)pen+=3;else if(run>5)pen++}else run=1}}
  pen+=Math.abs(dark*20-size*size*10)/ (size*size) *10;
  if(!best||pen<best.pen)best={pen,g}}
 return best.g}

/* ---------- v9: حضور QR أوفلاين ---------- */
function qrChecksum(id){let h=5381;const t='sullam9:'+id;for(let i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))>>>0;return h.toString(36)}
function qrPayload(student){return 'SULLAM9|'+student.id+'|'+qrChecksum(student.id)}
function parseQrPayload(text){const m=String(text||'').trim().match(/^SULLAM9\|([^|]+)\|([a-z0-9]+)$/i);
  if(!m||qrChecksum(m[1])!==m[2].toLowerCase())return null;return m[1]}
function qrSvg(text,px){const m=qrMatrix(text),n=m.length,q=2;let rects='';
  m.forEach((row,y)=>row.forEach((v,x)=>{if(v)rects+='<rect x="'+(x+q)+'" y="'+(y+q)+'" width="1" height="1"/>'}));
  return '<svg class="qrsvg" width="'+(px||160)+'" height="'+(px||160)+'" viewBox="0 0 '+(n+2*q)+' '+(n+2*q)+'" role="img" aria-label="رمز QR"><rect width="100%" height="100%" fill="#fff"/><g fill="#111">'+rects+'</g></svg>'}
function studentFlags(ac,st){
  const rem=studentRemaining(ac,st);
  const mine=ac.sessions.filter(x=>x.studentId===st.id&&x.homework&&!x.homeworkDone)
    .sort((a,b)=>(b.date+(b.time||'')).localeCompare(a.date+(a.time||'')));
  const hw=mine[0]||null;
  return{remaining:rem,arrears:rem<=0,lowBalance:rem>0&&rem<=2,
    homeworkPending:!!hw,homework:hw?hw.homework:'',homeworkSessionId:hw?hw.id:''}}
function recordQrAttendance(ac,studentId,opts){opts=opts||{};
  const st=ac.students.find(x=>x.id===studentId);if(!st)return{ok:false,error:'طالب غير معروف — الكارت لا يطابق طالبًا مسجلًا'};
  const now=opts.now||new Date(),date=opts.date||todayKey(now);
  const time=opts.time||String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
  const flags=studentFlags(ac,st);
  const dup=ac.attendance.find(a=>a.studentId===st.id&&a.date===date);
  if(dup)return{ok:true,duplicate:true,student:st,record:dup,flags};
  let status=opts.status;
  if(status!=='present'&&status!=='late'){
    const sched=ac.sessions.find(x=>x.studentId===st.id&&x.date===date&&x.status==='scheduled'&&x.time);
    status='present';
    if(sched){const[a,b]=sched.time.split(':').map(Number),[c,d]=time.split(':').map(Number);
      if(c*60+d>a*60+b+(ac.qrLateGrace==null?15:+ac.qrLateGrace))status='late'}}
  const rec={id:acId('a'),studentId:st.id,date,time,status,source:opts.source||'qr',
    arrears:flags.arrears,lowBalance:flags.lowBalance,homeworkPending:flags.homeworkPending};
  ac.attendance.push(rec);
  /* حصة اليوم المسجلة يدويًا (حضور/غياب) تُعاد استخدامها: المسح لا يخصم مرة ثانية في اليوم نفسه */
  const sched=ac.sessions.find(x=>x.studentId===st.id&&x.date===date&&(x.status==='scheduled'||x.status==='attended'||x.status==='absent'));
  if(sched){sched.status='attended';sched.attendanceId=rec.id;if(!sched.time)sched.time=time}
  else ac.sessions.push({id:acId('x'),studentId:st.id,teacherId:st.teacherId||'',date,time,
    status:'attended',lesson:'حضور QR',homework:'',rating:'',activity:'',notes:'سُجل بالمسح '+(status==='late'?'(متأخر)':'(في الموعد)'),
    makeup:false,trial:st.status==='trial',attendanceId:rec.id});
  return{ok:true,duplicate:false,student:st,record:rec,flags}}
let qrStream=null,qrTimer=null,qrLast=null,qrForce='';
function qrResultHtml(){if(!qrLast)return'';
  if(!qrLast.ok)return '<p class="errlist">⚠ '+esc(qrLast.error)+'</p>';
  const f=qrLast.flags,r=qrLast.record;
  return '<div class="block '+(r.status==='late'?'mind':'concept')+'"><b>'+esc(qrLast.student.name)+' — '+(r.status==='late'?'متأخر':'حاضر')+' '+esc(r.time)+'</b>'
   +(qrLast.duplicate?'<br>مسجل من قبل اليوم، لم يُخصم مرة ثانية.':'')
   +(f.arrears?'<br>🔴 متأخرات: لا حصص متبقية في الاشتراك — يحتاج تجديدًا/دفعًا.':'')
   +(!f.arrears&&f.lowBalance?'<br>🟡 تبقّى '+f.remaining+' حصة فقط — اقترب التجديد.':'')
   +(f.homeworkPending?'<br>📝 واجب غير مسلّم: '+esc(f.homework)
      +' <button class="btn alt small no-print" onclick="markHomeworkDone(\''+jsEsc(f.homeworkSessionId)+'\')">تم تسليمه</button>':'')
   +'</div>'}
function markHomeworkDone(sessionId){const ac=ensureAcademy(),x=ac.sessions.find(y=>y.id===sessionId);
  if(x)x.homeworkDone=true;if(qrLast&&qrLast.flags){qrLast.flags.homeworkPending=false}
  acMsg='عُلّم الواجب كمُسلّم';save();render()}
function handleQrText(text,source){const ac=ensureAcademy(),id=parseQrPayload(text);
  qrLast=id?recordQrAttendance(ac,id,{source:source||'qr',status:qrForce||undefined})
           :{ok:false,error:'رمز غير صالح أو ليس كارت سُلَّم'};
  if(qrLast.ok)save();
  if(kioskMode&&qrStream){kioskShow(qrLast);return qrLast} /* الكشك: لا إعادة رسم حتى تبقى الكاميرا تعمل */
  render();return qrLast}
function manualQrAttendance(){const v=($('qr_manual')||{}).value||'';
  if(parseQrPayload(v))return handleQrText(v,'manual');
  const ac=ensureAcademy();qrLast=recordQrAttendance(ac,v,{source:'manual',status:qrForce||undefined});
  if(qrLast.ok)save();render();if(kioskMode)kioskShow(qrLast)}
async function startQrScan(){const video=$('qr_video'),msg=$('qr_scan_msg');
  const say=t=>{if(msg)msg.textContent=t};
  if(!('BarcodeDetector' in window)){say('المتصفح لا يدعم BarcodeDetector — استخدم الإدخال اليدوي أسفله.');return}
  try{
    const det=new BarcodeDetector({formats:['qr_code']});
    qrStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});
    video.srcObject=qrStream;video.hidden=false;await video.play();
    say('وجّه الكاميرا لكارت الطالب…');
    const tick=async()=>{if(!qrStream)return;
      try{const codes=await det.detect(video);
        if(codes&&codes.length){const raw=codes[0].rawValue,now=Date.now();
          if(kioskMode){if(raw!==kioskLastCode||now-kioskLastAt>4000){kioskLastCode=raw;kioskLastAt=now;handleQrText(raw,'qr')}}
          else{stopQrScan();handleQrText(raw,'qr');return}}}catch(e){}
      qrTimer=setTimeout(tick,250)};
    tick();
  }catch(e){say('تعذّر فتح الكاميرا ('+e.message+') — اسمح بالكاميرا أو استخدم الإدخال اليدوي.')}}
function stopQrScan(){if(qrTimer)clearTimeout(qrTimer);qrTimer=null;
  if(qrStream){qrStream.getTracks().forEach(t=>t.stop());qrStream=null}
  const v=$('qr_video');if(v){v.hidden=true;v.srcObject=null}}
function acQr(ac){const today=todayKey();
  const todays=ac.attendance.filter(a=>a.date===today);
  return `<section class="card no-print"><h3>مسح حضور الطالب</h3>
  <p class="mut">كل شيء على الجهاز دون إنترنت: الكارت يُولّد محليًا، والمسح بكاميرا الموبايل. الحضور يُخصم من الاشتراك مرة واحدة في اليوم، والتأخير يُحسب بعد موعد الحصة المجدولة + ${ac.qrLateGrace} دقيقة.</p>
  <div class="row"><button class="btn" onclick="startQrScan()">📷 فتح الكاميرا والمسح</button>
  <button class="btn alt" onclick="stopQrScan()">إيقاف الكاميرا</button>
  <label>الحالة<select onchange="qrForce=this.value">
    <option value="" ${qrForce===''?'selected':''}>تلقائي حسب الموعد</option>
    <option value="present" ${qrForce==='present'?'selected':''}>حاضر</option>
    <option value="late" ${qrForce==='late'?'selected':''}>متأخر</option></select></label></div>
  <video id="qr_video" hidden playsinline muted style="width:100%;max-width:420px;border-radius:12px"></video>
  <p id="qr_scan_msg" class="mut" aria-live="polite"></p>
  <div class="row"><button class="btn ${kioskMode?'':'blue'}" aria-pressed="${kioskMode}" onclick="kioskMode=!kioskMode;render()">${kioskMode?'إيقاف وضع كشك الباب':'🚪 وضع كشك الباب (أخضر/أحمر كبير)'}</button>
  ${kioskMode?'<span class="pill blue">الكشك يعمل: امسح كارتًا بعد كارت، والنتيجة تظهر كبيرة فورًا</span>':''}</div>
  ${kioskMode?'<div id="kiosk_result">'+(qrLast?kioskHtml(qrLast):'<div class="kioskresult idle"><div class="kioskicon" aria-hidden="true">📷</div><div class="kiosktitle">قرّب الكارت من الكاميرا</div><p>أخضر = ادخل · أحمر = راجع الإدارة</p></div>')+'</div>':''}
  ${qrResultHtml()}
  <h3>بديل يدوي (لو لا كاميرا)</h3>
  <div class="grid"><label>الطالب أو كود الكارت<input id="qr_manual" list="qr_students" placeholder="اختر طالبًا أو الصق كود الكارت">
  <datalist id="qr_students">${ac.students.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</datalist></label></div>
  <button class="btn blue" onclick="manualQrAttendance()">تسجيل الحضور يدويًا</button>
  <label>مهلة التأخير (دقيقة)<input type="number" min="0" value="${ac.qrLateGrace}"
    onchange="ensureAcademy().qrLateGrace=Math.max(0,+this.value||0);save()"></label>
  <h3>حضور اليوم (${todays.length})</h3>
  ${todays.length?todays.map(a=>{const st=ac.students.find(s=>s.id===a.studentId);
    return `<div class="task"><span><b>${esc(st?st.name:'—')}</b> · ${esc(a.time)} · ${a.source==='qr'?'مسح QR':'يدوي'}${a.arrears?' · 🔴 متأخرات':''}${a.homeworkPending?' · 📝 واجب ناقص':''}</span>
    <span class="pill ${a.status==='late'?'warn':'ok'}">${a.status==='late'?'متأخر':'حاضر'}</span></div>`}).join(''):'<p class="mut">لا حضور مسجل اليوم بعد — امسح كارت أول طالب أو سجّل حضوره يدويًا وهيظهر هنا.</p>'}
  </section>
  <section class="card"><div class="row no-print"><h3>كروت الطلاب القابلة للطباعة (${ac.students.length})</h3>
  <button class="btn alt" onclick="window.print()">طباعة الكروت</button></div>
  <p class="mut no-print">اطبع وقصّ كل كارت للطالب. الكود لا يحتوي بيانات شخصية — رقم الطالب الداخلي فقط.</p>
  <div class="qrcards">${ac.students.length?ac.students.map(s=>`<div class="qrcard">
    <b>${esc(S.brand.name)}</b><br>${qrSvg(qrPayload(s),150)}
    <div><b>${esc(s.name)}</b>${s.subject?'<br><span class="mut">'+esc(s.subject)+'</span>':''}
    <br><small dir="ltr">${esc(qrPayload(s))}</small></div></div>`).join('')
    :'<p class="mut">أضف طلابًا أولًا من تبويب الطلاب.</p>'}</div></section>`}

/* ---------- v10: تنظيم الحصص (تعارض/انتظار/إخوة/إجازات) ---------- */
function minsOf(t){const m=String(t||'').match(/^(\d{1,2}):(\d{2})/);return m?+m[1]*60+ +m[2]:null}
function sessionSpan(x){const a=minsOf(x&&x.time);if(a==null)return null;return{start:a,end:a+Math.max(15,+x.durationMins||60)}}
function isHoliday(ac,date){return (ac.holidays||[]).find(h=>h.date===date)||null}
function findConflicts(ac,cand,ignoreId){ /* منع تعارض المعلم/الطالب/القاعة في الحصص المجدولة */
  const span=sessionSpan(cand);if(!span||cand.status!=='scheduled')return[];
  return ac.sessions.filter(x=>x.id!==ignoreId&&x.date===cand.date&&x.status==='scheduled').filter(x=>{
    const o=sessionSpan(x);if(!o||!(span.start<o.end&&o.start<span.end))return false;
    return (cand.teacherId&&x.teacherId===cand.teacherId)||x.studentId===cand.studentId||
      (cand.room&&x.room&&String(x.room).trim()===String(cand.room).trim())})
    .map(x=>({session:x,why:(cand.teacherId&&x.teacherId===cand.teacherId)?'المعلم مشغول':(x.studentId===cand.studentId?'الطالب عنده حصة أخرى':'القاعة مشغولة'),
      text:studentName(ac,x.studentId)+' مع '+teacherName(ac,x.teacherId)+' · '+x.date+' '+(x.time||'')+(x.room?' · '+x.room:'')}))}
function addHoliday(ac,date,label){if(!date)return{ok:false,error:'اختر تاريخ الإجازة'};
  if(isHoliday(ac,date))return{ok:false,error:'هذا اليوم مسجل إجازة من قبل'};
  const h={id:acId('h'),date,label:String(label||'إجازة').trim()||'إجازة'};ac.holidays.push(h);
  let cancelled=0;ac.sessions.forEach(x=>{if(x.date===date&&x.status==='scheduled'){
    x.status='postponed';x.postponeBy='teacher';x.reason='إجازة: '+h.label;x.makeup=true;cancelled++}});
  return{ok:true,holiday:h,cancelled}}
function siblingKey(s){const fam=String(s.familyCode||'').trim().toLowerCase();
  if(fam)return'fam:'+fam;const ph=String(s.parentPhone||'').replace(/[^\d]/g,'');
  return ph.length>=7?'tel:'+ph:''}
function siblingInfo(ac,st){const key=siblingKey(st);if(!key)return{count:1,rank:0,siblings:[]};
  const sibs=ac.students.filter(x=>siblingKey(x)===key&&x.status!=='stopped');
  return{count:sibs.length,rank:Math.max(0,sibs.findIndex(x=>x.id===st.id)),siblings:sibs}}
function studentTotal(ac,st){const base=Math.round((+st.totalSessions||0)*(+st.pricePerSession||0)*100)/100;
  const info=siblingInfo(ac,st),pct=(info.count>1&&info.rank>0)?Math.max(0,Math.min(90,+ac.siblingDiscountPct||0)):0;
  const discount=Math.round(base*pct)/100;
  return{base,discountPct:pct,discount,total:Math.round((base-discount)*100)/100,siblings:info.count,rank:info.rank}}
function teacherLoad(ac,teacherId){return ac.students.filter(s=>s.teacherId===teacherId&&s.status!=='stopped').length}
function teacherCapacityFull(ac,teacherId){const t=ac.teachers.find(x=>x.id===teacherId);
  if(!t||!(+t.maxStudents>0))return false;return teacherLoad(ac,teacherId)>=+t.maxStudents}
function promoteWaitlist(ac,id){const i=ac.waitlist.findIndex(w=>w.id===id);if(i<0)return{ok:false,error:'غير موجود في قائمة الانتظار'};
  const w=ac.waitlist[i];
  if(w.teacherId&&teacherCapacityFull(ac,w.teacherId))return{ok:false,error:'سعة المعلم ما زالت ممتلئة — ارفع السعة أو اختر معلمًا آخر'};
  const st={id:acId('s'),name:w.name,parentName:w.parentName||'',parentPhone:w.parentPhone||'',
    subject:w.subject||'',teacherId:w.teacherId||'',totalSessions:Math.max(1,+w.totalSessions||8),
    pricePerSession:+w.pricePerSession||0,currency:w.currency||'EGP',status:'trial',
    meetLink:'',familyCode:w.familyCode||'',converted:false,created:todayKey(),fromWaitlist:true};
  ac.students.push(st);ac.waitlist.splice(i,1);return{ok:true,student:st}}

/* ---------- v10: رابط ولي أمر بلا حساب (لقطة داخل الرابط، بلا خادم) ---------- */
const B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function b64urlEncode(str){const bytes=[];const utf=unescape(encodeURIComponent(str));
  for(let i=0;i<utf.length;i++)bytes.push(utf.charCodeAt(i));let out='';
  for(let i=0;i<bytes.length;i+=3){const a=bytes[i],b=bytes[i+1],c=bytes[i+2];
    out+=B64[a>>2]+B64[((a&3)<<4)|((b||0)>>4)]+(b==null?'=':B64[((b&15)<<2)|((c||0)>>6)])+(c==null?'=':B64[c&63])}
  return out.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function b64urlDecode(str){const t=String(str||'').replace(/-/g,'+').replace(/_/g,'/');
  if(!/^[A-Za-z0-9+/]*={0,2}$/.test(t))return null;let bytes='';
  for(let i=0;i<t.length;i+=4){const a=B64.indexOf(t[i]),b=B64.indexOf(t[i+1]||'A'),
      c=t[i+2]==='='||t[i+2]==null?-1:B64.indexOf(t[i+2]),d=t[i+3]==='='||t[i+3]==null?-1:B64.indexOf(t[i+3]);
    if(a<0||b<0)return null;bytes+=String.fromCharCode((a<<2)|(b>>4));
    if(c>=0)bytes+=String.fromCharCode(((b&15)<<4)|(c>>2));
    if(d>=0)bytes+=String.fromCharCode(((c&3)<<6)|d)}
  try{return decodeURIComponent(escape(bytes))}catch(e){return null}}
function parentReportData(ac,st,brand,now){now=now||new Date();
  const mine=ac.sessions.filter(x=>x.studentId===st.id).slice()
    .sort((a,b)=>(b.date+(b.time||'')).localeCompare(a.date+(a.time||'')));
  const att=ac.attendance.filter(a=>a.studentId===st.id);
  const flags=studentFlags(ac,st),tot=studentTotal(ac,st);
  const next=mine.filter(x=>x.status==='scheduled'&&x.date>=todayKey(now))
    .sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')))[0]||null;
  const cut=(v,n)=>String(v||'').slice(0,n||120);
  return{v:10,brand:cut(brand&&brand.name||'سُلَّم',60),generated:todayKey(now),
    student:cut(st.name,80),subject:cut(st.subject,60),teacher:cut(teacherName(ac,st.teacherId),80),
    status:st.status,totalSessions:+st.totalSessions||0,used:studentUsed(ac,st.id),
    remaining:studentRemaining(ac,st),arrears:flags.arrears,lowBalance:flags.lowBalance,
    homeworkPending:flags.homeworkPending,homework:cut(flags.homework,160),
    present:att.filter(a=>a.status==='present').length,late:att.filter(a=>a.status==='late').length,
    absent:mine.filter(x=>x.status==='absent').length,
    price:tot.total,paid:studentBalance(ac,st).paid,remainingBal:studentBalance(ac,st).remaining,
    currency:st.currency||'EGP',discountPct:tot.discountPct,studentNote:cut(st.notes,240),
    next:next?{date:next.date,time:next.time||'',lesson:cut(next.lesson,120)}:null,
    sessions:mine.slice(0,8).map(x=>({date:x.date,time:x.time||'',status:x.status,
      lesson:cut(x.lesson,120),homework:cut(x.homework,140),rating:cut(x.rating,40)}))}}
function parentChecksum(body){let h=5381;const t='sullam-parent:'+JSON.stringify(body);
  for(let i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))>>>0;return h.toString(36)}
/* بصمة سلامة ضد التلف/التعديل العارض فقط — ليست توقيعًا سريًا، فمن يملك الرابط يقدر يعيد حسابها */
function encodeParentReport(data){const body=Object.assign({},data);delete body.chk;
  body.chk=parentChecksum(body);return b64urlEncode(JSON.stringify(body))}
function decodeParentReport(code){const raw=b64urlDecode(code);if(!raw)return null;
  try{const d=JSON.parse(raw);
    if(!d||d.v!==10||typeof d.student!=='string'||!d.student||d.student.length>160)return null;
    for(const k of['totalSessions','used','remaining','present','late','absent','price'])
      if(d[k]!=null&&(typeof d[k]!=='number'||!isFinite(d[k])||d[k]<0))return null;
    if(d.sessions!=null&&(!Array.isArray(d.sessions)||d.sessions.length>8
      ||d.sessions.some(x=>!x||typeof x!=='object')))return null;
    if(d.chk!=null){const chk=d.chk,body=Object.assign({},d);delete body.chk;
      if(parentChecksum(body)!==chk)return null}
    return d}catch(e){return null}}
function parentLinkFor(data,base){return String(base||'').split('#')[0]+'#parent='+encodeParentReport(data)}
const SES_AR={attended:'حضر ✓',absent:'غاب',postponed:'تأجلت',scheduled:'مجدولة'};
function parentReportCards(d){const stat=(big,label,cls)=>'<div class="block '+(cls||'concept')+' statcard"><b>'+esc(big)+'</b><br><span class="mut">'+esc(label)+'</span></div>';
  return '<div class="grid statgrid">'
   +stat('المتبقي '+d.remaining+' حصة','من '+d.totalSessions+' · استُخدم '+d.used,d.arrears?'warn':d.lowBalance?'mind':'example')
   +stat(d.next?d.next.date+' '+(d.next.time||''):'لا حصة قادمة مجدولة',d.next?('الحصة القادمة'+(d.next.lesson?' · '+d.next.lesson:'')):'تواصلوا مع الإدارة للجدولة','mind')
   +stat('حاضر '+d.present+' · متأخر '+d.late,'غياب '+d.absent+' · من سجل الحضور','concept')
   +stat(d.homeworkPending?'واجب لم يُسلَّم بعد':'لا واجب معلّق',d.homeworkPending?d.homework:'أحسنتم — تابعوا الواجب القادم','summary')
   +'</div>'
   +(d.arrears?'<p class="errlist">🔴 انتهت حصص الاشتراك — يحتاج تجديدًا لمتابعة الحصص.</p>'
     :d.lowBalance?'<p class="warnlist">🟡 اقترب انتهاء الاشتراك (متبقي '+d.remaining+') — وقت التجديد قريب.</p>':'')
   +(d.discountPct?'<p class="mut">خصم إخوة '+d.discountPct+'% مطبق · إجمالي الباقة '+fmtMoney(d.price,d.currency)+'</p>':'')
   +(d.paid!=null&&d.paid>0?'<p class="mut">المدفوع: '+fmtMoney(d.paid,d.currency)+' · المتبقي: '+fmtMoney(d.remainingBal||0,d.currency)+'</p>':'')
   +(d.studentNote?'<p class="block concept"><b>📝 ملاحظة المعلم:</b> '+esc(d.studentNote)+'</p>':'')
   +'<h3>آخر الحصص</h3>'+(d.sessions.length?d.sessions.map(x=>'<div class="task"><span><b>'+fmtDateAr(x.date)+' '+esc(x.time)+'</b> · '+esc(x.lesson||'حصة')
      +(x.homework?'<br><span class="mut">الواجب: '+esc(x.homework)+'</span>':'')
      +(x.rating?'<br><span class="mut">التقييم: '+esc(x.rating)+'</span>':'')+'</span><span class="pill">'+esc(SES_AR[x.status]||x.status)+'</span></div>').join('')
     :'<p class="mut">لا حصص مسجلة بعد.</p>')}
function parentLinkView(){const d=parentSnapshot;
  if(!d)return '<section class="card"><h2>رابط تقرير غير صالح</h2><p class="mut">الرابط ناقص أو تالف — اطلب من الإدارة رابطًا جديدًا. لا حاجة لحساب أو كلمة سر.</p></section>';
  return '<section class="card parentreport"><p class="mut">'+esc(d.brand)+' · تقرير ولي أمر · لقطة بتاريخ '+esc(d.generated)+'</p>'
   +'<h2>‍👩‍👧 '+esc(d.student)+'</h2><p class="mut">'+esc(d.subject||'')+(d.teacher&&d.teacher!=='—'?' · المعلم: '+esc(d.teacher):'')+'</p>'
   +parentReportCards(d)
   +'<p class="mut"><small>هذا الرابط يعرض لقطة وقت إنشائها بلا حساب وبلا خادم، وهو غير موقّع (فيه بصمة سلامة تكشف تلف الرابط فقط) — من يملك الرابط يراها، فلا تشاركه علنًا. لأحدث وضع اطلب رابطًا جديدًا من الإدارة.</small></p>'
   +'<div class="row no-print"><button class="btn alt" onclick="window.print()">🖨 طباعة / حفظ PDF</button></div></section>'}
function parentReportHtml(d){return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
  +'<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'">'
  +'<meta name="viewport" content="width=device-width,initial-scale=1"><title>تقرير '+esc(d.student)+' — '+esc(d.brand)+'</title>'
  +'<style>body{font-family:system-ui,Tahoma,Arial,sans-serif;background:#f4f2fb;color:#1d1838;margin:0;padding:18px;line-height:1.75}'
  +'.card{max-width:640px;margin:auto;background:#fff;border:1px solid #c9bff0;border-radius:22px;padding:20px}'
  +'.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.block{border-radius:16px;padding:14px;background:#ede9fe}'
  +'.mind{background:#dbeafe}.example{background:#dcfce7}.warn{background:#fef3c7}.summary{background:#ede9fe}'
  +'.mut{color:#4f4870}.task{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid #c9bff0}'
  +'.pill{background:#ede9fe;color:#5b21b6;padding:3px 10px;border-radius:99px;font-weight:800}'
  +'.errlist{background:#fee2e2;border-radius:12px;padding:10px}.warnlist{background:#fef3c7;border-radius:12px;padding:10px}'
  +'@media print{body{background:#fff}.card{border:0}}</style></head><body><section class="card">'
  +'<p class="mut">'+esc(d.brand)+' · تقرير ولي أمر · '+esc(d.generated)+'</p><h1>'+esc(d.student)+'</h1>'
  +'<p class="mut">'+esc(d.subject||'')+(d.teacher&&d.teacher!=='—'?' · المعلم: '+esc(d.teacher):'')+'</p>'
  +parentReportCards(d)+'<p class="mut"><small>لقطة محلية بلا حساب — لأحدث وضع اطلب تقريرًا جديدًا.</small></p>'
  +'</section></body></html>'}
let parentSnapshot=null;
try{if(typeof location!=='undefined'&&/^#parent=/.test(location.hash||'')){
  parentSnapshot=decodeParentReport(location.hash.slice(8));view='parentlink'}}catch(e){}

/* ---------- v10: كشك باب QR (أخضر/أحمر كبير) ---------- */
let kioskMode=false,kioskLastCode='',kioskLastAt=0;
function kioskVerdict(r){if(!r||!r.ok)return{color:'red',icon:'✕',title:'كارت غير معروف',sub:(r&&r.error)||'جرّب مرة أخرى أو راجع الإدارة'};
  const f=r.flags||{};
  if(f.arrears)return{color:'red',icon:'✕',title:r.student.name,sub:'انتهت حصص الاشتراك — راجع الإدارة للتجديد قبل الحصة'};
  if(r.record&&r.record.status==='late')return{color:'amber',icon:'◐',title:r.student.name+' — متأخر',sub:'سُجل الحضور '+r.record.time+(f.homeworkPending?' · واجب غير مسلّم':'')};
  return{color:'green',icon:'✓',title:r.student.name+' — حاضر',sub:(r.duplicate?'مسجل من قبل اليوم':'سُجل الحضور '+(r.record?r.record.time:''))
    +(f.lowBalance?' · تبقّى '+f.remaining+' حصة فقط':'')+(f.homeworkPending?' · واجب غير مسلّم':'')}}
function kioskHtml(r){const v=kioskVerdict(r);
  return '<div class="kioskresult '+v.color+'" role="status"><div class="kioskicon" aria-hidden="true">'+v.icon+'</div>'
   +'<div class="kiosktitle">'+esc(v.title)+'</div><p>'+esc(v.sub)+'</p></div>'}
function kioskShow(r){const el=$('kiosk_result');if(el)el.innerHTML=kioskHtml(r);
  try{if(navigator.vibrate)navigator.vibrate(kioskVerdict(r).color==='red'?[120,60,120]:60)}catch(e){}
  announce(kioskVerdict(r).title)}

/* ---------- v10: فرز قصير / اختبار مستوى مجاني ---------- */
let T=null;
const TRIAGE_GOALS=[['school','رفع درجات المدرسة'],['exam','الاستعداد لامتحان قريب'],['foundation','تأسيس من الصفر بهدوء'],['enrich','إثراء وتحدٍّ أكبر']];
function triageMiniQuestions(subject){const out=[];
  (subject?subject.lessons:[]).forEach(l=>(l.quiz||[]).forEach(q=>{
    if((q.type||'mcq')==='mcq'||q.type==='tf')out.push({lesson:l.title,q})}));
  return out.slice(0,3)}
function triageRecommend(a,content){const sub=(content.subjects||[]).find(x=>x.id===a.subjectId)||content.subjects[0];
  if(!sub)return null;const total=Math.max(1,a.total||3),ratio=(a.score||0)/total;
  const idx=ratio>=0.99?Math.min(1,sub.lessons.length-1):0;
  const lesson=sub.lessons[idx]||sub.lessons[0];
  const perWeek=a.timePerWeek==='daily'?'٢٠ دقيقة يوميًا':a.timePerWeek==='3x'?'٣ جلسات أسبوعيًا (٣٠ دقيقة)':'جلستان أسبوعيًا (٣٠ دقيقة)';
  const path=a.goal==='exam'?'مسار امتحان: درس + تحدي + مراجعة أخطاء'
    :a.goal==='foundation'||ratio<0.5?'مسار تأسيس: ابدأ من أول درس بلا استعجال'
    :a.goal==='enrich'&&ratio>=0.66?'مسار إثراء: تحديات وامتحان محاكي أسبوعيًا'
    :'مسار مدرسة: درس الأسبوع + مراجعة متباعدة';
  return{subjectId:sub.id,subjectName:sub.name,lessonId:lesson?lesson.id:'',lessonTitle:lesson?lesson.title:'',
    score:a.score||0,total,path,perWeek,
    trial:'حصة تجريبية واحدة مع معلم '+sub.name+' لتأكيد نقطة البداية — الفرز وحده لا يشخّص مستوى نهائيًا.'}}
function startTriage(){T={step:0,goal:'',subjectId:'',level:'',timePerWeek:'',mini:[],answers:[],result:null};view='triage';render();window.scrollTo(0,0)}
function triagePick(field,val){if(!T)return;T[field]=val;
  if(field==='subjectId'){const sub=findSub(val);T.mini=triageMiniQuestions(sub)}
  T.step++;render()}
function triageAnswer(i){if(!T)return;const item=T.mini[T.answers.length];if(!item)return;
  T.answers.push(isCorrectChoice(item.q,i));T.step++;
  if(T.answers.length>=T.mini.length){const score=T.answers.filter(Boolean).length;
    T.result=triageRecommend({subjectId:T.subjectId,goal:T.goal,timePerWeek:T.timePerWeek,score,total:T.mini.length},S.content);
    if(T.result){S.triage=Object.assign({date:todayKey(),goal:T.goal},T.result);save()}}
  render()}
function triageView(){if(!T)T={step:0,goal:'',subjectId:'',level:'',timePerWeek:'',mini:[],answers:[],result:null};
  const opt=(label,onclick)=>'<button class="opt" onclick="'+onclick+'">'+esc(label)+'</button>';
  let body='';
  if(T.result){const r=T.result;
    body='<div class="block example"><b>🎯 نقطة بدايتك المقترحة</b><p><b>'+esc(r.lessonTitle)+'</b> ('+esc(r.subjectName)+')<br>'
     +'<span class="mut">أسئلة سريعة: '+r.score+' من '+r.total+' · '+esc(r.path)+'<br>إيقاع مقترح: '+esc(r.perWeek)+'<br>'+esc(r.trial)+'</span></p></div>'
     +'<div class="row"><button class="btn" onclick="openLesson(\''+jsEsc(r.subjectId)+'\',\''+jsEsc(r.lessonId)+'\')">▶ ابدأ الدرس المقترح مجانًا</button>'
     +'<button class="btn alt" onclick="shareTriage()">📋 نسخ ملخص الفرز للمعلم</button>'
     +'<button class="btn alt" onclick="startTriage()">إعادة الفرز</button></div>'}
  else if(T.step===0)body='<h3>١) ما هدفك الأقرب؟</h3>'+TRIAGE_GOALS.map(g=>opt(g[1],"triagePick('goal','"+g[0]+"')")).join('');
  else if(T.step===1)body='<h3>٢) أي مادة نبدأ بها؟</h3>'+S.content.subjects.map(s=>opt((s.icon||'📚')+' '+s.name,"triagePick('subjectId','"+s.id+"')")).join('');
  else if(T.step===2)body='<h3>٣) كيف تصف مستواك الآن؟</h3>'
    +[['new','أبدأ من الصفر تقريبًا'],['some','أعرف الأساسيات وأتعثر أحيانًا'],['good','جيد وأريد التثبيت والتحدي']]
      .map(x=>opt(x[1],"triagePick('level','"+x[0]+"')")).join('');
  else if(T.step===3)body='<h3>٤) كم وقتًا تقدر عليه أسبوعيًا؟</h3>'
    +[['2x','جلستان قصيرتان'],['3x','٣ جلسات'],['daily','قليل كل يوم']]
      .map(x=>opt(x[1],"triagePick('timePerWeek','"+x[0]+"')")).join('');
  else{const item=T.mini[T.answers.length];
    if(!item){T.result=triageRecommend({subjectId:T.subjectId,goal:T.goal,timePerWeek:T.timePerWeek,score:0,total:1},S.content);return triageView()}
    const q=item.q,opts=(q.type==='tf')?['صح','خطأ']:q.o;
    body='<h3>٥) سؤال سريع '+(T.answers.length+1)+' من '+T.mini.length+'</h3><p class="mut">'+esc(item.lesson)+'</p><p><b>'+esc(q.q)+'</b></p>'
     +opts.map((o,i)=>opt(o,'triageAnswer('+i+')')).join('')
     +'<p class="mut"><small>لا بأس إن أخطأت — الهدف اختيار نقطة بداية، لا درجة نهائية.</small></p>'}
  const totalSteps=4+Math.max(1,T.mini.length),done=T.result?totalSteps:Math.min(T.step,totalSteps);
  return head()+'<section class="card"><div class="row"><h2>فرز مجاني قصير</h2><span class="pill blue">بلا حساب</span></div>'
   +'<div class="bar light" role="progressbar" aria-valuenow="'+Math.round(done/totalSteps*100)+'" aria-valuemin="0" aria-valuemax="100" aria-label="تقدم الفرز"><i style="width:'+Math.round(done/totalSteps*100)+'%"></i></div>'
   +body+'<p class="mut"><small>فرز إرشادي محلي من محتوى سُلَّم الحالي — ليس تشخيصًا ولا وعدًا بنتيجة.</small></p></section>'}
function shareTriage(){const r=S.triage;if(!r)return;
  const text='ملخص فرز سُلَّم المجاني\nالمادة: '+r.subjectName+' · أسئلة سريعة: '+r.score+'/'+r.total
   +'\nنقطة البداية: '+r.lessonTitle+'\n'+r.path+' · '+r.perWeek+'\n'+r.trial;
  if(navigator.share)navigator.share({title:'ملخص الفرز',text}).catch(()=>{});
  else if(navigator.clipboard)navigator.clipboard.writeText(text).then(()=>toast('نُسخ ملخص الفرز — الصقه للمعلم في واتساب.','ok'));
  else prompt('انسخ ملخص الفرز:',text)}

/* ---------- v10: مسطرة تركيز سطر للقراءة ---------- */
let focusY=null;
function focusTop(y,viewportH){const h=viewportH||800;return Math.max(40,Math.min(h-40,y==null?Math.round(h*0.42):y))}
function toggleFocusLine(){S.focusLine=!S.focusLine;save();render();
  announce(S.focusLine?'مسطرة التركيز تعمل — حرّك إصبعك أو المؤشر على النص':'أُوقفت مسطرة التركيز')}
function moveFocusLine(d){focusY=focusTop((focusY==null?focusTop(null,typeof innerHeight!=='undefined'?innerHeight:800):focusY)+d,
  typeof innerHeight!=='undefined'?innerHeight:800);
  const el=$('focusline');if(el)el.style.top=focusY+'px'}
function focusLineHtml(){if(!S.focusLine)return'';
  const top=focusTop(focusY,typeof innerHeight!=='undefined'?innerHeight:800);
  return '<div id="focusline" class="focusline size'+(S.focusSize||1)+'" style="top:'+top+'px" aria-hidden="true"></div>'
   +'<div class="row no-print focusctl"><span class="pill blue">📏 مسطرة التركيز: حرّك إصبعك على النص</span>'
   +'<span><button class="btn alt small" aria-label="تحريك المسطرة لأعلى" onclick="moveFocusLine(-44)">↑</button> '
   +'<button class="btn alt small" aria-label="تحريك المسطرة لأسفل" onclick="moveFocusLine(44)">↓</button></span></div>'}

function acSettings(ac){return `<section class="card"><h3>إعدادات إدارة الحصص</h3>
  <p class="mut">${ac.pin?'الرقم السري مفعّل على لوحة إدارة الحصص.':'لا رقم سري بعد — أي شخص يفتح التطبيق يرى بيانات الحصص.'}</p>
  <label>${ac.pin?'رقم سري جديد':'تعيين رقم سري للإدارة'}<input id="newpin" type="password" inputmode="numeric" autocomplete="new-password"></label>
  <div class="row"><button class="btn" onclick="setAcademyPin()">حفظ الرقم السري</button>
  ${ac.pin?'<button class="btn alt" onclick="ensureAcademy().pin=\'\';acMsg=\'أُلغي الرقم السري\';save();render()">إلغاء الرقم السري</button><button class="btn alt" onclick="acUnlocked=false;render()">🔒 قفل الآن</button>':''}</div>
  ${trialCenterCard(ac)}
  <h3>نسخة احتياطية لبيانات الحصص</h3>
  <div class="row"><button class="btn alt" onclick="download('sullam-sessions.json',JSON.stringify(academyForExport(),null,2))">⬇ تصدير بيانات الحصص</button>
  <label class="btn alt" style="cursor:pointer">⬆ استيراد<input type="file" accept=".json,application/json" style="display:none" onchange="importAcademy(this)"></label></div>
  <h3>تصدير جداول (CSV)</h3>
  <div class="row"><button class="btn alt small" onclick="exportAcademyCsv('students')">⬇ CSV الطلاب</button>
  <button class="btn alt small" onclick="exportAcademyCsv('attendance')">⬇ CSV الحضور</button>
  <button class="btn alt small" onclick="exportAcademyCsv('payments')">⬇ CSV المدفوعات</button></div>
  <p class="mut"><small>التصدير يشمل الطلاب والمعلمين والحصص والحضور والإجازات وقائمة الانتظار والمدفوعات وعلامات فجوات الفصل والأسعار والقوالب (الرقم السري لا يُصدَّر أبدًا — يبقى على هذا الجهاز، وعلى جهاز جديد تعيّنه من جديد). احفظ الملف في مكان آمن لأنه فيه بيانات طلاب. إصدار سُلَّم v12.</small></p></section>`}
function importAcademy(input){const f=input.files&&input.files[0];if(!f)return;
  const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(String(r.result||''));
    const v=validateAcademyImport(d);if(!v.ok)throw new Error(v.error);
    const devicePin=(S.academy&&S.academy.pin)||'';
    S.academy=d;ensureAcademy();S.academy.pin=devicePin; /* لا نستورد سرًا من ملف أبدًا */
    acMsg='استُوردت بيانات الحصص: '+d.students.length+' طالب · '+d.teachers.length+' معلم · '+d.sessions.length+' حصة (الرقم السري بقى كما هو على هذا الجهاز)';
    save()}catch(e){acMsg='تعذّر الاستيراد: '+e.message}render()};r.readAsText(f)}

/* ---------- العرض والتهيئة ولوحة المفاتيح ---------- */
function applyPrefs(){document.body.className=[S.dark?'dark':'',S.hc?'hc':'',S.rm?'rm':'',S.spaced?'spaced':'',S.brand.theme?'theme-'+S.brand.theme:''].join(' ').trim();
  document.title=S.brand.name+' | '+S.brand.tagline;
  document.documentElement.style.setProperty('--fs',(S.fs||16)+'px')}
/* ---------- ميزات تنافسية مجانية: دفعات جزئية + ملاحظات طالب + بنك أسئلة + تصدير CSV ---------- */
const PAY_METHODS=[{id:'cash',label:'نقدي'},{id:'instapay',label:'إنستاباي'},{id:'wallet',label:'محفظة إلكترونية'},{id:'transfer',label:'تحويل بنكي'}];
function recordPayment(ac,opts){opts=opts||{};
  const st=(ac.students||[]).find(x=>x.id===opts.studentId);
  if(!st)return{ok:false,error:'اختر طالبًا صحيحًا'};
  const amount=Math.round((+opts.amount||0)*100)/100;
  if(!isFinite(amount)||amount<=0)return{ok:false,error:'أدخل مبلغًا أكبر من صفر'};
  ac.payments=ac.payments||[];
  const rec={id:acId('p'),studentId:st.id,amount,method:PAY_METHODS.some(m=>m.id===opts.method)?opts.method:'cash',
    date:opts.date||todayKey(),note:String(opts.note||'').trim().slice(0,200)};
  ac.payments.push(rec);return{ok:true,payment:rec}}
function studentBalance(ac,st){
  const totals=studentTotal(ac,st),total=totals.total;
  const list=(ac.payments||[]).filter(p=>p.studentId===st.id);
  const paid=Math.round(list.reduce((s,p)=>s+(+p.amount||0),0)*100)/100;
  const remaining=Math.max(0,Math.round((total-paid)*100)/100);
  return{total,paid,remaining,totals,payments:list}}
function submitPayment(){const ac=ensureAcademy(),v=id=>($(id)||{}).value||'';
  const r=recordPayment(ac,{studentId:v('pay_student'),amount:v('pay_amt'),method:v('pay_method'),note:v('pay_note')});
  acMsg=r.ok?('سُجلت دفعة '+fmtMoney(r.payment.amount,'')+' بنجاح — الإيصال جاهز أسفل نموذج الدفعة'):r.error;
  if(r.ok){lastReceiptId=r.payment.id;save()}render()}
function updateStudentNote(ac,studentId,note){
  const st=(ac.students||[]).find(x=>x.id===studentId);if(!st)return false;
  st.notes=String(note||'').trim().slice(0,1000);return true}
function editStudentNoteUi(id){const ac=ensureAcademy(),st=ac.students.find(x=>x.id===id);if(!st)return;
  const val=prompt('ملاحظات تقدم عامة للطالب '+st.name+' (تظهر في تقرير ولي الأمر):',st.notes||'');
  if(val===null)return;updateStudentNote(ac,id,val);acMsg='حُفظت ملاحظة '+st.name;save();render()}

let bankSub='all',bankOnlyMistakes=false;
function questionBankPool(st,opts){st=st||S;opts=opts||{};
  const out=[];
  ((st.content&&st.content.subjects)||[]).forEach(su=>{
    if(opts.subjectId&&opts.subjectId!=='all'&&su.id!==opts.subjectId)return;
    (su.lessons||[]).forEach(l=>(l.quiz||[]).forEach((q,qi)=>{
      const k=l.id+':'+qi,qs=(st.qstats||{})[k];
      if(opts.onlyMistakes&&!(qs&&qs.wrong>0&&!qs.closed))return;
      out.push({sid:su.id,lid:l.id,qi,sub:su.name,lesson:l.title,q,wrong:(qs&&!qs.closed)?qs.wrong:0})}))});
  return out}
function startBankPractice(){const items=questionBankPool(S,{subjectId:bankSub,onlyMistakes:bankOnlyMistakes}).slice(0,15)
  .map(it=>({sid:it.sid,lid:it.lid,qi:it.qi,sub:it.sub,lesson:it.lesson,q:it.q,sources:[it.wrong?'دفتر أخطاء':'بنك الأسئلة']}));
  if(!items.length){toast('لا أسئلة مطابقة للفلتر الآن.');return}
  M={items,pos:0,correct:0,sel:null,fill:'',order:[],feedback:null,done:false,results:[]};
  view='mixed';render();window.scrollTo(0,0)}
function questionBankView(){const pool=questionBankPool(S,{subjectId:bankSub,onlyMistakes:bankOnlyMistakes});
  return head()+`<div class="row no-print"><button class="btn alt small" onclick="go('review')">← المراجعة</button></div>
  <section class="card"><h2>🗂 بنك الأسئلة والتدريب المخصّص</h2>
  <p class="mut">تصفّح كل أسئلة المواد أو ركّز على أسئلة أخطائك، ثم ابدأ جلسة تدريب فورية.</p>
  <div class="grid"><label>المادة<select onchange="bankSub=this.value;render()">
    <option value="all" ${bankSub==='all'?'selected':''}>كل المواد</option>
    ${S.content.subjects.map(s=>`<option value="${esc(s.id)}" ${bankSub===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>
  <label style="display:flex;align-items:center;gap:8px"><input type="checkbox" ${bankOnlyMistakes?'checked':''} onchange="bankOnlyMistakes=this.checked;render()"> أسئلة الأخطاء فقط</label></div>
  <div class="row"><span class="pill blue">${pool.length} سؤال</span>
  <button class="btn" ${pool.length?'':'disabled'} onclick="startBankPractice()">▶ ابدأ تدريب مخصّص (${Math.min(15,pool.length)})</button></div></section>
  <section class="card">${pool.length?pool.slice(0,30).map((it,i)=>`<div class="task"><span><b>${i+1}. ${esc(it.q.q)}</b><br><span class="mut">${esc(it.sub)} · ${esc(it.lesson)}${it.wrong?' · أخطأت '+it.wrong+' مرة':''}</span></span></div>`).join('')
    :'<p class="mut">لا أسئلة مطابقة لهذا الاختيار.</p>'}</section>`}

function csvCell(v){let s=String(v==null?'':v).replace(/\r?\n/g,' ');
  if(/^[=+\-@\t\r]/.test(s.trimStart()))s="'"+s;
  return '"'+s.replace(/"/g,'""')+'"'}
function toCsv(rows,headers){
  const head=headers.map(h=>csvCell(h.label)).join(',');
  const body=(rows||[]).map(r=>headers.map(h=>csvCell(typeof h.get==='function'?h.get(r):r[h.key])).join(','));
  return '\uFEFF'+[head,...body].join('\r\n')}
function exportAcademyCsv(kind){const ac=ensureAcademy(),d=todayKey();
  if(kind==='students')download('sullam-students-'+d+'.csv',toCsv(ac.students.filter(x=>!x.demo),[
    {label:'الاسم',key:'name'},{label:'المادة',key:'subject'},{label:'ولي الأمر',key:'parentName'},
    {label:'المتبقي حصص',get:s=>studentRemaining(ac,s)},{label:'الإجمالي المالي',get:s=>studentBalance(ac,s).total},
    {label:'المدفوع',get:s=>studentBalance(ac,s).paid},{label:'المتبقي المالي',get:s=>studentBalance(ac,s).remaining},
    {label:'العملة',key:'currency'},{label:'ملاحظات',key:'notes'}]),'text/csv;charset=utf-8');
  else if(kind==='attendance')download('sullam-attendance-'+d+'.csv',toCsv(ac.attendance,[
    {label:'التاريخ',key:'date'},{label:'الوقت',key:'time'},{label:'الطالب',get:a=>studentName(ac,a.studentId)},
    {label:'الحالة',key:'status'},{label:'الطريقة',key:'source'}]),'text/csv;charset=utf-8');
  else if(kind==='payments')download('sullam-payments-'+d+'.csv',toCsv((ac.payments||[]).filter(x=>!x.demo),[
    {label:'التاريخ',key:'date'},{label:'الطالب',get:p=>studentName(ac,p.studentId)},
    {label:'المبلغ',key:'amount'},{label:'الوسيلة',key:'method'},{label:'ملاحظة',key:'note'}]),'text/csv;charset=utf-8')}

/* ---------- v11: إنذار مبكر بإجراء واحد + متأخرات الأقدم أولًا وإيصال ----------
   تعليم عام لكل الطلاب فقط — لا ميزات تحفيظ/حلقات (تطبيق مستقل). كل شيء محلي مجاني. */
let lastReceiptId='';
function daysBetween(a,b){const x=Date.parse(String(a||'').slice(0,10)),y=Date.parse(String(b||'').slice(0,10));
  return isNaN(x)||isNaN(y)?0:Math.round((y-x)/864e5)}
function earlyWarnings(ac,today){today=today||todayKey();const out=[];
  (ac.students||[]).filter(s=>s.status==='active'||s.status==='trial').forEach(s=>{
    const rem=studentRemaining(ac,s),bal=studentBalance(ac,s);
    if(s.status==='active'&&rem<=0)out.push({type:'exhausted',student:s,remaining:rem,amount:bal.remaining,
      text:s.name+': انتهت حصص الاشتراك'+(bal.remaining>0?' ومتبقٍ '+fmtMoney(bal.remaining,s.currency):'')+' — تجديد الآن قبل ما تقف الحصص'});
    else if(s.status==='active'&&rem<=2)out.push({type:'low',student:s,remaining:rem,amount:bal.remaining,
      text:s.name+': تبقّى '+rem+' حصة فقط — ذكّر ولي الأمر بالتجديد بدري'});
    if(s.status==='trial'&&daysBetween(s.created,today)>=7)out.push({type:'staleTrial',student:s,remaining:rem,amount:bal.remaining,
      text:s.name+': في التجريبي من '+daysBetween(s.created,today)+' يوم ولم يحسم — متابعة واحدة تحسمه'});
    const past=ac.sessions.filter(x=>x.studentId===s.id&&(x.status==='attended'||x.status==='absent'))
      .sort((a,b)=>(b.date+(b.time||'')).localeCompare(a.date+(a.time||'')));
    if(past.length>=2&&past[0].status==='absent'&&past[1].status==='absent')
      out.push({type:'absent2',student:s,remaining:rem,amount:bal.remaining,
        text:s.name+': غاب آخر حصتين على التوالي — اطمئن على ولي الأمر قبل ما ينسحب'});
  });
  const rank={exhausted:0,absent2:1,low:2,staleTrial:3};
  return out.sort((a,b)=>rank[a.type]-rank[b.type])}
function earlyWarningMessage(ac,w){const s=w.student;
  if(w.type==='low')return fillTemplate(ac.templates.lowSessions,{student:s.name,remaining:w.remaining,sessions:s.totalSessions,brand:S.brand.name});
  if(w.type==='staleTrial')return fillTemplate(ac.templates.terms,{student:s.name,teacher:teacherName(ac,s.teacherId),brand:S.brand.name,
    sessions:s.totalSessions,price:s.pricePerSession,currency:s.currency,total:(+s.totalSessions||0)*(+s.pricePerSession||0)});
  if(w.type==='absent2')return 'أهلًا ولي أمر '+s.name+'، لاحظنا غيابه آخر حصتين وحبينا نطمئن عليه. لو الموعد مش مناسب نقدر نرتّب موعدًا بديلًا — ردّوا علينا بما يناسبكم. ('+S.brand.name+')';
  return fillTemplate(ac.templates.renewal,{student:s.name,remaining:0,sessions:s.totalSessions,brand:S.brand.name})
    +(w.amount>0?'\nالمتبقي من الاشتراك السابق: '+fmtMoney(w.amount,s.currency):'')}
function earlyWarningAction(studentId,type){const ac=ensureAcademy();
  const w=earlyWarnings(ac).find(x=>x.student.id===studentId&&x.type===type);
  if(!w)return;const s=w.student,text=earlyWarningMessage(ac,w);
  if(s.demo||isDemoPhone(s.parentPhone)){toast('بيانات تجريبية — لا إرسال لأرقام تجريبية. الرسالة جاهزة في تبويب الرسائل للمعاينة.','warn');
    acTab='messages';msgStudent=s.id;msgKind=type==='low'?'lowSessions':type==='staleTrial'?'terms':'renewal';render();return}
  const url=waLink(s.parentPhone,text);
  if(url==='#'){acTab='messages';msgStudent=s.id;render();toast('لا رقم واتساب صحيح لولي الأمر — الرسالة جاهزة للنسخ','warn');return}
  window.open(url,'_blank','noopener');toast('فُتح واتساب برسالة جاهزة — راجعها واضغط إرسال بنفسك')}
function earlyWarningCard(ac){const list=earlyWarnings(ac);
  return '<h3>⚠ إنذار مبكر — إجراء واحد لكل تنبيه</h3>'+(list.length?list.slice(0,12).map(w=>
    '<div class="task"><span>'+esc(w.text)+(w.student.demo?' <span class="pill gold">تجريبي</span>':'')+'</span>'
    +'<button class="btn small" onclick="earlyWarningAction(\''+jsEsc(w.student.id)+'\',\''+w.type+'\')">💬 رسالة واتساب جاهزة</button></div>').join('')
    +(list.length>12?'<p class="mut">و'+(list.length-12)+' تنبيه آخر — عالج الأهم أولًا.</p>':'')
    :'<p class="mut">لا إنذارات الآن: لا حصص على وشك الانتهاء، ولا تجريبي معلّق، ولا غياب متكرر.</p>')}
/* المتأخرات: الأقدم أولًا — الأقدم = تاريخ تسجيل الطالب (بداية الالتزام)، ثم الأكبر مبلغًا */
function arrearsList(ac,today){today=today||todayKey();
  return (ac.students||[]).filter(s=>s.status!=='stopped')
    .map(s=>{const bal=studentBalance(ac,s);
      return{student:s,amount:bal.remaining,paid:bal.paid,total:bal.total,
        since:s.created||'',days:Math.max(0,daysBetween(s.created,today)),remaining:studentRemaining(ac,s)}})
    .filter(x=>x.amount>0)
    .sort((a,b)=>(a.since||'9999').localeCompare(b.since||'9999')||b.amount-a.amount)}
function arrearsCard(ac){const list=arrearsList(ac);
  if(!list.length)return '<h3>💰 المتأخرات</h3><p class="mut">لا متأخرات مالية الآن — كل الاشتراكات مسددة.</p>';
  const total=list.reduce((a,x)=>a+x.amount,0);
  return '<h3>💰 المتأخرات — الأقدم أولًا ('+list.length+' طالب · إجمالي '+fmtMoney(Math.round(total*100)/100,'')+')</h3>'
    +list.slice(0,15).map((x,i)=>'<div class="task"><span><b>'+(i+1)+'. '+esc(x.student.name)+'</b>'
      +(x.student.demo?' <span class="pill gold">تجريبي</span>':'')
      +'<br><span class="mut">متبقٍ <b>'+fmtMoney(x.amount,x.student.currency)+'</b> من '+fmtMoney(x.total,x.student.currency)
      +' · مدفوع '+fmtMoney(x.paid,x.student.currency)+' · منذ '+fmtDateAr(x.since)+' ('+x.days+' يوم) · حصص متبقية '+x.remaining+'</span></span>'
      +'<button class="btn alt small" onclick="acTab=\'students\';render();setTimeout(()=>{const el=document.getElementById(\'pay_student\');if(el){el.value=\''+jsEsc(x.student.id)+'\';el.focus()}},50)">سجّل دفعة</button></div>').join('')
    +(list.length>15?'<p class="mut">و'+(list.length-15)+' طالب آخر بمتأخرات أحدث.</p>':'')}
/* إيصال دفعة: بيانات + نص + HTML قابل للطباعة (CSP مثل تقرير ولي الأمر) */
const PAY_LABEL=id=>(PAY_METHODS.find(m=>m.id===id)||{}).label||id;
function receiptData(ac,payment,brand){const s=(ac.students||[]).find(x=>x.id===payment.studentId);
  if(!s)return null;const bal=studentBalance(ac,s);
  return{brand:(brand&&brand.name)||'سُلَّم',student:s.name,subject:s.subject||'',teacher:teacherName(ac,s.teacherId),
    amount:+payment.amount||0,currency:s.currency||'EGP',method:PAY_LABEL(payment.method),
    date:payment.date||todayKey(),note:payment.note||'',paid:bal.paid,remaining:bal.remaining,total:bal.total,
    sessionsLeft:studentRemaining(ac,s),receiptNo:'SLM-'+String(payment.id||'').slice(-8).toUpperCase()}}
function receiptText(d){return 'إيصال استلام — '+d.brand+'\nرقم الإيصال: '+d.receiptNo+' · التاريخ: '+d.date
  +'\nاستلمنا من ولي أمر الطالب: '+d.student+(d.subject?' ('+d.subject+')':'')
  +'\nالمبلغ: '+fmtMoney(d.amount,d.currency)+' · الوسيلة: '+d.method
  +(d.note?'\nملاحظة: '+d.note:'')
  +'\nإجمالي الاشتراك: '+fmtMoney(d.total,d.currency)+' · المدفوع حتى الآن: '+fmtMoney(d.paid,d.currency)
  +' · المتبقي: '+fmtMoney(d.remaining,d.currency)+'\nالحصص المتبقية: '+d.sessionsLeft+'\nشكرًا لثقتكم 🌿'}
function receiptHtml(d){return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
  +'<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'">'
  +'<meta name="viewport" content="width=device-width,initial-scale=1"><title>إيصال '+esc(d.receiptNo)+' — '+esc(d.brand)+'</title>'
  +'<style>body{font-family:system-ui,Tahoma,Arial,sans-serif;background:#f4f2fb;color:#1d1838;margin:0;padding:18px;line-height:1.8}'
  +'.card{max-width:560px;margin:auto;background:#fff;border:2px solid #5b21b6;border-radius:22px;padding:22px}'
  +'.big{font-size:34px;font-weight:900;color:#5b21b6}.mut{color:#4f4870}.row{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid #c9bff0;padding:8px 0}'
  +'@media print{body{background:#fff}.card{border-color:#000}}</style></head><body><section class="card">'
  +'<p class="mut">'+esc(d.brand)+' · إيصال استلام دفعة اشتراك</p><div class="big">'+fmtMoney(d.amount,d.currency)+'</div>'
  +'<div class="row"><span>الطالب</span><b>'+esc(d.student)+(d.subject?' — '+esc(d.subject):'')+'</b></div>'
  +'<div class="row"><span>المعلم</span><b>'+esc(d.teacher)+'</b></div>'
  +'<div class="row"><span>التاريخ</span><b>'+fmtDateAr(d.date)+'</b></div>'
  +'<div class="row"><span>وسيلة الدفع</span><b>'+esc(d.method)+'</b></div>'
  +(d.note?'<div class="row"><span>ملاحظة</span><b>'+esc(d.note)+'</b></div>':'')
  +'<div class="row"><span>إجمالي الاشتراك</span><b>'+fmtMoney(d.total,d.currency)+'</b></div>'
  +'<div class="row"><span>المدفوع حتى الآن</span><b>'+fmtMoney(d.paid,d.currency)+'</b></div>'
  +'<div class="row"><span>المتبقي</span><b>'+fmtMoney(d.remaining,d.currency)+'</b></div>'
  +'<div class="row"><span>الحصص المتبقية</span><b>'+d.sessionsLeft+'</b></div>'
  +'<p class="mut"><small>رقم الإيصال '+esc(d.receiptNo)+' · إيصال محلي من '+esc(d.brand)+' — شكرًا لثقتكم 🌿</small></p>'
  +'</section></body></html>'}
function currentReceipt(ac){const p=(ac.payments||[]).find(x=>x.id===lastReceiptId)
  ||(ac.payments||[])[(ac.payments||[]).length-1];
  return p?{payment:p,data:receiptData(ac,p,S.brand)}:null}
function receiptCard(ac){const r=currentReceipt(ac);if(!r||!r.data)return '';
  const d=r.data,s=ac.students.find(x=>x.id===r.payment.studentId);
  const wa=s&&!s.demo?waLink(s.parentPhone,receiptText(d)):'#';
  return '<div class="block example"><b>🧾 إيصال '+esc(d.receiptNo)+'</b> — '+esc(d.student)
    +' · '+fmtMoney(d.amount,d.currency)+' ('+esc(d.method)+') · المتبقي '+fmtMoney(d.remaining,d.currency)
    +' · حصص متبقية '+d.sessionsLeft
    +'<div class="row no-print" style="margin-top:8px">'
    +'<button class="btn small" onclick="downloadReceipt()">⬇ إيصال HTML للطباعة</button>'
    +'<button class="btn alt small" onclick="copyReceipt()">📋 نسخ نص الإيصال</button>'
    +(wa!=='#'?'<a class="btn blue small" style="text-decoration:none" target="_blank" rel="noopener noreferrer" href="'+wa+'">💬 واتساب لولي الأمر</a>'
      :'<span class="mut"><small>لا واتساب: رقم تجريبي أو غير صحيح</small></span>')
    +'</div></div>'}
function downloadReceipt(){const r=currentReceipt(ensureAcademy());if(!r)return;
  download('receipt-'+r.data.receiptNo+'.html',receiptHtml(r.data),'text/html;charset=utf-8')}
function copyReceipt(){const r=currentReceipt(ensureAcademy());if(!r)return;
  if(navigator.clipboard)navigator.clipboard.writeText(receiptText(r.data)).then(()=>toast('نُسخ نص الإيصال'));
  else prompt('انسخ نص الإيصال:',receiptText(r.data))}

/* ---------- v11: استيراد طلاب CSV/Excel آمن بلا تكرار ---------- */
let pendingStudentImport=null;
function parseCsvText(text){let t=String(text||'').replace(/^\uFEFF/,'');
  if(t.length>2e6)throw new Error('الملف كبير جدًا (الحد 2MB) — قسّمه أو احذف الأعمدة الزائدة');
  const firstLine=t.split(/\r?\n/)[0]||'';
  const delim=[';',',','\t'].sort((a,b)=>firstLine.split(b).length-firstLine.split(a).length)[0];
  const rows=[];let row=[],cell='',inQ=false;
  for(let i=0;i<t.length;i++){const c=t[i];
    if(inQ){if(c==='"'){if(t[i+1]==='"'){cell+='"';i++}else inQ=false}else cell+=c}
    else if(c==='"'&&cell==='')inQ=true;
    else if(c===delim){row.push(cell);cell=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;row.push(cell);cell='';
      if(row.some(x=>String(x).trim()!==''))rows.push(row);row=[]}
    else cell+=c;
    if(cell.length>2000)throw new Error('خلية طويلة جدًا في الملف — راجع الملف قبل الاستيراد')}
  row.push(cell);if(row.some(x=>String(x).trim()!==''))rows.push(row);
  if(rows.length>1001)throw new Error('صفوف كثيرة جدًا (الحد 1000 طالب في المرة)');
  return rows}
const IMPORT_HEADERS={name:['الاسم','اسم الطالب','الطالب','name','student','student name'],
  parentName:['ولي الأمر','اسم ولي الأمر','parent','parent name'],
  parentPhone:['الهاتف','رقم الهاتف','رقم ولي الأمر','واتساب','رقم الواتساب','phone','whatsapp','mobile'],
  subject:['المادة','subject'],teacher:['المعلم','المدرس','teacher'],
  totalSessions:['الحصص','عدد الحصص','حصص الباقة','sessions','total sessions'],
  pricePerSession:['سعر الحصة','السعر','price','price per session'],
  currency:['العملة','currency'],status:['الحالة','status'],
  notes:['ملاحظات','ملاحظة','notes','note'],familyCode:['كود العائلة','family','family code']};
function _hdrKey(h){const n=normAr(String(h||'').replace(/[\u064B-\u0652]/g,''));
  for(const k of Object.keys(IMPORT_HEADERS))if(IMPORT_HEADERS[k].some(x=>normAr(x)===n))return k;
  return null}
function _cleanCell(v){let s=String(v==null?'':v).trim().slice(0,300);
  if(/^[=+\-@]/.test(s))s=s.replace(/^[=+\-@\s]+/,''); /* لا صيغ Excel داخل البيانات */
  return s}
function studentImportKey(name,phone,subject){const ph=String(phone||'').replace(/[^\d]/g,'');
  return normAr(name)+'|'+(ph.length>=7?ph:normAr(subject||''))}
function mapStudentImport(rows,ac){const out={students:[],duplicates:[],errors:[]};
  if(!rows||!rows.length){out.errors.push('الملف فارغ');return out}
  const head=rows[0].map(_hdrKey);
  if(!head.includes('name')){out.errors.push('لم نجد عمود «الاسم» في أول صف — نزّل القالب ورتّب الأعمدة مثله');return out}
  const seen=new Set((ac.students||[]).map(s=>studentImportKey(s.name,s.parentPhone,s.subject)));
  rows.slice(1).forEach((r,i)=>{const line=i+2,rec={};
    head.forEach((k,j)=>{if(k&&rec[k]==null)rec[k]=_cleanCell(r[j])});
    const name=(rec.name||'').trim();
    if(!name){out.errors.push('صف '+line+': بلا اسم — تُرك');return}
    if(/مثال|example/i.test(name)){out.errors.push('صف '+line+': صف مثال — تُرك');return}
    const phone=String(rec.parentPhone||'').replace(/[^\d+]/g,'');
    if(phone&&phone.replace(/[^\d]/g,'').length<7){out.errors.push('صف '+line+' ('+name+'): رقم هاتف قصير — تُرك الصف');return}
    const key=studentImportKey(name,phone,rec.subject);
    if(seen.has(key)){out.duplicates.push(name);return}
    seen.add(key);
    const teacher=rec.teacher?(ac.teachers||[]).find(t=>normAr(t.name)===normAr(rec.teacher)):null;
    const cur=String(rec.currency||'EGP').toUpperCase();
    const stMap={'تجريبي':'trial','مستمر':'active','active':'active','trial':'trial','متوقف لفترة':'paused','paused':'paused','متوقف':'stopped','stopped':'stopped'};
    out.students.push({name,parentName:rec.parentName||'',parentPhone:phone,subject:rec.subject||'',
      teacherId:teacher?teacher.id:'',totalSessions:Math.max(1,Math.min(500,parseInt(rec.totalSessions,10)||8)),
      pricePerSession:Math.max(0,Math.min(1e6,parseFloat(String(rec.pricePerSession||'').replace(/[^\d.]/g,''))||0)),
      currency:CUR_NAMES[cur]?cur:'EGP',status:stMap[normAr(rec.status||'')]||'trial',
      notes:rec.notes||'',familyCode:rec.familyCode||'',meetLink:''})});
  return out}
function applyStudentImport(ac,mapped){let added=0;
  (mapped.students||[]).forEach(r=>{ac.students.push(Object.assign({id:acId('s'),converted:r.status==='active',created:todayKey()},r));added++});
  return added}
/* Excel .xlsx بلا مكتبة: فك ZIP محليًا + قراءة XML الورقة الأولى فقط.
   .xls القديم غير مدعوم — الرسالة تقول احفظه CSV أو xlsx. */
async function _inflateRaw(bytes){if(typeof DecompressionStream==='undefined')
    throw new Error('متصفحك لا يفك ملفات Excel — احفظ الملف CSV من Excel واستورده');
  const ds=new DecompressionStream('deflate-raw');
  const buf=await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer();
  return new Uint8Array(buf)}
async function unzipEntries(buf){const v=new DataView(buf),u8=new Uint8Array(buf),out={};
  let i=0;while(i+30<=u8.length&&v.getUint32(i,true)===0x04034b50){
    const method=v.getUint16(i+8,true),csize=v.getUint32(i+18,true);
    const nlen=v.getUint16(i+26,true),elen=v.getUint16(i+28,true);
    const name=new TextDecoder().decode(u8.slice(i+30,i+30+nlen));
    const start=i+30+nlen+elen,data=u8.slice(start,start+csize);
    if(csize>8e6)throw new Error('ملف Excel كبير جدًا من الداخل — قسّم الطلاب على ملفات أصغر');
    if(name==='xl/sharedStrings.xml'||/^xl\/worksheets\/sheet\d+\.xml$/.test(name))
      out[name]=method===0?data:method===8?await _inflateRaw(data):null;
    i=start+csize}
  return out}
function _xmlText(s){return String(s||'').replace(/&lt;/g,'<').replace(/&gt;/g,'>')
  .replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCharCode(+n)).replace(/&amp;/g,'&')}
function xlsxRowsFromEntries(entries){const dec=b=>b?new TextDecoder().decode(b):'';
  const shared=[];const ss=dec(entries['xl/sharedStrings.xml']);
  if(ss)ss.split(/<si[ >]/).slice(1).forEach(si=>{const parts=[...si.matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map(m=>_xmlText(m[1]));
    shared.push(parts.join(''))});
  const sheetName=Object.keys(entries).filter(k=>/^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()[0];
  if(!sheetName||!entries[sheetName])throw new Error('لم نجد ورقة بيانات داخل ملف Excel — تأكد أنه ملف xlsx سليم');
  const xml=dec(entries[sheetName]),rows=[];
  xml.split(/<row[ >]/).slice(1).forEach(rw=>{const cells={};let max=-1;
    for(const m of rw.matchAll(/<c r="([A-Z]+)\d+"([^>]*)>([\s\S]*?)<\/c>/g)){
      let col=0;for(const ch of m[1])col=col*26+(ch.charCodeAt(0)-64);col--;
      const attrs=m[2],inner=m[3];let val='';
      const vm=inner.match(/<v>([^<]*)<\/v>/),tm=inner.match(/<t[^>]*>([^<]*)<\/t>/);
      if(/t="s"/.test(attrs)&&vm)val=shared[parseInt(vm[1],10)]||'';
      else if(tm)val=_xmlText(tm[1]);else if(vm)val=vm[1];
      cells[col]=val;if(col>max)max=col}
    const row=[];for(let j=0;j<=max;j++)row.push(cells[j]||'');
    if(row.some(x=>String(x).trim()!==''))rows.push(row)});
  if(rows.length>1001)throw new Error('صفوف كثيرة جدًا (الحد 1000 طالب في المرة)');
  return rows}
function studentImportCard(ac){let preview='';
  if(pendingStudentImport){const m=pendingStudentImport;
    preview='<div class="block mind"><b>معاينة قبل الحفظ — لم يُحفظ شيء بعد</b><br>'
      +'جديد سيُضاف: <b>'+m.students.length+'</b> · مكرر سيُترك: <b>'+m.duplicates.length+'</b>'
      +(m.duplicates.length?' ('+esc(m.duplicates.slice(0,6).join('، '))+(m.duplicates.length>6?'…':'')+')':'')
      +' · أخطاء: <b>'+m.errors.length+'</b>'
      +(m.errors.length?'<br><span class="mut">'+m.errors.slice(0,6).map(esc).join('<br>')+'</span>':'')
      +(m.students.length?'<br><span class="mut">أول الجدد: '+esc(m.students.slice(0,6).map(x=>x.name).join('، '))+'</span>':'')
      +'<div class="row" style="margin-top:8px"><button class="btn small" '+(m.students.length?'':'disabled')
      +' onclick="confirmStudentImport()">✅ تأكيد إضافة '+m.students.length+' طالب</button>'
      +'<button class="btn alt small" onclick="pendingStudentImport=null;render()">إلغاء</button></div></div>'}
  return '<section class="card"><h3>⬆ استيراد طلاب من CSV / Excel</h3>'
    +'<p class="mut">ملف واحد بدل إدخال طالب طالب. الأعمدة: الاسم (إلزامي)، ولي الأمر، رقم ولي الأمر، المادة، المعلم (بالاسم كما هو مسجل)، عدد الحصص، سعر الحصة، العملة، الحالة، ملاحظات. المكرر (نفس الاسم والرقم) يُترك تلقائيًا، وترى معاينة قبل أي حفظ. يدعم CSV وxlsx — ملف xls القديم احفظه CSV أولًا.</p>'
    +'<div class="row"><label class="btn" style="cursor:pointer">اختر ملف CSV / Excel<input type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style="display:none" onchange="importStudentsFile(this)"></label>'
    +'<button class="btn alt" onclick="downloadStudentTemplate()">⬇ قالب CSV جاهز</button></div>'+preview+'</section>'}
function downloadStudentTemplate(){download('sullam-students-template.csv',
  toCsv([],['الاسم','ولي الأمر','رقم ولي الأمر','المادة','المعلم','عدد الحصص','سعر الحصة','العملة','الحالة','ملاحظات'].map(label=>({label,key:''}))),
  'text/csv;charset=utf-8');toast('نزّل القالب: املأ صفًا لكل طالب ثم استورده هنا')}
async function importStudentsFile(input){const f=input.files&&input.files[0];if(!f)return;
  try{if(f.size>2e6)throw new Error('الملف أكبر من 2MB — قسّمه');
    let rows;
    if(/\.xlsx$/i.test(f.name))rows=xlsxRowsFromEntries(await unzipEntries(await f.arrayBuffer()));
    else if(/\.xls$/i.test(f.name))throw new Error('صيغة xls القديمة غير مدعومة — من Excel: حفظ باسم CSV أو xlsx ثم استورد');
    else rows=parseCsvText(await f.text());
    pendingStudentImport=mapStudentImport(rows,ensureAcademy());
    acMsg='راجع معاينة الاستيراد أسفل نموذج إضافة الطالب قبل التأكيد.';
  }catch(e){pendingStudentImport=null;acMsg='تعذّر الاستيراد: '+e.message}
  render()}
function confirmStudentImport(){if(!pendingStudentImport)return;
  const n=applyStudentImport(ensureAcademy(),pendingStudentImport);
  acMsg='استُورد '+n+' طالب جديد (المكرر تُرك كما هو). راجعهم في قائمة الطلاب أسفل.';
  pendingStudentImport=null;save();render()}

/* ---------- v11: مركز تجريبي قابل للحذف بضغطة (بيانات مستحيلة فقط) ---------- */
function hasTrialCenter(ac){return (ac.students||[]).some(s=>s.demo)||(ac.teachers||[]).some(t=>t.demo)}
function seedTrialCenter(ac,today){today=today||todayKey();
  if(hasTrialCenter(ac))return{ok:false,error:'المركز التجريبي موجود بالفعل'};
  const shift=n=>{const d=new Date(today+'T12:00:00');d.setDate(d.getDate()+n);return todayKey(d)};
  const teacher={id:'demo_t1',demo:true,name:'معلم تجريبي',phone:'01000000000',subject:'رياضيات',
    payPerSession:100,currency:'EGP',maxStudents:0};
  ac.teachers.push(teacher);
  const mk=(id,name,subject,status,total,price,created)=>({id,demo:true,name,parentName:'ولي أمر تجريبي',
    parentPhone:'01000000000',subject,teacherId:teacher.id,totalSessions:total,pricePerSession:price,
    currency:'EGP',status,meetLink:'',familyCode:'',notes:'بيانات تجريبية للتجربة فقط — تُحذف بضغطة',converted:status==='active',created});
  const a=mk('demo_s1','طالب تجريبي ١','رياضيات','active',8,150,shift(-40));
  const b=mk('demo_s2','طالب تجريبي ٢','لغة عربية','trial',8,120,shift(-10));
  const c=mk('demo_s3','طالب تجريبي ٣','إنجليزي','active',4,100,shift(-25));
  ac.students.push(a,b,c);
  const ses=(id,st,date,status,lesson)=>({id,demo:true,studentId:st.id,teacherId:teacher.id,date,time:'17:00',
    status,lesson,homework:status==='attended'?'تدريب قصير':'',rating:'',activity:'',notes:'',makeup:false,trial:st.status==='trial'});
  ac.sessions.push(ses('demo_x1',a,shift(-14),'attended','جمع الكسور'),ses('demo_x2',a,shift(-7),'attended','طرح الكسور'),
    ses('demo_x3',a,shift(-3),'absent',''),ses('demo_x4',a,shift(-1),'absent',''),
    ses('demo_x5',a,shift(2),'scheduled','ضرب الكسور'),
    ses('demo_x6',b,shift(-9),'attended','حصة تجريبية: قراءة'),
    ses('demo_x7',c,shift(-6),'attended','محادثة'),ses('demo_x8',c,shift(-2),'attended','قواعد'),
    ses('demo_x9',c,shift(1),'scheduled','استماع'));
  ac.payments=ac.payments||[];
  ac.payments.push({id:'demo_p1',demo:true,studentId:a.id,amount:600,method:'cash',date:shift(-38),note:'دفعة تجريبية جزئية'});
  ac.gapMarks=ac.gapMarks||[];
  ac.gapMarks.push({id:'demo_g1',demo:true,studentId:a.id,topic:'جمع الكسور',cause:'confused',t:Date.now()},
    {id:'demo_g2',demo:true,studentId:a.id,topic:'جمع الكسور',cause:'forgot',t:Date.now()},
    {id:'demo_g3',demo:true,studentId:b.id,topic:'جمع الكسور',cause:'careless',t:Date.now()},
    {id:'demo_g4',demo:true,studentId:c.id,topic:'قواعد الإنجليزي',cause:'understand',t:Date.now()});
  return{ok:true,students:3,teachers:1,sessions:9}}
function deleteTrialCenter(ac){const demoStudents=new Set((ac.students||[]).filter(s=>s.demo).map(s=>s.id));
  const demoTeachers=new Set((ac.teachers||[]).filter(t=>t.demo).map(t=>t.id));
  const before={students:demoStudents.size,teachers:demoTeachers.size};
  ac.students=ac.students.filter(s=>!s.demo);
  ac.teachers=ac.teachers.filter(t=>!t.demo);
  ac.sessions=ac.sessions.filter(x=>!x.demo&&!demoStudents.has(x.studentId)&&!demoTeachers.has(x.teacherId));
  ac.attendance=(ac.attendance||[]).filter(x=>!demoStudents.has(x.studentId));
  ac.payments=(ac.payments||[]).filter(x=>!x.demo&&!demoStudents.has(x.studentId));
  ac.waitlist=(ac.waitlist||[]).filter(w=>!w.demo);
  ac.gapMarks=(ac.gapMarks||[]).filter(g=>!g.demo&&!demoStudents.has(g.studentId));
  return before}
function trialCenterBanner(ac){if(!hasTrialCenter(ac))return '';
  return '<section class="card" style="border:2px dashed var(--gold)"><div class="row"><span><b>🧪 مركز تجريبي شغال</b><br>'
    +'<span class="mut">طلاب ومعلم وحصص تجريبية بأرقام مستحيلة (01000000000) — جرّب الإنذار المبكر والمتأخرات والإيصال وخريطة الفجوات عليها، ولن تصل لأي شخص حقيقي.</span></span>'
    +'<button class="btn blue" onclick="removeTrialCenter()">🗑 حذف المركز التجريبي بضغطة</button></div></section>'}
function trialCenterCard(ac){return '<h3>🧪 مركز تجريبي للتجربة الآمنة</h3>'
  +(hasTrialCenter(ac)?'<p class="mut">المركز التجريبي موجود الآن (شريط أصفر أعلى الصفحة لحذفه بضغطة). بياناته لا تدخل تصدير CSV.</p>'
    :'<p class="mut">معلم و٣ طلاب وحصص ودفعة جزئية بأسماء «تجريبي» وأرقام مستحيلة، عشان تشوف الإنذار المبكر والمتأخرات والإيصال شغالين قبل إدخال طلاب حقيقيين. الحذف بضغطة واحدة ولا يمس بياناتك الحقيقية.</p>'
     +'<button class="btn" onclick="createTrialCenter()">🧪 إنشاء المركز التجريبي</button>')}
function createTrialCenter(){const r=seedTrialCenter(ensureAcademy());
  acMsg=r.ok?'أُنشئ المركز التجريبي — شوف الإنذار المبكر والمتأخرات في لوحة المتابعة، واحذفه بضغطة من الشريط الأصفر.':r.error;
  if(r.ok)save();render()}
function removeTrialCenter(){const r=deleteTrialCenter(ensureAcademy());
  acMsg='حُذف المركز التجريبي كله ('+r.students+' طالب تجريبي و'+r.teachers+' معلم تجريبي وحصصهم ودفعاتهم) — بياناتك الحقيقية كما هي.';
  save();render()}

/* ---------- v11: صفحة معلم محلية بلا حساب (لقطة داخل الرابط) ---------- */
function teacherPageData(ac,t,brand,now){now=now||new Date();const today=todayKey(now),month=today.slice(0,7);
  const mine=ac.sessions.filter(x=>x.teacherId===t.id);
  const upcoming=mine.filter(x=>x.status==='scheduled'&&x.date>=today)
    .sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||''))).slice(0,12)
    .map(x=>({date:x.date,time:x.time||'',student:studentName(ac,x.studentId),
      subject:(ac.students.find(s=>s.id===x.studentId)||{}).subject||t.subject||'',lesson:x.lesson||''}));
  return{v:11,brand:(brand&&brand.name)||'سُلَّم',teacher:t.name,subject:t.subject||'',generated:today,
    students:teacherLoad(ac,t.id),monthDone:mine.filter(x=>x.status==='attended'&&String(x.date||'').startsWith(month)).length,
    upcoming}}
function encodeTeacherPage(data){const body=Object.assign({},data);delete body.chk;
  body.chk=parentChecksum(Object.assign({kind:'teacher'},body));return b64urlEncode(JSON.stringify(body))}
function decodeTeacherPage(code){const raw=b64urlDecode(code);if(!raw)return null;
  try{const d=JSON.parse(raw);
    if(!d||d.v!==11||typeof d.teacher!=='string'||!d.teacher||d.teacher.length>160)return null;
    if(!Array.isArray(d.upcoming)||d.upcoming.length>12||d.upcoming.some(x=>!x||typeof x!=='object'))return null;
    if(d.chk!=null){const chk=d.chk,body=Object.assign({},d);delete body.chk;
      if(parentChecksum(Object.assign({kind:'teacher'},body))!==chk)return null}
    return d}catch(e){return null}}
function teacherLinkFor(data,base){return String(base||'').split('#')[0]+'#teacher='+encodeTeacherPage(data)}
function teacherPageCards(d){return '<div class="grid statgrid">'
  +'<div class="block concept statcard"><b>'+d.students+' طالب</b><br><span class="mut">حملتك الحالية</span></div>'
  +'<div class="block mind statcard"><b>'+d.monthDone+' حصة</b><br><span class="mut">منفذة هذا الشهر</span></div></div>'
  +'<h3>حصصك القادمة</h3>'+(d.upcoming.length?d.upcoming.map(x=>'<div class="task"><span><b>'
    +fmtDateAr(x.date)+' '+esc(x.time)+'</b> · '+esc(x.student)
    +(x.subject?'<br><span class="mut">'+esc(x.subject)+(x.lesson?' · '+esc(x.lesson):'')+'</span>':'')
    +'</span></div>').join(''):'<p class="mut">لا حصص مجدولة قادمة في هذه اللقطة — تواصل مع الإدارة للجدولة.</p>')}
function teacherLinkView(){const d=teacherSnapshot;
  if(!d)return '<section class="card"><h2>رابط صفحة معلم غير صالح</h2><p class="mut">الرابط ناقص أو تالف — اطلب من الإدارة رابطًا جديدًا. لا حاجة لحساب أو كلمة سر.</p></section>';
  return '<section class="card parentreport"><p class="mut">'+esc(d.brand)+' · صفحة معلم · لقطة بتاريخ '+esc(d.generated)+'</p>'
   +'<h2>👩‍🏫 '+esc(d.teacher)+'</h2><p class="mut">'+esc(d.subject||'')+'</p>'
   +teacherPageCards(d)
   +'<p class="mut"><small>صفحة محلية بلا حساب وبلا خادم: لقطة وقت إنشائها، بلا أرقام أولياء أمور وبلا مبالغ. من يملك الرابط يراها، فلا تشاركه علنًا — ولأحدث جدول اطلب رابطًا جديدًا من الإدارة.</small></p>'
   +'<div class="row no-print"><button class="btn alt" onclick="window.print()">🖨 طباعة / حفظ PDF</button></div></section>'}
function teacherPageHtml(d){return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
  +'<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'">'
  +'<meta name="viewport" content="width=device-width,initial-scale=1"><title>صفحة '+esc(d.teacher)+' — '+esc(d.brand)+'</title>'
  +'<style>body{font-family:system-ui,Tahoma,Arial,sans-serif;background:#f4f2fb;color:#1d1838;margin:0;padding:18px;line-height:1.75}'
  +'.card{max-width:640px;margin:auto;background:#fff;border:1px solid #c9bff0;border-radius:22px;padding:20px}'
  +'.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.block{border-radius:16px;padding:14px;background:#ede9fe}'
  +'.mind{background:#dbeafe}.mut{color:#4f4870}.task{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid #c9bff0}'
  +'@media print{body{background:#fff}.card{border:0}}</style></head><body><section class="card">'
  +'<p class="mut">'+esc(d.brand)+' · صفحة معلم · '+esc(d.generated)+'</p><h1>'+esc(d.teacher)+'</h1>'
  +'<p class="mut">'+esc(d.subject||'')+'</p>'+teacherPageCards(d)
  +'<p class="mut"><small>لقطة محلية بلا حساب — لأحدث جدول اطلب صفحة جديدة من الإدارة.</small></p>'
  +'</section></body></html>'}
let teacherSnapshot=null;
try{if(typeof location!=='undefined'&&/^#teacher=/.test(location.hash||'')){
  teacherSnapshot=decodeTeacherPage(location.hash.slice(9));view='teacherlink'}}catch(e){}
function copyTeacherLink(teacherId){const ac=ensureAcademy(),t=ac.teachers.find(x=>x.id===teacherId);if(!t)return;
  const link=teacherLinkFor(teacherPageData(ac,t,S.brand),(typeof location!=='undefined'&&location.href)?location.href:'');
  if(navigator.clipboard)navigator.clipboard.writeText(link).then(()=>toast('نُسخ رابط صفحة المعلم — ابعته له واتساب، يفتح بلا حساب'));
  else prompt('انسخ رابط صفحة المعلم:',link)}
function downloadTeacherHtml(teacherId){const ac=ensureAcademy(),t=ac.teachers.find(x=>x.id===teacherId);if(!t)return;
  download('teacher-page-'+t.name.replace(/[^\p{L}\p{N}-]+/gu,'-')+'.html',
    teacherPageHtml(teacherPageData(ac,t,S.brand)),'text/html;charset=utf-8')}


/* ---------- v12: ورقة إعادة محاولة للطباعة (أسئلة بلا إجابات، والمفتاح آخر صفحة) ---------- */
function retryQuestionHtml(x,i,forPrint){
  const q=x.question||{},t=q.type||'mcq';let opts='';
  if(t==='mcq')opts='<ul>'+(q.o||[]).map((o,j)=>'<li>'+('ABCD'[j]||'')+'. '+esc(o)+'</li>').join('')+'</ul>';
  else if(t==='tf')opts='<p>صح / خطأ (ضع دائرة)</p>';
  else if(t==='fill')opts='<p>الإجابة: ________________________________</p>';
  else if(t==='order')opts='<ul>'+shuffled(q.items||[],(x.qi+1)*13).map(v=>'<li>___ '+esc(v)+'</li>').join('')+'</ul>';
  return '<div class="block concept retryq"><b>'+(i+1)+'. '+esc(x.q)+'</b>'
    +'<br><span class="mut">'+esc(x.sub)+' · '+esc(x.lesson)
    +(x.cause?' · سبب الخطأ قبل كده: '+esc(causeLabel(x.cause)):'')+'</span>'+opts+'</div>'}
function retrySheetHtml(items,brand,studentName,grade){
  brand=brand||S.brand;
  const head='<p class="mut">'+esc(brand.name||'سُلَّم')+(brand.teacher?' · '+esc(brand.teacher):'')+'</p>'
    +'<h2>ورقة إعادة محاولة — أخطائي المفتوحة</h2>'
    +'<p>الاسم: '+esc(studentName||'______________________')
    +(grade?' · '+esc(grade):'')+' &nbsp; التاريخ: '+new Date().toLocaleDateString('ar-EG')+'</p>'
    +'<p class="mut">حلّ من غير ما تبص على الإجابات — المفتاح في آخر صفحة. '
    +'الصح هنا تدريب؛ إغلاق الخطأ في التطبيق محتاج إثباتين مؤجلين (يوم ثم أسبوع).</p>';
  const qs=items.map((x,i)=>retryQuestionHtml(x,i,true)).join('');
  const key='<section class="answerskey"><h2>مفتاح الإجابة (للمعلم / بعد ما تخلص)</h2>'
    +items.map((x,i)=>'<div class="block example"><b>'+(i+1)+'. '+esc(x.q)+'</b><br>الإجابة: <b>'
      +esc(answerText(x.question||{}))+'</b>'
      +((x.question||{}).why?'<br>'+esc(x.question.why):'')+'</div>').join('')+'</section>';
  return{head,qs,key}}
function retrySheetDocument(items,brand,studentName,grade){
  const parts=retrySheetHtml(items,brand,studentName,grade);
  return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
    +'<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'">'
    +'<title>ورقة إعادة محاولة — '+esc((brand||S.brand).name||'سُلَّم')+'</title>'
    +'<style>body{font-family:system-ui,Tahoma,Arial,sans-serif;line-height:1.8;color:#111;max-width:760px;margin:auto;padding:20px}'
    +'.block{border:1px solid #999;border-radius:12px;padding:12px 16px;margin:10px 0;break-inside:avoid}'
    +'.mut{color:#555}.answerskey{break-before:page}@media print{button{display:none}}</style></head><body>'
    +parts.head+parts.qs+parts.key+'</body></html>'}
function downloadRetrySheet(){const items=mistakeItems();
  if(!items.length){toast('لا أخطاء مفتوحة لعمل ورقة إعادة محاولة.');return}
  download('sullam-retry-sheet.html',retrySheetDocument(items,S.brand,S.studentName,S.grade),'text/html')}
function retryPrintView(){const items=mistakeItems();
  if(!items.length)return head()+'<section class="card"><h2>ورقة إعادة محاولة</h2>'
    +'<p class="mut">لا أخطاء مفتوحة الآن — الورقة بتتولد من دفتر أخطائك أول ما يبقى فيه خطأ مفتوح.</p>'
    +'<button class="btn" onclick="go(\'review\')">المراجعة</button></section>';
  const parts=retrySheetHtml(items,S.brand,S.studentName,S.grade);
  return head()+'<div class="row no-print"><button class="btn alt small" onclick="go(\'review\')">← المراجعة</button>'
    +'<span><button class="btn alt small" onclick="downloadRetrySheet()">⬇ تنزيل HTML للمشاركة</button> '
    +'<button class="btn small" onclick="window.print()">🖨 اطبع / احفظ PDF</button></span></div>'
    +'<section class="card">'+parts.head+parts.qs+parts.key+'</section>'}

/* ---------- v12: مسح ما قبل الامتحان — المستحق + القادم في 7 أيام، الأضعف أولًا ---------- */
function buildPreExamSweep(limit,st,now){st=st||S;now=now||Date.now();limit=limit||20;
  const horizon=now+7*864e5,map=new Map();
  const add=(su,l,qi,source,prio)=>{const key=l.id+':'+qi,q=(l.quiz||[])[qi];if(!q)return;
    let it=map.get(key);
    if(!it){it={sid:su.id,lid:l.id,qi,sub:su.name,lesson:l.title,q,sources:[],prio:0};map.set(key,it)}
    if(!it.sources.includes(source))it.sources.push(source);
    it.prio=Math.max(it.prio,prio)};
  ((st.content&&st.content.subjects)||[]).forEach(su=>(su.lessons||[]).forEach(l=>{
    const m=masteryOf(st,l.id),weak=m.attempts&&m.best<60;
    (l.quiz||[]).forEach((q,i)=>{const key=l.id+':'+i,card=(st.srs||{})[key],qs=(st.qstats||{})[key];
      if(qs&&qs.wrong&&!qs.closed)
        add(su,l,i,'دفتر أخطاء',100+qs.wrong*10-(qs.proof||0)*8+(!qs.proofDue||qs.proofDue<=now?6:0));
      if(card&&card.due<=horizon)
        add(su,l,i,card.due<=now?'مستحقة':'قادمة خلال 7 أيام',
          (card.due<=now?60+Math.min(20,(now-card.due)/864e5):40-(card.due-now)/864e5*3)
          +(1-retrievability(card,now))*20);
      if(weak)add(su,l,i,'درس ضعيف',30+(60-m.best)/2)})}));
  const all=[...map.values()].sort((a,b)=>b.prio-a.prio||a.lid.localeCompare(b.lid)||a.qi-b.qi);
  return{items:all.slice(0,limit),total:all.length,deferred:Math.max(0,all.length-limit)}}
function preExamCard(){const sw=buildPreExamSweep(20,S);
  if(!sw.total)return '';
  return '<section class="card"><h2>🎯 مسح ما قبل الامتحان ('+Math.min(20,sw.total)+' سؤال)</h2>'
    +'<p class="mut">جلسة واحدة تجمع أخطاءك المفتوحة + البطاقات المستحقة والقادمة في 7 أيام + الدروس الضعيفة، مرتبة بالأضعف أولًا.'
    +(sw.deferred?' هيتأجل <b>'+sw.deferred+'</b> سؤال أضعف أولوية لبعد الجلسة — بصراحة، مش هنخفيهم.':'')
    +' صح الليلة تدريب وتركيز، وإغلاق الخطأ لسه بإثباتين مؤجلين.</p>'
    +'<button class="btn blue" onclick="startPreExam()">ابدأ المسح</button> '
    +'<button class="btn alt" onclick="view=\'retryprint\';render()">🖨 ورقة إعادة محاولة</button></section>'}
function startPreExam(){const sw=buildPreExamSweep(20,S);
  if(!sw.items.length){toast('لا أسئلة لمسح ما قبل الامتحان الآن — أكمل درسًا أو راجع بطاقاتك أولًا.');return}
  M={items:sw.items,pos:0,correct:0,sel:null,fill:'',order:[],feedback:null,done:false,
     results:[],kind:'preexam',deferred:sw.deferred};
  view='mixed';render();window.scrollTo(0,0)}

/* ---------- v12: خريطة فجوات الفصل — طلاب × موضوعات بتسجيل بضغطة ----------
   دفتر الأخطاء على الجهاز لطالب واحد؛ خريطة الفصل تحتاج علامة لكل طالب.
   المعلم يختار الطالب والموضوع ثم يضغط سبب الخطأ = اتسجلت العلامة فورًا.
   لا أرقام هواتف ولا مبالغ هنا، وكلها محلية. */
let gapStudent='',gapTopic='';
function addGapMark(ac,studentId,topic,cause,now){now=now||Date.now();
  topic=String(topic||'').trim().slice(0,120);
  if(!studentId||!(ac.students||[]).some(s=>s.id===studentId))
    return{ok:false,error:'اختر طالبًا موجودًا أولًا'};
  if(!topic)return{ok:false,error:'اكتب الموضوع أولًا (مثال: جمع الكسور)'};
  if(cause&&!MISTAKE_CAUSES.some(c=>c[0]===cause))return{ok:false,error:'سبب غير معروف'};
  ac.gapMarks=ac.gapMarks||[];
  if(ac.gapMarks.length>=5000)return{ok:false,error:'وصلت علامات الفجوات للحد الأقصى على هذا الجهاز — صدّر نسخة احتياطية'};
  const mark={id:acId('g'),studentId,topic,cause:cause||'',t:now};
  ac.gapMarks.push(mark);return{ok:true,mark}}
function undoGapMark(ac){ac.gapMarks=ac.gapMarks||[];
  const last=ac.gapMarks.pop();return last||null}
function classGapMap(ac){const marks=ac.gapMarks||[];
  const students=(ac.students||[]).filter(s=>s.status!=='stopped');
  const topicMap=new Map(),cells={};
  marks.forEach(g=>{if(!students.some(s=>s.id===g.studentId))return;
    let t=topicMap.get(g.topic);
    if(!t){t={topic:g.topic,total:0,students:new Set(),causes:{}};topicMap.set(g.topic,t)}
    t.total++;t.students.add(g.studentId);
    if(g.cause)t.causes[g.cause]=(t.causes[g.cause]||0)+1;
    cells[g.studentId]=cells[g.studentId]||{};
    cells[g.studentId][g.topic]=(cells[g.studentId][g.topic]||0)+1});
  const topics=[...topicMap.values()].map(t=>({topic:t.topic,total:t.total,
      studentsAffected:t.students.size,causes:t.causes,
      topCause:Object.entries(t.causes).sort((a,b)=>b[1]-a[1])[0]||null}))
    .sort((a,b)=>b.studentsAffected-a.studentsAffected||b.total-a.total);
  const rows=students.map(s=>({student:s,
      total:Object.values(cells[s.id]||{}).reduce((a,n)=>a+n,0),cells:cells[s.id]||{}}))
    .sort((a,b)=>b.total-a.total);
  return{students,topics,rows,cells,totalMarks:marks.length}}
function recordGapUi(cause){const ac=ensureAcademy();
  const sid=($('gap_student')||{}).value||gapStudent;
  const topic=($('gap_topic')||{}).value||gapTopic;
  const r=addGapMark(ac,sid,topic,cause);
  if(!r.ok){toast(r.error,'bad');return}
  gapStudent=sid;gapTopic=topic;save();render();
  toast('اتسجلت علامة فجوة: '+studentName(ac,sid)+' · '+topic+' · '+causeLabel(cause),'ok')}
function undoGapUi(){const ac=ensureAcademy(),last=undoGapMark(ac);
  if(!last){toast('لا علامات فجوة للتراجع عنها.');return}
  save();render();toast('اتشالت آخر علامة: '+studentName(ac,last.studentId)+' · '+last.topic,'ok')}
function acGaps(ac){const map=classGapMap(ac);
  const lessonTopics=[];allLessons().forEach(({s,l})=>lessonTopics.push(l.title));
  const shownTopics=map.topics.slice(0,12);
  const form='<section class="card"><h3>🗺 خريطة فجوات الفصل — طلاب × موضوعات</h3>'
    +'<p class="mut">سجّل خطأ الطالب في الحصة بضغطة: اختر الطالب والموضوع، ثم اضغط سبب الخطأ فتتسجل العلامة فورًا. '
    +'الخريطة تبين الفجوة المشتركة («7 من 12 بيغلطوا في نفس النقطة») فتعيد شرحها مرة واحدة بدل علاج فردي متكرر. محلي بالكامل، بلا أرقام ولا مبالغ.</p>'
    +(ac.students.length
      ?'<div class="grid"><label>الطالب<select id="gap_student">'
        +ac.students.map(s=>'<option value="'+esc(s.id)+'"'+(gapStudent===s.id?' selected':'')+'>'+esc(s.name)+'</option>').join('')
        +'</select></label>'
        +'<label>الموضوع<input id="gap_topic" list="gaptopics" value="'+esc(gapTopic)+'" placeholder="مثال: جمع الكسور">'
        +'<datalist id="gaptopics">'+[...new Set(lessonTopics)].map(t=>'<option value="'+esc(t)+'">').join('')+'</datalist></label></div>'
        +'<p><b>سبب الخطأ — اضغط فيتسجل:</b><br>'
        +MISTAKE_CAUSES.map(([id,label])=>'<button type="button" class="chip causechip" onclick="recordGapUi(\''+id+'\')">'+esc(label)+'</button>').join('')
        +'</p><div class="row no-print"><button class="btn alt small" onclick="undoGapUi()">↩ تراجع عن آخر علامة</button>'
        +'<button class="btn alt small" onclick="window.print()">🖨 اطبع الخريطة</button></div>'
      :'<p class="mut">أضف طلابًا من تبويب «الطلاب» أولًا، وبعدها سجّل علامات الفجوات هنا.</p>')
    +'</section>';
  if(!map.totalMarks)return form+'<section class="card"><h3>لا علامات فجوة بعد</h3>'
    +'<p class="mut">أول علامة تسجلها هتظهر هنا جدول طلاب × موضوعات، وأكبر فجوة مشتركة في الأعلى.</p></section>';
  const common=map.topics.slice(0,5).map(t=>'<div class="task"><span><b>'+esc(t.topic)+'</b><br>'
    +'<span class="mut">'+t.studentsAffected+' من '+map.students.length+' طالب · '+t.total+' علامة'
    +(t.topCause?' · أكبر سبب: '+esc(causeLabel(t.topCause[0]))+' ×'+t.topCause[1]:'')+'</span></span>'
    +(t.studentsAffected>=2?'<span class="pill warn">فجوة مشتركة — أعد شرحها للكل</span>':'')+'</div>').join('');
  const table='<div class="gapwrap"><table class="gaptable"><thead><tr><th>الطالب</th>'
    +shownTopics.map(t=>'<th>'+esc(t.topic)+'</th>').join('')+'<th>المجموع</th></tr></thead><tbody>'
    +map.rows.map(r=>'<tr><th>'+esc(r.student.name)+'</th>'
      +shownTopics.map(t=>{const n=r.cells[t.topic]||0;
        return '<td class="'+(n>=3?'hot':n?'warm':'')+'">'+(n||'·')+'</td>'}).join('')
      +'<td><b>'+r.total+'</b></td></tr>').join('')
    +'</tbody></table></div>'
    +(map.topics.length>shownTopics.length?'<p class="mut">معروض أعلى '+shownTopics.length+' موضوعًا من '+map.topics.length+' — الباقي علاماته أقل.</p>':'');
  return form+'<section class="card"><h3>أكبر الفجوات المشتركة</h3>'+common+'</section>'
    +'<section class="card"><h3>الجدول ('+map.totalMarks+' علامة)</h3>'+table
    +'<p class="mut"><small>الخلية = عدد مرات خطأ الطالب في الموضوع. الأحمر 3+ والأصفر 1–2. '
    +'طالب بلا علامات مش معناه متقن — معناه لسه ما اتسجلش له خطأ هنا.</small></p></section>'}

function render(){applyPrefs();
  const views={home,lessons,lesson,quiz,review,mixed:mixedView,exam:examView,report:reportView,cert:certView,profile,admin,academy:academyView,print:printView,triage:triageView,parentlink:parentLinkView,teacherlink:teacherLinkView,bank:questionBankView,retryprint:retryPrintView};
  const off=(typeof navigator!=='undefined'&&navigator.onLine===false)?'<div class="offline-banner" role="status">أنت تعمل أوفلاين — كل دروسك وتقدمك محفوظ على هذا الجهاز</div>':'';
  $('app').innerHTML=off+((views[view]||home)());
  if(view==='parentlink'||view==='teacherlink'){const n=$('nav');if(n){n.innerHTML='';if(n.style)n.style.display='none'}}else nav()}
try{if(typeof window!=='undefined'&&window.addEventListener){window.addEventListener('online',render);window.addEventListener('offline',render)}}catch(e){}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&curModal){curModal=false;render();return}
  if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement&&document.activeElement.tagName||''))return;
  if(e.key==='Enter'&&document.activeElement&&document.activeElement.tagName==='BUTTON')return; /* Enter على زر = ضغطه هو، لا تخطي للسؤال التالي */
  if(view==='lesson'&&!readAll){const l=findLesson(curSub,curLesson);if(!l)return;
    const cur=S.progress[l.id]||0;
    if(e.key==='ArrowLeft')gotoStep(cur+1);       /* RTL: اليسار = التالي */
    if(e.key==='ArrowRight')gotoStep(cur-1)}
  if(view==='quiz'&&Q&&!Q.done){const q=curQ(),t=q.type||'mcq';
    if(!Q.feedback&&(t==='mcq'||t==='tf')&&/^[1-9]$/.test(e.key)){
      const n=t==='tf'?2:q.o.length,i=+e.key-1;if(i<n){Q.sel=i;render()}}
    if(e.key==='Enter'){if(Q.feedback)nextQuestion();else if(Q.sel!=null||t==='fill'||t==='order')submitAnswer()}}
  if(view==='mixed'&&M&&!M.done){const q=M.items[M.pos].q,t=q.type||'mcq';
    if(!M.feedback&&(t==='mcq'||t==='tf')&&/^[1-9]$/.test(e.key)){
      const n=t==='tf'?2:q.o.length,i=+e.key-1;if(i<n){M.sel=i;render()}}
    if(e.key==='Enter'){if(M.feedback)nextMixed();else if(M.sel!=null||t==='fill'||t==='order')submitMixed()}}});
document.addEventListener('pointermove',e=>{if(!S.focusLine||view!=='lesson')return;
  focusY=focusTop(e.clientY,typeof innerHeight!=='undefined'?innerHeight:800);
  const el=$('focusline');if(el)el.style.top=focusY+'px'});
ensureAcademy();save();render();
/* للاختبارات الآلية فقط */
globalThis.__sullam={acId,fmtMoney,fmtDateAr,statusPill,findConflicts,isHoliday,addHoliday,siblingInfo,studentTotal,teacherLoad,teacherCapacityFull,promoteWaitlist,parentReportData,encodeParentReport,decodeParentReport,parentLinkFor,parentReportHtml,kioskVerdict,triageMiniQuestions,triageRecommend,focusTop,b64urlEncode,b64urlDecode,SAMPLE,validateContent,contentStats,normAr,fillCorrect,fsrsNext,retrievability,MASTERY,answerText,TEMPLATE,examPool,examCheck,examScore,weakLessons,defaultState,competence,computeStreak,dayDiff,buildMixedQueue,weeklyRecap,streakStatus,parseGamePairs,validateGame,defaultAcademy,ensureAcademy,convertCur,parseOnlineRates,studentRemaining,studentUsed,academyAlerts,academyStats,teacherSalary,fillTemplate,waLink,pinHash,pinHashStrong,verifyPin,pinNeedsUpgrade,academyForExport,stateForExport,validateAcademyImport,validateProgressImport,parentChecksum,sessionConsumed,qrMatrix,qrPayload,parseQrPayload,qrSvg,studentFlags,recordQrAttendance,handleQrText,recordPayment,studentBalance,updateStudentNote,questionBankPool,csvCell,toCsv,jsEsc,safeId,isDemoPhone,earlyWarnings,arrearsList,receiptData,receiptHtml,receiptText,parseCsvText,mapStudentImport,applyStudentImport,studentImportKey,seedTrialCenter,deleteTrialCenter,hasTrialCenter,teacherPageData,encodeTeacherPage,decodeTeacherPage,teacherLinkFor,teacherPageHtml,xlsxRowsFromEntries,unzipEntries,noteAnswer,setMistakeCause,causeSummary,causeLabel,mistakeItems,mistakeNotebook,proofStatusText,retrySheetHtml,retrySheetDocument,buildPreExamSweep,addGapMark,undoGapMark,classGapMap,MISTAKE_CAUSES,getState:()=>S,setState:v=>{S=v},getMixed:()=>M,setAcTab:v=>{acTab=v},setAcUnlocked:v=>{acUnlocked=v},setCurModal:v=>{curModal=v}};
