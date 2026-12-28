/** Modo claro ou escuro. A escolha fica guardada no próprio aparelho, sem login.
    A troca anima com um círculo que nasce no botão e varre a tela. */
export function ThemeMode() {
  const code = `(function(){var r=document.documentElement,k='pdc-tema',s=null;
try{s=localStorage.getItem(k)}catch(e){}
r.dataset.theme=s==='escuro'?'dark':'light';
if(window.__pdcTema)return;window.__pdcTema=1;
document.addEventListener('click',function(e){var b=e.target.closest('[data-theme-toggle]');if(!b)return;
var d=r.dataset.theme!=='dark';
function apply(){r.dataset.theme=d?'dark':'light';try{localStorage.setItem(k,d?'escuro':'claro')}catch(err){}}
var reduced=false;try{reduced=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(err){}
if(reduced||!document.startViewTransition){r.classList.add('theme-anim');apply();setTimeout(function(){r.classList.remove('theme-anim')},500);return}
var rect=b.getBoundingClientRect(),x=rect.left+rect.width/2,y=rect.top+rect.height/2;
var end=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
var vt=document.startViewTransition(apply);
vt.ready.then(function(){r.animate(
{clipPath:['circle(0px at '+x+'px '+y+'px)','circle('+end+'px at '+x+'px '+y+'px)']},
{duration:550,easing:'cubic-bezier(.22,1,.36,1)',pseudoElement:'::view-transition-new(root)'})}).catch(function(){})})})()`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
