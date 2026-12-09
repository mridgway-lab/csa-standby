(function(){var g=document.querySelector('[data-gallery]');if(!g)return;
var a=[].slice.call(g.querySelectorAll('.gal__item')),i=0,last;
var lb=document.createElement('div');lb.className='lb';lb.hidden=true;lb.setAttribute('role','dialog');lb.setAttribute('aria-modal','true');lb.setAttribute('aria-label','Photo viewer');
lb.innerHTML='<img alt=""><video muted playsinline controls loop preload="none" hidden></video><p class="lb__cap"></p><button class="lb__p" aria-label="Previous photo">&#8249;</button><button class="lb__n" aria-label="Next photo">&#8250;</button><button class="lb__x" aria-label="Close">&times;</button>';
document.body.appendChild(lb);var im=lb.querySelector('img'),cap=lb.querySelector('.lb__cap'),vd=lb.querySelector('video');
function stopV(){vd.pause();vd.removeAttribute('src');vd.hidden=true;try{vd.load()}catch(e){}}
function show(n){i=(n+a.length)%a.length;var t=a[i].querySelector('img');stopV();if(a[i].hasAttribute('data-video')){im.hidden=true;im.removeAttribute('src');vd.poster=a[i].getAttribute('data-poster')||'';vd.setAttribute('aria-label',t.alt);vd.hidden=false;vd.src=a[i].href;var pr=vd.play();if(pr&&pr.catch)pr.catch(function(){})}else{im.hidden=false;im.src=a[i].href;im.alt=t.alt}cap.textContent=t.alt+' ('+(i+1)+'/'+a.length+')';var nx=a[(i+1)%a.length];if(!nx.hasAttribute('data-video'))new Image().src=nx.href}
function open(n){last=document.activeElement;show(n);lb.hidden=false;document.documentElement.style.overflow='hidden';lb.querySelector('.lb__x').focus()}
function close(){lb.hidden=true;document.documentElement.style.overflow='';im.removeAttribute('src');stopV();if(last)last.focus()}
a.forEach(function(el,n){el.addEventListener('click',function(e){e.preventDefault();open(n)})});
lb.querySelector('.lb__p').onclick=function(){show(i-1)};lb.querySelector('.lb__n').onclick=function(){show(i+1)};lb.querySelector('.lb__x').onclick=close;
lb.addEventListener('click',function(e){if(e.target===lb)close()});
document.addEventListener('keydown',function(e){if(lb.hidden)return;if(e.key==='Escape')close();else if(e.key==='ArrowLeft')show(i-1);else if(e.key==='ArrowRight')show(i+1);else if(e.key==='Tab'){var b=lb.querySelectorAll('button'),f=b[0],l=b[b.length-1];if(e.shiftKey&&document.activeElement===f){e.preventDefault();l.focus()}else if(!e.shiftKey&&document.activeElement===l){e.preventDefault();f.focus()}}});
var x0=null;lb.addEventListener('touchstart',function(e){x0=e.touches[0].clientX},{passive:true});
lb.addEventListener('touchend',function(e){if(x0===null)return;var dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>40)show(dx<0?i+1:i-1);x0=null},{passive:true});
})();
