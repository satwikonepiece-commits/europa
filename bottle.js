// Glass is rendered in a fixed 444 x 126 design space. The label is
// unwrapped into a labelContext plate, then projected onto a rotating cylinder.
const wine = document.querySelector('#wine');
const ctx = wine.getContext('2d');
const foot = new Image();
foot.src='assets/punt.png';
const circumference = 2*Math.PI*61;
const plate = document.createElement('canvas');
plate.width=184*4;
plate.height=Math.round(circumference*4);
const labelContext=plate.getContext('2d');
labelContext.scale(4,4);
function imprint(str,x,y,w,h,color,outline=false){
 const {paths,width}=lettering(str,6);
 labelContext.save();
 labelContext.translate(x+h/2,y-w/2);
 labelContext.rotate(Math.PI/2);
 labelContext.scale(w/width,h/100);
 labelContext.lineWidth=3;
 labelContext.fillStyle=labelContext.strokeStyle=color;
 for(const letter of paths){
  const shape=new Path2D(letter.d);
  labelContext.save();labelContext.translate(letter.x,0);
  if(outline)labelContext.stroke(shape);else labelContext.fill(shape,'evenodd');
  labelContext.restore();
 }
 labelContext.restore();
}
const front=circumference/2;
imprint('EUROPA',107,front,117,37,'#ffe8d6',true);
imprint('JUPITER',166,front,36,13,'#8b3527');
imprint('SPARKLING WINE',68,front,78,8.6,'#fff2e5');
for(const shift of [-48,48]){
 labelContext.save();labelContext.translate(68,front+shift);
 labelContext.strokeStyle='#fff1de';labelContext.lineWidth=.5;
 labelContext.stroke(new Path2D('M-6 0Q0 0 0 -6Q0 0 6 0Q0 0 0 6Q0 0 -6 0Z'));labelContext.restore();
}
for(const y of [0,circumference]){
 labelContext.save();labelContext.translate(120,y);labelContext.rotate(Math.PI/2);
 labelContext.fillStyle='#ffe1c9';
 for(let i=-23;i<23;i+=1.45)labelContext.fillRect(-6,i,12,.32+Math.abs(Math.sin(i*67))*.8);
 labelContext.font='3px Arial';labelContext.fillText('JUPITER   /   EUROPA',-13,30);
 labelContext.restore();
}
const P=s=>new Path2D(s);
const body=P('M14 2H156Q200 2 245 16V110Q197 124 156 124H14Q1 124 1 110V16Q1 2 14 2Z');
const neck=P('M244 16C295 31 353 40 397 41V86Q337 84 244 110Z');
const cap=P('M395 42Q396 40 398 40L435 40Q442 40 442 44V82Q442 86 436 86H396Z');
const pathFill=(d,color)=>{ctx.fillStyle=color;ctx.fill(typeof d==='string'?P(d):d)};
function stroke(d,color,width=1){
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(typeof d==='string'?P(d):d);
}
function gradient(stops,start=1,end=125,x=false){
 const g=x?ctx.createLinearGradient(start,0,end,0):ctx.createLinearGradient(0,start,0,end);
 for(const [k,c] of stops)g.addColorStop(k,c);
 return g;
}
const limit=t=>Math.max(0,Math.min(1,t));
// Live viewport-space boxes of the bottle cap (design-space centre 418.5,63)
// and the bottle's centre of gravity (centre of the 444 x 126 glass).
const capBox={x:0,y:0,rx:0,ry:0};
window.bottleCap=capBox;
const gravityBox={x:0,y:0,rx:0,ry:0};
window.bottleGravity=gravityBox;
function measureCap(){
 const r=wine.getBoundingClientRect(),sx=r.width/444,sy=r.height/126;
 capBox.x=r.left+418.5*sx;
 capBox.y=r.top+63*sy;
 capBox.rx=23.5*sx;
 capBox.ry=23*sy;
 gravityBox.x=r.left+r.width/2;
 gravityBox.y=r.top+r.height/2;
 gravityBox.rx=r.width/2;
 gravityBox.ry=r.height/2;
}
function paintGlass(progress,angle){
 measureCap();
 const c=ctx;
 c.setTransform(wine.width/444,0,0,wine.height/126,0,0);
 c.clearRect(0,0,444,126);
 c.save();c.clip(body);
 // Refracted display type recedes through the rosé as the page moves.
 c.globalAlpha=.89;
 pathFill(body,gradient([[0,'#e9a28c'],[.043,'#b36350'],[.13,'#753d33'],[.26,'#35190e'],[.4,'#16080a'],[.57,'#090304'],[.69,'#461814'],[.8,'#793526'],[.91,'#c07645'],[.973,'#f5cc97'],[1,'#b76b4c']]));
 const glow=limit(1.04-progress*3.4);
 if(glow>0){
  c.globalAlpha=glow;
  pathFill(body,gradient([[0,'#ffc0a5'],[.025,'#ecaf99'],[.15,'#ce7d61'],[.29,'#b96749'],[.43,'#90391d'],[.54,'#842f19'],[.75,'#b45940'],[.94,'#e79d81'],[1,'#f4b697']]));
  c.globalAlpha=glow*.86;
  c.translate(0,-progress*85);
  const tint=gradient([[0,'#845648'],[.3,'#311714'],[.63,'#0f0c0f'],[.8,'#442824'],[1,'#876055']]);
  pathFill('M25 -5H35Q36 26 40 46Q44 60 42 79T37 137H28Q36 98 34 59Z M83 -8H95Q97 21 93 39C90 72 82 88 90 135H79C73 105 76 78 82 48Q86 25 83 -8 M145 -5H155Q156 15 154 45Q152 70 146 71Q138 72 141 63Q146 36 145 -5 M144 141Q135 96 143 97Q154 93 154 134Z M197 -5H208Q208 25 204 54Q202 74 212 90L216 135H204Q201 88 183 83L173 81Q199 66 197 -5',tint);
  c.translate(0,progress*85);
 }
 c.globalAlpha=1;
 pathFill('M31 58Q48 38 82 38L155 37Q203 38 195 68Q191 85 161 84L65 83Q37 82 31 65Z',gradient([[0,'#ffcfbfc4'],[.09,'#fdad8659'],[.2,'#61251342'],[.5,'#19050747'],[.8,'#d5725942'],[.93,'#ffc2a298'],[1,'#f1957c50']],37,85));
 stroke('M44 48Q56 39 84 39L151 38Q173 37 192 46','#ffddd6a6',1.45);
 stroke('M43 77Q50 82 70 82L154 84Q180 84 188 76','#ffcab69e',1.35);
 pathFill('M185 47Q220 33 244 39V58Q216 57 185 47Z',gradient([[0,'#ffd6b31c'],[.72,'#ffecd6ae'],[1,'#ffedd5e6']],185,244,true));
 pathFill(body,gradient([[0,'#ffdfd5b3'],[.045,'#fff2d958'],[.18,'#ffd3c000'],[.82,'#ffbcaa00'],[.97,'#ffdebe36'],[1,'#ffe6c695']]));
 if(foot.naturalWidth){
  c.save();c.clip(P('M0 0H19C23 30 54 36 54 64C54 94 24 85 22 126H0Z'));
  c.drawImage(foot,0,0,56,126);c.restore();
 }
 pathFill('M1 17Q4 13 10 29L11 102Q6 112 1 101Z',gradient([[0,'#41100700'],[.44,'#180404bd'],[.76,'#050506a3'],[1,'#ab481600']]));
 stroke('M14 8Q28 44 42 48Q55 64 40 78Q25 91 16 121','#ffe1c788',1.5);
 stroke('M3 29Q2 11 13 9L19 10L20 18','#fff8dbbd',1.4);
 stroke('M13 3L157 3Q201 3 245 17M10 123L159 123Q196 123 243 109','#ffe4dca6',.85);
 for(let i=0;i<42;i++){
  const y=i*2.2+17;
  stroke('M1 '+y+'l2 -.5','#f7b38399',.55);
 }
 // Map the visible half of a curved label through inverse sine.
 const pixels=wine.height;
 for(let row=8;row<pixels-8;row++){
  const y=row*126/pixels,phi=Math.asin((y-63)/61);
  const src=((front+61*(phi-angle))%circumference+circumference)%circumference;
  c.globalAlpha=.94*Math.pow(Math.cos(phi),.42);
  c.drawImage(plate,0,src*4,plate.width,1.1/Math.cos(phi),0,y,184,127/pixels);
 }
 c.restore();
 c.save();c.clip(neck);
 pathFill(neck,gradient([[0,'#a29395'],[.12,'#c0b6b7'],[.31,'#968d90'],[.46,'#b3a7aa'],[.511,'#9e9295'],[.54,'#594b51'],[.75,'#403239'],[.96,'#302029'],[1,'#8e7571']],17,110));
 pathFill('M242 36L399 49V64L243 62Z',gradient([[0,'#f3e8e6a3'],[.75,'#fff8f370'],[1,'#f9edeb25']],36,64));
 const shine=(angle+1.3)*.8;
 for(let i=0;i<13;i++){
  const y=63+49*Math.sin(shine+i*1.811);
  const yEnd=63+18*Math.sin(shine+i*1.811+1.98);
  const x=233+(i*73%108);
  const xEnd=x+34+31*Math.cos(i);
  stroke('M'+x+' '+y+' L'+xEnd+' '+yEnd,gradient([[0,'#fffaff00'],[.4,'#fff7ef41'],[.66,'#fff7ef22'],[1,'#fffaff00']],x,xEnd,true),.6+i%3*1.08);
 }
 stroke('M244 17Q334 41 397 42M244 109Q336 83 395 85','#dbc8bc80',1.5);
 pathFill('M389 40L396 41V90L388 86L393 63Z','#231b238a');c.restore();
 pathFill(cap,gradient([[0,'#888487'],[.05,'#c0bcbc'],[.19,'#bcb6b5'],[.45,'#767171'],[.5,'#4d4b4c'],[.65,'#383537'],[.95,'#4b4548'],[1,'#74706d']],40,86));
 pathFill(cap,gradient([[0,'#140c0b52'],[.09,'#fff7e820'],[.76,'#22202204'],[.81,'#17131831'],[.87,'#ffffe811'],[1,'#2928226a']],395,442,true));
 stroke('M396 41L436 41M396 85L438 85','#d1cecc87',.75);
 stroke('M433 41V85','#1412162c',.65);
}
