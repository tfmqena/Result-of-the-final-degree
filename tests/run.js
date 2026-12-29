// اختبار المحرك الأكاديمي على البيانات التجريبية والفعلية:  node tests/run.js
const fs=require('fs'),path=require('path'),vm=require('vm'),A=path.join(__dirname,'../assets/js/');
const stub={getItem:()=>null,setItem(){},removeItem(){}};
function boot(){const c=vm.createContext({console,sessionStorage:stub,document:{getElementById:()=>null},location:{},window:{},alert(){}});
vm.runInContext(['config','data','core','academic','advisor'].map(f=>fs.readFileSync(A+f+'.js','utf8')).join('\n')+';globalThis.T={CONFIG,SEED,gpaName,migrate,calc,notices,recommend,findStudent,setDB:d=>DB=d,blockText,evaluate}',c);return c.T}
let T=boot();const S=T.SEED.students,FX=JSON.parse(fs.readFileSync(path.join(__dirname,'scenarios.json'),'utf8'));const find=c=>FX.find(s=>s.code===c);let ok=0,bad=0;const eq=(n,a,b)=>{const p=JSON.stringify(a)===JSON.stringify(b);p?ok++:bad++;console.log((p?'PASS ':'FAIL ')+n+(p?'':`  got ${JSON.stringify(a)} expected ${JSON.stringify(b)}`))};
const run=c=>{const r=T.calc(find(c));return[r.cgpa,r.termGpa,r.failed.length,r.blocked.length,r.unpaid,T.notices(r).map(n=>n.id).join('+')]};
// [CGPA, معدل الفصل, رسوب, محجوب, غير مسدد, التنبيهات]
for(const[n,c,e]of[
['1  GPA 3.5, no fails','FA20269004',[3.5,3.5,0,0,false,'excellent']],
['2  GPA 2.5, no fails','FA20269005',[2.5,2.5,0,0,false,'good']],
['3  GPA 1.8, no fails','FA20269006',[1.8,1.8,0,0,false,'gpa']],
['4  one failed subject, GPA 2.5','FA20269007',[2.5,2.5,1,0,false,'failed']],
['5/6 GPA 1.7 + two fails','FA20269008',[1.7,1.7,2,0,false,'gpa+failed']],
['7  blocked subjects only','FA20269009',[3,3,0,2,false,'blocked+excellent']],
['8  unpaid = whole result withheld','FA20269010',[null,null,0,6,true,'unpaid+blocked']],
['9  blocked + unpaid','FA20269011',[null,null,0,5,true,'unpaid+blocked']],
['10 low + fails + blocked + unpaid','FA20269012',[null,null,0,5,true,'unpaid+blocked']],
['11 whole result on hold','FA20269003',[null,null,0,6,true,'unpaid+blocked']],
['12 existing sample 1','FA20269001',[3.45,3.45,0,0,false,'excellent']],
['13 existing sample 2','FA20269002',[1.38,1.38,1,0,false,'gpa+failed']],
['14 repeated subject counted once','FA20269013',[2.9,2.99,0,0,false,'good']],
['15 old fail + ungraded subject','FA20269014',[2.33,2.78,1,0,false,'failed+missing']]])eq(n,run(c),e);
const d13=()=>T.calc(find('FA20269013'));
T.CONFIG.policy.repeat='all';eq('repeat=all counts both attempts',d13().countedHours,35);T.CONFIG.policy.repeat='latest';eq('repeat=latest counts one',d13().countedHours,32);
T.SEED.policy.targetGpa=2.6;eq('target GPA is configurable',T.calc(find('FA20269005')).level,'attention');T.SEED.policy.targetGpa=2;
T.CONFIG.policy.passPercent=70;eq('pass mark is configurable',T.calc(find('FA20269006')).failed.length,4);T.CONFIG.policy.passPercent=null;
eq('grade boundaries',[100,97.01,97,93,92.99,89,84,81,76,73,71,67,64,61,60.99,0].map(p=>T.evaluate(p).letter),['A+','A+','A','A','A-','A-','B+','B','B-','C+','C','C-','D+','D','F','F']);
eq('GPA of exactly 2.0 meets the target',(()=>{const r=T.calc({mode:'final',payment:'Paid',grades:[{subject:'a',score:71,max:100,hours:3}]});return[r.cgpa,r.level]})(),[2,'good']);
eq('block reasons',['PAYMENT','ADMIN',''].map(r=>T.blockText(r).slice(0,32)),['المادة محجوبة بسبب وجود مستحقات ','المادة محجوبة حالياً، يرجى مراجع','المادة دي محجوبة حالياً، راجع شؤ']);
eq('a blocked subject never exposes a stored score',T.calc({mode:'final',payment:'Paid',grades:[{subject:'a',score:20,max:100,hours:3,status:'blocked',reason:''}]}).rows[0].score,null);
const codes=[...S].map(s=>s.code);
eq('53 students, codes in order',S.every((s,i)=>s.code==='FA2026'+String(i+1).padStart(4,'0'))&&S.length,53);eq('no duplicate student codes',new Set(codes).size,codes.length);
eq('no duplicate subjects in a term',[...S].filter(s=>new Set(s.grades.map(g=>g.subject)).size!==s.grades.length).length,0);
eq('withheld records carry no scores in the public files',[...S].filter(s=>s.hold&&s.grades.some(g=>g.score!=null)).length,0);
eq('all five subjects are on file for everyone',S.filter(s=>s.grades.length!==5).length,0);
eq('every visible, unblocked subject has a mark',S.filter(s=>!s.hold).flatMap(s=>s.grades).filter(g=>g.status!=='blocked'&&g.score==null).length,0);
eq('every visible student has semester and cumulative GPA',S.filter(s=>!s.hold).map(s=>T.calc(s)).filter(r=>r.termGpa==null||r.cgpa==null).length,0);
eq('payment values',[...new Set([...S].map(s=>s.payment))].sort(),['Paid','Unpaid']);
eq('old database format upgrades',T.migrate({students:[{code:'X',fin:'BLOCKED',grades:[]},{code:'Y',fin:'CLEARED',grades:[]}]}).students.map(s=>[s.payment,s.hold]),[['Unpaid','PAYMENT'],['Paid',null]]);
eq('semester + cumulative grade names',['FA20269004','FA20269008','FA20269013'].map(c=>{const r=T.calc(find(c));return[r.termName,r.cumName]}),[['Very Good','Very Good'],['Pass','Pass'],['Good','Good']]);
eq('grade name limits',[4,3.7,3.69,3,2.99,2,1.99,1,0.99,0].map(T.gpaName),['Excellent','Excellent','Very Good','Very Good','Good','Good','Pass','Pass','Weak','Weak']);
eq('absent from the final = F whatever the coursework',(()=>{const r=T.calc({mode:'final',payment:'Paid',grades:[{subject:'a',score:50,max:100,hours:3,parts:[20,30,0],status:'nofinal'}]});return[r.cgpa,r.failed.length]})(),[0,1]);
eq('the site file has totals only, no breakdown',S.flatMap(s=>s.grades).filter(g=>g.parts).length,0);
eq('every subject has credit hours',S.flatMap(s=>s.grades).filter(g=>!(g.hours>0)).length,0);
eq('every unpaid student is withheld with no marks in the site file',S.filter(s=>s.payment!=='Paid'&&(!T.calc(s).hold||s.grades.some(g=>g.score!=null))).length,0);
console.log(`\n${ok} passed, ${bad} failed`);process.exit(bad?1:0);
