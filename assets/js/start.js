// First page: a short burst of light, then the search page. The link works even without this script.
const dawn=document.getElementById('dawn');
addEventListener('pageshow',()=>{dawn.classList.remove('go');try{sessionStorage.removeItem('tfmCode')}catch(e){}});
document.getElementById('ready').onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||matchMedia('(prefers-reduced-motion:reduce)').matches)return;e.preventDefault();dawn.classList.add('go');setTimeout(()=>location.href='lookup.html',560)};
