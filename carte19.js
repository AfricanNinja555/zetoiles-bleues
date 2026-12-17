"use strict";
const $=id=>document.getElementById(id);
const stage=$("sky-stage"),mapLayer=$("map-layer"),journey=$("carte"),canvas=$("sky"),ctx=canvas.getContext("2d",{alpha:true});
const meteorCanvas=$("meteors"),meteorCtx=meteorCanvas.getContext("2d",{alpha:true});
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const TAU=2*Math.PI,clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
// Étoiles repères en heures d’ascension droite et degrés de déclinaison.
// Les segments suivent des figures usuelles, réorganisées sur la carte interactive.
const charts=[
 {name:"Orion",anchor:"Betelgeuse",stars:[["Betelgeuse",5.919,7.407,0.5],["Bellatrix",5.419,6.35,1.6],["Mintaka",5.533,-.299,2.2],["Alnilam",5.604,-1.202,1.7],["Alnitak",5.679,-1.943,1.8],["Saiph",5.796,-9.67,2.1],["Rigel",5.242,-8.202,.2]],edges:[["Betelgeuse","Bellatrix"],["Betelgeuse","Alnitak"],["Bellatrix","Mintaka"],["Mintaka","Alnilam"],["Alnilam","Alnitak"],["Alnitak","Saiph"],["Mintaka","Rigel"],["Saiph","Rigel"]]},
 {name:"Cassiopée",anchor:"Schedar",stars:[["Caph",.153,59.15,2.3],["Schedar",.675,56.537,2.2],["Navi",.945,60.717,2.5],["Ruchbah",1.43,60.235,2.7],["Segin",1.906,63.67,3.4]],edges:[["Caph","Schedar"],["Schedar","Navi"],["Navi","Ruchbah"],["Ruchbah","Segin"]]},
 {name:"Grande Ourse",anchor:"Alioth",stars:[["Dubhe",11.062,61.75,1.8],["Merak",11.031,56.38,2.4],["Phecda",11.897,53.69,2.4],["Megrez",12.257,57.03,3.3],["Alioth",12.9,55.96,1.8],["Mizar",13.399,54.93,2.2],["Alkaid",13.792,49.31,1.9]],edges:[["Dubhe","Merak"],["Merak","Phecda"],["Phecda","Megrez"],["Megrez","Dubhe"],["Megrez","Alioth"],["Alioth","Mizar"],["Mizar","Alkaid"]]},
 {name:"Cygne",anchor:"Deneb",stars:[["Deneb",20.690,45.28,1.3],["Sadr",20.370,40.26,2.3],["Albireo",19.512,27.96,3.2],["Gienah",20.770,33.97,2.5],["Fawaris",19.750,45.13,2.8]],edges:[["Deneb","Sadr"],["Sadr","Albireo"],["Gienah","Sadr"],["Sadr","Fawaris"]]},
 {name:"Lyre",anchor:"Véga",stars:[["Véga",18.615,38.78,.1],["Zeta",18.746,37.61,4.3],["Sheliak",18.835,33.36,3.8],["Sulafat",18.983,32.69,3.4],["Delta",18.908,36.9,4.4]],edges:[["Véga","Zeta"],["Zeta","Sheliak"],["Sheliak","Sulafat"],["Sulafat","Delta"],["Delta","Zeta"]]},
 {name:"Céphée",anchor:"Alderamin",stars:[["Alderamin",21.309,62.59,2.5],["Alfirk",21.478,70.56,3.2],["Errai",23.655,77.63,3.5],["Iota",22.81,66.20,3.9],["Delta",22.486,58.42,3.8],["Zeta",22.181,58.20,3.8]],edges:[["Alderamin","Alfirk"],["Alfirk","Errai"],["Errai","Iota"],["Iota","Delta"],["Delta","Zeta"],["Zeta","Alderamin"],["Alderamin","Iota"]]}
];
// Petites figures secondaires. Tracés indicatifs en ascension droite / déclinaison.
for(const [name,stars,edges] of [
 ["Triangle",[["Mothallah",1.885,29.58],["Bêta",2.159,34.99],["Gamma",2.289,33.85]],"011220"],
 ["Flèche",[["Sham",19.668,18.01],["Bêta",19.684,17.48],["Delta",19.789,18.53],["Gamma",19.979,19.49]],"021223"],
 ["Dauphin",[["Rotanev",20.626,14.6],["Sualocin",20.66,15.91],["Gamma",20.778,16.12],["Delta",20.725,15.07],["Epsilon",20.553,11.30]],"0112233004"],
 ["Couronne boréale",[["Alphecca",15.578,26.715],["Nusakan",15.464,29.106],["Thêta",15.548,31.36],["Gamma",15.712,26.3],["Delta",15.826,26.1],["Epsilon",15.96,26.88],["Iota",16.024,29.85]],"211003344556"],
 ["Croix du Sud",[["Acrux",12.443,-63.1],["Gacrux",12.519,-57.11],["Mimosa",12.796,-59.69],["Delta",12.253,-58.75]],"0123"],
 ["Bélier",[["Hamal",2.12,23.46],["Sheratan",1.91,20.80],["Mesarthim",1.89,19.3],["Botein",3.19,19.73]],"300112"]
])charts.push({name,anchor:stars[0][0],stars:stars.map((v,j)=>[...v,2+j*.45]),edges:edges.match(/../g).map(e=>[stars[+e[0]][0],stars[+e[1]][0]])});
const figures=charts.map(c=>{
 const dec=c.stars.reduce((s,p)=>s+p[2],0)/c.stars.length,ra=c.stars.reduce((s,p)=>s+p[1],0)/c.stars.length;
 const raw=c.stars.map(([name,r,d,mag])=>({name,x:-(r-ra)*15*Math.cos(dec*Math.PI/180),y:-d,mag}));
 const minX=Math.min(...raw.map(p=>p.x)),maxX=Math.max(...raw.map(p=>p.x)),minY=Math.min(...raw.map(p=>p.y)),maxY=Math.max(...raw.map(p=>p.y));
 const scale=Math.max(maxX-minX,maxY-minY)/2||1;
 const stars=raw.map(p=>({name:p.name,x:(p.x-(minX+maxX)/2)/scale,y:(p.y-(minY+maxY)/2)/scale,mag:p.mag}));
 const index=n=>stars.findIndex(p=>p.name===n);
 return {...c,stars,edges:c.edges.map(([a,b])=>[index(a),index(b)]),anchor:index(c.anchor)};
});
let width=0,height=0,angle=0,goal=0,clock=0,last=0,preview=-1,selected=-1,hoverClock=0,points=[],targets=[],originTrigger=null,pointerDown=null;
let layout=[],figureSizes=[],starLayer=null,starSpan=0,twinkles=[],hoverPoint=null,lastSkyAngle=NaN,mapVisibility=1,twinkleSprites=null;
const MAX_ANGLE=.30,MAX_TURN_RATE=.24;
// Teintes des étoiles et de leurs halos.
const STAR_COLORS=[
 {rgb:"146,192,255",core:"#d9ecff"},
 {rgb:"91,231,236",core:"#c4ffff"},
 {rgb:"171,137,255",core:"#e4d7ff"},
 {rgb:"255,137,192",core:"#ffdeed"},
 {rgb:"255,194,100",core:"#fff1c1"},
 {rgb:"205,222,255",core:"#f0f6ff"}
];
const colorWeights=[0,0,0,1,1,2,2,3,4,5];
const pickColor=()=>colorWeights[Math.floor(Math.random()*colorWeights.length)];
const figureMotion=figures.map(()=>({
 xPhase:Math.random()*TAU,yPhase:Math.random()*TAU,turnPhase:Math.random()*TAU,
 xRate:.27+Math.random()*.22,yRate:.24+Math.random()*.20,
 turnRate:.20+Math.random()*.18,color:pickColor()
}));
const starMotion=figures.map(f=>f.stars.map(()=>({
 phase:Math.random()*TAU,rate:1.15+Math.random()*1.55,color:pickColor()
})));
const layoutSeed=Math.floor(Math.random()*4294967296);
// Le tirage reste stable pendant la visite et évite les positions du chargement précédent.
let previousLayout=[];
try{previousLayout=JSON.parse(sessionStorage.getItem("zetoiles-map-layout")||"[]");}catch(_){}
let seed=Math.floor(Math.random()*4294967296);
function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
function rotate(x,y,a){return [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];}
function centerAt(p,a){
 const [x,y]=rotate(p.x-width/2,p.y-height/2,a);
 return [width/2+x,height/2+y];
}
function buildLayout(){
 // Échantillonnage sur toute la page. Les figures déjà placées repoussent
 // les suivantes, sans imposer de cercle ni de rangées.
 let state=layoutSeed;
 const rand=()=>{state=(state*1664525+1013904223)>>>0;return state/4294967296;};
 const frame=mapLayer.getBoundingClientRect();
 const blocks=[...mapLayer.querySelectorAll(".brand,.index-trigger,.hero-copy,.scroll-link")].map(el=>{
  const r=el.getBoundingClientRect();
  return {left:r.left-frame.left,top:r.top-frame.top,right:r.right-frame.left,bottom:r.bottom-frame.top};
 });
 const overlap=(a,b,g)=>a.left<b.right+g&&a.right>b.left-g&&a.top<b.bottom+g&&a.bottom>b.top-g;
 const bounds=(p,i,size)=>{
  const xs=figures[i].stars.map(s=>p.x+s.x*size),ys=figures[i].stars.map(s=>p.y+s.y*size);
  return {left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)};
 };
 const order=figures.map((_,i)=>i);
 for(let i=order.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
 const base=clamp(Math.min(width,height)*.099,26,98);
 const variation=figures.map(()=>.87+rand()*.23);
 order.sort((a,b)=>(a>=6)-(b>=6));let result=[],sizes=[];
 for(let pass=0;pass<14;pass++){
  result=Array(figures.length).fill(null);sizes=variation.map((v,i)=>base*v*(i>=6?.55:1)*Math.pow(.88,pass));
  const occupied=[];
  for(const i of order){
   const candidates=[];
   for(let n=0;n<300;n++){
    const p={x:rand()*width,y:rand()*height},box=bounds(p,i,sizes[i]);
    if(box.left<14||box.right>width-14||box.top<14||box.bottom>height-14)continue;
    if(Array.isArray(previousLayout)&&previousLayout.some((q,j)=>q&&Number.isFinite(q.x)&&Number.isFinite(q.y)&&
      Math.hypot(p.x/width-q.x,p.y/height-q.y)<(j===i&&pass<9 ? .15 : .065)))continue;
    if(blocks.some(b=>overlap(box,b,20))||occupied.some(q=>overlap(box,q.box,i>=6?14:24)))continue;
    let distance=1,alignment=0;
    for(const q of occupied){
     const dx=Math.abs(p.x-q.p.x)/width,dy=Math.abs(p.y-q.p.y)/height;
     distance=Math.min(distance,Math.hypot(dx,dy));
     alignment=Math.max(alignment,Math.max(0,1-dx/.075)*.085,Math.max(0,1-dy/.09)*.085);
    }
    candidates.push({p,box,score:distance-alignment+rand()*.035});
   }
   if(!candidates.length)break;
   candidates.sort((a,b)=>b.score-a.score);
   const pool=occupied.length?Math.max(1,Math.ceil(candidates.length*.12)):candidates.length;
   const chosen=candidates[Math.floor(rand()*pool)];
   result[i]=chosen.p;occupied.push(chosen);
  }
  if(occupied.length===figures.length)break;
 }
 if(result.some(p=>!p)){const n=width>height?4:3;result=figures.map((_,i)=>({x:(i%n+.5)*width/n,y:(Math.floor(i/n)+.5)*height/(12/n)}));sizes=figures.map((_,i)=>base*(i>=6?.44:.7))}
 layout=result;figureSizes=sizes;
 try{sessionStorage.setItem("zetoiles-map-layout",JSON.stringify(layout.map(p=>({x:p.x/width,y:p.y/height}))));}catch(_){}
}
function makeStarLayer(){
 // Trame haute définition mise en cache pour conserver des étoiles nettes sans recalcul coûteux.
 starSpan=Math.hypot(width,height)*1.12;
 const resolution=Math.min(devicePixelRatio||1,2,3072/Math.max(1,starSpan));
 starLayer=document.createElement("canvas");
 starLayer.width=starLayer.height=Math.max(1,Math.round(starSpan*resolution));
 const c=starLayer.getContext("2d");c.scale(resolution,resolution);
 twinkles=[];
 if(!twinkleSprites)twinkleSprites=STAR_COLORS.map(makeTwinkleSprite);
 const count=Math.round(clamp(starSpan*starSpan/1100,500,2600)*.75);
 for(let i=0;i<count;i++){
  const x=random()*starSpan,y=random()*starSpan;
  const r=.23+Math.pow(random(),2)*.60,alpha=.22+random()*.46;
  const color=pickColor();
  c.fillStyle="rgba("+STAR_COLORS[color].rgb+","+alpha+")";
  c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  if(random()<.24)twinkles.push({x:x-starSpan/2,y:y-starSpan/2,r:1.45+random()*2.05,phase:random()*TAU,speed:1.0+random()*1.65,color});
 }
}
function resize(){
 const oldW=width,oldH=height;
 width=mapLayer.clientWidth;height=mapLayer.clientHeight;
 if(!width||!height)return;
 const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(6500000/(width*height)));
 canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);
 meteorCanvas.width=canvas.width;meteorCanvas.height=canvas.height;meteorCtx.setTransform(ratio,0,0,ratio,0,0);
 const skyWidth=Math.max(width,height*16/9),skyHeight=skyWidth*9/16;
 document.documentElement.style.setProperty("--sky-width",skyWidth+"px");
 document.documentElement.style.setProperty("--sky-height",skyHeight+"px");
 if(!layout.length||Math.abs(width-oldW)>30||Math.abs(height-oldH)>90)buildLayout();
 else layout=layout.map(p=>({x:p.x*width/oldW,y:p.y*height/oldH}));
 if(!starLayer||Math.abs(Math.hypot(width,height)*1.12-starSpan)>starSpan*.05)makeStarLayer();
 lastSkyAngle=NaN;
 updateScroll();draw();
}
function updateScroll(){
 const scrollPosition=document.documentElement.classList.contains("presentation-mode")
   ? document.querySelector("main").scrollTop : scrollY;
 const view=scrollPosition/Math.max(1,height);
 const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
 goal=reduced.matches?0:MAX_ANGLE*smooth(0,1.02,view);
 // La carte occupe le premier écran complet. Chaque scène suivante
 // dispose de sa propre plage de défilement, sans fondu superposé.
 mapVisibility=reduced.matches?1:1-smooth(1.05,1.35,view);
 const logo=reduced.matches?1:smooth(1.52,1.82,view)*(1-smooth(2.72,2.95,view));
 const film=reduced.matches?1:smooth(3.10,3.32,view)*(1-smooth(4.45,4.68,view));
 const ink=reduced.matches?1:smooth(1.58,2.12,view);
 const trail=reduced.matches?1:smooth(1.52,1.91,view);
 const entrance=reduced.matches?1:smooth(1.52,1.88,view);
 const root=document.documentElement;
 root.style.setProperty("--map-opacity",String(mapVisibility));
 root.style.setProperty("--logo-opacity",String(logo));
 root.style.setProperty("--logo-scale",String(.83+.17*entrance));
 root.style.setProperty("--logo-turn",String(-5*(1-entrance))+"deg");
 root.style.setProperty("--logo-ink",String(ink));
 root.style.setProperty("--logo-trail-ink",String(trail));
 root.style.setProperty("--feature-opacity",String(film));
 $("ouverture").classList.toggle("is-active",!reduced.matches&&logo>.08);
 const interactive=reduced.matches||mapVisibility>.65;
 $("constellation-targets").inert=!interactive;
 if(!interactive&&preview>=0)hidePreview();
 if(reduced.matches&&width&&height)draw();
 document.dispatchEvent(new CustomEvent("zetoiles-sequence",{detail:{film,view}}));
}
function positions(){
 return layout.map((p,i)=>{
  const [x,y]=centerAt(p,angle),motion=figureMotion[i],motionTime=preview===i?hoverClock:clock;
  // Chaque figure se déplace comme un ensemble. Ses points et ses zones
  // interactives restent donc parfaitement superposés.
  const turn=reduced.matches?0:Math.sin(motionTime*motion.turnRate+motion.turnPhase)*.045;
  const offsets=figures[i].stars.map(s=>rotate(s.x*figureSizes[i],s.y*figureSizes[i],angle+turn));
  const amplitude=clamp(Math.min(width,height)*.024,6,24);
  let dx=reduced.matches?0:(Math.sin(motionTime*motion.xRate+motion.xPhase)-Math.sin(motion.xPhase))*amplitude*.72;
  let dy=reduced.matches?0:(Math.sin(motionTime*motion.yRate+motion.yPhase)-Math.sin(motion.yPhase))*amplitude*.65;
  const xs=offsets.map(q=>x+q[0]),ys=offsets.map(q=>y+q[1]);
  const minDx=8-Math.min(...xs),maxDx=width-8-Math.max(...xs);
  const minDy=8-Math.min(...ys),maxDy=height-8-Math.max(...ys);
  if(minDx<=maxDx)dx=clamp(dx,minDx,maxDx);
  if(minDy<=maxDy)dy=clamp(dy,minDy,maxDy);
  return offsets.map(([rx,ry])=>[x+rx+dx,y+ry+dy]);
 });
}
// Des trajectoires indépendantes couvrent tous les angles du ciel.
const meteors=[];
let nextMeteor=0;
function spawnMeteor(age=0){
 const direction=random()*TAU,dx=Math.cos(direction),dy=Math.sin(direction);
 const life=.76+random()*.44;
 const speed=clamp(Math.min(width,height)*(.70+random()*.36),250,820);
 const travel=speed*life;
 // Le point médian reste dans le cadre, y compris pour les trajectoires obliques.
 const mx=width*(.16+random()*.68),my=height*(.13+random()*.74);
 meteors.push({x:mx-dx*travel*.42,y:my-dy*travel*.42,dx,dy,life,speed,
  born:clock-age,tail:clamp(speed*(.13+random()*.08),38,150),warm:random()<.22});
}
function drawMeteors(){
 const pen=meteorCtx;
 pen.clearRect(0,0,width,height);
 if(reduced.matches)return;
 if(clock>=nextMeteor){
  spawnMeteor();
  if(random()<.27)spawnMeteor(.22+random()*.18);
  nextMeteor=clock+.507+random()*.72;
 }
 for(let i=meteors.length-1;i>=0;i--){
  const m=meteors[i],age=clock-m.born;
  if(age>=m.life){meteors.splice(i,1);continue;}
  const opacity=clamp(Math.min(age/.10,(m.life-age)/.23));
  const x=m.x+m.dx*m.speed*age,y=m.y+m.dy*m.speed*age;
  const tx=x-m.dx*m.tail,ty=y-m.dy*m.tail,nx=-m.dy,ny=m.dx;
  const g=pen.createLinearGradient(tx,ty,x,y);
  g.addColorStop(0,"rgba(149,181,255,0)");
  g.addColorStop(.55,"rgba(149,190,255,"+opacity*.38+")");
  g.addColorStop(1,"rgba(231,241,255,"+opacity*.92+")");
  pen.fillStyle=g;pen.beginPath();pen.moveTo(tx,ty);
  pen.quadraticCurveTo(x-m.dx*m.tail*.24+nx*1.9,y-m.dy*m.tail*.24+ny*1.9,x+nx*1.3,y+ny*1.3);
  pen.lineTo(x-nx*1.3,y-ny*1.3);
  pen.quadraticCurveTo(x-m.dx*m.tail*.24-nx*1.5,y-m.dy*m.tail*.24-ny*1.5,tx,ty);pen.fill();
  pen.fillStyle=m.warm?"rgba(255,232,176,"+opacity+")":"rgba(234,245,255,"+opacity+")";
  pen.beginPath();pen.arc(x,y,1.55,0,TAU);pen.fill();
 }
}
function makeTwinkleSprite(color){
 const sprite=document.createElement("canvas");sprite.width=sprite.height=64;
 const c=sprite.getContext("2d"),g=c.createRadialGradient(32,32,0,32,32,31);
 g.addColorStop(0,"rgba(255,255,255,1)");
 g.addColorStop(.10,"rgba("+color.rgb+",.98)");
 g.addColorStop(.28,"rgba("+color.rgb+",.55)");
 g.addColorStop(.58,"rgba("+color.rgb+",.14)");
 g.addColorStop(1,"rgba("+color.rgb+",0)");
 c.fillStyle=g;c.fillRect(0,0,64,64);
 c.fillStyle=color.core;
 c.beginPath();c.moveTo(32,9);c.quadraticCurveTo(34,30,54,32);
 c.quadraticCurveTo(34,34,32,55);c.quadraticCurveTo(30,34,10,32);
 c.quadraticCurveTo(30,30,32,9);c.fill();
 c.fillStyle="#fff";c.beginPath();c.arc(32,32,2.4,0,TAU);c.fill();
 return sprite;
}
function sparkle(x,y,r,alpha,color){
 ctx.save();ctx.globalAlpha*=clamp(alpha);
 const g=ctx.createRadialGradient(x,y,0,x,y,r*3.7);
 g.addColorStop(0,"rgba(255,255,255,1)");
 g.addColorStop(.12,"rgba("+color.rgb+",.94)");
 g.addColorStop(.34,"rgba("+color.rgb+",.45)");
 g.addColorStop(.65,"rgba("+color.rgb+",.12)");
 g.addColorStop(1,"rgba("+color.rgb+",0)");
 ctx.fillStyle=g;ctx.fillRect(x-r*3.7,y-r*3.7,r*7.4,r*7.4);
 ctx.beginPath();ctx.moveTo(x,y-r*1.35);
 ctx.quadraticCurveTo(x+.19*r,y-.18*r,x+r,y);
 ctx.quadraticCurveTo(x+.19*r,y+.18*r,x,y+r*1.35);
 ctx.quadraticCurveTo(x-.19*r,y+.18*r,x-r,y);
 ctx.quadraticCurveTo(x-.19*r,y-.18*r,x,y-r*1.35);
 ctx.fillStyle=color.core;ctx.fill();
 ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(x,y,Math.max(1.3,r*.22),0,TAU);ctx.fill();
 ctx.restore();
}
function draw(){
 if(!width||!height||!layout.length)return;
 const root=document.documentElement,skyAngle=angle*.65,sw=Math.max(width,height*16/9),sh=sw*9/16;
 if(Math.abs(skyAngle-lastSkyAngle)>0.00001||!Number.isFinite(lastSkyAngle)){
  const c=Math.abs(Math.cos(skyAngle)),s=Math.abs(Math.sin(skyAngle));
  root.style.setProperty("--angle",skyAngle+"rad");
  root.style.setProperty("--sky-scale",Math.max((width*c+height*s)/sw,(width*s+height*c)/sh));
  lastSkyAngle=skyAngle;
 }
 ctx.clearRect(0,0,width,height);
 const cx=width/2,cy=height*.46;
 if(starLayer){
  ctx.save();ctx.translate(cx,cy);
  ctx.rotate(skyAngle+(reduced.matches?0:Math.sin(clock*.15)*.008));
  const drift=reduced.matches?0:Math.sin(clock*.22)*Math.min(width,height)*.016;
  const driftY=reduced.matches?0:(Math.cos(clock*.17)-1)*Math.min(width,height)*.006;
  ctx.drawImage(starLayer,-starSpan/2+drift,-starSpan/2+driftY,starSpan,starSpan);
  for(const s of twinkles){
   const pulse=reduced.matches ? .65 :Math.pow((1+Math.sin(clock*s.speed+s.phase))/2,2);
   const r=s.r*(.82+.50*pulse),size=r*6.8;
   ctx.globalAlpha=.38+.62*pulse;
   ctx.drawImage(twinkleSprites[s.color],s.x+drift-size/2,s.y+driftY-size/2,size,size);
  }
  ctx.globalAlpha=1;ctx.restore();
 }
 drawMeteors();
 points=positions();
 ctx.save();
 if(reduced.matches){
  const rect=mapLayer.getBoundingClientRect();
  ctx.translate(0,rect.top);
  if(rect.bottom<=0||rect.top>=height)mapVisibility=0; else mapVisibility=1;
 }
 ctx.globalAlpha=mapVisibility;
 figures.forEach((f,i)=>{
  const nodes=points[i],lit=i===selected,tint=STAR_COLORS[figureMotion[i].color];
  const wave=reduced.matches ? .8 : .5+.5*Math.sin(clock*.85+figureMotion[i].turnPhase);
  ctx.save();if(i>=worlds.length)ctx.globalAlpha*=lit?.92:.38+.24*wave;
  ctx.beginPath();for(const [a,b] of f.edges){ctx.moveTo(...nodes[a]);ctx.lineTo(...nodes[b]);}
  ctx.lineJoin="round";ctx.lineCap="round";
  ctx.strokeStyle="rgba(5,12,34,.88)";ctx.lineWidth=lit?8:7;ctx.stroke();
  ctx.shadowColor="rgba("+tint.rgb+",.85)";ctx.shadowBlur=lit?15:7+5*wave;
  ctx.strokeStyle="rgba("+tint.rgb+",.78)";ctx.lineWidth=lit?3.5:2.7;ctx.stroke();
  ctx.shadowBlur=0;ctx.strokeStyle=tint.core;ctx.lineWidth=lit?2.2:1.55;ctx.stroke();
  nodes.forEach(([x,y],j)=>{
   const m=starMotion[i][j],pulse=reduced.matches?1:.5+.5*Math.sin(clock*m.rate+m.phase);
   const bright=f.stars[j].mag<2.6,base=bright?clamp(8-f.stars[j].mag,5,8):4.7;
   const r=(i>=6?.65:1)*base*(.90+.25*pulse)*(lit?1.13:1);
   const color=STAR_COLORS[j===f.anchor?4:m.color];
   sparkle(x,y,r,.72+.28*pulse,color);
  });
  const target=targets[i],p=nodes[f.anchor];if(target){target.style.left=p[0]+"px";target.style.top=p[1]+"px";}
  ctx.restore();
 });
 ctx.restore();
 if(preview>=0){
  if(hoverPoint&&hit(hoverPoint[0],hoverPoint[1])!==preview){hidePreview();}
  else positionPreview(hoverPoint||points[preview][figures[preview].anchor]);
 }
}
function segmentDistance(x,y,a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1];
  const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1));
  return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
}
function hit(x,y){
  let nearest=-1,distance=30;
  figures.forEach((f,i)=>{
    for(const [a,b] of f.edges){
      const d=segmentDistance(x,y,points[i][a],points[i][b]);
      if(d<distance){distance=d;nearest=i;}
    }
    const p=points[i][figures[i].anchor],d=Math.hypot(x-p[0],y-p[1]);
    if(d<Math.min(distance,32)){distance=d;nearest=i;}
  });
  return nearest;
}
const previewBox=$("hover-preview"), previewVideo=$("hover-video");
let delay19;previewVideo.muted=true;previewVideo.loop=false;previewVideo.onended=()=>{if(preview>=0&&preview<6){previewVideo.currentTime=6.25;previewVideo.play().catch(()=>{})}};
previewVideo.onloadeddata=()=>{if(preview>=0)previewBox.classList.add("is-playing");};
previewVideo.onerror=()=>previewBox.classList.remove("is-playing");
function hidePreview(){
  clearTimeout(delay19);preview=-1;selected=-1;hoverPoint=null;previewBox.hidden=true;previewBox.classList.remove("is-playing");
  previewVideo.pause();
  if(previewVideo.hasAttribute("src")){previewVideo.removeAttribute("src");previewVideo.load();}
  mapLayer.style.cursor="";
}
function positionPreview(p){
  const w=previewBox.offsetWidth,h=previewBox.offsetHeight;
  const x=p[0]+22+w<width-10?p[0]+22:p[0]-w-22;
  previewBox.style.left=clamp(x,10,Math.max(10,width-w-10))+"px";
  previewBox.style.top=clamp(p[1]-h/2,10,Math.max(10,height-h-10))+"px";
}
function showPreview(i,p=null){
  if(i<0){if(preview>=0)hidePreview();return;}
  if(preview===i){hoverPoint=p;positionPreview(p||points[i][figures[i].anchor]);return;}
  hidePreview();preview=i;selected=i;hoverClock=clock;hoverPoint=p;
  const w=worlds[i];
  previewBox.classList.toggle("petite",!w);
  if(!w){
    $("hover-name").textContent=figures[i].name;
    $("hover-style").textContent="Étoile repère · "+figures[i].stars[figures[i].anchor].name;
    previewBox.hidden=false;positionPreview(p||points[i][figures[i].anchor]);return
  }
  $("hover-image").src=w.poster;$("hover-name").textContent=w.name;
  $("hover-style").textContent=w.style+" · "+figures[i].name+(w.note?" · "+w.note:"");
  previewBox.hidden=false;positionPreview(p||points[i][figures[i].anchor]);
  previewBox.classList.remove("is-playing");
  if(!reduced.matches)delay19=setTimeout(()=>{if(preview===i){previewVideo.src=w.video+"#t=6.25";previewVideo.play().catch(()=>{})}},320);
}
function coordinates(e){const r=mapLayer.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
mapLayer.addEventListener("pointermove",e=>{
  if((e.pointerType!=="mouse"&&e.pointerType!=="pen")||e.buttons||!points.length||$("constellation-targets").inert)return;
  if(e.target.closest(".masthead,.stage-footer,.hero-copy")){hidePreview();return;}
  const [x,y]=coordinates(e),b=e.target.closest(".star-target");
  const i=b?Number(b.dataset.index):hit(x,y);
  showPreview(i,[x,y]);mapLayer.style.cursor=i>=0?"pointer":"";
});
mapLayer.addEventListener("pointerleave",hidePreview);
mapLayer.addEventListener("pointerdown",e=>{
  if(e.target.closest("button,a")||$("constellation-targets").inert)return;
  pointerDown={x:e.clientX,y:e.clientY};
});
mapLayer.addEventListener("pointerup",e=>{
  if(!pointerDown||e.target.closest("button,a")){pointerDown=null;return;}
  const d=Math.hypot(e.clientX-pointerDown.x,e.clientY-pointerDown.y);pointerDown=null;
  if(d>10||!points.length)return;
  const [x,y]=coordinates(e),i=hit(x,y);
  if(i>=worlds.length)showPreview(i,[x,y]);else if(i>=0)openWorld(i,targets[i]);else hidePreview();
});
mapLayer.addEventListener("pointercancel",()=>{pointerDown=null;});

const indexDialog=$("world-index"),detail=$("world-detail"),video=$("detail-video");
const media=video.parentElement;
worlds.forEach((w,i)=>{
  const b=document.createElement("button");
  b.type="button";b.className="star-target";b.dataset.index=i;
  b.setAttribute("aria-label",`Explorer ${w.name} — ${w.style}`);
  b.addEventListener("click",()=>openWorld(i,b));
  b.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse"||e.pointerType==="pen")showPreview(i,coordinates(e));});
  b.addEventListener("focus",()=>{selected=i;if(b.matches(":focus-visible"))showPreview(i);});
  b.addEventListener("blur",()=>{if(!hoverPoint&&preview===i)hidePreview();else if(preview<0)selected=-1;});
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
figures.slice(worlds.length).forEach((f,j)=>{
 const b=document.createElement("button"),i=j+worlds.length;
 b.type="button";b.className="star-target repere";b.dataset.index=i;b.setAttribute("aria-label",f.name+" · "+f.stars[f.anchor].name);
 b.onfocus=()=>showPreview(i);b.onblur=hidePreview;b.onclick=()=>showPreview(i);
 $("constellation-targets").append(b);targets.push(b);
});
const scrub=$("angle19"),goStage=(t,play)=>{
 if(video.readyState<1){video.onloadedmetadata=()=>{video.onloadedmetadata=null;goStage(t,play)};return}
 video.currentTime=t;if(play)video.play().catch(()=>{});else video.pause();
};
$("rewind19").onclick=()=>goStage(0,true);
$("action19").onclick=()=>goStage(6.23,true);
scrub.oninput=()=>goStage(+scrub.value/360*5.73,false);
video.addEventListener("timeupdate",()=>{
 const scene=video.currentTime>=5.96;
 $("rewind19").setAttribute("aria-pressed",String(!scene));$("action19").setAttribute("aria-pressed",String(scene));
 if(!video.paused)scrub.value=scene?0:Math.min(360,video.currentTime/5.73*360)
});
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
  detail.style.setProperty("--skin",w.color);
  $("power19").textContent=w.power;$("use19").textContent=w.use;$("fit19").textContent=w.fit;
  $("num19").textContent="PERSONNAGE 0"+(i+1)+" / 06";scrub.value=0;
  video.onloadedmetadata=null;video.muted=true;video.poster=w.poster;video.src=w.video;video.load();
  document.querySelectorAll(".switch19 button").forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
  if(!detail.open)detail.showModal();detail.scrollTop=0;video.play().catch(()=>{});

}
video.addEventListener("loadeddata",()=>media.classList.add("is-ready"));
video.addEventListener("error",()=>{
  media.classList.remove("is-ready");
  $("detail-note").textContent="Lecture indisponible. Vérifiez le fichier vidéo.";
  $("detail-note").hidden=false;
});
worlds.forEach((w,i)=>{
 const b=document.createElement("button");b.type="button";b.textContent=w.name;b.onclick=()=>openWorld(i,originTrigger);
 $("switch19").append(b)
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

function render(t){
 if(!last)last=t;
 const interval=width<700?32:22;
 if(t-last<interval){requestAnimationFrame(render);return;}
 const dt=Math.min(.06,(t-last)/1000);last=t;
 if(!reduced.matches)clock+=dt;
 if(reduced.matches)angle=goal;
 else angle+=clamp((goal-angle)*(1-Math.exp(-dt*5)),-MAX_TURN_RATE*dt,MAX_TURN_RATE*dt);
 if(Math.abs(goal-angle)<.0001)angle=goal;
 if(!reduced.matches||angle!==0)draw();
 requestAnimationFrame(render);
}
addEventListener("scroll",updateScroll,{passive:true});
document.querySelector("main").addEventListener("scroll",updateScroll,{passive:true});
addEventListener("resize",resize);
reduced.addEventListener("change",()=>{updateScroll();hidePreview();draw();});
resize();requestAnimationFrame(render);









