"use strict";
const $ = id => document.getElementById(id);
const stage = $("sky-stage"), journey = $("carte"), canvas = $("sky");
const ctx = canvas.getContext("2d", {alpha:true});
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
const clamp = (v, min=0, max=1) => Math.max(min, Math.min(max, v));
const TAU = Math.PI * 2;

// Six figures distinctes, disposées dans le ciel et tournant ensemble avec la carte.
const figures = [
  {at:[-.29,-.13],p:[[-.9,.45],[-.35,.04],[.06,-.88],[.38,-.1],[.96,-.36],[.48,.75]],e:[[0,1],[1,2],[2,3],[3,4],[3,5],[5,1]]},
  {at:[-.05,-.27],p:[[-1,.3],[-.62,-.52],[-.2,.09],[.2,-.69],[.63,-.06],[1,-.38]],e:[[0,1],[1,2],[2,3],[3,4],[4,5]]},
  {at:[.27,-.18],p:[[-1,.55],[-.51,.02],[-.19,-.74],[.23,-.27],[.78,-.56],[.97,.25],[.38,.67],[-.05,.34]],e:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,1],[3,7]]},
  {at:[.30,.09],p:[[-.92,-.1],[-.48,-.77],[.05,-.44],[.26,.17],[.91,.56],[.13,.91],[-.53,.61]],e:[[0,1],[1,2],[2,3],[3,4],[3,5],[5,6],[6,0],[6,3]]},
  {at:[.07,.23],p:[[-.97,.23],[-.43,-.68],[.07,-.12],[.45,-.83],[.9,-.08],[.34,.69],[-.32,.8]],e:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,0],[2,6]]},
  {at:[-.25,.15],p:[[-.95,-.31],[-.46,-.56],[-.1,-.04],[.38,.13],[.93,-.33],[.82,.54],[.17,.82]],e:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]]}
];
let width=0, height=0, pixelRatio=1, angle=0, goal=0, clock=0, last=0;
let ambientPaused=false, selected=-1, preview=-1, visible=true;
let points=[], targets=[], originTrigger=null;
let pointerDown=null;
let seed=29173;
function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
const dust=Array.from({length:260},()=>({x:random()-.5,y:random()-.5,r:.35+random()*.85,a:.3+random()*.57,phase:random()*TAU}));
const streaks=Array.from({length:22},()=>({phase:random(),lane:random(),speed:.018+random()*.032,len:65+random()*150,alpha:.35+random()*.55}));
const glows={};
for(const color of ["195,220,255","255,231,197"]){
  const c=document.createElement("canvas");c.width=c.height=64;
  const g=c.getContext("2d"), gradient=g.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,"rgba(255,255,255,1)");
  gradient.addColorStop(.055,"rgba(255,255,255,.98)");
  gradient.addColorStop(.14,`rgba(${color},.72)`);
  gradient.addColorStop(.45,`rgba(${color},.18)`);
  gradient.addColorStop(1,`rgba(${color},0)`);
  g.fillStyle=gradient;g.fillRect(0,0,64,64);
  glows[color]=c;
}
function glow(x,y,size,warm=false,alpha=1){
  ctx.globalAlpha=alpha;
  ctx.drawImage(glows[warm?"255,231,197":"195,220,255"],x-size/2,y-size/2,size,size);
  ctx.globalAlpha=1;
}
function resize(){
  width=stage.clientWidth;height=stage.clientHeight;
  pixelRatio=Math.min(devicePixelRatio||1,2,Math.sqrt(6000000/Math.max(1,width*height)));
  canvas.width=Math.round(width*pixelRatio);canvas.height=Math.round(height*pixelRatio);
  ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
  stage.style.setProperty("--diagonal",Math.ceil(Math.hypot(width,height)+4)+"px");
  updateScroll();
  draw();
}
function updateScroll(){
  goal=reduced.matches?0:TAU*clamp(scrollY/Math.max(1,journey.offsetHeight-height));
  visible=scrollY<journey.offsetHeight-10;
  if(!visible)hidePreview();
}
function rotate(x,y,a){return [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];}
function positions(){
  const cx=width*.5,cy=height*.46;
  const size=clamp(Math.min(width,height)*.078,24,90);
  return figures.map(f=>{
    const [dx,dy]=rotate(f.at[0],f.at[1],angle);
    const x=cx+dx*width,y=cy+dy*height;
    return f.p.map(([px,py])=>{
      const [rx,ry]=rotate(px*size,py*size,angle);
      return [x+rx,y+ry];
    });
  });
}
function draw(){
  if(!width||!height)return;
  stage.style.setProperty("--angle",angle+"rad");
  ctx.clearRect(0,0,width,height);
  const cx=width*.5,cy=height*.46,span=Math.hypot(width,height);
  for(const s of dust){
    const [rx,ry]=rotate(s.x*span,s.y*span,angle);
    const x=cx+rx,y=cy+ry;
    if(x<0||x>width||y<0||y>height)continue;
    ctx.fillStyle=`rgba(218,233,255,${s.a*(.92+.08*Math.sin(clock*.7+s.phase))})`;
    ctx.beginPath();ctx.arc(x,y,s.r,0,TAU);ctx.fill();
  }
  points=positions();
  figures.forEach((f,i)=>{
    const lit=i===selected, nodes=points[i];
    ctx.strokeStyle=lit?"rgba(191,224,255,.86)":"rgba(167,197,245,.47)";
    ctx.lineWidth=lit?1.35:.8;ctx.beginPath();
    for(const [a,b] of f.e){ctx.moveTo(...nodes[a]);ctx.lineTo(...nodes[b]);}
    ctx.stroke();
    nodes.forEach(([x,y],j)=>{
      const bright=j===2;
      if(bright||j%2===0)glow(x,y,(bright?34:17)*(lit?1.2:1),i===3&&bright,bright?1:.8);
      ctx.fillStyle=bright?"#fff":"#dfebff";
      ctx.beginPath();ctx.arc(x,y,bright?2.2:1.35,0,TAU);ctx.fill();
    });
    const target=targets[i];
    if(target){target.style.left=nodes[2][0]+"px";target.style.top=nodes[2][1]+"px";}
  });
  const a=angle-.38,dx=Math.cos(a),dy=Math.sin(a);
  for(const s of streaks){
    const t=(s.phase+clock*s.speed)%1;
    const x=(t*(width+360))-180,y=s.lane*height+Math.sin(t*Math.PI)*height*.055;
    const fade=Math.min(1,t/.12,(1-t)/.14)*s.alpha;
    if(fade<=0)continue;
    const sx=x-dx*s.len,sy=y-dy*s.len;
    const g=ctx.createLinearGradient(sx,sy,x,y);
    g.addColorStop(0,"rgba(160,194,255,0)");
    g.addColorStop(.7,`rgba(179,211,255,${fade*.35})`);
    g.addColorStop(1,`rgba(246,250,255,${fade})`);
    ctx.strokeStyle=g;ctx.lineWidth=1.15;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(x,y);ctx.stroke();
    glow(x,y,13,false,fade);
  }
  if(preview>=0&&finePointer.matches)positionPreview(points[preview][2]);
}
function segmentDistance(x,y,a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1];
  const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1));
  return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
}
function hit(x,y){
  let nearest=-1,distance=18;
  figures.forEach((f,i)=>{
    for(const [a,b] of f.e){
      const d=segmentDistance(x,y,points[i][a],points[i][b]);
      if(d<distance){distance=d;nearest=i;}
    }
    const p=points[i][2],d=Math.hypot(x-p[0],y-p[1]);
    if(d<Math.min(distance,24)){distance=d;nearest=i;}
  });
  return nearest;
}
const previewBox=$("hover-preview"), previewVideo=$("hover-video");
previewVideo.muted=true;
previewVideo.onloadeddata=()=>{if(preview>=0)previewBox.classList.add("is-playing");};
previewVideo.onerror=()=>previewBox.classList.remove("is-playing");
function hidePreview(){
  preview=-1;selected=-1;previewBox.hidden=true;previewBox.classList.remove("is-playing");
  previewVideo.pause();
  if(previewVideo.hasAttribute("src")){previewVideo.removeAttribute("src");previewVideo.load();}
  stage.style.cursor="";
}
function positionPreview(p){
  const w=previewBox.offsetWidth,h=previewBox.offsetHeight;
  const x=p[0]+22+w<width-10?p[0]+22:p[0]-w-22;
  previewBox.style.left=clamp(x,10,Math.max(10,width-w-10))+"px";
  previewBox.style.top=clamp(p[1]-h/2,10,Math.max(10,height-h-10))+"px";
}
function showPreview(i){
  if(i<0){if(preview>=0)hidePreview();return;}
  if(preview===i)return;
  hidePreview();preview=i;selected=i;
  const w=worlds[i];
  $("hover-image").src=w.poster;$("hover-name").textContent=w.name;
  $("hover-style").textContent=w.style+(w.note?" · "+w.note:"");
  previewBox.hidden=false;positionPreview(points[i][2]);
  if(!reduced.matches){
    previewVideo.src=w.video;
    previewVideo.play().catch(()=>{});
  }
}
function coordinates(e){const r=stage.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
stage.addEventListener("pointermove",e=>{
  if(e.pointerType!=="mouse"||!finePointer.matches||!points.length)return;
  if(e.target.closest(".masthead,.stage-footer,.hero-copy")){hidePreview();return;}
  const [x,y]=coordinates(e),b=e.target.closest(".star-target");
  const i=b?Number(b.dataset.index):hit(x,y);
  showPreview(i);stage.style.cursor=i>=0?"pointer":"";
});
stage.addEventListener("pointerleave",hidePreview);
stage.addEventListener("pointerdown",e=>{
  if(e.target.closest("button,a"))return;
  pointerDown={x:e.clientX,y:e.clientY};
});
stage.addEventListener("pointerup",e=>{
  if(!pointerDown||e.target.closest("button,a")){pointerDown=null;return;}
  const d=Math.hypot(e.clientX-pointerDown.x,e.clientY-pointerDown.y);pointerDown=null;
  if(d>10||!points.length)return;
  const [x,y]=coordinates(e),i=hit(x,y);
  if(i>=0)openWorld(i,$("index-trigger"));
});
stage.addEventListener("pointercancel",()=>{pointerDown=null;});

const indexDialog=$("world-index"),detail=$("world-detail"),video=$("detail-video");
const media=video.parentElement;
worlds.forEach((w,i)=>{
  const b=document.createElement("button");
  b.type="button";b.className="star-target";b.dataset.index=i;
  b.setAttribute("aria-label",`Explorer ${w.name} — ${w.style}`);
  b.addEventListener("click",()=>openWorld(i,b));
  b.addEventListener("focus",()=>{selected=i;});
  b.addEventListener("blur",()=>{if(preview<0)selected=-1;});
  $("constellation-targets").append(b);targets.push(b);
  const item=document.createElement("button");item.type="button";item.className="index-item";
  const label=document.createElement("span"),title=document.createElement("strong"),sub=document.createElement("small"),arrow=document.createElement("span");
  title.textContent=w.name;sub.textContent=w.style;arrow.textContent="↗";arrow.className="arrow";arrow.setAttribute("aria-hidden","true");
  label.append(title,sub);item.append(label,arrow);
  item.addEventListener("click",()=>{indexDialog.close();openWorld(i,$("index-trigger"));});
  $("index-list").append(item);
});
$("index-trigger").onclick=()=>{hidePreview();indexDialog.showModal();};
$("index-close").onclick=()=>indexDialog.close();
function openWorld(i,trigger){
  hidePreview();originTrigger=trigger;
  const w=worlds[i];
  $("detail-poster").src=w.poster;
  $("detail-style").textContent=w.style;
  $("detail-title").textContent=w.name;
  $("detail-description").textContent=w.description;
  $("detail-kit").textContent=w.kit;
  $("detail-note").hidden=!w.note;$("detail-note").textContent=w.note||"";
  media.classList.remove("is-ready");
  video.muted=true;video.src=w.video;video.load();
  detail.showModal();
  video.play().catch(()=>{});
}
video.addEventListener("loadeddata",()=>media.classList.add("is-ready"));
video.addEventListener("error",()=>{
  media.classList.remove("is-ready");
  $("detail-note").textContent="Lecture indisponible. Vérifiez le fichier vidéo.";
  $("detail-note").hidden=false;
});
function closeWorld(){if(detail.open)detail.close();}
$("detail-close").onclick=closeWorld;$("detail-back").onclick=closeWorld;
detail.addEventListener("close",()=>{
  video.pause();video.removeAttribute("src");video.load();media.classList.remove("is-ready");
  if(originTrigger)originTrigger.focus({preventScroll:true});originTrigger=null;
});
for(const dialog of [indexDialog,detail]){
  dialog.addEventListener("click",e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  });
}
$("motion-control").onclick=()=>{
  ambientPaused=!ambientPaused;
  $("motion-control").setAttribute("aria-pressed",String(ambientPaused));
  $("motion-control").textContent=ambientPaused?"Reprendre les étoiles":"Pause du ciel";
};
// Ajouter le film final dans videos/publicite.mp4 puis renseigner ce chemin.
const AD_VIDEO = null;
if(AD_VIDEO){
  const v=document.createElement("video");v.src=AD_VIDEO;v.controls=true;v.playsInline=true;v.preload="metadata";
  $("ad-frame").replaceChildren(v);
}
function render(t){
  if(!last)last=t;
  const dt=Math.min(.05,(t-last)/1000);last=t;
  if(!ambientPaused&&!reduced.matches)clock+=dt;
  const previous=angle;
  angle+=(goal-angle)*(reduced.matches?1:1-Math.exp(-dt*12));
  if(Math.abs(goal-angle)<.0001)angle=goal;
  if(visible&&(!ambientPaused||Math.abs(angle-previous)>.00001||!reduced.matches))draw();
  requestAnimationFrame(render);
}
addEventListener("scroll",updateScroll,{passive:true});
addEventListener("resize",resize);
reduced.addEventListener("change",()=>{updateScroll();hidePreview();});
resize();requestAnimationFrame(render);
