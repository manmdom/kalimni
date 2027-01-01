(function(){
  var CSS=[
    '.plc-sec{margin-top:22px;border-top:3px solid #e6e3ff;padding-top:18px}',
    '.plc-sec>h2{font-size:18px;font-weight:800;margin-bottom:6px}',
    '.plc-band{display:inline-flex;align-items:center;gap:6px;background:#f0efff;color:#5145d8;border:1px solid #e2ddff;border-radius:999px;padding:3px 12px;font-size:12px;font-weight:700;margin:0 0 12px}',
    '.plc-chip{display:inline-flex;align-items:center;background:#5145d8;color:#fff;border-radius:999px;padding:2px 10px;font-size:11px;font-weight:700;margin-inline-end:8px;white-space:nowrap}',
    '.plc-figs{display:grid;gap:10px;margin:2px 0 8px}',
    '.plc-figs .prep-fig{margin:0}',
    '.plc-figs .prep-fig figcaption{margin-top:2px;line-height:1.6}',
    '.plc-ar{font-size:15px;line-height:1.85;color:#2f2b52;background:#f7f6ff;border-inline-start:3px solid #cfc8ff;border-radius:6px;padding:7px 11px;margin:8px 0 0;direction:rtl;text-align:right}',
    '.prep-ex .plc-ar{font-size:14px;margin:6px 0 0}',
    '.plc-hide{display:none!important}'
  ].join('');
  if(!document.getElementById('plc-css')){var st=document.createElement('style');st.id='plc-css';st.textContent=CSS;document.head.appendChild(st);}
  function cardByTitle(t){var cs=document.querySelectorAll('.prep-card');for(var i=0;i<cs.length;i++){var h=cs[i].querySelector('h2');if(h&&(h.textContent||'').trim()===t)return cs[i];}return null;}
  var data=null,pageInfo=null;
  function lessonId(){var h=(location.hash||'').replace(/^#\/?/,'').split('/').filter(Boolean);return h.length>=3?h[2]:'';}
  function norm(s){return (s||'').replace(/\s+/g,' ').trim();}
  function loadPages(cb){var id=lessonId();if(!id||data)return;data={};fetch('/data/prep/'+id+'.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():null;}).then(function(d){
    var L=(d&&d.lesson)||{};var s=L.sources||{};
    pageInfo={cb:(s.course_book||{}).printed_page,wb:(s.workbook||{}).printed_page};
    var m={cb:{},wb:{},q:{}};
    (L.course_book_answers||[]).forEach(function(a){if(a.instruction&&a.instruction_ar)m.cb[norm(a.instruction)]=a.instruction_ar;});
    (L.workbook_answers||[]).forEach(function(a){if(a.instruction&&a.instruction_ar)m.wb[norm(a.instruction)]=a.instruction_ar;});
    (L.quiz||[]).forEach(function(q){if(q.q_en&&q.q_ar)m.q[norm(q.q_en)]=q.q_ar;});
    data=m;cb();
  }).catch(function(){});}
  function putAr(el,ar){
    if(!el||!ar)return;
    var host=el.parentElement;if(!host)return;
    var nx=el.nextElementSibling;
    if(nx&&nx.classList&&nx.classList.contains('plc-ar')){if(nx.textContent!==ar)nx.textContent=ar;return;}
    var p=document.createElement('p');p.className='plc-ar';p.setAttribute('dir','rtl');p.textContent=ar;
    host.insertBefore(p,el.nextSibling);
  }
  function injectAr(){
    if(!data)return;
    var cb=cardByTitle('حل كتاب الحصة'),wb=cardByTitle('حل كتاب الواجب');
    [[cb,'cb'],[wb,'wb']].forEach(function(p){
      var card=p[0];if(!card)return;var map=data[p[1]]||{};
      var insts=card.querySelectorAll('.prep-ex-inst');
      for(var i=0;i<insts.length;i++){var ar=map[norm(insts[i].textContent)];if(ar)putAr(insts[i],ar);}
    });
    var spans=document.querySelectorAll('.prep-en>span, .prep-en span[dir="ltr"]');
    for(var j=0;j<spans.length;j++){var t=norm(spans[j].textContent);var ar2=data.q[t];if(ar2)putAr(spans[j],ar2);}
  }
  function apply(){
    var cb=cardByTitle('حل كتاب الحصة'),wb=cardByTitle('حل كتاب الواجب'),im=cardByTitle('صور من الكتاب');
    if(!cb||!wb)return;
    if(im&&!im.getAttribute('data-plc')){
      var figs=im.querySelectorAll('.prep-fig');
      for(var i=0;i<figs.length;i++){
        var fig=figs[i],img=fig.querySelector('img');if(!img)continue;
        var src=img.getAttribute('src')||'';var target=/-wb[-.]/.test(src)?wb:cb;
        fig.classList.add('plc-hide');
        if(!target.querySelector('[data-plc-img="'+src+'"]')){
          var host=target.querySelector('.plc-figs');
          if(!host){host=document.createElement('div');host.className='plc-figs';var h2t=target.querySelector('h2');target.insertBefore(host,h2t.nextSibling);}
          var clone=fig.cloneNode(true);clone.classList.remove('plc-hide');clone.setAttribute('data-plc-img',src);host.appendChild(clone);
        }
      }
      im.setAttribute('data-plc','1');im.classList.add('plc-hide');
    }
    var dups=wb.querySelectorAll('.prep-figs.in-ex');for(var d=0;d<dups.length;d++)dups[d].classList.add('plc-hide');
    [[cb,'كتاب الحصة','cb'],[wb,'كتاب الواجب','wb']].forEach(function(p){
      var card=p[0],label=p[1],key=p[2];
      card.classList.add('plc-sec');
      var band=card.querySelector('.plc-band');
      if(!band){band=document.createElement('div');band.className='plc-band';var h2=card.querySelector('h2');h2.parentNode.insertBefore(band,h2.nextSibling);}
      var pg=pageInfo&&pageInfo[key];
      band.textContent=label+(pg?' · صفحة '+pg:'');
      var exs=card.querySelectorAll('.prep-ex');
      for(var k=0;k<exs.length;k++){
        var head=exs[k].querySelector('.prep-ex-head');if(!head)continue;
        if(head.querySelector('.plc-chip'))continue;
        var letter=exs[k].querySelector('.prep-ex-letter');
        var chip=document.createElement('span');chip.className='plc-chip';
        chip.textContent=label+(letter&&letter.textContent.trim()?' · تمرين '+letter.textContent.trim():'');
        head.insertBefore(chip,head.firstChild);
      }
    });
    var navs=document.querySelectorAll('.prep-nav button');
    for(var nv=0;nv<navs.length;nv++){if((navs[nv].textContent||'').trim()==='الصور')navs[nv].classList.add('plc-hide');}
    var srcs=document.querySelectorAll('.prep-src');for(var s=0;s<srcs.length;s++)srcs[s].classList.add('plc-hide');
    injectAr();
  }
  window.__plcApply=apply;
  loadPages(apply);apply();
  window.addEventListener('hashchange',function(){data=null;pageInfo=null;setTimeout(function(){loadPages(apply);apply();},400);});
  var t=null;new MutationObserver(function(){clearTimeout(t);t=setTimeout(function(){try{apply();}catch(e){}},350);}).observe(document.body,{childList:true,subtree:true});
})();
