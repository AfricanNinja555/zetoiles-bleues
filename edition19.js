(()=>{
 const get=id=>document.getElementById(id),pages=[...document.querySelectorAll('.feuille')],nav=get('nav19'),root=document.documentElement;
 const units=get('stores19'),monthly=get('monthly19'),cost=get('cost19'),money=v=>v.toLocaleString('fr-FR')+' €';
 const lamps=Array.from({length:150},()=>document.querySelector('.points19').appendChild(document.createElement('i')));
 function refresh(){
  const n=+units.value,vol=+monthly.value,price=+cost.value,gross=Math.round(12*n*vol*5.58);
  get('ns19').textContent=n;get('vol19').textContent=vol;get('cs19').textContent=money(price);
  get('gross19').textContent=money(gross);get('net19').textContent=money(gross-n*12*price);
  lamps.forEach((lamp,i)=>lamp.classList.toggle('lit',i<n))
 }
 for(const i of [units,monthly,cost])i.oninput=refresh;refresh();
 let active=-1,own=false;
 function fit(){
  if(active<0)return;
  const page=pages[active],w=Math.min(innerWidth,1320);
  root.style.setProperty('--projWidth',w+'px');
  root.style.setProperty('--projScale',Math.min(innerWidth/w,(innerHeight-53)/page.offsetHeight).toFixed(4));
 }
 const ro=new ResizeObserver(fit);
 function show(i){
  if(i<0||i>=pages.length)return;
  if(active>=0){pages[active].querySelectorAll('video').forEach(v=>v.pause());pages[active].classList.remove('show19');ro.disconnect()}
  active=i;const p=pages[i];root.classList.add('proj19');p.classList.add('show19','anime');p.scrollTop=0;nav.hidden=false;
  get('where19').textContent=i<15?(i+1)+' / 15':['Making-of','Sources 1 / 2','Sources 2 / 2'][i-15];
  get('avant19').disabled=i===0;get('apres19').disabled=i===pages.length-1;fit();ro.observe(p);
 }
 function leave(){
  if(active<0)return;const p=pages[active];active=-1;ro.disconnect();
  p.classList.remove('show19');root.classList.remove('proj19');nav.hidden=true;
  if(own&&document.fullscreenElement===root)document.exitFullscreen().catch(()=>{});
  own=false;p.scrollIntoView({behavior:'instant',block:'center'});
 }
 pages.forEach((p,i)=>p.querySelector('.grand19').onclick=()=>{
  show(i);
  if(!document.fullscreenElement&&root.requestFullscreen){root.requestFullscreen().then(()=>{own=true;fit()}).catch(fit)}
 });
 document.addEventListener('fullscreenchange',()=>{if(own&&!document.fullscreenElement)leave();else fit()});
 addEventListener('resize',fit);
 get('exit19').onclick=leave;get('avant19').onclick=()=>show(active-1);get('apres19').onclick=()=>show(active+1);
 document.addEventListener('keydown',e=>{
  if(active<0||document.querySelector('dialog[open]'))return;
  if(e.key==='Escape'){leave();return}
  if(e.target.closest('input,video'))return;
  if(['PageUp','PageDown','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();show(active+(['PageUp','ArrowLeft'].includes(e.key)?-1:1))}
 },true);
 const back=get('back19'),theme=get('theme-audio'),client=get('client-film');
 let original;
 back.addEventListener('play',()=>{client.pause();original=theme.muted;theme.muted=true});
 back.addEventListener('pause',()=>{if(original!==undefined){theme.muted=original;original=undefined}});
 client.addEventListener('play',()=>back.pause());
 new IntersectionObserver(([e])=>{if(!e.isIntersecting&&document.fullscreenElement!==back)back.pause()}).observe(back);
})();
