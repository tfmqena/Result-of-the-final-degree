// Search form (home + lookup pages). Every time the page is shown it starts empty, including via the Back button.
let ticket=0;
const err=m=>{$('out').innerHTML=`<p class="err">${m}</p>`;$('code').setAttribute('aria-invalid','true');$('code').focus()};
function resetSearch(){ticket++;forget();$('f').reset();$('code').value='';$('code').removeAttribute('aria-invalid');$('out').replaceChildren();$('go').disabled=false}
addEventListener('pageshow',resetSearch);
$('code').oninput=()=>{$('out').replaceChildren();$('code').removeAttribute('aria-invalid')};
$('f').onsubmit=e=>{e.preventDefault();forget();
const c=$('code').value.trim().toUpperCase().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s+/g,'');
if(!c)return err('اكتب كود الطالب الأول.');
if(!/^[A-Z0-9-]{3,20}$/.test(c))return err('الكود ده مش مظبوط. استخدم حروف إنجليزية وأرقام بس.');
const mine=++ticket;$('go').disabled=true;$('out').innerHTML='<p class="busy"><span class="spin"></span> بندوّر على نتيجتك…</p>';
setTimeout(()=>{if(mine!==ticket)return;$('go').disabled=false;
if(!DB.published)return err('النتائج لسه ما اتنشرتش. جرّب تاني قريب.');
if(!findStudent(c))return err('مش لاقيين طالب بالكود ده. راجع الكود، ولو المشكلة مستمرة اسأل شؤون الطلاب.');
openResult(c)},500)};
