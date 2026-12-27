const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const rocks=[...document.querySelectorAll('.rock')];
const hero=document.querySelector('.hero');
const pitches=[...document.querySelectorAll('.pitch')];
let pending=false,heroHeight=0,offsets=[];
function measure(){
 heroHeight=hero.offsetHeight;
 offsets=pitches.map(p=>p.parentNode.offsetTop+p.offsetTop);
 update();
}
function update(){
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
 rocks.forEach((r,i)=>{
  const direction=(i%2?-1:1);
  const displacement=i?Math.sin(motion*4+i)*1.5:Math.min(4,motion*15);
  r.style.transform='translateX('+displacement+'vw) rotate('+direction*motion*(i?119:46)+'deg)';
 });
 const isPortrait=innerWidth/innerHeight<.9;
 pitches.forEach((p,i)=>{
  const shift=(offsets[i]-y-innerHeight*.36)*.18;
  p.style.transform=reduced.matches||isPortrait?'':'translateY('+Math.max(-width*.05,Math.min(width*.055,-shift))+'px)';
 });
}
function schedule(){
 if(!pending){pending=true;requestAnimationFrame(update)}
}
window.addEventListener('resize',measure);
window.addEventListener('scroll',schedule,{passive:true});
reduced.addEventListener('change',schedule);
foot.onload=schedule;
measure();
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
