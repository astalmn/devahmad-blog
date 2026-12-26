(()=>{let pref='dark';try{pref=localStorage.getItem('da:theme')||pref}catch{}
const media=matchMedia('(prefers-color-scheme: dark)');
function apply(){document.documentElement.dataset.mode=pref==='auto'?(media.matches?'dark':'light'):pref;document.documentElement.dataset.pref=pref}
window.applyTheme=v=>{pref=v;try{localStorage.setItem('da:theme',v)}catch{}apply()};
media.addEventListener?.('change',apply);apply()})();
