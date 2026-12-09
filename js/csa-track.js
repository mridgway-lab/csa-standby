/* Book Now safety net (Oct 20 2026). Never blocks or stops the click; if no Xola popup,
   new tab or navigation happens within 3s, open the checkout URL directly. */
(function(w,d){
  var st=d.createElement('style');st.textContent='.xola-checkout.csa-loading{opacity:.75;cursor:progress}';(d.head||d.documentElement).appendChild(st);
  var leaving=false; w.addEventListener('pagehide',function(){leaving=true;}); w.addEventListener('beforeunload',function(){leaving=true;});
  var blurred=false; w.addEventListener('blur',function(){blurred=true;});
  function popupOpen(){var f=d.querySelectorAll('iframe');for(var i=0;i<f.length;i++){var s=f[i].src||'';
    if(/xola\.(app|com)/.test(s)){var r=f[i].getBoundingClientRect(),cs=getComputedStyle(f[i]);if(r.width>100&&cs.display!=='none'&&cs.visibility!=='hidden')return true;}}return false;}
  d.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a.xola-checkout,.xola-checkout a,.xola-checkout'); if(!a)return;
    var link=a.tagName==='A'?a:(a.querySelector('a')||a.closest('a')); var href=link&&link.href;
    if(!href||!/^https:\/\/[^/]*xola\.(app|com)\//.test(href))return;
    var btn=a.closest('.xola-checkout')||a; btn.classList.add('csa-loading'); btn.setAttribute('aria-busy','true');
    var hidden0=d.visibilityState; blurred=false;
    setTimeout(function(){btn.classList.remove('csa-loading');btn.removeAttribute('aria-busy');
      if(leaving||blurred||popupOpen()||d.visibilityState!=='visible'||hidden0!=='visible')return;
      if(w.csaTrack)try{w.csaTrack('book_now_fallback',{xola_button:btn.getAttribute('data-button-id')||''});}catch(x){}
      w.location.href=href;},3000);
  },true);
})(window,document);
/* CSA event tracking (Oct 20 2026). Parent-page listeners only; nothing runs inside Xola. */
(function(w,d,l){
  if(typeof w.gtag!=='function')return;
  var page=l.pathname;
  /* 1. Keep gclid / gbraid / wbraid / UTMs first-party for 90 days (gtag's conversion linker also writes _gcl_aw). */
  try{
    var q=new URLSearchParams(l.search), keys=['gclid','gbraid','wbraid','utm_source','utm_medium','utm_campaign','utm_term','utm_content'], got={};
    keys.forEach(function(k){var v=q.get(k); if(v)got[k]=v.slice(0,200);});
    if(Object.keys(got).length){got.ts=Date.now(); got.landing=page;
      localStorage.setItem('csa_attr',JSON.stringify(got));
      d.cookie='csa_attr='+encodeURIComponent(JSON.stringify(got))+';path=/;max-age=7776000;SameSite=Lax;Secure';}
  }catch(e){}
  function attr(){try{var a=JSON.parse(localStorage.getItem('csa_attr')||'{}'); if(a.ts&&Date.now()-a.ts>7776e6)return {}; return a;}catch(e){return {};}}
  function send(name,p){p=p||{}; p.page=p.page||page; var a=attr();
    if(a.utm_campaign&&!p.campaign)p.campaign=a.utm_campaign; if(a.gclid)p.has_gclid='yes';
    w.gtag('event',name,p);}
  w.csaTrack=send;
  function tourOf(a){
    var t=a.getAttribute('data-tour'); if(t)return t;
    var card=a.closest('[data-tour],article,.card,.tour-card,section');
    var h=card&&card.querySelector('h1,h2,h3'); if(h)return h.textContent.trim().slice(0,90);
    return (d.querySelector('h1')||{textContent:d.title}).textContent.trim().slice(0,90);}
  /* 2. Clicks */
  d.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a'); if(!a)return;
    var h=a.getAttribute('href')||'';
    if(/^tel:/i.test(h)) send('call_click',{link_text:(a.getAttribute('aria-label')||a.textContent).trim().slice(0,60),link_class:(a.className||'').toString().slice(0,60)});
    else if(/^sms:/i.test(h)) send('text_click',{});
    else if(/^mailto:/i.test(h)) send('email_click',{});
    else if(a.classList.contains('xola-checkout')||/xola\.(app|com)/.test(h)){
      var tour=tourOf(a), btn=a.getAttribute('data-button-id')||'';
      send('book_now_click',{tour:tour,xola_button:btn});
      if(a.classList.contains('xola-checkout')){ w.__csaLastTour=tour;
        var tries=0,iv=setInterval(function(){ /* popup open = Xola iframe appears */
          var f=d.querySelector('iframe[src*="xola.app"],iframe[src*="xola.com"]');
          if(f&&f.offsetParent!==null||f&&f.getBoundingClientRect().width>0){clearInterval(iv); send('booking_popup_open',{tour:tour,xola_button:btn});}
          else if(++tries>40)clearInterval(iv);},250);}
    }
  },true);
  /* 3. Xola checkout postMessage (listen only) */
  var sentBegin=0, seen={};
  w.addEventListener('message',function(e){
    if(!/(^|\.)xola\.(app|com)$/.test((e.origin||'').replace(/^https?:\/\//,'').split(':')[0]))return;
    var m=e.data; if(typeof m==='string'){try{m=JSON.parse(m);}catch(x){m={type:m};}}
    if(!m||typeof m!=='object')return;
    var t=String(m.type||m.event||m.name||m.action||'').toLowerCase(); if(!t)return;
    w.__csaXolaMsgs=(w.__csaXolaMsgs||[]).concat([t]).slice(-50);
    var dd=m.data||m.payload||m.detail||{};
    var order=dd.order||dd.purchase||dd;
    var val=Number(order.amount||order.total||order.value||(order.price&&order.price.amount)||0)||undefined;
    var id=order.id||order._id||order.orderId||dd.id;
    if(!sentBegin&&/(checkout|cart|payment).*(start|begin|open|load|view)|add.?to.?cart|step/.test(t)&&!/purchase|complete|success|confirm/.test(t)){
      sentBegin=1; send('begin_checkout',{currency:'USD',value:val,tour:w.__csaLastTour||'',xola_event:t});}
    if(/purchase|order.?(complete|created|success)|checkout.?(complete|success)|booking.?(complete|confirm)|transaction/.test(t)){
      var key=id||t+val; if(seen[key])return; seen[key]=1;
      /* Nov 16 2026: no longer sends 'purchase' (it double-counted; Xola's own GA4 tag on x2-checkout.xola.app sends the real purchase).
         Kept as a non-key diagnostic event; message type is in the event name so it shows in reports without a custom dimension. */
      send(('xsig_'+t.replace(/[^a-z0-9]+/g,'_')).slice(0,40),{value:val,xola_id:id?String(id):'',tour:w.__csaLastTour||'',xola_event:t});}
  });
})(window,document,location);
