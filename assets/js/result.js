const O=$('out'),q=new URLSearchParams(location.search),preview=q.has('preview')&&!!store.get('adm');
// The code is moved out of the address bar at once, so it is not left on a shared computer.
if(q.get('code')&&!q.has('preview')){if(store.set(SEL,q.get('code').toUpperCase()))try{history.replaceState(null,'',location.pathname)}catch(e){}}
const code=(q.has('preview')?q.get('code'):store.get(SEL)||q.get('code'))||'',st=code?findStudent(code):null;
// Restored from the Back/Forward cache: rebuild from the current selection instead of showing an old student.
addEventListener('pageshow',e=>{if(e.persisted){O.replaceChildren();location.reload()}});
$('new').onclick=newSearch;
const msg=(icon,title,m)=>{O.innerHTML=`<div class="card state"><i data-lucide="${icon}"></i><h1>${title}</h1><p>${m}</p><button class="primary" id="again"><i data-lucide="search"></i> بحث جديد</button></div>`;$('again').onclick=newSearch;icons()};
O.removeAttribute('aria-busy');
if(!code)msg('search','ابدأ بحث جديد','مفيش نتيجة مفتوحة دلوقتي. اكتب كود الطالب من الصفحة الرئيسية.');
else if(!DB.published&&!preview)msg('clock','النتيجة لسه ما اتعلنتش','تابعنا، وأول ما النتائج تتنشر هتقدر تشوفها من هنا.');
else if(!st)msg('user-x','مش لاقيين الكود ده','راجع كود الطالب وحاول مرة تانية، أو اسأل شؤون الطلاب.');
else if(holdOf(st))held(st);
else render(st,calc(st));

// Withheld result: no marks, no subjects, no GPA. Only where to go.
function held(st){const pay=holdOf(st)==='PAYMENT';document.title='النتيجة محجوبة | معاهد TFM قنا';
O.innerHTML=`<section class="card state heldbox"><i data-lucide="lock"></i><p class="who-held"><b>${esc(st.name)}</b><bdi>${esc(st.code)}</bdi></p><h1>نتيجتك محجوبة حالياً</h1><p>${pay?'توجّه للحسابات في المعهد عشان تسدد المستحقات، وبعدها نتيجتك هتظهر هنا.':'توجّه لشؤون الطلاب عشان تعرف السبب والخطوة المطلوبة.'}</p><button class="primary" id="again"><i data-lucide="search"></i> بحث جديد</button></section>`;$('again').onclick=newSearch;icons()}

function render(st,r){const P=policy(),ic=n=>`<i data-lucide="${n}"></i>`,badge=(c,i,t)=>`<span class="badge ${c}">${ic(i)}${t}</span>`,dash='—';
const pay=r.unpaid?['warnb','circle-alert','غير مسدد']:['ok','circle-check','مسدد'];
const ST={passed:['ok','check','ناجح'],failed:['bad','x','راسب'],blocked:['warnb','lock','محجوبة'],absent:['','user-x','غائب'],ungraded:['','clock','لم تُرصد'],recorded:['info','clipboard-check','مرصودة']};
const LV={excellent:['ok','award'],good:['info','thumbs-up'],attention:['bad','trending-up','المعدل في منطقة الخطر']};
const conds=[r.level&&badge(LV[r.level][0],LV[r.level][1],'التقدير التراكمي: <span class="ltr">'+esc(r.cumName)+'</span>'),r.level==='attention'&&badge(...LV.attention),r.failed.length&&badge('bad','book-open','مواد رسوب: '+r.failed.length),r.blocked.length&&badge('warnb','lock','مواد محجوبة: '+r.blocked.length),r.missing.length&&badge('','clock','نتيجة غير مكتملة'),!r.level&&badge('','clock',r.mid?'أعمال منتصف الفصل':'المعدل لم يُحسب بعد')].filter(Boolean).join('');
const maxPts=(DB.scale||SCALE).reduce((a,g)=>Math.max(a,g[2]),0);
const N=notices(r),R=recommend(r),nf=r.graded&&!r.mid,title=r.mid?'نتيجة منتصف الفصل':'نتيجتك الدراسية';
// Ring: GPA out of the scale maximum (with the target marked), or the midterm percentage. Empty when there is nothing to show.
const C=2*Math.PI*84,ringVal=r.mid?(r.pct==null?null:r.pct/100):r.cgpa==null?null:r.cgpa/maxPts,ta=P.targetGpa/maxPts*2*Math.PI;
const mark=!r.mid?`<line x1="${100+72*Math.sin(ta)}" y1="${100-72*Math.cos(ta)}" x2="${100+97*Math.sin(ta)}" y2="${100-97*Math.cos(ta)}" class="tick"/>`:'';
const ringTxt=r.mid?`<strong>${r.pct==null?dash:Math.round(r.pct*10)/10+'%'}</strong><small>${r.max?r.total+' من '+r.max:'مفيش درجات'}</small>`:`<strong>${fmt(r.cgpa)}</strong><small>${r.cumName?esc(r.cumName):'من '+maxPts.toFixed(1)}</small>`;
const ring=`<div class="ring ${r.level||''}" role="img" aria-label="${r.mid?'نسبة منتصف الفصل '+(r.pct==null?'غير متاحة':Math.round(r.pct*10)/10+'%'):`المعدل التراكمي ${fmt(r.cgpa)} من ${maxPts}، والمستهدف ${P.targetGpa.toFixed(1)}`}"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="84" class="tr"/>${ringVal?`<circle cx="100" cy="100" r="84" class="fl" stroke-dasharray="${ringVal*C} ${C}" transform="rotate(-90 100 100)"/>`:''}${mark}</svg><div class="in">${ringTxt}</div></div>`;
const ringNote=r.mid?'المعدل بيتحسب بعد الامتحان النهائي.':r.cgpa==null?'مفيش درجات كفاية لحساب المعدل.':r.cgpa>=P.targetGpa?`وصلت للمعدل المستهدف (${P.targetGpa.toFixed(1)})`:`ناقصك ${fmt(P.targetGpa-r.cgpa)} عشان توصل للمستهدف (${P.targetGpa.toFixed(1)})`;
const tile=(c,i,k,v,s)=>`<div class="tile ${c}">${ic(i)}<div><span class="k">${k}</span><strong class="v">${v}</strong><span class="s">${s}</span></div></div>`;
const best=r.rows.filter(g=>g.pct!=null).sort((a,b)=>b.pct-a.pct)[0],got=r.rows.filter(g=>g.score!=null).length;
const tiles=[tile(pay[0],'wallet','حالة السداد',pay[2],r.unpaid?'راجع الحسابات':'مفيش مستحقات مسجلة'),
r.mid?tile('','clipboard-check','مواد ليها درجة',`${got} <small>من ${r.rows.length}</small>`,r.missing.length?'فيه مواد مسجل فيها غياب':r.blocked.length?'الباقي محجوب':'كل درجاتك مرصودة'):tile('','trending-up','التقدير الفصلي',r.termName?esc(r.termName):dash,r.termGpa==null?TERM:'المعدل الفصلي '+fmt(r.termGpa)),
r.mid?tile('','star','أعلى درجة',best?`${best.score} <small>من ${best.max}</small>`:dash,best?esc(best.subject):'لسه مفيش درجات'):tile('','award','التقدير التراكمي',r.cumName?esc(r.cumName):dash,r.cgpa==null?'لسه متحسبش':'المعدل التراكمي '+fmt(r.cgpa)),r.mid?'':tile(nf&&r.failed.length?'bad':nf?'ok':'','book-open','مواد رسوب',nf?r.failed.length:dash,nf?(r.failed.length?'محتاجة خطة إعادة':'مفيش مواد رسوب'):'لسه متحسبتش'),
r.mid||r.blocked.length?tile(r.blocked.length?'warnb':'','lock','مواد محجوبة',r.blocked.length,r.blocked.length?'الحجب مش رسوب':'كل موادك متاحة'):''].filter(Boolean);
const note=n=>`<article class="note ${n.tone}" data-note="${n.id}">${ic(n.icon)}<div><h3>${n.title}</h3>${n.html}</div></article>`;
const table=(rows,mid)=>`<table class="stack${mid?' mid':''}"><thead><tr><th scope="col">المادة</th><th scope="col">${mid?'درجة منتصف الفصل':'الدرجة النهائية'}</th>${mid?'':'<th scope="col">التقدير</th><th scope="col">النقاط</th>'}<th scope="col">السداد</th><th scope="col">الحالة</th></tr></thead><tbody>${rows.map(g=>`<tr class="is${g.state}">
<td class="subj"><b>${esc(g.subject)}</b>${g.code||g.hours?`<small>${[g.code&&`<span class="ltr">${esc(g.code)}</span>`,g.hours&&g.hours+(g.hours===2?' ساعة':' ساعات')].filter(Boolean).join(' · ')}</small>`:''}</td>
<td class="score" data-k="${mid?'الدرجة من '+g.max:'الدرجة'}">${g.score==null?dash:`<span><b>${g.score}</b> <small>/ ${g.max}</small></span><i class="prog"><i style="width:${g.pct}%"></i></i>`}</td>
${mid?'':`<td data-k="التقدير"><span class="letter ltr">${g.letter?esc(g.letter):dash}</span></td><td data-k="النقاط">${g.points==null?dash:g.points.toFixed(1)}</td>`}
<td data-k="السداد">${badge(...pay)}</td><td data-k="الحالة">${badge(...ST[g.state])}</td></tr>`).join('')}</tbody></table>`;
const info=[['كود الطالب',st.code],['المستوى',st.level],['العام الأكاديمي',YEAR],['الفصل',TERM],['ساعات الفصل',r.hours??dash]];
const totals=[['المجموع',r.max?`<span class="ltr">${r.total} / ${r.max}</span>`:dash],['النسبة',r.pct==null?dash:r.pct.toFixed(2)+'%'],...(r.mid?[]:[['المعدل الفصلي',`${fmt(r.termGpa)} · ${r.termName||dash}`],['المعدل التراكمي',`${fmt(r.cgpa)} · ${r.cumName||dash}`]])];
document.title='النتيجة | معاهد TFM قنا';
O.innerHTML=`<section class="who"><div class="id"><p class="kind">${title}</p><h1>${esc(st.name)}</h1>
<dl>${info.filter(([,v])=>v!==dash).map(([k,v])=>`<div><dt>${k}</dt><dd><bdi>${esc(v)}</bdi></dd></div>`).join('')}</dl><div class="chips" aria-label="الحالة الأكاديمية">${conds}</div></div>
<div class="gauge">${ring}<p><b>${r.mid?'إجمالي منتصف الفصل':'المعدل التراكمي'}</b>${ringNote}</p></div></section>
<section class="sum" aria-label="ملخص النتيجة" style="--n:${tiles.length}">${tiles.join('')}</section>
<div class="cols">
${N.length?`<aside class="notes" aria-label="تنبيهات ونصايح">${N.some(n=>n.tone==='danger'||n.tone==='red'||n.tone==='orange')?'<h2>محتاج تاخد بالك من</h2>':''}${N.map(note).join('')}</aside>`:''}
<div class="mainc"><section class="panel"><header><h2>نتائج المواد</h2><span>${subjects(r.rows.length)}</span></header>${table(r.rows,r.mid)}
<div class="strip">${totals.map(([k,v])=>`<div>${k}<strong>${v}</strong></div>`).join('')}</div></section>
${R?note({tone:'blue',icon:'lightbulb',id:'tips',...R}):''}
${r.blocked.length?`<section class="sec"><h2>المواد المحجوبة</h2><div class="locks">${r.blocked.map(b=>`<article class="lock">${ic('lock')}<div><h3>${esc(b.subject)}</h3><span class="badge">${ic('lock')}محجوبة</span></div><p>${esc(blockText(b.reason))}</p></article>`).join('')}</div></section>`:''}
${r.past.length?`<details class="panel"><summary>الفصول السابقة الداخلة في المعدل التراكمي</summary>${r.past.map(t=>`<h3>${esc(t.term)} <span>المعدل الفصلي ${fmt(t.gpa)}${t.gpa==null?'':' · '+esc(gpaName(t.gpa))}</span></h3>${table(t.rows)}`).join('')}</details>`:''}
<p class="foot-note">حالة السداد مسجلة للطالب كله، مش لكل مادة لوحدها.${r.cgpa==null?'':` المعدل ${r.countedHours?`محسوب على ${r.countedHours} ساعة معتمدة`:'محسوب بنفس الوزن لكل المواد'}${r.blocked.length||r.missing.length?'، من غير المواد المحجوبة أو اللي مالهاش درجة':''}.`}</p></div></div>`;
O.querySelectorAll('[data-ask]').forEach(b=>b.onclick=()=>ask(st,r));
$('pdf').hidden=false;$('pdf').onclick=()=>pdf(st,r,{title,maxPts,target:P.targetGpa,pay:pay[2]});
icons()}

function ask(st,r){const D=$('ask');D.innerHTML=askContent(st,r);icons();D.showModal();$('shut').onclick=()=>D.close();D.onclick=e=>{if(e.target===D)D.close()};
$('copy').onclick=async()=>{const t=$('askM'),s=$('copy').querySelector('span');let ok=false;try{await navigator.clipboard.writeText(t.value);ok=true}catch(e){t.select();try{ok=document.execCommand('copy')}catch(_){}}s.textContent=ok?'اتنسخت ✓':'النص متحدد، انسخه يدوياً'}}

const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)});
// The PDF page is drawn on a canvas so the browser shapes Arabic correctly, then embedded at double resolution.
async function pdf(st,r,o){const B=$('pdf'),T=B.querySelector('span');B.disabled=true;T.textContent='بنجهّز الملف…';
try{if(!window.jspdf)await script('assets/vendor/jspdf.umd.min.js');if(typeof LOGO==='undefined')await script('assets/js/logo.js');
await Promise.all([400,600,700,800,900].flatMap(w=>[document.fonts.load(w+' 28px Cairo','نتيجة'),document.fonts.load(w+' 28px Cairo','A1')]));
const NAVY='#12275a',INK='#17233f',MUTE='#5a6782',LINE='#e1e6f0',ORANGE='#d94c12',GOLD='#f0c66a';
const K={passed:['ناجح','#17693a','#e3f5ea'],failed:['راسب','#ad2438','#fdeaed'],blocked:['محجوبة','#94480a','#fff0dd'],absent:['غائب','#4d586e','#eceff5'],ungraded:['لم تُرصد','#4d586e','#eceff5'],recorded:['مرصودة','#1f4f9c','#e8f0fd']};
const past=r.past.flatMap(t=>[{t:`${t.term} · المعدل ${fmt(t.gpa)}`},...t.rows]),cells=[...r.rows,...past],RH=86,W=1240,lines=[r.failed.length,r.level==='attention',r.level==='attention',r.blocked.length,r.unpaid,r.missing.length,r.mid,!r.failed.length&&r.cgpa!=null].filter(Boolean).length,H=Math.max(1754,1072+cells.length*RH+lines*38);
const c=document.createElement('canvas'),x=c.getContext('2d');c.width=W*2;c.height=H*2;x.scale(2,2);x.textBaseline='middle';
const box=(X,Y,w,h,rad,fill,shadow)=>{x.save();if(shadow){x.shadowColor='#12275a26';x.shadowBlur=40;x.shadowOffsetY=16}x.fillStyle=fill;x.beginPath();x.roundRect(X,Y,w,h,rad);x.fill();x.restore()};
const tx=(t,X,Y,size,weight,col,{al='right',ltr=false,max}={})=>{x.direction=ltr?'ltr':'rtl';x.textAlign=al;x.fillStyle=col;let s=size;x.font=`${weight} ${s}px Cairo,Tahoma`;while(max&&x.measureText(t).width>max&&s>14)x.font=`${weight} ${--s}px Cairo,Tahoma`;x.fillText(t,X,Y)};
x.fillStyle='#f3f5fa';x.fillRect(0,0,W,H);
// header
const g=x.createLinearGradient(W,0,0,400);g.addColorStop(0,NAVY);g.addColorStop(1,'#27468f');x.fillStyle=g;x.fillRect(0,0,W,390);
[[30,ORANGE,.95],[96,'#ff8a4c',.75],[162,GOLD,.6],[228,'#ffffff',.1],[294,'#ffffff',.06]].forEach(([X,col,a])=>{x.globalAlpha=a;x.fillStyle=col;x.beginPath();x.moveTo(X+70,0);x.lineTo(X+112,0);x.lineTo(X-48,390);x.lineTo(X-90,390);x.fill()});x.globalAlpha=1;
const img=new Image();img.src=LOGO;await img.decode();box(1032,48,148,148,34,'#fff');x.drawImage(img,1042,58,128,128);
tx('معاهد TFM قنا',1004,96,46,900,'#fff');tx(o.title,1004,156,30,700,GOLD);
// student card
box(60,250,1120,270,34,'#fff',true);
tx(st.name,1136,318,46,900,NAVY,{max:760});
[['كود الطالب',st.code],['المستوى',st.level],['العام الأكاديمي',YEAR],['الفصل',TERM]].filter(([,v])=>v!=='—').forEach(([k,v],i)=>{const X=1136-[0,215,385,570][i];tx(k,X,398,20,600,MUTE);tx(v,X,436,24,800,INK,i===0||i===2?{al:'right',ltr:true}:{})});
box(1136-236,466,236,34,17,r.unpaid?'#fff0dd':'#e3f5ea');tx('حالة السداد: '+o.pay,1136-118,484,19,700,r.unpaid?'#94480a':'#17693a',{al:'center'});
// ring
const cx=205,cy=385,R=92,val=r.mid?(r.pct==null?null:r.pct/100):r.cgpa==null?null:r.cgpa/o.maxPts,arc=(a,b,col,w)=>{x.strokeStyle=col;x.lineWidth=w;x.lineCap='round';x.beginPath();x.arc(cx,cy,R,a,b);x.stroke()},top=-Math.PI/2;
arc(0,7,'#e6ebf5',18);if(val)arc(top,top+val*2*Math.PI,{excellent:'#2f9e63',good:'#3d6fd0',attention:'#d4566a'}[r.level]||'#3d6fd0',18);
tx(r.mid?(r.pct==null?'—':Math.round(r.pct*10)/10+'%'):fmt(r.cgpa),cx,cy-12,48,900,NAVY,{al:'center',ltr:true});tx(r.mid?'منتصف الفصل':r.cumName||'—',cx,cy+30,23,700,MUTE,{al:'center',ltr:!r.mid});
// summary tiles
const tiles=r.mid?[['المجموع',r.max?`${r.total} / ${r.max}`:'—'],['النسبة',r.pct==null?'—':r.pct.toFixed(2)+'%'],['عدد المواد',String(r.rows.length)]]:[['المعدل الفصلي',fmt(r.termGpa),r.termName],['المعدل التراكمي',fmt(r.cgpa),r.cumName],['المجموع',r.max?`${r.total} / ${r.max}`:'—'],['النسبة',r.pct==null?'—':r.pct.toFixed(2)+'%']],tw=(1120-20*(tiles.length-1))/tiles.length;
tiles.forEach(([k,v,s],i)=>{const X=1180-tw-i*(tw+20),m=X+tw/2;box(X,552,tw,146,26,'#fff');box(m-24,552,48,6,3,[ORANGE,'#3d6fd0','#2f9e63',GOLD][i]);tx(k,m,590,21,700,MUTE,{al:'center'});tx(v,m,632,37,900,NAVY,{al:'center',ltr:true,max:tw-24});if(s)tx(s,m,671,21,700,ORANGE,{al:'center',ltr:true})});
// subjects
const th=70+cells.length*RH;box(60,730,1120,th+18,30,'#fff',true);x.save();x.beginPath();x.roundRect(60,730,1120,th+18,30);x.clip();x.fillStyle=NAVY;x.fillRect(60,730,1120,70);x.restore();
const cols=r.mid?{score:560,state:170}:{score:560,letter:405,pts:295,state:160};tx('المادة',1080,766,23,700,'#fff');tx(r.mid?'الدرجة':'الدرجة النهائية',cols.score,766,23,700,'#fff',{al:'center'});if(!r.mid){tx('التقدير',cols.letter,766,23,700,'#fff',{al:'center'});tx('النقاط',cols.pts,766,23,700,'#fff',{al:'center'})}tx('الحالة',cols.state,766,23,700,'#fff',{al:'center'});
let y=800,n=0;cells.forEach((q,i)=>{const m=y+RH/2;if(q.t){x.fillStyle='#e8f0fd';x.fillRect(60,y,1120,RH);tx(q.t,1140,m,23,800,NAVY);n=0;y+=RH;return}
const[lab,fg,bg]=K[q.state],mark=q.state==='failed'?'#d4566a':q.state==='recorded'?'#5b83cf':'#3f9d69';
box(1104,m-20,40,40,20,'#eef2fa');tx(String(++n),1124,m+1,20,800,NAVY,{al:'center',ltr:true});
tx(q.subject,1080,q.code||q.hours?m-13:m,25,800,INK,{max:400});if(q.code||q.hours){const h=q.hours?q.hours+' ساعات':'';tx([q.code&&'\u2066'+q.code+'\u2069',h].filter(Boolean).join(' · '),1080,m+20,18,600,MUTE)}
if(q.score==null)tx('—',cols.score,m,26,700,MUTE,{al:'center'});else{tx(`${q.score} / ${q.max}`,cols.score,m-9,26,800,INK,{al:'center',ltr:true});box(cols.score-60,m+17,120,7,3.5,'#e4e9f3');if(q.pct>0){const w=Math.max(7,1.2*q.pct);box(cols.score+60-w,m+17,w,7,3.5,mark)}}
if(!r.mid){if(q.letter){box(cols.letter-34,m-23,68,46,14,bg);tx(q.letter,cols.letter,m+1,25,900,fg,{al:'center',ltr:true})}else tx('—',cols.letter,m,26,700,MUTE,{al:'center'});tx(q.points==null?'—':q.points.toFixed(1),cols.pts,m,25,700,INK,{al:'center',ltr:true})}
box(cols.state-56,m-20,112,40,20,bg);tx(lab,cols.state,m+1,20,700,fg,{al:'center'});
y+=RH;if(i<cells.length-1){x.fillStyle=LINE;x.fillRect(90,y-1,1060,2)}});
// closing message
y+=54;const F=r.failed.length,says=[];
if(r.level==='attention')says.push(`معدلك ${fmt(r.cgpa)}، تحت الـ ${o.target.toFixed(1)}. الوضع ده خطر على موقفك الدراسي، ومينفعش يتأجل.`,'روح لمرشدك الأكاديمي الأسبوع ده، وابدأ من النهارده.');
if(F)says.push(`عندك ${subjects(F)} تحت حد النجاح. اسأل شؤون الطلاب عن إمكانية التسجيل في الفصل الصيفي.`);
if(r.blocked.length)says.push(`عندك ${r.blocked.length===2?'مادتين محجوبتين':subjects(r.blocked.length)+' محجوبة'}، ومش داخلة في المعدل.`);
if(r.unpaid)says.push('فيه مستحقات مالية لسه متسددتش، راجع الحسابات.');
if(r.missing.length)says.push('فيه مواد لسه مالهاش درجة، ومش داخلة في المعدل.');
if(r.mid)says.push('دي درجات منتصف الفصل، والتقدير بيظهر بعد الامتحان النهائي.');
const good=!F&&(r.level==='excellent'||r.level==='good'),danger=r.level==='attention',head=danger?'خد بالك! معدلك في منطقة الخطر ⚠️':good?'برافو عليك! 🎉':F?'خلينا نلحق الموضوع ❤️':'ملاحظات';if(good)says.unshift('مجهودك باين في نتيجتك، كمّل بنفس الحماس.');
const mh=86+says.length*38;box(60,y,1120,mh,28,danger?'#a3162c':good?'#e3f5ea':'#fff4e6');tx(head,1140,y+42,29,900,danger?'#fff':good?'#17693a':'#94480a');says.forEach((s,i)=>tx(s,1140,y+86+i*38,22,600,danger?'#fff':INK,{max:1050}));
// footer
x.fillStyle=NAVY;x.fillRect(0,H-96,W,96);x.fillStyle=ORANGE;x.fillRect(0,H-102,W,6);tx('Be Ready... Achieve More',60,H-48,25,800,GOLD,{al:'left',ltr:true});
const day=new Date().toLocaleDateString('en-GB');tx(`نسخة للاطلاع من بوابة النتائج · \u2066${day}\u2069${st.demo?' · بيانات تجريبية':''}`,1180,H-48,20,600,'#dfe6f5');
const d=new jspdf.jsPDF({unit:'mm',format:[210,210*H/W],compress:true});d.addImage(c.toDataURL('image/jpeg',.93),'JPEG',0,0,210,210*H/W);d.save(st.code+'.pdf');T.textContent='تم التحميل ✓'}
catch(e){console.error(e);T.textContent='حصلت مشكلة، جرّب تاني'}B.disabled=false}
