/* awesome-ai-infographics 카탈로그 동작: 언어, 맞춰 넣기, 지연 로드, 카드 재생, 거르기와 더 보기, 상세 테마·색 견본, 복사 */
(function(){
  var $=function(s,r){return (r||document).querySelector(s)};
  var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var store={get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
  var root=document.documentElement;
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isEn=function(){return root.dataset.lang==='en'};
  var addQ=function(u,q){return u+(u.indexOf('?')<0?'?':'&')+q};

  function drawLang(){$$('.lang').forEach(function(b){b.innerHTML=isEn()?'한 / <b>EN</b>':'<b>한</b> / EN'});$$('[data-ph-ko]').forEach(function(i){i.placeholder=isEn()?i.dataset.phEn:i.dataset.phKo});if(window.__count)window.__count()}
  $$('.lang').forEach(function(b){b.addEventListener('click',function(){
    var nx=isEn()?'ko':'en';root.dataset.lang=nx;root.lang=nx;store.set('av-lang',nx);
    try{var u=new URL(location.href);if(u.searchParams.has('lang')){u.searchParams.set('lang',nx);history.replaceState(null,'',u.toString())}}catch(e){}
    drawLang();
  })});
  drawLang();

  // 맞춰 넣기: .fit 안 iframe 을 960px 이상 폭으로 그리고 상자에 맞게 줄임
  function fit(box){var f=$('iframe',box);if(!f)return;var w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;var W=Math.max(w,+box.dataset.min||960),s=w/W;f.style.width=W+'px';f.style.height=Math.ceil(h/s)+'px';f.style.transform=s<1?'scale('+s+')':''}
  var ro='ResizeObserver' in window?new ResizeObserver(function(es){es.forEach(function(e){fit(e.target)})}):null;
  function watch(box){box.classList.add('fit');fit(box);if(ro)ro.observe(box)}
  $$('.fit').forEach(function(b){if($('iframe',b))watch(b)});
  if(!ro)window.addEventListener('resize',function(){$$('.fit').forEach(fit)});
  var still=function(u){return reduce&&u.indexOf('static=1')<0?addQ(u,'static=1'):u};
  var lazy=$$('iframe[data-src]');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var f=e.target;f.src=still(f.dataset.src);f.removeAttribute('data-src');io.unobserve(f)}})},{rootMargin:'300px 0px'});
    lazy.forEach(function(f){io.observe(f)});
  }else lazy.forEach(function(f){f.src=still(f.dataset.src)});

  // 카드: 마우스를 올리거나 포커스하면 그 조각이 한 번 재생. 한 번에 1장
  var liveCard=null;
  function cardOn(c){
    if(reduce||liveCard===c)return;cardOff();
    var box=$('.media',c);if(!box)return;
    var f=document.createElement('iframe');f.src=c.dataset.live;f.title='';f.tabIndex=-1;f.setAttribute('aria-hidden','true');
    box.appendChild(f);liveCard=c;watch(box);
  }
  function cardOff(){if(!liveCard)return;var box=$('.media',liveCard),f=box&&$('iframe',box);if(f){if(ro)ro.unobserve(box);f.remove()}liveCard=null}
  $$('.card[data-live]').forEach(function(c){
    c.addEventListener('mouseenter',function(){cardOn(c)});
    c.addEventListener('mouseleave',function(){if(liveCard===c)cardOff()});
    c.addEventListener('focusin',function(){cardOn(c)});
    c.addEventListener('focusout',function(e){if(!c.contains(e.relatedTarget)&&liveCard===c)cardOff()});
  });

  var srcEl=$('#copy-src');var copy=srcEl?JSON.parse(srcEl.textContent):{};
  var live=$('#live'),rp=$('#replay');

  // 상세: 테마 전환. iframe 의 ?theme= 을 바꾸고 이 화면 주소에도 ?theme= 을 남김
  var thBtns=$$('.th[data-theme]');
  if(live&&thBtns.length){
    var base=live.dataset.base,cur=$('.themes').dataset.default,open=$('#openfile');
    var setTheme=function(th,keep){
      cur=th;thBtns.forEach(function(b){b.setAttribute('aria-pressed',b.dataset.theme===th?'true':'false')});
      var u=still(addQ(base,'theme='+encodeURIComponent(th)));live.src=u;if(open)open.href=u;
      if(!keep){try{var x=new URL(location.href);x.searchParams.set('theme',th);history.replaceState(null,'',x.toString())}catch(e){}}
    };
    thBtns.forEach(function(b){b.addEventListener('click',function(){setTheme(b.dataset.theme)})});
    var want=new URLSearchParams(location.search).get('theme');
    if(want&&thBtns.some(function(b){return b.dataset.theme===want}))setTheme(want,true);else if(reduce)live.src=still(base);
    if(rp)rp.addEventListener('click',function(){var s=live.src;live.src='about:blank';setTimeout(function(){live.src=s},30)});
  }else if(live){
    // 테마를 안 받는 조각: 강조색·바탕 견본(조각 HTML 에 :root 덮어쓰기 style 을 붙인 srcdoc)
    var b0=live.getAttribute('src'),tok={accent:'',mode:''},tokcss=$('#tokcss'),tokOrig=tokcss?tokcss.innerHTML:'';
    if(reduce)live.src=still(b0);
    var css=function(){var v=[];if(tok.accent)v.push('--accent:'+tok.accent);if(tok.mode&&copy.modes)v=v.concat(copy.modes[tok.mode]);return v.length?':root{'+v.join(';')+'}':''};
    var show=function(){
      var c=css();
      if(tokcss){if(c)tokcss.textContent=c;else tokcss.innerHTML=tokOrig}
      if(c&&copy.html){var st='<style>'+c+'</style>';var h=copy.html;var k=h.lastIndexOf('</head>');var nf=live.cloneNode(false);nf.removeAttribute('src');nf.srcdoc=k>=0?h.slice(0,k)+st+h.slice(k):h+st;live.replaceWith(nf);live=nf}
      else{live.removeAttribute('srcdoc');live.src='about:blank';setTimeout(function(){live.src=still(b0)},30)}
    };
    $$('.sw').forEach(function(b){b.addEventListener('click',function(){
      var k=b.hasAttribute('data-accent')?'accent':'mode';tok[k]=b.getAttribute(k==='accent'?'data-accent':'data-mode');
      $$('.sw[data-'+k+']').forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
      show();
    })});
    if(rp)rp.addEventListener('click',function(){if(live.hasAttribute('srcdoc')){var d=live.srcdoc;live.srcdoc='';setTimeout(function(){live.srcdoc=d},30)}else{live.src='about:blank';setTimeout(function(){live.src=still(b0)},30)}});
  }

  // 복사
  $$('.copy').forEach(function(b){b.addEventListener('click',function(){
    var v=copy[b.dataset.copy];if(v&&typeof v==='object')v=isEn()?v.en:v.ko;v=v||'';
    var done=function(){b.classList.add('ok');var old=b.innerHTML;b.innerHTML=isEn()?'Copied':"복사됨";setTimeout(function(){b.innerHTML=old;b.classList.remove('ok')},1200)};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(v).then(done,function(){fallback(v);done()});else{fallback(v);done()}
  })});
  function fallback(t){var ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch(e){}ta.remove()}

  // 조각 격자: 형태, 질문, 종류, 만든 꼴, 낱말로 거르고 24개씩 보임
  var cards=$('#cards');
  if(cards){
    var items=$$('.card',cards),moreB=$('#morebtn'),moreC=$('#morecnt');
    var STEP=24,lim=STEP,st={form:'',ans:'',fam:'',trk:'',q:''};
    var norm=function(s){return (s||'').toLowerCase().replace(/\s+/g,'')};
    var fromHash=function(){var h=new URLSearchParams(location.hash.slice(1));Object.keys(st).forEach(function(k){st[k]=h.get(k)||''})};
    var toHash=function(){var h=new URLSearchParams();Object.keys(st).forEach(function(k){if(st[k])h.set(k,st[k])});var s=h.toString();history.replaceState(null,'',s?'#'+s:location.pathname+location.search)};
    var n=0;
    window.__count=function(){$('#cnt').textContent=isEn()?n+' pieces':n+"개"};
    function apply(){
      var q=norm(st.q);n=0;
      items.forEach(function(c){
        var ok=(!st.form||c.dataset.form===st.form)&&(!st.fam||c.dataset.fam===st.fam)&&(!st.trk||c.dataset.trk===st.trk)&&(!st.ans||c.dataset.ans.split('|').indexOf(st.ans)>=0)&&(!q||norm(c.dataset.q).indexOf(q)>=0);
        if(ok)n++;c.hidden=!ok||n>lim;
      });
      $$('.chip[data-k]').forEach(function(b){b.setAttribute('aria-pressed',st[b.dataset.k]===b.dataset.v?'true':'false')});
      $('#none').hidden=n>0;$('#q').value=st.q;
      $('#clear').hidden=!(st.form||st.fam||st.ans||st.trk||st.q);
      var left=n-lim;moreB.hidden=left<=0;if(left>0)moreC.textContent=isEn()?left+' left':left+"개 남음";
      window.__count();
    }
    var reset=function(){lim=STEP;toHash();apply()};
    $$('.chip[data-k]').forEach(function(b){b.addEventListener('click',function(){var k=b.dataset.k;st[k]=st[k]===b.dataset.v?'':b.dataset.v;reset()})});
    $('#q').addEventListener('input',function(e){st.q=e.target.value;reset()});
    $('#clear').addEventListener('click',function(){st={form:'',ans:'',fam:'',trk:'',q:''};reset();$('#q').focus()});
    moreB.addEventListener('click',function(){lim+=STEP;apply()});
    window.addEventListener('hashchange',function(){fromHash();lim=STEP;apply()});
    document.addEventListener('keydown',function(e){if(e.key==='/'&&document.activeElement!==$('#q')&&!/INPUT|TEXTAREA/.test((document.activeElement||{}).tagName||'')){e.preventDefault();$('#q').focus()}});
    fromHash();apply();
  }

  // 사전 목록: 이름·다른 이름으로 거름. 조각 격자와 같은 맞춤(공백 빼고 소문자)
  var vc=$('#vcards');
  if(vc){
    var vi=$$('.vcard',vc),vg=$$('.vgroup',vc),vq=$('#vq'),vn=0;
    var vnorm=function(s){return (s||'').toLowerCase().replace(/s+/g,'')};
    window.__count=function(){$('#vcnt').textContent=isEn()?vn+' types':vn+"개"};
    var vapply=function(){
      var q=vnorm(vq.value);vn=0;
      vi.forEach(function(c){var ok=!q||vnorm(c.dataset.q).indexOf(q)>=0;c.hidden=!ok;if(ok)vn++});
      vg.forEach(function(g){g.hidden=!$$('.vcard',g).some(function(c){return !c.hidden})});
      $('#vnone').hidden=vn>0;window.__count();
    };
    var vhash=function(){vq.value=new URLSearchParams(location.hash.slice(1)).get('q')||'';vapply()};
    vq.addEventListener('input',function(){var v=vq.value;history.replaceState(null,'',v?'#q='+encodeURIComponent(v):location.pathname+location.search);vapply()});
    window.addEventListener('hashchange',function(){if(/^#q=/.test(location.hash))vhash()});
    document.addEventListener('keydown',function(e){if(e.key==='/'&&document.activeElement!==vq&&!/INPUT|TEXTAREA/.test((document.activeElement||{}).tagName||'')){e.preventDefault();vq.focus()}});
    if(/^#q=/.test(location.hash))vhash();else vapply();
  }
})();
