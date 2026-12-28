// Turns the numbers from calc() into friendly messages. No calculations and no regulations are invented here.
const count=(n,one,two,few)=>n===1?one:n===2?two:n<=10?n+' '+few:n+' مادة';
const subjects=n=>count(n,'مادة واحدة','مادتين','مواد');
const blockText=r=>r==='PAYMENT'?'المادة محجوبة بسبب وجود مستحقات مالية غير مسددة.':r==='ADMIN'?'المادة محجوبة حالياً، يرجى مراجعة شؤون الطلاب.':r?r:'المادة دي محجوبة حالياً، راجع شؤون الطلاب عشان تعرف التفاصيل والخطوة المطلوبة لفك الحجب.';
const nameTerm=r=>esc(r.subject)+(r.term?` <span class="of">(${esc(r.term)})</span>`:'');
const list=(rows,f)=>`<ul>${rows.map(r=>`<li>${f(r)}</li>`).join('')}</ul>`;
const pctText=v=>(Math.round(v*100)/100)+'%';
// Each condition is checked on its own, so one warning can never hide another.
function notices(r){const P=policy(),t=P.targetGpa.toFixed(1),N=[],add=(tone,icon,title,html,id)=>N.push({tone,icon,title,html,id});
if(r.failed.length)add('red','book-open',r.failed.length===1?'أوبس! عندك مادة محتاجة منك تركيز شوية 😅':'خلينا نلحق الموضوع ❤️',
`<p>عندك <b>${subjects(r.failed.length)}</b> تحت حد النجاح:</p>${list(r.failed,g=>`${nameTerm(g)}: <b class="ltr">${pctText(g.pct)} · ${esc(g.letter)}</b>${g.nofinal?' (غياب عن النهائي)':''}`)}
<p>حاول متأجلش الموضوع، لأن المواد اللي بتتساب ممكن تأخر تقدمك الدراسي. اسأل شؤون الطلاب عن إمكانية تسجيل ${r.failed.length===1?'المادة دي':'المواد دي'} في الفصل الصيفي عشان تلحق تحسن موقفك الدراسي.</p>
<div class="acts"><button class="main" data-ask="summer"><i data-lucide="calendar-check"></i> راجع إمكانية تسجيل المواد في الصيف</button></div>`,'failed');
if(r.level==='attention')add('red','trending-up','معدلك محتاج شوية اهتمام ❤️',
`<p>لاحظنا إن الـ GPA التراكمي بتاعك <b>${fmt(r.cgpa)}</b>، يعني أقل من ${t}. محتاج ترفعه لحد ${t} على الأقل، فركّز أكتر في المواد الجاية عشان تحافظ على موقفك الأكاديمي.</p><p>متستناش لآخر الترم، حاول تبدأ من دلوقتي!</p>
<ul class="tips"><li>ركّز في المواد الجاية</li><li>حدّد المواد اللي تقديرها منخفض</li><li>كلّم مرشدك الأكاديمي</li><li>اسأل عن فرص تحسين التقدير</li><li>تابع معدلك التراكمي كل ترم</li></ul>`,'gpa');
if(r.unpaid)add('orange','wallet','خد بالك! فيه مستحقات مالية لسه متسددتش',
`<p>${r.hold==='PAYMENT'?'عشان كده نتيجتك محجوبة دلوقتي. ':''}راجع حساباتك أو شؤون الطلاب عشان تتأكد من المبلغ المطلوب وحالة السداد.</p>`,'unpaid');
if(r.blocked.length)add('gray','lock',r.blocked.length===1?'عندك مادة محجوبة حالياً 🔒':`عندك ${r.blocked.length===2?'مادتين محجوبتين':subjects(r.blocked.length)+' محجوبة'} حالياً 🔒`,
`<p>متقلقش، الحجب مش معناه رسوب. ${r.hold==='PAYMENT'?'أول ما المستحقات تتسدد، راجع شؤون الطلاب عشان النتيجة تظهر لك.':r.hold?'راجع شؤون الطلاب عشان تعرف السبب والخطوة المطلوبة.':r.blocked.every(b=>b.reason)?'سبب الحجب مكتوب مع كل مادة تحت، وشؤون الطلاب هتقولك الخطوة المطلوبة.':'راجع شؤون الطلاب عشان تعرف السبب وإيه الخطوة اللي محتاج تعملها.'}</p>`,'blocked');
if(r.missing.length)add('orange','clipboard-list','فيه مواد لسه مالهاش درجة',
`${list(r.missing,g=>`${nameTerm(g)}: <b>${g.state==='absent'?'غائب':'لم تُرصد'}</b>`)}<p>المواد دي مش داخلة في الحساب. راجع شؤون الطلاب لو شايف إن فيه حاجة ناقصة.</p>`,'missing');
if(!r.failed.length&&r.level==='excellent')add('green','award','برافو عليك! 🎉',`<p>${r.cumName==='ممتاز'?'نتيجتك ممتازة':'نتيجتك حلوة جداً'}، استمر بنفس المستوى وخليك محافظ على تقدمك!</p>`,'excellent');
if(!r.failed.length&&r.level==='good')add('green','thumbs-up','شغلك كويس جداً! 👏','<p>استمر في المجهود، ومع شوية تركيز إضافي تقدر تحقق نتيجة أفضل.</p>','good');
if(r.mid&&!r.hold&&r.graded)add('blue','calendar-clock','دي درجات منتصف الفصل بس','<p>التقدير والمعدل هيظهروا بعد الامتحان النهائي. لسه قدامك وقت، بالتوفيق!</p>','midterm');
return N}
// Recommendations: only subjects that the student's own numbers point at.
function recommend(r){
if(r.focus.length)return{title:'💡 مواد تستاهل تركيز قبل الامتحان النهائي',html:`<p>درجتك في المواد دي أقل من ${policy().midtermFocusPercent}% في امتحان منتصف الفصل. ده مش رسوب، بس ابدأ ذاكرها من بدري واسأل الدكتور في اللي مش واضح.</p>${list(r.focus,g=>`${nameTerm(g)}: <b>${g.score} من ${g.max}</b>`)}`};
const m=new Map(),tag=(rows,t)=>rows.forEach(g=>{const x=m.get(g.key)||{g,t:[]};x.t.push(t);m.set(g.key,x)});
tag(r.failed,'محتاجة إعادة');tag(r.low,'تقدير منخفض');tag(r.drag,'من الأكتر تأثيراً على معدلك');
if(!m.size)return null;const summer=r.failed.length>0;
return{title:'💡 عندنا ليك شوية نصايح!',html:`<p>${r.failed.length||r.low.length?'فيه بعض المواد اللي ممكن تكون مأثرة على معدلك. حاول تسأل المرشد الأكاديمي إذا كان متاح ليك تحسين التقدير فيها.':'معدلك كويس، والمواد دي هي اللي نقاطها أقل من معدلك لو حابب ترفعه أكتر.'}</p>
${list([...m.values()],x=>`${nameTerm(x.g)}: <b class="ltr">${esc(x.g.letter)} (${x.g.points.toFixed(1)})</b> · ${x.t.join('، ')}`)}
<p>${summer?'المواد اللي تحت حد النجاح اسأل عنها في الفصل الصيفي الأول. ':''}كل درجة ممكن تفرق معاك، فابدأ اهتم بالمواد دي من دلوقتي!</p>`}}
// Summer inquiry window: a ready message to copy. It never registers or sends anything.
function askContent(st,r){const c=CONFIG.contacts.affairs;
const names=r.failed.map(g=>`- ${g.subject}${g.code?' ('+g.code+')':''}: ${pctText(g.pct)}، تقدير ${g.letter}`).join('\n');
const text=`السلام عليكم،\nأنا ${st.name}، كود ${st.code}.\nبستفسر لو متاح تسجيل المواد دي في الفصل الصيفي:\n${names}\nوإيه المواعيد والرسوم والأوراق المطلوبة؟\nشكراً لحضراتكم.`;
const where=[c.place,c.phone&&'ت: '+c.phone,c.email].filter(Boolean).map(esc).join(' · ');
return`<div class="in"><h2 id="askT">التسجيل في الصيف: اسأل عن إيه؟</h2>
<ol>${['هل المواد دي هتنزل في الفصل الصيفي السنة دي؟','أقصى عدد مواد أو ساعات أقدر أسجله كام؟','المواعيد والرسوم والأوراق المطلوبة إيه؟'].map(x=>`<li>${x}</li>`).join('')}</ol>
<label for="askM"><b>رسالة جاهزة، عدّلها زي ما تحب وابعتها أو وريها لشؤون الطلاب${where?`</b> (${where})`:'</b>'}</label><textarea id="askM">${esc(text)}</textarea>
<p class="fine">ده استفسار بس. البوابة مش بتسجل مواد ولا بتبعت الرسالة، والقرار النهائي لشؤون الطلاب حسب لائحة المعهد.</p>
<div class="acts"><button class="primary" id="copy"><i data-lucide="copy"></i> <span>انسخ الرسالة</span></button><button id="shut">إغلاق</button></div></div>`}
