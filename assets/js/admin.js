const open_=()=>{$('login').hidden=true;$('panel').hidden=false;draw()};
$('login').onsubmit=e=>{e.preventDefault();if($('pw').value==='tfm-demo'){try{sessionStorage.setItem('adm',1)}catch(e){}open_()}else alert('كلمة المرور غير صحيحة')};
const holds={PAYMENT:'محجوبة (مالي)',ADMIN:'محجوبة (إداري)'};
function draw(){const all=visible(),real=all.filter(x=>!x.demo),s=real.length?real:all,g=s.map(x=>calc(x).cgpa).filter(v=>v!=null);
$('stats').innerHTML=[['الطلاب',s.length],['مسددون',s.filter(x=>x.payment==='Paid').length],['نتائج محجوبة',s.filter(x=>x.hold).length],['متوسط المعدل',fmt(g.length?g.reduce((a,v)=>a+v,0)/g.length:null)],['طلاب تجريبيون',all.length-real.length],['حالة النشر',DB.published?'منشورة':'غير منشورة']].map(([k,v])=>`<div>${k}<strong>${v}</strong></div>`).join('');
$('pub').textContent=DB.published?'إلغاء النشر':'نشر النتائج';$('ap').value=DB.aPlus;const q=$('q').value.trim().toLowerCase();
$('list').innerHTML='<thead><tr><th>الكود</th><th>الاسم</th><th>السداد</th><th>النتيجة</th><th>الفصلي</th><th>التراكمي</th><th>رسوب</th><th>محجوب</th><th></th></tr></thead><tbody>'+all.filter(x=>(x.code+x.name).toLowerCase().includes(q)).map(x=>{const r=calc(x);return`<tr><td>${esc(x.code)}</td><td>${esc(x.name)}${x.demo?' <span class="badge info">تجريبي</span>':''}</td><td><span class="badge ${r.unpaid?'warnb">غير مسدد':'ok">مسدد'}</span></td><td>${x.hold?`<span class="badge">${esc(holds[x.hold]||x.hold)}</span>`:'ظاهرة'}</td><td>${fmt(r.termGpa)}${r.termName?' · '+esc(r.termName):''}</td><td>${fmt(r.cgpa)}${r.cumName?' · '+esc(r.cumName):''}</td><td>${r.mid||!r.graded?'—':r.failed.length}</td><td>${r.blocked.length}</td><td><a href="result.html?preview=1&code=${encodeURIComponent(x.code)}">معاينة</a></td></tr>`}).join('')+'</tbody>';
const P=policy();$('pTarget').value=P.targetGpa;$('pExc').value=P.excellentGpa;$('pPass').value=P.passPercent??'';$('pRep').value=P.repeat}
['pTarget','pExc','pPass','pRep'].forEach(id=>$(id).onchange=()=>{const t=+$('pTarget').value,e=+$('pExc').value,raw=$('pPass').value.trim(),p=raw===''?null:+raw;
if(!(t>0&&t<=4&&e>t&&e<=4)||(p!==null&&!(p>=0&&p<=100))){$('rmsg').textContent='قيمة غير صالحة: لازم «Excellent» يكون أعلى من المستهدف، والنسبة بين 0 و100. لم يتم الحفظ.';return}
DB.policy={...DB.policy,targetGpa:t,excellentGpa:e,passPercent:p,repeat:$('pRep').value};save();draw();$('rmsg').textContent='اتحفظت القواعد ✓'});
$('q').oninput=draw;$('pub').onclick=()=>{DB.published=!DB.published;save();draw()};
$('ap').onchange=()=>{const v=+$('ap').value;if(v>93&&v<=100){DB.aPlus=v;save()}draw()};
// The one data file: a row per student. Columns are found by their titles, so their order can change and subjects can be added.
function merged(ws){const R=XLSX.utils.sheet_to_json(ws,{header:1,defval:''}),T=v=>String(v??'').trim(),hi=R.findIndex(r=>r.some(c=>T(c)==='كود الطالب')),errs=[],students=[];
if(hi<0)return{errs:['عمود «كود الطالب» غير موجود'],students};const h=R[hi].map(T),col=(...n)=>h.findIndex(x=>n.includes(x)),C=col('كود الطالب'),N=col('اسم الطالب'),P=col('حالة السداد','الحالة المالية'),L=col('المستوى'),O=col('الكود القديم');
if(N<0||P<0)return{errs:['عمود «اسم الطالب» أو «حالة السداد» غير موجود'],students};
const subs=h.map((x,j)=>j).filter(j=>h[j]&&![C,N,P,L,O].includes(j)&&h[j]!=='م'&&!h[j].startsWith('المجموع')),seen=new Map();
R.slice(hi+1).forEach((r,i)=>{const code=T(r[C]).toUpperCase(),w='صف '+(hi+i+2)+': ',name=T(r[N]),pay=T(r[P]),old=O<0?'':T(r[O]).toUpperCase();if(!code){if(name)errs.push(w+'كود الطالب ناقص');return}
if(!/^[A-Z0-9-]{3,20}$/.test(code))errs.push(w+'كود غير صالح '+code);if(!name)errs.push(w+'اسم الطالب ناقص');if(seen.has(code))errs.push(w+'كود مكرر '+code);seen.set(code,w);
if(pay!=='مسدد'&&pay!=='غير مسدد')errs.push(w+'حالة السداد لازم تكون «مسدد» أو «غير مسدد»');
const grades=[];subs.forEach(j=>{const v=T(r[j]);if(!v)return;const score=v==='غائب'?null:+v;if(score!==null&&!(score>=0&&score<=20))errs.push(w+'درجة غير صالحة في '+h[j]);grades.push({subject:h[j],score,max:20,hours:null})});
if(!grades.length)errs.push(w+'مفيش ولا درجة');
students.push({code,...(old&&old!==code?{old}:{}),name,level:L<0?'—':T(r[L])||'—',payment:pay==='مسدد'?'Paid':'Unpaid',hold:pay==='مسدد'?null:'PAYMENT',grades})});
const olds=new Map();students.forEach(s=>{if(!s.old)return;const x=students.find(o=>o!==s&&o.code===s.old);if(x||olds.has(s.old))errs.push(`الكود القديم ${s.old} مستخدم لطالب تاني`);olds.set(s.old,1)});
if(!students.length)errs.push('لا يوجد طلاب');return{errs,students,scale:SCALE,midterm:true}}
// Current workbook: sheets الطلاب + الدرجات + اللائحة. Only the yellow input columns are read; results are recalculated here.
function regulated(wb){const T=v=>String(v??'').trim(),errs=[],table=n=>{const R=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:''}),h=R[3].map(T);return R.slice(4).map((r,i)=>({w:`${n} صف ${i+5}: `,g:k=>{const j=h.indexOf(k);return j<0?'':T(r[j])}}))};
if(!wb.Sheets['اللائحة'])return{errs:['ورقة «اللائحة» مفقودة'],students:[]};
const K=table('اللائحة'),band=(a,...b)=>K.filter(x=>x.g(a)!==''&&x.g(b[0])!=='').map(x=>[+x.g(a),x.g(b[0]),...(b[1]?[+x.g(b[1])]:[])]).sort((a,b)=>b[0]-a[0]),scale=band('من نسبة %','التقدير','النقاط'),names=band('من معدل','تقدير المعدل'),rule=k=>(K.find(x=>x.g('القاعدة')===k)||{g:()=>''}).g('القيمة'),cur=rule('الفصل الحالي'),target=+rule('المعدل المستهدف');
if(!scale.length||scale.at(-1)[0]!==0||scale.some(g=>!g[1]||isNaN(g[0])||isNaN(g[2])))errs.push('اللائحة: سلم التقديرات غير صالح (لازم يبدأ من 0)');if(!names.length||names.at(-1)[0]!==0||names.some(n=>isNaN(n[0])||!n[1]))errs.push('اللائحة: تقديرات المعدل غير صالحة (لازم تبدأ من 0)');if(!cur)errs.push('اللائحة: الفصل الحالي ناقص');if(!(target>0&&target<=4))errs.push('اللائحة: المعدل المستهدف غير صالح');
const map=new Map();table('الطلاب').forEach(({w,g})=>{const code=g('كود الطالب').toUpperCase(),name=g('اسم الطالب'),pay=g('حالة السداد'),show=g('ظهور النتيجة'),old=g('الكود القديم').toUpperCase();if(!code){if(name)errs.push(w+'كود الطالب ناقص');return}
if(!/^[A-Z0-9-]{3,20}$/.test(code))errs.push(w+'كود غير صالح '+code);if(map.has(code))errs.push(w+'كود مكرر '+code);if(!name)errs.push(w+'اسم الطالب ناقص');if(pay!=='مسدد'&&pay!=='غير مسدد')errs.push(w+'حالة السداد لازم تكون «مسدد» أو «غير مسدد»');if(!['','ظاهرة','محجوبة'].includes(show))errs.push(w+'ظهور النتيجة: فاضية أو «ظاهرة» أو «محجوبة»');
const paid=pay==='مسدد';map.set(code,{code,...(old&&old!==code?{old}:{}),name,level:g('الفرقة')||'—',payment:paid?'Paid':'Unpaid',hold:show==='ظاهرة'?null:!paid?'PAYMENT':show==='محجوبة'?'ADMIN':null,...(g('النوع')==='تجريبي'?{demo:true}:{}),raw:[]})});
const seen=new Set();table('الدرجات').forEach(({w,g})=>{const code=g('كود الطالب').toUpperCase(),subject=g('المادة'),term=g('الفصل الدراسي');if(!code){if(subject)errs.push(w+'كود الطالب ناقص');return}
const s=map.get(code);if(!s)return errs.push(w+'الكود '+code+' مش موجود في ورقة الطلاب');if(!subject||!term)return errs.push(w+'المادة أو الفصل ناقص');
const k=[code,term,subjectKey(subject)].join('|');if(seen.has(k))errs.push(w+'مادة مكررة في نفس الفصل');seen.add(k);const hours=+g('الساعات المعتمدة');if(!(hours>0))errs.push(w+'الساعات المعتمدة غير صالحة');
const mk=(k,max,words=[])=>{const v=g(k);if(!v||words.includes(v))return v;if(!(+v>=0&&+v<=max)){errs.push(w+`${k}: رقم من 0 إلى ${max}`);return''}return+v};
const m=mk('منتصف الفصل (20)',20,['غائب']),a=mk('أعمال الفصل (30)',30),f=mk('النهائي (50)',50,['غائب','عذر']),b=g('حجب المادة'),rs=g('سبب الحجب');if(b&&b!=='محجوبة')errs.push(w+'حجب المادة: فاضية أو «محجوبة»');
if(typeof f==='number'&&(m===''||a===''))errs.push(w+'درجة النهائي مكتوبة ودرجة منتصف الفصل أو أعمال الفصل ناقصة');
s.raw.push({term,m,a,f,final:f!=='',g:{subject,hours,...(b?{status:'blocked',reason:{'مالي':'PAYMENT','إداري':'ADMIN'}[rs]||rs}:{})}})});
const num=v=>typeof v==='number'?v:0;
const students=[...map.values()].map(({raw,...s})=>{const now=raw.filter(x=>x.term===cur),past=raw.filter(x=>x.term!==cur),mid=!now.some(x=>x.final||x.g.status);
const full=x=>x.g.status?{...x.g,score:null,max:100}:x.f===''||x.f==='عذر'?{...x.g,score:null,max:100,status:'ungraded'}:{...x.g,score:+(num(x.m)+num(x.a)+num(x.f)).toFixed(2),max:100,parts:[num(x.m),num(x.a),num(x.f)],...(x.f==='غائب'?{status:'nofinal'}:{})};
const half=x=>({...x.g,score:typeof x.m==='number'?x.m:null,max:20,...(x.m===''?{status:'ungraded'}:{})}),history=[];past.forEach(x=>{let h=history.find(t=>t.term===x.term);if(!h)history.push(h={term:x.term,grades:[]});h.grades.push(full(x))});
if(!now.length)errs.push('مفيش مواد في الفصل الحالي للطالب '+s.code);return{...s,mode:mid?'midterm':'final',grades:now.map(mid?half:full),...(history.length?{history}:{})}});
students.forEach(s=>{if(s.old&&students.some(o=>o!==s&&(o.code===s.old||o.old===s.old)))errs.push(`الكود القديم ${s.old} مستخدم لطالب تاني`)});if(!students.length)errs.push('لا يوجد طلاب');
return{errs,students,scale,names,policy:{targetGpa:target},midterm:false}}
function parse(wb){if(wb.Sheets['الطلاب']&&wb.Sheets['الدرجات'])return regulated(wb);if(wb.Sheets['البيانات'])return merged(wb.Sheets['البيانات']);const errs=[],sheet=n=>wb.Sheets[n]?XLSX.utils.sheet_to_json(wb.Sheets[n],{defval:''}):(errs.push('ورقة مفقودة: '+n),[]);
const S=sheet('Students'),G=sheet('Grades'),K=sheet('GradeScale'),txt=v=>String(v??'').trim(),code=v=>txt(v).toUpperCase(),map=new Map();
// New columns: Payment_Status + Result_Hold. Old files with Financial_Status (CLEARED/BLOCKED) still work.
S.forEach((r,i)=>{const c=code(r.Student_Code),w='Students صف '+(i+2)+': ',old=code(r.Financial_Status),pay=code(r.Payment_Status)||(old==='CLEARED'?'PAID':old==='BLOCKED'?'UNPAID':''),hold=code(r.Result_Hold)||(!code(r.Payment_Status)&&old==='BLOCKED'?'PAYMENT':'NONE');
if(!c||!txt(r.Student_Name)||!txt(r.Level))errs.push(w+'بيانات ناقصة');else if(!/^[A-Z0-9-]{3,20}$/.test(c))errs.push(w+'كود غير صالح');else if(map.has(c))errs.push(w+'كود مكرر '+c);
if(pay!=='PAID'&&pay!=='UNPAID')errs.push(w+'Payment_Status يجب أن تكون Paid أو Unpaid');if(!['NONE','PAYMENT','ADMIN'].includes(hold))errs.push(w+'Result_Hold يجب أن تكون NONE أو PAYMENT أو ADMIN');map.set(c,{code:c,name:txt(r.Student_Name),level:txt(r.Level),payment:pay==='PAID'?'Paid':'Unpaid',hold:hold==='NONE'?null:hold,grades:[],history:[]})});
const seen=new Set();G.forEach((r,i)=>{const c=code(r.Student_Code),sub=txt(r.Subject),w='Grades صف '+(i+2)+': ',n=k=>txt(r[k])===''?NaN:Number(r[k]),score=n('Score'),max=n('Max_Score'),hours=n('Credit_Hours');
if(!map.has(c))return errs.push(w+'كود غير موجود في Students');if(!sub)return errs.push(w+'اسم المادة ناقص');
const term=txt(r.Term),stt=code(r.Subject_Status),k=[c,term,subjectKey(sub)].join('|');if(seen.has(k))errs.push(w+'مادة مكررة في نفس الفصل');seen.add(k);
if(stt&&!['BLOCKED','UNGRADED'].includes(stt))errs.push(w+'Subject_Status يجب أن تكون فارغة أو BLOCKED أو UNGRADED');
if(!(max>0&&hours>0)||(stt?!isNaN(score)&&!(score>=0&&score<=max):!(score>=0&&score<=max)))errs.push(w+'درجة أو ساعات غير صالحة');
const s=map.get(c),rs=txt(r.Block_Reason),g={subject:sub,score:stt||isNaN(score)?null:score,max,hours};if(stt==='BLOCKED'){g.status='blocked';g.reason=['PAYMENT','ADMIN'].includes(rs.toUpperCase())?rs.toUpperCase():rs}else if(stt)g.status='ungraded';
if(!term)s.grades.push(g);else{let h=s.history.find(x=>x.term===term);if(!h)s.history.push(h={term,grades:[]});h.grades.push(g)}});
map.forEach(s=>s.grades.length||errs.push('لا توجد درجات للطالب '+s.code));if(!map.size)errs.push('لا يوجد طلاب');
const scale=K.map(r=>[Number(r.Minimum_Percentage),txt(r.Letter_Grade),Number(r.Grade_Points)]).sort((a,b)=>b[0]-a[0]);
if(!scale.length||scale.at(-1)[0]!==0||scale.some(g=>!g[1]||isNaN(g[0]+g[2])))errs.push('GradeScale غير صالح (يجب أن يبدأ من 0)');
return{errs,students:[...map.values()],scale}}
async function load(f){if(!f)return;const P=$('preview');try{if(!window.XLSX)throw 0;const d=parse(XLSX.read(await f.arrayBuffer()));
if(d.errs.length){P.innerHTML='<p class="err">'+d.errs.slice(0,30).map(esc).join('\n')+'</p>';return}
P.innerHTML=`<div class="card">ملف صحيح: ${d.students.length} طالب<p>${d.students.slice(0,5).map(s=>esc(s.code+' - '+s.name)).join('<br>')}</p><div class="row"><button id="okjs" class="primary">اعتماد ونشر وتحميل data.js</button><button id="ok">اعتماد للمراجعة بس</button></div></div>`;
const use=()=>{const a=d.scale.find(g=>g[1]==='A+');DB={schema:2,published:false,policy:{...DB.policy,...d.policy},midterm:d.midterm,aPlus:a?(a[0]===97.01?97:a[0]):97,scale:d.scale,names:d.names,students:d.students};save();draw();P.textContent='تم الاستيراد. راجع ثم انشر.'};$('ok').onclick=use;$('okjs').onclick=()=>{use();DB.published=true;save();draw();$('js').click();P.innerHTML='<p class="card">نزل ملف <b class="ltr">data.js</b>. حطيه مكان الملف القديم في <b class="ltr">assets/js</b> وافتحي البوابة من جديد.</p>'}}catch(e){P.innerHTML='<p class="err">تعذر قراءة الملف أو تحميل مكتبة Excel.</p>'}}
$('file').onchange=e=>{load(e.target.files[0]);e.target.value=''};const D=$('drop');
D.ondragover=e=>{e.preventDefault();D.classList.add('over')};D.ondragleave=()=>D.classList.remove('over');D.ondrop=e=>{e.preventDefault();D.classList.remove('over');load(e.dataTransfer.files[0])};
const book=(sheets,name)=>{if(!window.XLSX)return alert('مكتبة Excel لم تُحمّل');const wb=XLSX.utils.book_new();for(const[n,r]of Object.entries(sheets))XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(r),n);XLSX.writeFile(wb,name)};
$('xls').onclick=()=>book({Results:DB.students.map(s=>{const r=calc(s);return{Student_Code:s.code,Student_Name:s.name,Payment_Status:s.payment,Result_Hold:s.hold||'NONE',Semester_GPA:r.termGpa??'',Semester_Grade:r.termName||'',CGPA:r.cgpa??'',Cumulative_Grade:r.cumName||'',Percentage:r.pct==null?'':r.pct.toFixed(2),General_Grade:r.general||'',Failed_Subjects:r.failed.length,Blocked_Subjects:r.blocked.length}})},'TFM_results.xlsx');
// Blocked and unpublished grades are never written to the public file.
const publicCopy=s=>{const f=g=>({...g,parts:undefined,...(s.hold||g.status==='blocked'?{score:null}:{})});return{...s,grades:s.grades.map(f),...(s.history?{history:s.history.map(t=>({...t,grades:t.grades.map(f)}))}:{})}};
// One student per line, so the file stays easy to search.
const rows=o=>{const{students,...h}=o;return JSON.stringify(h).slice(0,-1)+',"students":[\n'+students.map(s=>JSON.stringify(s)).join(',\n')+'\n]}'};
$('js').onclick=()=>{const out={...DB,students:DB.published?DB.students.map(publicCopy):[]},a=document.createElement('a');
a.href=URL.createObjectURL(new Blob(['const SEED='+rows(out)+';\n'],{type:'text/javascript'}));a.download='data.js';a.click()};
try{if(sessionStorage.getItem('adm'))open_()}catch(e){}
