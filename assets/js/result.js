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
else render(st,calc(st));

function render(st,r){const P=policy(),ic=n=>`<i data-lucide="${n}"></i>`,badge=(c,i,t)=>`<span class="badge ${c}">${ic(i)}${t}</span>`,dash='—';
const pay=r.unpaid?['warnb','circle-alert','غير مسدد']:['ok','circle-check','مسدد'];
const ST={passed:['ok','check','ناجح'],failed:['bad','x','راسب'],blocked:['warnb','lock','محجوبة'],absent:['','user-x','غائب'],ungraded:['','clock','لم تُرصد'],recorded:['info','clipboard-check','مرصودة']};
const LV={excellent:['ok','award','ممتاز'],good:['info','thumbs-up','جيد'],attention:['bad','trending-up','المعدل محتاج اهتمام']};
const conds=[r.level&&badge(LV[r.level][0],LV[r.level][1],'التقدير التراكمي: '+esc(r.cumName)),r.level==='attention'&&badge(...LV.attention),r.failed.length&&badge('bad','book-open','مواد رسوب: '+r.failed.length),r.blocked.length&&badge('warnb','lock','مواد محجوبة: '+r.blocked.length),r.missing.length&&badge('','clock','نتيجة غير مكتملة'),!r.level&&badge('','clock',r.mid?'أعمال منتصف الفصل':'المعدل لم يُحسب بعد')].filter(Boolean).join('');
const maxPts=(DB.scale||SCALE).reduce((a,g)=>Math.max(a,g[2]),0);
const N=notices(r),R=recommend(r),nf=r.graded&&!r.mid,title=r.mid?'نتيجة منتصف الفصل':'نتيجتك الدراسية';
// Ring: GPA out of the scale maximum (with the target marked), or the midterm percentage. Empty when there is nothing to show.
const C=2*Math.PI*84,ringVal=r.hold?null:r.mid?(r.pct==null?null:r.pct/100):r.cgpa==null?null:r.cgpa/maxPts,ta=P.targetGpa/maxPts*2*Math.PI;
const mark=!r.mid&&!r.hold?`<line x1="${100+72*Math.sin(ta)}" y1="${100-72*Math.cos(ta)}" x2="${100+97*Math.sin(ta)}" y2="${100-97*Math.cos(ta)}" class="tick"/>`:'';
const ringTxt=r.hold?ic('lock')+'<small>محجوبة</small>':r.mid?`<strong>${r.pct==null?dash:Math.round(r.pct*10)/10+'%'}</strong><small>${r.max?r.total+' من '+r.max:'مفيش درجات'}</small>`:`<strong>${fmt(r.cgpa)}</strong><small>${r.cumName?esc(r.cumName):'من '+maxPts.toFixed(1)}</small>`;
const ring=`<div class="ring ${r.level||''}" role="img" aria-label="${r.hold?'النتيجة محجوبة':r.mid?'نسبة منتصف الفصل '+(r.pct==null?'غير متاحة':Math.round(r.pct*10)/10+'%'):`المعدل التراكمي ${fmt(r.cgpa)} من ${maxPts}، والمستهدف ${P.targetGpa.toFixed(1)}`}"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="84" class="tr"/>${ringVal?`<circle cx="100" cy="100" r="84" class="fl" stroke-dasharray="${ringVal*C} ${C}" transform="rotate(-90 100 100)"/>`:''}${mark}</svg><div class="in">${ringTxt}</div></div>`;
const ringNote=r.hold?'النتيجة هتظهر بعد فك الحجب.':r.mid?'المعدل بيتحسب بعد الامتحان النهائي.':r.cgpa==null?'مفيش درجات كفاية لحساب المعدل.':r.cgpa>=P.targetGpa?`وصلت للمعدل المستهدف (${P.targetGpa.toFixed(1)})`:`ناقصك ${fmt(P.targetGpa-r.cgpa)} عشان توصل للمستهدف (${P.targetGpa.toFixed(1)})`;
const tile=(c,i,k,v,s)=>`<div class="tile ${c}">${ic(i)}<div><span class="k">${k}</span><strong class="v">${v}</strong><span class="s">${s}</span></div></div>`;
const best=r.rows.filter(g=>g.pct!=null).sort((a,b)=>b.pct-a.pct)[0],got=r.rows.filter(g=>g.score!=null).length;
const tiles=[tile(pay[0],'wallet','حالة السداد',pay[2],r.unpaid?'راجع الحسابات':'مفيش مستحقات مسجلة'),
r.mid?tile('','clipboard-check','مواد ليها درجة',`${got} <small>من ${r.rows.length}</small>`,r.missing.length?'فيه مواد مسجل فيها غياب':r.blocked.length?'الباقي محجوب':'كل درجاتك مرصودة'):tile('','trending-up','التقدير الفصلي',r.termName?esc(r.termName):dash,r.termGpa==null?TERM:'المعدل الفصلي '+fmt(r.termGpa)),
r.mid&&!r.hold?tile('','star','أعلى درجة',best?`${best.score} <small>من ${best.max}</small>`:dash,best?esc(best.subject):'لسه مفيش درجات'):tile('','award','التقدير التراكمي',r.cumName?esc(r.cumName):dash,r.cgpa==null?'هيظهر بعد فك الحجب':'المعدل التراكمي '+fmt(r.cgpa)),r.hold||r.mid?'':tile(nf&&r.failed.length?'bad':nf?'ok':'','book-open','مواد رسوب',nf?r.failed.length:dash,nf?(r.failed.length?'محتاجة خطة إعادة':'مفيش مواد رسوب'):'هتظهر بعد فك الحجب'),
r.hold||r.mid||r.blocked.length?tile(r.blocked.length?'warnb':'','lock','مواد محجوبة',r.blocked.length,r.blocked.length?'الحجب مش رسوب':'كل موادك متاحة'):''].filter(Boolean);
const note=n=>`<article class="note ${n.tone}" data-note="${n.id}">${ic(n.icon)}<div><h3>${n.title}</h3>${n.html}</div></article>`;
const table=(rows,mid)=>`<table class="stack${mid?' mid':''}"><thead><tr><th scope="col">المادة</th><th scope="col">${mid?'درجة منتصف الفصل':'الدرجة النهائية'}</th>${mid?'':'<th scope="col">التقدير</th><th scope="col">النقاط</th>'}<th scope="col">السداد</th><th scope="col">الحالة</th></tr></thead><tbody>${rows.map(g=>`<tr class="is${g.state}">
<td class="subj"><b>${esc(g.subject)}</b>${g.code||g.hours?`<small>${[g.code&&`<span class="ltr">${esc(g.code)}</span>`,g.hours&&g.hours+(g.hours===2?' ساعة':' ساعات')].filter(Boolean).join(' · ')}</small>`:''}${g.parts?`<small class="parts">منتصف ${g.parts[0]} · أعمال ${g.parts[1]} · نهائي ${g.nofinal?'غائب':g.parts[2]}</small>`:''}</td>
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
${N.length?`<aside class="notes" aria-label="تنبيهات ونصايح"><h2>${N.some(n=>n.tone==='red'||n.tone==='orange')?'محتاج تاخد بالك من':'ليك عندنا'}</h2>${N.map(note).join('')}</aside>`:''}
<div class="mainc"><section class="panel${r.hold?' held':''}"><header><h2>نتائج المواد</h2><span>${subjects(r.rows.length)}</span></header>${table(r.rows,r.mid)}
${r.hold?'':`<div class="strip">${totals.map(([k,v])=>`<div>${k}<strong>${v}</strong></div>`).join('')}</div>`}</section>
${R?note({tone:'blue',icon:'lightbulb',id:'tips',...R}):''}
${r.blocked.length&&!r.hold?`<section class="sec"><h2>المواد المحجوبة</h2><div class="locks">${r.blocked.map(b=>`<article class="lock">${ic('lock')}<div><h3>${esc(b.subject)}</h3><span class="badge">${ic('lock')}محجوبة</span></div><p>${esc(blockText(b.reason))}</p></article>`).join('')}</div></section>`:''}
${r.past.length&&!r.hold?`<details class="panel"><summary>الفصول السابقة الداخلة في المعدل التراكمي</summary>${r.past.map(t=>`<h3>${esc(t.term)} <span>المعدل الفصلي ${fmt(t.gpa)}${t.gpa==null?'':' · '+esc(gpaName(t.gpa))}</span></h3>${table(t.rows)}`).join('')}</details>`:''}
${r.hold?'':`<p class="foot-note">حالة السداد مسجلة للطالب كله، مش لكل مادة لوحدها.${r.cgpa==null?'':` المعدل ${r.countedHours?`محسوب على ${r.countedHours} ساعة معتمدة`:'محسوب بنفس الوزن لكل المواد'}${r.blocked.length||r.missing.length?'، من غير المواد المحجوبة أو اللي مالهاش درجة':''}.`}</p>`}</div></div>`;
O.querySelectorAll('[data-ask]').forEach(b=>b.onclick=()=>ask(st,r));
if(!r.hold){$('pdf').hidden=false;$('pdf').onclick=()=>pdf(st,r,{title,info,ST,pay:pay[2],LV})}
icons()}

function ask(st,r){const D=$('ask');D.innerHTML=askContent(st,r);icons();D.showModal();$('shut').onclick=()=>D.close();D.onclick=e=>{if(e.target===D)D.close()};
$('copy').onclick=async()=>{const t=$('askM'),s=$('copy').querySelector('span');let ok=false;try{await navigator.clipboard.writeText(t.value);ok=true}catch(e){t.select();try{ok=document.execCommand('copy')}catch(_){}}s.textContent=ok?'اتنسخت ✓':'النص متحدد، انسخه يدوياً'}}

const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)});
// Drawn on canvas so the browser shapes Arabic correctly, then embedded in the PDF.
async function pdf(st,r,o){const B=$('pdf'),T=B.querySelector('span');B.disabled=true;T.textContent='بنجهّز الملف…';
try{if(!window.jspdf)await script('assets/vendor/jspdf.umd.min.js');if(typeof LOGO==='undefined')await script('assets/js/logo.js');
await Promise.all([document.fonts.load('700 28px Cairo','نتيجة A1'),document.fonts.load('400 28px Cairo','نتيجة A1')]);
const heads=['#','المادة','الدرجة','التقدير','النقاط','السداد','الحالة'],xs=[1170,1115,600,460,365,270,145],ws=[50,440,120,90,90,110,130];
const past=r.past.flatMap(t=>[{t:t.term+' (معدل الفصل '+fmt(t.gpa)+')'},...t.rows]),cells=[...r.rows,...past];
const c=document.createElement('canvas'),x=c.getContext('2d');c.width=1240;c.height=Math.max(1754,1050+cells.length*56);x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
const img=new Image();img.src=LOGO;await img.decode();x.drawImage(img,60,30,190,190);x.direction='rtl';x.textAlign='right';x.fillStyle='#12275a';
const line=(t,y,f,px=1180,w=1100)=>{x.font=f+' Cairo,Tahoma';x.fillText(t,px,y,w)};
line('معاهد TFM قنا',90,'900 44px',1180,800);line(o.title,145,'700 32px',1180,800);let y=265;
[['اسم الطالب',st.name],...o.info.filter(([,v])=>v!=='—')].forEach(([k,v],i)=>{line(k+': \u2068'+v+'\u2069',y+Math.floor(i/2)*48,'600 26px',i%2?580:1180,540)});y+=190;
const row=(a,f,col='#17233f')=>{x.fillStyle=col;x.font=f+' Cairo,Tahoma';a.forEach((v,i)=>x.fillText(String(v),xs[i],y,ws[i]))};
x.fillStyle='#12275a';x.fillRect(50,y-38,1140,56);row(heads,'700 25px','#fff');y+=58;
let n=0;cells.forEach(g=>{if(g.t){x.fillStyle='#e8f0fd';x.fillRect(50,y-38,1140,54);x.fillStyle='#12275a';line(g.t,y,'700 25px');y+=56;n=0;return}
row([++n,g.subject,g.score==null?'—':'\u2066'+g.score+' / '+g.max+'\u2069',g.letter?'\u2066'+g.letter+'\u2069':'—',g.points==null?'—':g.points.toFixed(1),o.pay,o.ST[g.state][2]],'500 24px',g.state==='failed'?'#ad2438':g.state==='blocked'?'#94480a':'#17233f');x.fillStyle='#e1e6f0';x.fillRect(50,y+17,1140,2);y+=56});
y+=36;x.fillStyle='#12275a';[['المعدل الفصلي',fmt(r.termGpa)+(r.termName?' ('+r.termName+')':'')],['المعدل التراكمي',fmt(r.cgpa)+(r.cumName?' ('+r.cumName+')':'')],['المجموع',r.max?'\u2066'+r.total+' / '+r.max+'\u2069':'—'],['النسبة',r.pct==null?'—':r.pct.toFixed(2)+'%'],['ساعات محسوبة',r.countedHours??'—'],['الحالة',[r.level==='attention'&&o.LV.attention[2],r.failed.length&&'مواد رسوب: '+r.failed.length,r.blocked.length&&'مواد محجوبة: '+r.blocked.length,r.mid&&'أعمال منتصف الفصل'].filter(Boolean).join('، ')||(r.level?'مفيش مواد رسوب':'غير مكتملة')]].forEach(([k,v],i)=>line(k+': '+v,y+Math.floor(i/2)*50,'700 27px',i%2?580:1180,540));
if(st.demo)line('بيانات تجريبية لطالب غير حقيقي',y+170,'600 24px');
const d=new jspdf.jsPDF({unit:'px',format:[c.width,c.height],hotfixes:['px_scaling']});d.addImage(c.toDataURL('image/jpeg',.92),'JPEG',0,0,c.width,c.height);d.save(st.code+'.pdf');T.textContent='تم التحميل ✓'}
catch(e){console.error(e);T.textContent='حصلت مشكلة، جرّب تاني'}B.disabled=false}
