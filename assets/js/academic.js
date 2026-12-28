// Single academic engine: every page (result, PDF, admin) reads grades and GPA from calc() only.
const gradeBand=p=>{const sc=DB.scale||SCALE;return sc.find(g=>g[1]==='A+'?p>DB.aPlus:p>=(g[1]==='A'?Math.min(g[0],DB.aPlus):g[0]))||sc[sc.length-1]};
const codeOf=n=>(String(n).match(/\(([A-Z]{2,6}\d{3,5})\)/)||[])[1]||null;
const cleanName=n=>String(n).replace(/\s*\([A-Z]{2,6}\d{3,5}\)/,'').trim();
const subjectKey=n=>codeOf(n)||cleanName(n).replace(/\s+/g,' ').toLowerCase();
const r2=v=>v==null?null:Math.round((v+1e-9)*100)/100;
const isMid=st=>(st.mode?st.mode==='midterm':!!DB.midterm);
// Letter + points; fails when the scale gives 0 points or the configured pass mark is not reached.
function evaluate(pct){const sc=DB.scale||SCALE,pass=policy().passPercent,[,letter,points]=gradeBand(pct),f=sc[sc.length-1];
return points===0||(pass!=null&&pct<pass)?{letter:f[1],points:f[2],state:'failed'}:{letter,points,state:'passed'}}
function row(g,mid,hold,term){const base={subject:cleanName(g.subject),code:codeOf(g.subject),key:subjectKey(g.subject),max:g.max,hours:g.hours??null,parts:null,term,score:null,pct:null,letter:null,points:null};
if(hold||g.status==='blocked')return{...base,state:'blocked',reason:g.status==='blocked'?g.reason||'':hold};
if(g.score==null)return{...base,state:g.status==='ungraded'?'ungraded':'absent'};
const pct=g.score/g.max*100,got={...base,score:g.score,pct,parts:g.parts||null};if(mid)return{...got,state:'recorded'};
// Unexcused absence from the final is an F whatever the coursework marks are.
if(g.status==='nofinal'){const f=(DB.scale||SCALE).at(-1);return{...got,letter:f[1],points:f[2],state:'failed',nofinal:true}}
return{...got,...evaluate(pct)}}
// Chooses which attempt of every subject counts, following the configured repeat policy.
function attempts(rows,mode){const m=new Map();rows.filter(r=>r.points!=null).forEach(r=>{const l=m.get(r.key);l?l.push(r):m.set(r.key,[r])});
const last=a=>a[a.length-1],one=a=>mode==='best'?a.reduce((b,r)=>r.points>b.points?r:b):last(a);
return{counted:[...m.values()].flatMap(a=>mode==='all'?a:[one(a)]),standing:[...m.values()].map(one)}}
// GPA = Σ(points × hours) / Σ(hours). If any counted subject has no hours, all weigh the same.
function gpaOf(rows){if(!rows.length)return null;const w=rows.every(r=>r.hours>0)?r=>r.hours:()=>1,h=rows.reduce((a,r)=>a+w(r),0);return r2(rows.reduce((a,r)=>a+r.points*w(r),0)/h)}
function calc(st){const P=policy(),mid=isMid(st),hold=st.hold||null;
const rows=st.grades.map(g=>row(g,mid,hold,null)),past=(st.history||[]).map(t=>{const r=t.grades.map(g=>row(g,false,hold,t.term));return{term:t.term,rows:r,gpa:gpaOf(attempts(r,P.repeat).counted)}});
const every=[...past.flatMap(t=>t.rows),...rows],{counted,standing}=attempts(every,P.repeat);
const scored=rows.filter(r=>r.score!=null),sum=k=>scored.reduce((a,r)=>a+r[k],0),total=sum('score'),max=sum('max'),pct=max?total/max*100:null;
const blocked=rows.filter(r=>r.state==='blocked'),missing=rows.filter(r=>r.state==='absent'||r.state==='ungraded');
const termGpa=mid?null:gpaOf(attempts(rows,P.repeat).counted),cgpa=gpaOf(counted),complete=!mid&&scored.length>0&&!blocked.length&&!missing.length;
const failed=standing.filter(r=>r.state==='failed'),low=standing.filter(r=>r.state==='passed'&&r.points<P.lowPoints);
const drag=cgpa==null?[]:standing.filter(r=>r.points<cgpa&&r.points<P.excellentGpa).sort((a,b)=>(cgpa-b.points)*(b.hours||1)-(cgpa-a.points)*(a.hours||1)).slice(0,3);
const focus=mid?rows.filter(r=>r.pct!=null&&r.pct<P.midtermFocusPercent):[];
const level=cgpa==null?null:cgpa>=P.excellentGpa?'excellent':cgpa>=P.targetGpa?'good':'attention';
return{mid,hold,rows,past,total,max,pct,termGpa,cgpa,termName:gpaName(termGpa),cumName:gpaName(cgpa),general:complete?evaluate(pct).letter:null,complete,
hours:rows.length&&rows.every(r=>r.hours)?rows.reduce((a,r)=>a+r.hours,0):null,countedHours:counted.length&&counted.every(r=>r.hours)?counted.reduce((a,r)=>a+r.hours,0):null,
blocked,missing,failed,low,drag,focus,level,unpaid:st.payment!=='Paid',graded:scored.length>0||counted.length>0}}
const fmt=v=>v==null?'—':v.toFixed(2);
