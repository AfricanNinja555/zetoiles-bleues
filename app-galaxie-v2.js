"use strict";
const $=id=>document.getElementById(id);
const stage=$("sky-stage"),journey=$("carte"),canvas=$("sky"),ctx=canvas.getContext("2d",{alpha:true});
const reduced=matchMedia("(prefers-reduced-motion: reduce)"),finePointer=matchMedia("(hover: hover) and (pointer: fine)");
const TAU=2*Math.PI,clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
// Étoiles repères en heures d’ascension droite et degrés de déclinaison.
// Les segments suivent des figures usuelles, réorganisées sur la carte interactive.
const charts=[
 {name:"Orion",at:[-.32,-.21],anchor:"Betelgeuse",stars:[["Betelgeuse",5.919,7.407,0.5],["Bellatrix",5.419,6.35,1.6],["Mintaka",5.533,-.299,2.2],["Alnilam",5.604,-1.202,1.7],["Alnitak",5.679,-1.943,1.8],["Saiph",5.796,-9.67,2.1],["Rigel",5.242,-8.202,.2]],edges:[["Betelgeuse","Bellatrix"],["Betelgeuse","Alnitak"],["Bellatrix","Mintaka"],["Mintaka","Alnilam"],["Alnilam","Alnitak"],["Alnitak","Saiph"],["Mintaka","Rigel"],["Saiph","Rigel"]]},
 {name:"Cassiopée",at:[-.02,-.29],anchor:"Schedar",stars:[["Caph",.153,59.15,2.3],["Schedar",.675,56.537,2.2],["Navi",.945,60.717,2.5],["Ruchbah",1.43,60.235,2.7],["Segin",1.906,63.67,3.4]],edges:[["Caph","Schedar"],["Schedar","Navi"],["Navi","Ruchbah"],["Ruchbah","Segin"]]},
 {name:"Grande Ourse",at:[.30,-.19],anchor:"Alioth",stars:[["Dubhe",11.062,61.75,1.8],["Merak",11.031,56.38,2.4],["Phecda",11.897,53.69,2.4],["Megrez",12.257,57.03,3.3],["Alioth",12.9,55.96,1.8],["Mizar",13.399,54.93,2.2],["Alkaid",13.792,49.31,1.9]],edges:[["Dubhe","Merak"],["Merak","Phecda"],["Phecda","Megrez"],["Megrez","Dubhe"],["Megrez","Alioth"],["Alioth","Mizar"],["Mizar","Alkaid"]]},
 {name:"Cygne",at:[.33,.08],anchor:"Deneb",stars:[["Deneb",20.690,45.28,1.3],["Sadr",20.370,40.26,2.3],["Albireo",19.512,27.96,3.2],["Gienah",20.770,33.97,2.5],["Fawaris",19.750,45.13,2.8]],edges:[["Deneb","Sadr"],["Sadr","Albireo"],["Gienah","Sadr"],["Sadr","Fawaris"]]},
 {name:"Lyre",at:[.07,.23],anchor:"Véga",stars:[["Véga",18.615,38.78,.1],["Zeta",18.746,37.61,4.3],["Sheliak",18.835,33.36,3.8],["Sulafat",18.983,32.69,3.4],["Delta",18.908,36.9,4.4]],edges:[["Véga","Zeta"],["Zeta","Sheliak"],["Sheliak","Sulafat"],["Sulafat","Delta"],["Delta","Zeta"]]},
 {name:"Céphée",at:[-.29,.12],anchor:"Alderamin",stars:[["Alderamin",21.309,62.59,2.5],["Alfirk",21.478,70.56,3.2],["Errai",23.655,77.63,3.5],["Iota",22.81,66.20,3.9],["Delta",22.486,58.42,3.8],["Zeta",22.181,58.20,3.8]],edges:[["Alderamin","Alfirk"],["Alfirk","Errai"],["Errai","Iota"],["Iota","Delta"],["Delta","Zeta"],["Zeta","Alderamin"],["Alderamin","Iota"]]}
];
const figures=charts.map(c=>{
 const dec=c.stars.reduce((s,p)=>s+p[2],0)/c.stars.length,ra=c.stars.reduce((s,p)=>s+p[1],0)/c.stars.length;
 const raw=c.stars.map(([name,r,d,mag])=>({name,x:-(r-ra)*15*Math.cos(dec*Math.PI/180),y:-d,mag}));
 const minX=Math.min(...raw.map(p=>p.x)),maxX=Math.max(...raw.map(p=>p.x)),minY=Math.min(...raw.map(p=>p.y)),maxY=Math.max(...raw.map(p=>p.y));
 const scale=Math.max(maxX-minX,maxY-minY)/2||1;
 const stars=raw.map(p=>({name:p.name,x:(p.x-(minX+maxX)/2)/scale,y:(p.y-(minY+maxY)/2)/scale,mag:p.mag}));
 const index=n=>stars.findIndex(p=>p.name===n);
 return {...c,stars,edges:c.edges.map(([a,b])=>[index(a),index(b)]),anchor:index(c.anchor)};
});
let width=0,height=0,angle=0,goal=0,clock=0,last=0,preview=-1,selected=-1,points=[],targets=[],originTrigger=null,pointerDown=null;
let seed=29173;
function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
// Trois profondeurs de mouvement, avec des scintillements indépendants.
const dust=Array.from({length:1450},()=>({x:random()-.5,y:random()-.5,r:.28+random()*.72,a:.24+random()*.53,phase:random()*TAU,depth:random()>.72?1:0}));
const meteors=[];
let nextMeteor=1.1;
function spawnMeteor(){
 const direction=angle-.28-random()*.28,life=.72+random()*.46;
 const speed=clamp(Math.min(width,height)*(.64+random()*.28),230,740);
 meteors.push({x:width*(.03+random()*.67),y:height*(.14+random()*.72),
  dx:Math.cos(direction),dy:Math.sin(direction),life,speed,born:clock,tail:clamp(speed*(.16+random()*.07),40,145)});
}
function drawMeteors(){
 if(reduced.matches)return;
 if(clock>=nextMeteor){
  spawnMeteor();
  nextMeteor=clock+2.1+random()*3.1;
 }
 for(let i=meteors.length-1;i>=0;i--){
  const m=meteors[i],age=clock-m.born;
  if(age>=m.life){meteors.splice(i,1);continue;}
  const opacity=clamp(Math.min(age/.12,(m.life-age)/.25));
  const x=m.x+m.dx*m.speed*age,y=m.y+m.dy*m.speed*age;
  const tx=x-m.dx*m.tail,ty=y-m.dy*m.tail,nx=-m.dy,ny=m.dx;
  const g=ctx.createLinearGradient(tx,ty,x,y);
  g.addColorStop(0,"rgba(154,189,255,0)");
  g.addColorStop(.58,"rgba(178,209,255,"+opacity*.22+")");
  g.addColorStop(1,"rgba(255,244,215,"+opacity*.95+")");
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(tx,ty);
  ctx.quadraticCurveTo(x-m.dx*m.tail*.28+nx*1.9,y-m.dy*m.tail*.28+ny*1.9,x+nx*1.25,y+ny*1.25);
  ctx.lineTo(x-nx*1.25,y-ny*1.25);
  ctx.quadraticCurveTo(x-m.dx*m.tail*.28-nx*1.4,y-m.dy*m.tail*.28-ny*1.4,tx,ty);ctx.fill();
  ctx.fillStyle="rgba(255,247,224,"+opacity+")";ctx.beginPath();ctx.arc(x,y,1.35,0,TAU);ctx.fill();
 }
}
function rotate(x,y,a){return [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];}
function resize(){
 width=stage.clientWidth;height=stage.clientHeight;
 const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(6500000/Math.max(1,width*height)));
 canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);
 const skyWidth=Math.max(width,height*16/9),skyHeight=skyWidth*9/16;
 document.documentElement.style.setProperty("--sky-width",skyWidth+"px");
 document.documentElement.style.setProperty("--sky-height",skyHeight+"px");
 updateScroll();draw();
}
function updateScroll(){goal=reduced.matches?0:TAU*clamp(scrollY/Math.max(1,journey.offsetHeight-height));if(scrollY>=journey.offsetHeight)hidePreview();}
function positions(){
 const mobile=width<=700,cx=width*.5,cy=height*.46;
 const mobileAt=[[-.32,-.22],[0,-.29],[.32,-.19],[.32,.03],[.01,.10],[-.32,.03]];
 const size=clamp(Math.min(width,height)*.092,28,100);
 return figures.map((f,i)=>{
  const at=mobile?mobileAt[i]:f.at;
  const [dx,dy]=rotate(at[0],at[1],angle),x=cx+dx*width,y=cy+dy*height;
  return f.stars.map(p=>{const [rx,ry]=rotate(p.x*size,p.y*size,angle);return [x+rx,y+ry];});
 });
}
function sparkle(x,y,r,alpha,warm=false){
 ctx.save();ctx.globalAlpha=clamp(alpha);
 const g=ctx.createRadialGradient(x,y,0,x,y,r*3.2);
 g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.15,warm?"rgba(255,222,145,.65)":"rgba(188,220,255,.7)");g.addColorStop(1,"rgba(166,198,255,0)");
 ctx.fillStyle=g;ctx.fillRect(x-r*3.2,y-r*3.2,r*6.4,r*6.4);
 ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x+.13*r,y-.13*r,x+r*.78,y);ctx.quadraticCurveTo(x+.13*r,y+.13*r,x,y+r);ctx.quadraticCurveTo(x-.13*r,y+.13*r,x-r*.78,y);ctx.quadraticCurveTo(x-.13*r,y-.13*r,x,y-r);
 ctx.fillStyle=warm?"#fff0bd":"#edf7ff";ctx.fill();ctx.restore();
}
function draw(){
 if(!width||!height)return;
 const root=document.documentElement,sw=Math.max(width,height*16/9),sh=sw*9/16,c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
 root.style.setProperty("--angle",angle+"rad");
 root.style.setProperty("--sky-scale",Math.max((width*c+height*s)/sw,(width*s+height*c)/sh));
 ctx.clearRect(0,0,width,height);
 const cx=width/2,cy=height*.46,span=Math.hypot(width,height);
 // Un léger déplacement du fond et des étoiles proches donne de la profondeur.
 const drift=Math.min(width,height)*.006;
 root.style.setProperty("--drift-x",(reduced.matches?0:Math.sin(clock*.095)*drift)+"px");
 root.style.setProperty("--drift-y",(reduced.matches?0:Math.sin(clock*.073)*drift*.7)+"px");
 root.style.setProperty("--sky-overscan",1.035);
 const nearX=Math.sin(clock*.12)*drift*1.5,nearY=Math.cos(clock*.09)*drift;
 for(const d of dust){
  const [rx,ry]=rotate(d.x*span,d.y*span,angle);
  const x=cx+rx+(d.depth?nearX:-nearX*.24),y=cy+ry+(d.depth?nearY:-nearY*.24);
  if(x<0||x>width||y<0||y>height)continue;
  const shimmer=.75+.25*Math.sin(clock*(d.depth?1.8:1.1)+d.phase);
  ctx.fillStyle="rgba(218,231,255,"+(d.a*shimmer)+")";
  ctx.beginPath();ctx.arc(x,y,d.r,0,TAU);ctx.fill();
 }
 drawMeteors();
 points=positions();
 figures.forEach((f,i)=>{
  const nodes=points[i],lit=i===selected;
  ctx.strokeStyle=lit?"rgba(225,243,255,.98)":"rgba(185,215,255,.67)";ctx.lineWidth=lit?1.65:1;
  ctx.beginPath();for(const [a,b] of f.edges){ctx.moveTo(...nodes[a]);ctx.lineTo(...nodes[b]);}ctx.stroke();
  nodes.forEach(([x,y],j)=>{
   const bright=f.stars[j].mag<2.6,r=bright?clamp(5.5-f.stars[j].mag,3,6):2.7;
   sparkle(x,y,r*(lit?1.25:1),bright?1:.8,i===0&&j===0);
  });
  const target=targets[i],p=nodes[f.anchor];if(target){target.style.left=p[0]+"px";target.style.top=p[1]+"px";}
 });
 if(preview>=0&&finePointer.matches)positionPreview(points[preview][figures[preview].anchor]);
}
function segmentDistance(x,y,a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1];
  const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1));
  return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
}
function hit(x,y){
  let nearest=-1,distance=18;
  figures.forEach((f,i)=>{
    for(const [a,b] of f.edges){
      const d=segmentDistance(x,y,points[i][a],points[i][b]);
      if(d<distance){distance=d;nearest=i;}
    }
    const p=points[i][figures[i].anchor],d=Math.hypot(x-p[0],y-p[1]);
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
  $("hover-style").textContent=w.style+" · "+figures[i].name+(w.note?" · "+w.note:"");
  previewBox.hidden=false;positionPreview(points[i][figures[i].anchor]);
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
  $("detail-style").textContent=w.style+" · "+figures[i].name;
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

const film=document.createElement("video");film.src="bd-film-animatique.mp4";film.controls=true;film.playsInline=true;film.muted=true;film.preload="metadata";
film.setAttribute("aria-label","Animatique de la publicité principale");
$("ad-frame").replaceChildren(film);
const caption=document.createElement("p");caption.className="film-caption";caption.textContent="Aperçu provisoire de la publicité · lecture sans son automatique";
$("ad-frame").after(caption);
if("IntersectionObserver" in window){
 const observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting&&!reduced.matches){film.play().catch(()=>{});}else if(!entry.isIntersecting){film.pause();}}},{threshold:.45});
 observer.observe(film);
}
function render(t){
 if(!last)last=t;
 const dt=Math.min(.05,(t-last)/1000);last=t;
 if(!reduced.matches)clock+=dt;
 angle+=(goal-angle)*(reduced.matches?1:1-Math.exp(-dt*12));
 if(Math.abs(goal-angle)<.0001)angle=goal;
 if(!reduced.matches||angle!==0)draw();
 requestAnimationFrame(render);
}
addEventListener("scroll",updateScroll,{passive:true});addEventListener("resize",resize);
reduced.addEventListener("change",()=>{updateScroll();hidePreview();draw();});
resize();requestAnimationFrame(render);


