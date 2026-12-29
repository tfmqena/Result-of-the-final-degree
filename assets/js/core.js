const YEAR='2026/2027',TERM='الفصل الدراسي الأول';
const SCALE=[[97,'A+',4],[93,'A',4],[89,'A-',3.7],[84,'B+',3.3],[81,'B',3],[76,'B-',2.7],[73,'C+',2.3],[71,'C',2],[67,'C-',1.7],[64,'D+',1.3],[61,'D',1],[0,'F',0]];
// Safe upgrade: turns databases saved/exported by the previous version (fin: CLEARED/BLOCKED) into schema 2.
function migrate(db){if(!db||db.schema===2)return db;
return{...db,schema:2,students:db.students.map(({fin,...s})=>fin===undefined?s:{...s,payment:fin==='CLEARED'?'Paid':'Unpaid',hold:fin==='CLEARED'?null:'PAYMENT'})}}
const store={get(k){try{return sessionStorage.getItem(k)}catch(e){return null}},set(k,v){try{sessionStorage.setItem(k,v);return true}catch(e){return false}},del(k){try{sessionStorage.removeItem(k)}catch(e){}}};
let DB=migrate(SEED);try{const s=store.get('tfm9');if(s)DB=migrate(JSON.parse(s))}catch(e){}
const save=()=>{if(!store.set('tfm9',JSON.stringify(DB)))alert('تعذر الحفظ في المتصفح')};
// GPA grade names; the regulations sheet of the workbook replaces them on import.
const NAMES=[[3.7,'Excellent'],[3,'Very Good'],[2,'Good'],[1,'Pass'],[0,'Weak']];
// Workbooks written before the English names still show English.
const EN={'ممتاز':'Excellent','جيد جداً':'Very Good','جيد':'Good','مقبول':'Pass','ضعيف':'Weak'};
const gpaName=v=>{if(v==null)return null;const n=((DB.names||NAMES).find(n=>v>=n[0])||[0,'—'])[1];return EN[n]||n};
const policy=()=>({...CONFIG.policy,...DB.policy});
// Fixed rule: an unpaid student's whole result is withheld, whatever the data file says.
const holdOf=s=>s.payment!=='Paid'?'PAYMENT':s.hold||null;
// Everyone who can be opened: test students (demo) are hidden when showDemo is false.
const visible=()=>DB.students.filter(s=>!s.demo||CONFIG.showDemo);
// The institute's previous code (old) still opens the same student; the new code always wins.
const findStudent=code=>visible().find(s=>s.code===code)||visible().find(s=>s.old===code);
const esc=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const $=id=>document.getElementById(id);
const icons=()=>window.lucide&&lucide.createIcons();

// ---- Selected student: kept for this tab only and never shown in the page address ----
const SEL='tfmCode';
const forget=()=>store.del(SEL);
function openResult(code){if(store.set(SEL,code)&&location.protocol!=='file:')location.href='result.html';else location.href='result.html?code='+encodeURIComponent(code)}
// New Search: wipe the screen and the selection, then go to the search page without leaving the old result behind the Back button.
function newSearch(){forget();const o=$('out');if(o)o.replaceChildren();document.title='معاهد TFM قنا';location.replace('lookup.html')}
icons();
