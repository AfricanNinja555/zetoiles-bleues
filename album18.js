(()=>{
 const by=id=>document.getElementById(id),pages=[...document.querySelectorAll('.feuille')],guide=by('guide'),go=by('guide-open'),movie=by('client-film'),preview=by('voir-film'),theme=by('theme-audio'),intro=by('main-film'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const once=new IntersectionObserver(events=>events.forEach(e=>{
 if(!e.isIntersecting)return;
 const page=e.target;
 page.classList.add('anime');once.unobserve(page);
 if(reduce.matches)return;
 page.querySelectorAll('[data-n]').forEach(n=>{
   const begin=performance.now()+200;
   function draw(now){
    const t=Math.max(0,Math.min(1,(now-begin)/980));
    n.textContent=Math.round(+n.dataset.n*(1-(1-t)**3))+(n.dataset.unit||'');
    if(t<1)requestAnimationFrame(draw);
   }requestAnimationFrame(draw);
 });
 }),{threshold:.07});
 pages.forEach(p=>once.observe(p));
 const active=new Set();
 const onScreen=new IntersectionObserver(es=>es.forEach(e=>{
   if(e.isIntersecting){active.add(e.target);e.target.classList.add('visible18')}
   else{active.delete(e.target);e.target.classList.remove('visible18')}
 }));
 pages.forEach(p=>onScreen.observe(p));
 let raf=false;
 function position(){
  raf=false;go.hidden=by('histoire').getBoundingClientRect().top>innerHeight*.45;
  if(!reduce.matches)active.forEach(p=>{
   const r=p.getBoundingClientRect(),d=(r.top+r.height*.5-innerHeight*.5)/innerHeight;
   p.style.setProperty('--shift',Math.min(13,Math.max(-13,15*d)).toFixed(1)+'px')
  })
 }
 function queue(){if(!raf){raf=true;requestAnimationFrame(position)}}
 document.addEventListener('scroll',queue,{capture:true,passive:true});addEventListener('resize',queue);position();
 go.onclick=()=>guide.showModal();
 guide.querySelectorAll('a').forEach(l=>l.onclick=e=>{e.preventDefault();guide.close();document.querySelector(l.hash).scrollIntoView({behavior:reduce.matches?'instant':'smooth'})});
 document.addEventListener('keydown',e=>{
   if(go.hidden||document.querySelector('dialog[open]')||e.target.closest('input,video,summary,button,a')||e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    const next=e.key==='ArrowRight'?pages.find(p=>p.getBoundingClientRect().top>30):pages.slice().reverse().find(p=>p.getBoundingClientRect().top< -30);
    if(next){e.preventDefault();next.scrollIntoView({behavior:reduce.matches?'instant':'smooth'})}
   }
 });
 preview.onclick=()=>movie.play().catch(()=>{preview.hidden=true;movie.controls=true});
 let muted=null;
 function sync(){
  const playing=(!movie.paused&&!movie.muted)||(!intro.paused&&!intro.muted);
  if(playing){if(muted===null)muted=theme.muted;theme.muted=true}
  else if(muted!==null){theme.muted=muted;muted=null}
 }
 for(const v of [movie,intro])for(const ev of ['play','pause','volumechange','ended'])v.addEventListener(ev,sync);
 movie.addEventListener('play',()=>{preview.hidden=true;intro.pause()});
 movie.addEventListener('ended',()=>{preview.hidden=false;preview.textContent='↻ Revoir le parcours'});
 intro.addEventListener('play',()=>movie.pause());
 new IntersectionObserver(([e])=>{if(!e.isIntersecting&&!document.fullscreenElement)movie.pause()}).observe(movie);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)movie.pause()});
 const range=by('rental-range');
 function refresh(){
  by('contacts').textContent=(40*Number(range.value)).toLocaleString('fr-FR');
  document.querySelectorAll('.chart-row').forEach((row,i)=>row.classList.toggle('hot',Number(range.value)===(i+1)*50));
 }
 range.addEventListener('input',refresh);
 document.querySelectorAll('[data-rentals]').forEach(b=>b.addEventListener('click',refresh));refresh();
})();
