/* Install-to-home-screen helper (standalone web version only).
   - Registers the service worker.
   - Shows a top bar inviting the family to install.
   - window.tcInstall() opens a step-by-step guide (used by the bar and by the "Home screen" chip in the game). */
(function(){
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  window.tcStandalone=standalone;

  /* ---------- anonymous usage counts (GoatCounter, no cookies, no personal data) ----------
     What is sent: which screen opened (app icon / browser), and anonymous milestones such as
     "a round was finished" or "came back in week 3". Nothing about the child is sent. */
  (function(){
    const Q=[];let ready=false;
    function send(path,title,ev){if(ready&&window.goatcounter&&goatcounter.count)try{goatcounter.count({path,title:title||path,event:!!ev})}catch(e){}else Q.push([path,title,ev])}
    window.tcEvent=(name)=>send(name,name,true);
    window.goatcounter={no_onload:true};
    const sc=document.createElement('script');sc.async=true;sc.src='https://gc.zgo.at/count.js';sc.dataset.goatcounter='https://timescity.goatcounter.com/count';
    sc.onload=()=>{ready=true;while(Q.length){const q=Q.shift();send(q[0],q[1],q[2])}};
    document.head.appendChild(sc);
    const app=standalone();
    send(app?'/open-app':'/open-web',app?'Opened from home-screen icon':'Opened in browser');
    try{
      const day=Math.floor(Date.now()/864e5);let first=+localStorage.getItem('tc_first');
      if(!first){first=day;localStorage.setItem('tc_first',String(day));send('new-device','New device (first open)',true)}
      if(localStorage.getItem('tc_lastday')!==String(day)){localStorage.setItem('tc_lastday',String(day));send('active-day','Active device today',true)}
      const wk=Math.floor((day-first)/7)+1;
      if(wk>1&&localStorage.getItem('tc_lastwk')!==String(wk)){localStorage.setItem('tc_lastwk',String(wk));send('back-week-'+(wk>12?'13plus':wk),'Still playing in week '+(wk>12?'13+':wk),true)}
    }catch(e){}
    addEventListener('appinstalled',()=>send('installed','Installed to home screen',true));
  })();

  if(standalone())return;

  const ua=navigator.userAgent;
  const ios=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const android=/Android/.test(ua);
  const iosChrome=ios&&/CriOS/.test(ua);
  // Known in-app browsers (WhatsApp, Facebook, Instagram, Telegram, Line, Android WebView). On iPhone a page without "Safari/" is an app's web view.
  const inApp=/WhatsApp|FBAN|FBAV|FB_IAB|Instagram|Telegram|Line\/|; wv\)/.test(ua)||(ios&&!/Safari\//.test(ua));
  const en=()=>typeof META!=='undefined'&&META.lang==='en';
  const T=(he,e)=>en()?e:he;
  const URL_=location.href.split('#')[0];
  let dp=null;

  /* ---------- icons ---------- */
  const ico={
    dots:'<svg width="26" height="26" viewBox="0 0 26 26"><circle cx="13" cy="13" r="12" fill="#eef1f8" stroke="#9aa6c4"/><circle cx="7.5" cy="13" r="1.8" fill="#1d2b64"/><circle cx="13" cy="13" r="1.8" fill="#1d2b64"/><circle cx="18.5" cy="13" r="1.8" fill="#1d2b64"/></svg>',
    share:'<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="#1a73e8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 10H7v12h12V10h-2"/><path d="M13 3v12"/><path d="M9 7l4-4 4 4"/></svg>',
    plus:'<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="#1d2b64" stroke-width="2" stroke-linecap="round"><rect x="4" y="4" width="18" height="18" rx="4"/><path d="M13 9v8M9 13h8"/></svg>',
    menu:'<svg width="26" height="26" viewBox="0 0 26 26"><circle cx="13" cy="6" r="2" fill="#1d2b64"/><circle cx="13" cy="13" r="2" fill="#1d2b64"/><circle cx="13" cy="19.5" r="2" fill="#1d2b64"/></svg>',
    compass:'<svg width="26" height="26" viewBox="0 0 26 26"><circle cx="13" cy="13" r="11" fill="#1a73e8"/><path d="M13 5l3 8-3 8-3-8z" fill="#fff"/><path d="M13 5l3 8h-6z" fill="#ff5a5a"/></svg>'
  };

  /* ---------- styles ---------- */
  const css=document.createElement('style');
  css.textContent=`
  .tcG{position:fixed;inset:0;z-index:200;background:rgba(10,20,50,.55);display:flex;align-items:flex-end;justify-content:center;font-family:Fredoka,Rubik,system-ui,sans-serif}
  .tcG .box{background:#fff;color:#1d2b64;width:min(520px,100%);max-height:92vh;overflow-y:auto;border-radius:26px 26px 0 0;padding:20px 18px calc(22px + env(safe-area-inset-bottom,0px));box-shadow:0 -10px 40px rgba(0,0,0,.3)}
  .tcG h2{margin:0 0 4px;font-size:22px;display:flex;align-items:center;gap:10px}
  .tcG h2 img{width:44px;height:44px;border-radius:12px}
  .tcG .sub{margin:0 0 14px;color:#56628a;font-size:15px}
  .tcG ol{list-style:none;margin:0;padding:0;counter-reset:s}
  .tcG li{counter-increment:s;display:flex;gap:12px;align-items:flex-start;padding:12px;border-radius:16px;background:#f4f6fb;margin-bottom:10px;font-size:17px;line-height:1.45}
  .tcG li:before{content:counter(s);flex:0 0 32px;height:32px;border-radius:50%;background:#ffc93c;color:#5a3300;font-weight:700;display:flex;align-items:center;justify-content:center;font-size:18px}
  .tcG li svg{vertical-align:middle;margin:0 2px}
  .tcG li small{display:block;color:#56628a;font-size:14px;margin-top:4px}
  .tcG .warn{background:#fff4d6;border:2px solid #ffc93c;border-radius:16px;padding:12px;margin-bottom:12px;font-size:16px;line-height:1.45}
  .tcG .btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
  .tcG .btn{flex:1 1 140px;border:0;border-radius:14px;padding:13px 12px;font:600 16px Fredoka,Rubik,sans-serif;text-align:center;text-decoration:none;cursor:pointer}
  .tcG .y{background:#ffc93c;color:#5a3300;box-shadow:0 4px 0 #d9a21c}
  .tcG .b{background:#1d2b64;color:#fff;box-shadow:0 4px 0 #0e1638}
  .tcG .g{background:#eef1f8;color:#1d2b64}
  .tcG .note{font-size:14px;color:#56628a;margin:6px 2px 12px;line-height:1.45}
  .tcArrow{position:fixed;bottom:calc(10px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);z-index:201;background:#ffc93c;color:#5a3300;font:700 15px Fredoka,Rubik,sans-serif;padding:10px 16px;border-radius:999px;box-shadow:0 6px 18px rgba(0,0,0,.3);animation:tcB 1s ease-in-out infinite;white-space:nowrap}
  body:has(#scrPlay.on) #tcBar,body:has(#modal.on) #tcBar{display:none!important}
  @keyframes tcB{0%,100%{transform:translate(-50%,0)}50%{transform:translate(-50%,8px)}}`;
  document.head.appendChild(css);

  /* ---------- guide ---------- */
  function copyLink(btn){
    const done=()=>{btn.textContent=T('הקישור הועתק ✓','Link copied ✓')};
    if(navigator.clipboard)navigator.clipboard.writeText(URL_).then(done,()=>prompt('',URL_));else prompt('',URL_);
  }
  function close(){document.querySelectorAll('.tcG,.tcArrow').forEach(e=>e.remove())}
  function arrowHint(){
    close();
    const a=document.createElement('div');a.className='tcArrow';
    a.textContent=T('⬇ לוחצים על ⋯ בשורת הכתובת למטה','⬇ Tap ⋯ in the address bar below');
    a.onclick=()=>a.remove();document.body.appendChild(a);setTimeout(()=>a.remove(),12000);
  }

  window.tcInstall=async function(){
    if(dp){dp.prompt();try{await dp.userChoice}catch(e){}dp=null;removeBar();return}
    close();
    const g=document.createElement('div');g.className='tcG';g.dir=en()?'ltr':'rtl';
    let h=`<div class="box" role="dialog" aria-modal="true">
      <h2><img src="icons/icon-192.png" alt="">${T('שמירת המשחק במסך הבית','Add the game to your home screen')}</h2>
      <p class="sub">${T('ככה המשחק נפתח כמו אפליקציה, בלי פרסומות ובלי אינטרנט.','Then it opens like an app – no ads, works offline.')}</p>`;

    if(ios){
      if(inApp){
        h+=`<div class="warn"><b>${T('המשחק נפתח בתוך וואטסאפ.','The game opened inside WhatsApp (or another app).')}</b> ${T('את השמירה למסך הבית אפשר לעשות רק ב-Safari, אז קודם עוברים לספארי:','Adding to the home screen only works in Safari, so first switch to Safari:')}
          <div class="btns"><a class="btn y" href="x-safari-${URL_}">${T('פתיחה ב-Safari','Open in Safari')}</a><button class="btn g" data-copy>${T('העתקת הקישור','Copy link')}</button></div>
          <div class="note" style="margin:8px 0 0">${T(`אם הכפתור לא עבד: לוחצים על ${ico.compass} או על ${ico.dots} ובוחרים <b>"פתיחה ב-Safari"</b>. או: מעתיקים את הקישור, פותחים את ספארי ומדביקים בשורת הכתובת.`,`If the button didn't work: tap ${ico.compass} or ${ico.dots} and choose <b>"Open in Safari"</b>. Or copy the link, open Safari and paste it.`)}</div></div>
          <p class="note">${T('ואז, בתוך ספארי:','Then, in Safari:')}</p>`;
      }else if(!iosChrome){
        h+=`<div class="warn" style="font-size:15px">${T(`פתחתם מוואטסאפ ולא רואים את שורת הכתובת של ספארי? לוחצים קודם על ${ico.compass} (למטה בפינה) או על <a href="x-safari-${URL_}"><b>פתיחה ב-Safari</b></a>.`,`Opened from WhatsApp and don't see Safari's address bar? First tap ${ico.compass} (bottom corner) or <a href="x-safari-${URL_}"><b>Open in Safari</b></a>.`)}</div>`;
      }
      if(iosChrome){
        h+=`<ol>
          <li><div>${T(`לוחצים על כפתור השיתוף ${ico.share} בשורת הכתובת למעלה.`,`Tap the Share button ${ico.share} in the address bar.`)}</div></li>
          <li><div>${T(`בוחרים <b>"הוספה למסך הבית"</b> ${ico.plus}`,`Choose <b>"Add to Home Screen"</b> ${ico.plus}`)}<small>${T('אם לא רואים – גוללים למטה או לוחצים "עוד".','If you can\'t see it, scroll down or tap "More".')}</small></div></li>
          <li><div>${T('לוחצים <b>"הוסף"</b>. זהו! האייקון של מקס יופיע במסך הבית.','Tap <b>"Add"</b>. Done! Max\'s icon will appear on the home screen.')}</div></li></ol>`;
      }else{
        h+=`<ol>
          <li><div>${T(`לוחצים על <b>שלוש הנקודות</b> ${ico.dots} ליד שורת הכתובת (למטה).`,`Tap the <b>three dots</b> ${ico.dots} next to the address bar (bottom).`)}<small>${T(`בגרסאות ישנות של אייפון אין נקודות – לוחצים ישר על כפתור השיתוף ${ico.share} ומדלגים לשלב 3.`,`On older iPhones there are no dots – tap the Share button ${ico.share} and skip to step 3.`)}</small></div></li>
          <li><div>${T(`לוחצים <b>"שיתוף"</b> ${ico.share}`,`Tap <b>"Share"</b> ${ico.share}`)}</div></li>
          <li><div>${T(`גוללים למטה ולוחצים <b>"הוספה למסך הבית"</b> ${ico.plus}`,`Scroll down and tap <b>"Add to Home Screen"</b> ${ico.plus}`)}<small>${T('לא מופיע? לוחצים "הצג עוד" וגוללים עד הסוף.','Not there? Tap "View More" and scroll to the end.')}</small></div></li>
          <li><div>${T('אם יש מתג "פתיחה כיישום רשת" – משאירים אותו דלוק, ולוחצים <b>"הוסף"</b>. זהו! האייקון של מקס יופיע במסך הבית.','If there is an "Open as Web App" switch, leave it on, then tap <b>"Add"</b>. Done! Max\'s icon will appear on the home screen.')}</div></li></ol>`;
      }
      h+=`<p class="note">💡 ${T('באייפון, משחק שנשמר במסך הבית מתחיל מחדש (ההתקדמות מספארי לא עוברת). לכן כדאי לשמור לפני שמתחילים לשחק, ומאז לשחק רק מהאייקון.','On iPhone, the home-screen app starts fresh (progress from Safari does not carry over). So add it before playing, and from then on always play from the icon.')}</p>`;
    }else if(android){
      if(inApp){
        h+=`<div class="warn"><b>${T('המשחק נפתח בתוך וואטסאפ.','The game opened inside WhatsApp (or another app).')}</b> ${T('קודם עוברים ל-Chrome:','First switch to Chrome:')}
          <div class="btns"><a class="btn y" href="intent://${URL_.replace(/^https?:\/\//,'')}#Intent;scheme=https;package=com.android.chrome;end">${T('פתיחה ב-Chrome','Open in Chrome')}</a><button class="btn g" data-copy>${T('העתקת הקישור','Copy link')}</button></div>
          <div class="note" style="margin:8px 0 0">${T(`או: לוחצים על ${ico.menu} למעלה ובוחרים <b>"פתיחה ב-Chrome"</b>.`,`Or tap ${ico.menu} at the top and choose <b>"Open in Chrome"</b>.`)}</div></div>`;
      }
      h+=`<ol>
        <li><div>${T(`בדפדפן Chrome לוחצים על ${ico.menu} (שלוש נקודות למעלה).`,`In Chrome, tap ${ico.menu} (three dots at the top).`)}</div></li>
        <li><div>${T('בוחרים <b>"הוספה למסך הבית"</b> או <b>"התקנת אפליקציה"</b>.','Choose <b>"Add to Home screen"</b> or <b>"Install app"</b>.')}</div></li>
        <li><div>${T('לוחצים <b>"התקנה"</b>. זהו! האייקון של מקס יופיע במסך הבית.','Tap <b>"Install"</b>. Done! Max\'s icon will appear on the home screen.')}</div></li></ol>`;
    }else{
      h+=`<ol>
        <li><div>${T('במחשב: ב-Chrome או Edge לוחצים על סמל ההתקנה בצד שורת הכתובת, או בתפריט ⋮ ← "התקנה".','On a computer: in Chrome or Edge, click the install icon at the end of the address bar, or menu ⋮ → "Install".')}</div></li>
        <li><div>${T('בטלפון: שולחים לעצמכם את הקישור ופותחים אותו – ההוראות יופיעו כאן.','On a phone: send yourself the link and open it – the instructions will show here.')}</div></li></ol>
        <div class="btns"><button class="btn g" data-copy>${T('העתקת הקישור','Copy link')}</button></div>`;
    }
    h+=`<div class="btns">${ios&&!inApp&&!iosChrome?`<button class="btn b" data-arrow>${T('הראו לי איפה','Show me where')}</button>`:''}<button class="btn g" data-close>${T('סגירה','Close')}</button></div></div>`;
    g.innerHTML=h;
    g.addEventListener('click',e=>{
      if(e.target===g||e.target.closest('[data-close]'))close();
      else if(e.target.closest('[data-copy]'))copyLink(e.target.closest('[data-copy]'));
      else if(e.target.closest('[data-arrow]'))arrowHint();
    });
    document.body.appendChild(g);removeBar();
  };

  /* ---------- top bar ---------- */
  function removeBar(){const b=document.getElementById('tcBar');if(b)b.remove()}
  function bar(){
    if(document.getElementById('tcBar'))return;
    try{const h=+localStorage.getItem('tc_install_hide')||0;if(Date.now()-h<3*864e5)return}catch(e){}
    const d=document.createElement('div');d.id='tcBar';d.dir=en()?'ltr':'rtl';
    d.style.cssText='position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 12px);z-index:90;background:#1d2b64;color:#fff;border-radius:18px;padding:12px 14px;display:flex;gap:10px;align-items:center;font:600 15px Fredoka,Rubik,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25)';
    d.innerHTML=`<img src="icons/icon-192.png" width="40" height="40" style="border-radius:10px" alt=""><span style="flex:1">${T('שומרים את המשחק במסך הבית?','Add the game to your home screen?')}</span><button id="tcI" style="background:#ffc93c;color:#5a3300;border:0;border-radius:12px;padding:10px 14px;font:inherit">${dp?T('התקנה','Install'):T('איך?','How?')}</button><button id="tcX" aria-label="close" style="background:none;border:0;color:#fff;font-size:20px;padding:6px">✕</button>`;
    document.body.appendChild(d);
    d.querySelector('#tcX').onclick=()=>{d.remove();try{localStorage.setItem('tc_install_hide',String(Date.now()))}catch(e){}};
    d.querySelector('#tcI').onclick=()=>window.tcInstall();
  }
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e;removeBar();setTimeout(bar,1200)});
  addEventListener('appinstalled',()=>{removeBar();close()});
  setTimeout(()=>{if(!dp)bar()},2500);
})();
