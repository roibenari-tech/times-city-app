/* Install-to-home-screen helper (standalone web version only) */
(function(){
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  if(standalone())return;
  let dp=null,shown=false;
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const en=()=>typeof META!=='undefined'&&META.lang==='en';
  function bar(){
    if(shown)return;try{if(localStorage.getItem('tc_install_hide'))return}catch(e){}
    shown=true;const d=document.createElement('div');
    d.style.cssText='position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 12px);z-index:90;background:#1d2b64;color:#fff;border-radius:18px;padding:12px 14px;display:flex;gap:10px;align-items:center;font:600 15px Fredoka,Rubik,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25)';
    d.innerHTML=`<img src="icons/icon-192.png" width="40" height="40" style="border-radius:10px" alt=""><span style="flex:1">${en()?'Install Times City on your home screen':'להתקין את עיר הכפל במסך הבית'}</span><button id="tcI" style="background:#ffc93c;color:#5a3300;border:0;border-radius:12px;padding:10px 14px;font:inherit">${en()?'Install':'התקנה'}</button><button id="tcX" aria-label="close" style="background:none;border:0;color:#fff;font-size:20px;padding:6px">✕</button>`;
    document.body.appendChild(d);
    d.querySelector('#tcX').onclick=()=>{d.remove();try{localStorage.setItem('tc_install_hide','1')}catch(e){}};
    d.querySelector('#tcI').onclick=async()=>{
      if(dp){dp.prompt();try{await dp.userChoice}catch(e){}d.remove();return}
      d.querySelector('span').innerHTML=ios?(en()?'Tap the Share button <b>⬆︎</b> (in newer iOS: under <b>⋯</b>), scroll down and choose <b>Add to Home Screen</b>.':'לוחצים על כפתור השיתוף <b>⬆︎</b> (בגרסאות חדשות: תחת <b>⋯</b>), גוללים למטה ובוחרים <b>הוסף למסך הבית</b>.'):(en()?'Open the browser menu <b>⋮</b> and choose <b>Install app</b> or <b>Add to Home screen</b>.':'פותחים את תפריט הדפדפן <b>⋮</b> ובוחרים <b>התקנת אפליקציה</b> או <b>הוספה למסך הבית</b>.');
      d.querySelector('#tcI').remove();
    };
  }
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e;setTimeout(bar,1500)});
  setTimeout(()=>{if(!dp)bar()},4000);
})();
