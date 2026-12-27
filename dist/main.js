const reduced=matchMedia('(prefers-reduced-motion: reduce)');
// Wrap each stone with a synced rim-light layer using the same silhouette so
// warm rust edge light can fade in near the bottle without touching layout.
const rimSrc={
 'assets/basalt.webp':'assets/basalt-rim.webp',
 'assets/meteor.webp':'assets/meteor-rim.webp',
 'assets/moon.webp':'assets/moon-rim.webp',
 'assets/shard.webp':'assets/shard-rim.webp',
 'assets/last.webp':'assets/last-rim.webp'
};
for(const el of [...document.querySelectorAll('.rock,.last')]){
 const wrap=document.createElement('span');
 wrap.className=el.className;
 const base=document.createElement('img');
 base.src=el.getAttribute('src');
 base.alt=el.getAttribute('alt')||'';
 base.draggable=false;
 const rim=document.createElement('img');
 rim.className='stone-rim';
 rim.alt='';
 rim.draggable=false;
 rim.src=rimSrc[base.getAttribute('src')]||base.getAttribute('src').replace(/\.webp$/,'-rim.webp');
 wrap.append(base,rim);
 el.replaceWith(wrap);
}
const stones=[...document.querySelectorAll('.rock, .last')];
const hero=document.querySelector('.hero');
const pitches=[...document.querySelectorAll('.pitch')];
let pending=false,heroHeight=0,offsets=[];
let bottleDirty=true,stoneRaf=0,lastNow=0;
const pointer={tx:0,ty:0,x:0,y:0};

// Per-stone motion signatures: every stone floats, orbits and tumbles at its
// own tempo. zSpeed is degrees/second (signed = direction); x/y are slow 3D
// tilts; orbitRate is radians/second around the bottle's gravity field.
const stoneSpecs=[
 {zDir:1, zSpeed:3.9, zPhase:18,  xAmp:9,  xFreq:.27, xPhase:.4,  yAmp:11, yFreq:.23, yPhase:1.3,  fx1:.74, fy1:.58, fx2:1.63, fy2:1.37, k:42, d:10.0, persp:1300, orbitRate:.125, orbitPhase:.6,  orbitScale:1.05, depth:1.12},
 {zDir:-1,zSpeed:5.6, zPhase:134, xAmp:12, xFreq:.35, xPhase:2.1,yAmp:10, yFreq:.31, yPhase:.2,  fx1:.93, fy1:.77, fx2:1.91, fy2:1.58, k:50, d:11.2, persp:760,  orbitRate:.155, orbitPhase:2.4, orbitScale:.95,  depth:1.0},
 {zDir:1, zSpeed:4.7, zPhase:262, xAmp:10, xFreq:.24, xPhase:1.4,yAmp:12, yFreq:.29, yPhase:2.7,  fx1:.68, fy1:.86, fx2:1.57, fy2:1.74, k:47, d:10.6, persp:680,  orbitRate:.185, orbitPhase:4.1, orbitScale:.78,  depth:.78},
 {zDir:-1,zSpeed:6.4, zPhase:41,  xAmp:11, xFreq:.31, xPhase:3.2,yAmp:9,  yFreq:.21, yPhase:1.9,  fx1:.81, fy1:.64, fx2:1.77, fy2:1.49, k:52, d:11.6, persp:600,  orbitRate:.17,  orbitPhase:5.3, orbitScale:.88,  depth:.86},
 {zDir:1, zSpeed:4.1, zPhase:198, xAmp:10, xFreq:.28, xPhase:.9, yAmp:11, yFreq:.26, yPhase:3.4,  fx1:.88, fy1:.72, fx2:1.69, fy2:1.62, k:46, d:10.4, persp:820,  orbitRate:.16,  orbitPhase:1.7, orbitScale:.9,   depth:.9},
 {zDir:-1,zSpeed:5.2, zPhase:317, xAmp:12, xFreq:.33, xPhase:1.8,yAmp:10, yFreq:.24, yPhase:.8,  fx1:.72, fy1:.82, fx2:1.53, fy2:1.44, k:49, d:10.9, persp:700,  orbitRate:.175, orbitPhase:3.3, orbitScale:.85,  depth:.84},
 {zDir:1, zSpeed:5.7, zPhase:73,  xAmp:9,  xFreq:.22, xPhase:2.6,yAmp:12, yFreq:.32, yPhase:2.2,  fx1:.97, fy1:.69, fx2:1.99, fy2:1.51, k:48, d:10.7, persp:720,  orbitRate:.165, orbitPhase:.2,  orbitScale:.92,  depth:.88},
 {zDir:-1,zSpeed:4.4, zPhase:229, xAmp:11, xFreq:.30, xPhase:3.8,yAmp:10, yFreq:.27, yPhase:1.1,  fx1:.86, fy1:.56, fx2:1.72, fy2:1.33, k:45, d:10.1, persp:900,  orbitRate:.195, orbitPhase:2.9, orbitScale:.8,   depth:.8},
 {zDir:1, zSpeed:3.6, zPhase:151, xAmp:8,  xFreq:.25, xPhase:1.2,yAmp:10, yFreq:.22, yPhase:2.9,  fx1:.65, fy1:.79, fx2:1.58, fy2:1.66, k:43, d:9.8,  persp:1100, orbitRate:.115, orbitPhase:4.7, orbitScale:1.02, depth:1.08}
];
const stoneState=stones.map((el,i)=>{
 const spec=stoneSpecs[i%stoneSpecs.length];
 return {el,rim:el.querySelector('.stone-rim'),spec,baseLeft:0,baseTop:0,w:0,h:0,ampX:0,ampY:0,mass:1,tempo:1,resp:1,orbitAmp:0,sx:0,sy:0,vx:0,vy:0,rimOpacity:0};
});
const capLive=window.bottleCap||{x:0,y:0,rx:0,ry:0};
const gravity=window.bottleGravity||{x:0,y:0,rx:0,ry:0};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=q=>q*q*(3-2*q);

// Measure untouched stone boxes once per layout change so transforms never
// feed back into the measured origin.
function measureStones(){
 const ox=scrollX,oy=scrollY;
 for(const s of stoneState)s.el.style.transform='';
 for(const s of stoneState){
  const r=s.el.getBoundingClientRect();
  s.baseLeft=r.left+ox;
  s.baseTop=r.top+oy;
  s.w=r.width;
  s.h=r.height;
  s.ampX=clamp(s.w*.032,2.2,8.5);
  s.ampY=clamp(s.h*.055,2.6,10.5);
  // Larger stones drift slower and settle slower; smaller ones respond faster.
  s.mass=clamp(Math.max(s.w,s.h)/(innerWidth*.16),.38,2.1);
  s.tempo=clamp(Math.pow(1/s.mass,.6),.62,1.52);
  s.resp=clamp(Math.pow(1/s.mass,.45),.68,1.35);
  s.orbitAmp=clamp(Math.min(s.w,s.h)*.058,2.4,7.2)*s.spec.orbitScale;
  s.sx=s.sy=s.vx=s.vy=0;
 }
}

function updateScene(){
 bottleDirty=false;
 pending=false;
 const y=Math.max(scrollY,0), width=innerWidth;
 const travel=y/width, motion=reduced.matches?0:travel;
 // The front and back of the label alternate at the chapter transitions.
 const stops=[[0,-1.18],[.18,.05],[.285,1.16],[.44,3.14],[.78,6.05],
  [1.15,9.68],[1.4,12.6],[1.65,15.6],[1.98,20.1],[6,61]];
 const next=stops.findIndex(([distance])=>distance>motion);
 const [a,start]=stops[next-1] || stops[0];
 const [b,end]=stops[next] || stops.at(-1);
 const angle=start+(end-start)*limit((motion-a)/(b-a));
 paintGlass(y/heroHeight,angle);
 const isPortrait=innerWidth/innerHeight<.9;
 pitches.forEach((p,i)=>{
  const shift=(offsets[i]-y-innerHeight*.36)*.18;
  p.style.transform=reduced.matches||isPortrait?'':'translateY('+Math.max(-width*.05,Math.min(width*.055,-shift))+'px)';
 });
}

// Orbital Gravity: stones drift on small curved orbits aligned with the
// bottle's gravity field, curve around the approaching cap on damped springs,
// catch a rust rim light from the glass, and settle home after it passes.
function paintStones(time,dt){
 const y=Math.max(scrollY,0), width=innerWidth;
 const band=clamp(width*.18,90,260);
 const capR=Math.max(capLive.rx,capLive.ry);
 const rimReach=clamp(gravity.rx*.42,110,320);
 const parAmpX=clamp(width*.0038,2.2,5.8);
 const parAmpY=clamp(width*.0024,1.4,3.5);
 const easeP=1-Math.exp(-dt*4.2);
 pointer.x+=(pointer.tx-pointer.x)*easeP;
 pointer.y+=(pointer.ty-pointer.y)*easeP;
 for(const s of stoneState){
  const m=s.spec, tempo=s.tempo, t=time*tempo;
  // Organic float: two incommensurate waves per axis.
  const floatX=s.ampX*(Math.sin(t*m.fx1+m.xPhase)+.33*Math.sin(t*m.fx2+m.xPhase*1.7));
  const floatY=s.ampY*(Math.sin(t*m.fy1+m.yPhase)+.3*Math.sin(t*m.fy2+m.yPhase*2.3));

  // Curved orbital drift in the tangent/radial frame of the bottle's gravity.
  const anchorX=s.baseLeft+s.w/2+floatX-scrollX;
  const anchorY=s.baseTop+s.h/2+floatY-y;
  let gx=anchorX-gravity.x, gy=anchorY-gravity.y;
  const gd=Math.hypot(gx,gy)||1;
  const nx=gx/gd, ny=gy/gd, txg=-ny, tyg=nx;
  const oa=time*(m.orbitRate*tempo)+m.orbitPhase;
  const along=s.orbitAmp*Math.sin(oa);
  const radial=s.orbitAmp*.38*Math.cos(oa);
  const orbitX=txg*along+nx*radial;
  const orbitY=tyg*along+ny*radial;

  // Extremely subtle smoothed pointer parallax, deeper for larger stones.
  const parX=pointer.x*parAmpX*m.depth;
  const parY=pointer.y*parAmpY*m.depth;
  const cx=anchorX+orbitX+parX;
  const cy=anchorY+orbitY+parY;

  const rockR=Math.hypot(s.w,s.h)*.36;
  const clearance=capR*1.1+rockR*.95;
  const reach=clearance+band;
  let dx=cx-capLive.x,dy=cy-capLive.y;
  let dist=Math.hypot(dx,dy);
  let ux,uy;
  if(dist>.001){ux=dx/dist;uy=dy/dist}
  else{const side=cx>=capLive.x?1:-1;ux=side*.92;uy=-.39}
  // Smooth proximity falloff: strongest at the cap, zero at reach. A gentle
  // far-field drift plus a firmer near-field nudge keeps the separation elegant.
  const q=clamp((reach-dist)/band,0,1);
  const ease=smooth(q);
  const fieldPush=clamp(band*.09,10,24);
  const push=Math.max(ease*band*.05,clearance+5+ease*fieldPush-dist);
  // Tangent component bends the separation into a graceful arc around the cap.
  const swirl=push*.38;
  let tx=ux*push-uy*swirl,ty=uy*push+ux*swirl;
  // Keep pushed and rotated stones inside the viewport wherever there is room.
  const ext=Math.hypot(s.w,s.h)*.52;
  tx=clamp(tx,Math.min(0,10+ext-cx),Math.max(0,width-10-ext-cx));
  ty=clamp(ty,Math.min(0,10+ext-cy),Math.max(0,innerHeight-10-ext-cy));

  // Semi-implicit damped spring, sub-stepped for stability at low FPS.
  // Stiffness and damping follow stone mass for a restrained gravitational return.
  const k=m.k*.62*s.resp;
  const damp=m.d*.62*clamp(s.resp,.85,1.18);
  let remaining=dt;
  while(remaining>0){
   const h=Math.min(remaining,1/90);
   remaining-=h;
   s.vx+=((tx-s.sx)*k-s.vx*damp)*h;
   s.vy+=((ty-s.sy)*k-s.vy*damp)*h;
   s.sx+=s.vx*h;
   s.sy+=s.vy*h;
  }

  // Hard clearance resolve (with a small guard for perspective bbox shift)
  // so a rotated stone never sits on the bottle cap.
  const guard=clearance+4;
  let fx=cx+s.sx,fy=cy+s.sy;
  dx=fx-capLive.x;dy=fy-capLive.y;
  dist=Math.hypot(dx,dy);
  if(dist<guard){
   if(dist<.001){dx=ux;dy=uy;dist=1}
   const hx=dx/dist,hy=dy/dist,corr=guard-dist;
   fx+=hx*corr;
   fy+=hy*corr;
  }
  // Keep spring overshoot inside the viewport without ever forcing a stone
  // into the cap clearance zone (cap safety takes priority at tight edges).
  const rawFx=fx,rawFy=fy;
  const loX=Math.min(cx,10+ext),hiX=Math.max(cx,width-10-ext);
  const loY=Math.min(cy,10+ext),hiY=Math.max(cy,innerHeight-10-ext);
  const vx=clamp(fx,loX,hiX),vy=clamp(fy,loY,hiY);
  if(Math.hypot(vx-capLive.x,vy-capLive.y)>=guard){fx=vx;fy=vy}
  s.sx=fx-cx;
  s.sy=fy-cy;
  if((fx<rawFx&&s.vx>0)||(fx>rawFx&&s.vx<0))s.vx=0;
  if((fy<rawFy&&s.vy>0)||(fy>rawFy&&s.vy<0))s.vy=0;

  // Warm rust rim light swells as the bottle glides past each stone.
  const bdx=Math.abs(cx-gravity.x)-gravity.rx;
  const bdy=Math.abs(cy-gravity.y)-gravity.ry;
  const outside=Math.hypot(Math.max(bdx,0),Math.max(bdy,0));
  const bodyRim=smooth(clamp(1-outside/rimReach,0,1));
  const rim=Math.min(1,Math.max(bodyRim,ease))*.62;
  if(Math.abs(rim-s.rimOpacity)>.008||(rim===0&&s.rimOpacity!==0)){
   s.rimOpacity=rim;
   s.rim.style.opacity=rim.toFixed(3);
  }

  const rotZ=(m.zDir*m.zSpeed*t+m.zPhase)%360;
  const rotX=m.xAmp*Math.sin(t*m.xFreq+m.xPhase);
  const rotY=m.yAmp*Math.sin(t*m.yFreq+m.yPhase);
  s.el.style.transform='translate3d('+(floatX+orbitX+parX+s.sx).toFixed(2)+'px,'+(floatY+orbitY+parY+s.sy).toFixed(2)+'px,0) perspective('+m.persp+'px) rotateZ('+rotZ.toFixed(2)+'deg) rotateX('+rotX.toFixed(2)+'deg) rotateY('+rotY.toFixed(2)+'deg)';
 }
}

function frame(now){
 stoneRaf=requestAnimationFrame(frame);
 let dt=(now-lastNow)/1000;
 lastNow=now;
 if(!(dt>0))dt=1/60;
 dt=Math.min(dt,.04);
 if(bottleDirty)updateScene();
 paintStones(now/1000,dt);
}

function schedule(){
 bottleDirty=true;
 if(reduced.matches&&!pending){
  pending=true;
  requestAnimationFrame(()=>{if(reduced.matches)updateScene();});
 }
}
function syncMotion(){
 if(reduced.matches){
  if(stoneRaf){cancelAnimationFrame(stoneRaf);stoneRaf=0}
  for(const s of stoneState){
   s.el.style.transform='';
   s.sx=s.sy=s.vx=s.vy=0;
   s.rimOpacity=0;
   s.rim.style.opacity='0';
  }
  pointer.tx=pointer.ty=pointer.x=pointer.y=0;
  schedule();
 }else{
  lastNow=performance.now();
  if(!stoneRaf)stoneRaf=requestAnimationFrame(frame);
 }
}
function measure(){
 heroHeight=hero.offsetHeight;
 offsets=pitches.map(p=>p.parentNode.offsetTop+p.offsetTop);
 measureStones();
 schedule();
}
window.addEventListener('resize',measure);
window.addEventListener('scroll',schedule,{passive:true});
window.addEventListener('load',measure);
window.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch')return;
 pointer.tx=clamp(e.clientX/innerWidth*2-1,-1,1);
 pointer.ty=clamp(e.clientY/innerHeight*2-1,-1,1);
},{passive:true});
window.addEventListener('blur',()=>{pointer.tx=pointer.ty=0});
document.documentElement.addEventListener('pointerleave',()=>{pointer.tx=pointer.ty=0});
for(const s of stoneState){
 const img=s.el.querySelector('img');
 if(img&&!img.complete)img.addEventListener('load',measure,{once:true});
}
reduced.addEventListener('change',syncMotion);
foot.onload=schedule;
measure();
if(!reduced.matches){
 lastNow=performance.now();
 stoneRaf=requestAnimationFrame(frame);
}
const dialog=document.querySelector('dialog'),title=dialog.querySelector('h2'),detail=document.querySelector('#detail');
let count=0,quantity=1;
try{count=Number(localStorage.getItem('europa-cart'))||0}catch{}
function save(){
 count=Math.min(99,Math.max(0,count));
 const badge=document.querySelector('.cart small');
 badge.textContent=count;badge.hidden=!count;
 try{localStorage.setItem('europa-cart',count)}catch{}
}
save();
const stepper=()=>'<div class="stepper"><button data-delta="-1" aria-label="Decrease quantity">−</button><output>'+quantity+'</output><button data-delta="1" aria-label="Increase quantity">+</button></div>';
function openPanel(page){
 const names={shop:'Europa',cart:'Cart',blog:'Our blog',find:'Find us'};
 title.innerHTML='<span class="type">'+names[page]+'</span>';
 typeset(title.firstChild);
 dialog.dataset.page=page;
 quantity=page==='cart'?count:1;
 const notice='<p class="notice">Demo cart only. Orders and payments are disabled.</p>';
 if(page==='shop'){
  detail.innerHTML='<p>Jupiter Europa · Sparkling ice wine</p><p>Honey, vanilla and a hint of citrus. Serve chilled.</p>'+stepper()+'<button class="pill" data-action="add">Add to cart</button>'+notice;
 }else if(page==='cart'){
  detail.innerHTML=count?'<p>Jupiter Europa · Sparkling ice wine</p>'+stepper()+'<button class="pill" data-action="remove">Remove from cart</button>'+notice:'<p>Your cart is empty.</p><button class="pill" data-shop>Shop now</button>';
 }else if(page==='find'){
  detail.innerHTML='<p>Europa is a concept wine. There are no retail locations listed.</p>';
 }else{
  detail.innerHTML='<p>How to serve Europa</p><p>Chill the bottle before dinner. Pour a small glass with dessert so the citrus notes come through alongside the honey and vanilla.</p><a href="#flavours">Explore the flavours</a>';
 }
 if(!dialog.open)dialog.showModal();
 updateQuantity();
}
function updateQuantity(){
 const output=detail.querySelector('output');
 if(!output)return;
 output.value=quantity;
 detail.querySelector('[data-delta="-1"]').disabled=quantity<=1;
 detail.querySelector('[data-delta="1"]').disabled=quantity>=99;
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');
 if(!b){
  if(e.target===dialog){
   const box=dialog.getBoundingClientRect();
   if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close();
  }
  return;
 }
 if(b.matches('[data-shop]'))openPanel('shop');
 if(b.dataset.panel)openPanel(b.dataset.panel);
 if(b.dataset.delta){
  quantity+=Number(b.dataset.delta);
  if(dialog.dataset.page==='cart'){count=quantity;save()}
  updateQuantity();
 }
 if(b.dataset.action){
  count=b.dataset.action==='add'?count+quantity:0;
  save();openPanel('cart');
 }
 if(b.matches('dialog a'))dialog.close();
});
