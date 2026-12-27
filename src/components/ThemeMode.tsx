/** Modo claro ou escuro. A escolha fica guardada no próprio aparelho, sem login. */
export function ThemeMode() {
  const code = `(function(){var r=document.documentElement,k='pdc-tema',s=null;
try{s=localStorage.getItem(k)}catch(e){}
r.dataset.theme=s==='escuro'?'dark':'light';
if(window.__pdcTema)return;window.__pdcTema=1;
document.addEventListener('click',function(e){if(!e.target.closest('[data-theme-toggle]'))return;
var d=r.dataset.theme!=='dark';r.dataset.theme=d?'dark':'light';
try{localStorage.setItem(k,d?'escuro':'claro')}catch(e){}})})()`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
