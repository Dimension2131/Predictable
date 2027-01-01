// Animated pixel scenery, drawn from scratch on a 130x300 canvas.
import {drawSlime} from './slime.js';
let g,hero=[0,0,0,0,0],mood='idle';
let W=130,pos=0,target=0,jumped=-9999,burst='';
const H=150,HZ=102;
const oval=(c,cx,cy,rx,ry,col)=>{for(let y=-ry;y<=ry;y++){const w=Math.round(rx*Math.sqrt(1-y*y/(ry+.5)**2));c.fillStyle=col;c.fillRect(cx-w,cy+y,w*2,1)}};
const buddy=document.createElement('canvas');buddy.width=buddy.height=44;
const bx=buddy.getContext('2d',{willReadFrequently:true});
const P=[{sky:['#1f63a8','#2f86c4','#4aa6d8','#7cc8e8'],cl:['#f4fbfa','#cfe6ee','#94bfdc'],hill:['#5ca3b4','#3f8a78'],leaf:['#14402f','#1f6a3a','#3d9a3f','#86cc48'],grass:['#2f8a34','#56b23c','#a8dc4c'],dirt:['#5a3624','#43281c','#7a4c30'],bit:'#e8564a'},
{sky:['#5b3d7e','#8d5592','#c9759c','#f4a9a0'],cl:['#ffd9cf','#e9a3b4','#a8709c'],hill:['#8b5f92','#5d4274'],leaf:['#2c1b45','#66275f','#a83b78','#ee7aa4'],grass:['#35325c','#564c7c','#a87ca4'],dirt:['#33243c','#261a30','#4c3854'],bit:'#ff9fbe'},
{sky:['#140f2b','#231a40','#3a2a58','#b9557c'],cl:['#5a4a78','#3d3260','#2a2248'],hill:['#2d6a72','#1d3f50'],leaf:['#0b1a24','#12303a','#1d4a50','#3a7a70'],grass:['#123238','#1d4c4a','#4a8a78'],dirt:['#1a1a28','#11111c','#2a2a3c'],bit:'#7fe0c8'}];
let seed,scene=0,land,clouds;
const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const px=(c,x,y,col,w=1,h=1)=>{c.fillStyle=col;c.fillRect(x|0,y|0,w,h)};
function blob(c,cx,cy,r,col){for(let y=-r;y<=r;y++){const w=Math.sqrt(r*r-y*y)|0;px(c,cx-w,cy+y,col,w*2+1)}}
function layer(){const c=document.createElement('canvas');c.width=W;c.height=H;return [c,c.getContext('2d')]}
function tree(c,p,x,top,dir){
  px(c,x-3,top+18,'#3a2418',7,HZ-top-16);px(c,x-3,top+18,'#6b4226',2,HZ-top-16);
  for(let i=0;i<9;i++)px(c,x+dir*i,top+40-i,'#3a2418',3,2);
  const pts=Array.from({length:46},()=>[x+(rnd()-.5)*40+dir*4,top+rnd()*32,4+rnd()*5|0]);
  for(const [a,b,r] of pts)blob(c,a,b+3,r,p.leaf[0]);
  for(const [a,b,r] of pts)blob(c,a,b,r-1,p.leaf[1]);
  for(const [a,b,r] of pts)if(rnd()<.6)blob(c,a-1,b-2,r-3,p.leaf[2]);
  for(let i=0;i<150;i++){const [a,b,r]=pts[rnd()*46|0];px(c,a+(rnd()-.7)*r*1.4,b-rnd()*r,p.leaf[rnd()<.4?3:2],2,1)}
}
const WIN=[[52,52],[53,61],[64,38],[64,47],[60,59],[70,59],[77,50],[77,60],[65,66]];
function castle(c){
  const wall='#3b2a5c',lit='#59407a',roof='#261a44';
  for(let y=64;y<HZ;y++){const w=24+(y-64)*1.5+rnd()*3|0;px(c,66-w,y,'#4a3470',w*2,1)}
  const tower=(x,top,w)=>{px(c,x,top,wall,w,68-top);px(c,x,top,lit,2,68-top);for(let i=0;i<=w/2+1;i++)px(c,x-1+i,top-i*2,roof,w+2-i*2,2)};
  const block=(x,y,w,h)=>{px(c,x,y,wall,w,h);px(c,x,y,lit,w,1);for(let i=0;i<w;i+=4)px(c,x+i,y-2,wall,2,2)};
  block(46,56,40,12);tower(50,46,7);tower(75,44,7);block(56,50,20,18);tower(61,34,9);tower(43,56,5);tower(84,54,5);
  px(c,65,19,roof,1,6);px(c,66,19,'#ee7aa4',5,3);
  px(c,63,62,roof,6,6);px(c,64,61,roof,4,1);
}
function build(){
  const p=P[scene];seed=7;let c;
  [clouds,c]=layer();
  for(const [x,y,s] of [[18,20,1],[78,12,.6],[104,42,1.1],[50,52,.7],[160,26,.9],[214,44,.8],[272,18,1]]){
    const b=Array.from({length:11},(_,i)=>[x+(i-5)*3.4*s+rnd()*3,y-Math.sin(i/10*Math.PI)*7*s+rnd()*3,(3+Math.sin(i/10*Math.PI)*5)*s|0]);
    for(const [a,q,r] of b)blob(c,a,q+2,r,p.cl[2]);for(const [a,q,r] of b)blob(c,a,q,r,p.cl[1]);for(const [a,q,r] of b)blob(c,a-1,q-2,r-2,p.cl[0]);
    c.clearRect(x-30,y+6*s,60,14);px(c,x-16*s,y+6*s-2,p.cl[2],32*s,2);
  }
  [land,c]=layer();
  const ridge=(col,base,amp,len,off)=>{for(let x=0;x<W;x++){const y=base+Math.sin(x/len+off)*amp+rnd()*2|0;px(c,x,y,col,1,HZ-y)}};
  ridge(p.hill[0],72,7,13,0);
  if(scene==1){c.save();c.translate((W>>1)-65,0);castle(c);c.restore()}
  ridge(p.hill[1],scene==1?89:86,4,9,2);
  tree(c,p,12,34,1);tree(c,p,W-(scene==1?8:12),40,-1);
  for(let i=0;i<60;i++){const x=rnd()*W,left=x<40||x>W-40;if(left)blob(c,x,HZ-3-rnd()*4,2+rnd()*3|0,p.leaf[1+(rnd()*2|0)])}
  px(c,0,HZ,p.grass[1],W,9);px(c,0,HZ+7,p.grass[0],W,5);
  for(let i=0;i<420;i++){const x=rnd()*W,y=HZ+rnd()*8-2;px(c,x,y,p.grass[rnd()*3|0],1,2+rnd()*2|0)}
  for(let i=0;i<14;i++){const x=rnd()*W,y=HZ+1+rnd()*6;px(c,x,y,p.bit,2,2);px(c,x,y+2,p.grass[0])}
  px(c,0,HZ+11,p.dirt[0],W,H);
  for(let x=0;x<W;x+=3)px(c,x,HZ+10,p.grass[0],2,1+rnd()*4|0);
  for(let i=0;i<900;i++){const y=HZ+14+rnd()*(H-HZ);px(c,rnd()*W,y,p.dirt[rnd()<.6?1:2],2+rnd()*3|0,1+rnd()*2|0)}
}
// storm shelter: a striped tarp on two poles
const roofY=x=>54+Math.abs(x-65)*.3|0;
function tent(){
  for(const x of [27,101]){px(g,x,roofY(x),'#3a2418',3,HZ+6-roofY(x));px(g,x,roofY(x),'#8a5f34',1,HZ+6-roofY(x))}
  for(let x=22;x<109;x++){const y=roofY(x),a=(x/9|0)%2;px(g,x,y,'#24162e');px(g,x,y+1,a?'#b9557c':'#d9c58a',1,6);px(g,x,y+7,a?'#7d3458':'#a8935c',1,2+(x%9>2&&x%9<7?2:0))}
}
const DROPS=Array.from({length:260},()=>[Math.random(),Math.random()*(HZ+8),65+Math.random()*25]);
function draw(t){
  const p=P[scene],s=t/1000;
  p.sky.forEach((col,i)=>{const y=i*26;px(g,0,y,col,W,i==3?H-y:26);if(i)for(let x=0;x<W;x+=2){px(g,x+1,y-2,col);px(g,x,y-1,col)}});
  if(scene==1)blob(g,40,66,9,'#ffe2b8');
  if(scene==2&&s%5<.18){g.strokeStyle='#fff';g.beginPath();g.moveTo(58,0);[[52,22],[62,30],[54,52],[60,60],[55,80]].forEach(a=>g.lineTo(...a));g.stroke();px(g,0,0,'#ffffff30',W,HZ)}
  const o=(s*2.5)%W|0;g.drawImage(clouds,o,0);g.drawImage(clouds,o-W,0);g.drawImage(land,0,0);
  const bob=(s*2|0)%2;
  if(scene==2){
    const gust=Math.max(0,Math.sin(s*.7))**3; // a few seconds of wind, then calm
    const dx=(W>>1)-65;
    for(let i=0;i<Math.min(DROPS.length,W*.9);i++){
      const [x0,y0,v]=DROPS[i],y=(y0+s*v)%(HZ+8)-6,x=(x0*W+y*gust*.8+s*3)%W|0;
      if(x>21+dx&&x<109+dx&&y+5>roofY(x-dx)){if(i%4==0){const f=(s*6+i)%2|0;px(g,x-1-f,roofY(x-dx)-1-f,'#a8d8ff');px(g,x+1+f,roofY(x-dx)-1-f,'#a8d8ff')}continue}
      for(let k=0;k<5;k++)px(g,x+(k*gust*.8|0),y+k,'#a8d8ff99');
      if(y>HZ-3)px(g,x-2,HZ+4,'#a8d8ff99',5,1);
    }
    if(gust>.25)for(let i=0;i<7;i++)px(g,(i*41+s*70)%W,30+(i*29)%65+Math.sin(s*5+i)*3,p.leaf[3],3,1);
    g.save();g.translate(dx,0);
    for(const x of [22,108]){px(g,x,roofY(x)+10+(s*45)%30,'#a8d8ff',1,3)}
    oval(g,89,HZ,13,11,'#ff9a3c22');px(g,82,HZ+4,'#5a3624',14,3);
    for(let i=0;i<5;i++){const h=6+((Math.sin(s*9+i*2)+1)*3|0)-Math.abs(i-2)*2;px(g,83+i*2+(Math.max(0,Math.sin(s*.7))**3*h/3|0),HZ+4-h,'#f0542c',3,h);px(g,84+i*2,HZ+4-(h>>1),'#ffd45c',1,h>>1)}
    tent();g.restore();
  }else for(let i=0;i<9;i++){const y=30+(i*23+s*(7+i%3*2))%75,x=(i*31+Math.sin(s+i)*7+W)%W;px(g,x,y,scene?p.bit:p.leaf[3],2,1)}
  if(scene==1)WIN.forEach(([x,y],i)=>px(g,x+(W>>1)-65,y,(s*2+i*3|0)%11?'#ffd45c':'#c58420',2,3));
  // The slime slides towards the answer you picked and hops when something happens.
  const calm=paused||still;pos=calm?target:pos+(target-pos)*.18;
  const age=calm||t<jumped?9:(t-jumped)/600,up=age<1?Math.abs(Math.sin(age*Math.PI*2))*(1-age)*10:!calm&&mood==='win'?bob*2:0;
  const cx=(W>>1)-(scene==2?7:0)+Math.round(pos);
  g.fillStyle='#0005';g.fillRect(cx-14+(up>>2),HZ+6,30-(up>>1),3);
  const fire=FIRES[hero[5]|0],power=fire&&burst==='aura'&&!calm&&t>=jumped&&age<3;
  if(power)flame(cx,age,s,fire);
  if(burst==='aura'&&age<1.4)pattern(cx,age,hero[6]|0);
  drawSlime(bx,hero,mood,s);g.drawImage(buddy,cx-22,Math.round(HZ-34-up));
  if(burst!=='aura'&&age<1.6)for(let i=0;i<6;i++){
    const x=cx+Math.cos(i*1.05)*(14+age*12),y=HZ-18+Math.sin(i*1.05)*(10+age*8)-age*10;
    px(g,x,y-2,'#ffd45c',1,5);px(g,x-2,y,'#ffd45c',5,1);
  }
}
function flame(cx,age,s,fire){
  if((hero[5]|0)===5){const h=(s*240)%360;fire.splice(0,3,hsl(h),hsl(h+60),hsl(h+120))}
  const rise=Math.min(1,(3-age)*1.5);
  for(let x=-24;x<=24;x++){
    const tongue=Math.abs(((x*.19+s*2.3)%2+2)%2-1),h=Math.round(((48-x*x/14)*(.62+.38*tongue)+Math.sin(s*17+x)*3)*rise);
    if(h<4)continue;
    px(g,cx+x,HZ+6-h,'#120a1c',1,2);px(g,cx+x,HZ+8-h,fire[0]+'d0',1,h-1);
    if(Math.abs(x)<17)px(g,cx+x,HZ+7-h*.7,fire[1],1,h*.7);
    if(Math.abs(x)<9)px(g,cx+x,HZ+7-h*.42,fire[2],1,h*.42);
  }
  for(let i=0;i<8;i++)px(g,cx-25+i*7,HZ-((s*70+i*19)%58),fire[1],1,4);
}
// Flame colours [outer, inner, embers], in the order of the Fire list in slime.js. Missing = no fire.
const FIRES=[['#ffb020','#ffe45c','#fff7c2'],['#2f7dff','#7fe0ff','#e2fbff'],['#2fae4e','#a8ff6a','#f0ffd0'],['#e8408a','#ff9ecb','#ffe6f2'],['#3a1a6e','#8a4fe0','#d9c2ff'],['#e0483f','#ffd45c','#6cf0ff'],null,
  ['#2a0a10','#c4161c','#ff9a3c'],['#7fbfe8','#d4f4ff','#ffffff'],['#ffe9a0','#fff8d6','#ffffff'],['#4a3ad8','#ffe94a','#ffffff']];
const hsl=h=>'#'+[0,8,4].map(n=>{const k=(n+h/30)%12;return Math.round(255*(.6-.34*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')}).join('');
// Aura patterns in the style of battle manga, in the order of the "Tap pattern" list. The last one draws nothing.
const INK='#120a1c',rand=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v)};
function line(x0,y0,x1,y1,col,w=1){const n=Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1));
  for(let i=0;i<=n;i++)px(g,x0+(x1-x0)*i/n-w/2,y0+(y1-y0)*i/n-w/2,col,w,w)}
// A forked bolt: coloured glow, black core, redrawn in a new shape every few frames.
function bolt(x,y,a,len,seed,col){const p=[[x,y]];for(let k=1;k<=4;k++){const r=len*k/4,o=(rand(seed+k)-.5)*14;p.push([x+Math.cos(a)*r-Math.sin(a)*o,y+Math.sin(a)*r+Math.cos(a)*o])}
  for(const [c,w] of [[col,4],[INK,2]])for(let k=1;k<p.length;k++)line(...p[k-1],...p[k],c,w);
  line(...p[2],p[2][0]+(rand(seed+9)-.5)*22,p[2][1]-rand(seed+8)*14,col,1)}
// A detailed great sword, point down. k scales the blade.
function sword(x,tip,k){const L=40*k,top=tip-L;
  for(let j=0;j<L;j++){const w=j>L-7?Math.max(1,(L-j)*.9):6,y=top+j;px(g,x-w/2-1,y,INK,w+2,1);px(g,x-w/2,y,'#f4fbff',w/2,1);px(g,x,y,'#8fb4d8',w/2,1);if(w>3)px(g,x,y,'#5fd0ff')}
  for(let i=-9;i<=9;i++){const y=top-3+i*i/22;px(g,x+i,y-1,INK,1,5);px(g,x+i,y,i<0?'#ffe58a':'#c8902a',1,3)}
  px(g,x-3,top-12,INK,6,10);for(let j=0;j<8;j++)px(g,x-2,top-11+j,j%2?'#5a2a78':'#8a3fb0',4,1);
  oval(g,x,top-14,3,3,INK);oval(g,x,top-14,2,2,'#ffd45c');px(g,x-1,top-3,'#5fd0ff',2,2)}
function pattern(cx,age,type){
  const f=FIRES[hero[5]|0]||FIRES[0],y=HZ-12,T=6.283,flick=Math.floor(age*14);
  g.globalAlpha=Math.max(0,Math.min(1,(1.4-age)*2.5));
  if(type===0){ // overlord lightning
    for(let i=0;i<7;i++){const a=Math.PI*(.85+i*.217)+(rand(flick+i)-.5)*.3;bolt(cx+Math.cos(a)*12,y+Math.sin(a)*12,a,22+rand(flick*7+i)*30,flick*13+i*31,f[0])}}
  else if(type===1){ // shadow rise
    for(let i=0;i<11;i++){const x=cx-40+i*8,h=(20+rand(i)*34)*Math.min(1,age*2.2);
      for(let k=0;k<h;k++){const w=Math.max(1,5*(1-k/h)),o=Math.sin(k*.22+age*9+i)*3;px(g,x+o-w/2,HZ+7-k,k>h*.65?f[0]:INK,w,1)}}
    for(let i=0;i<10;i++)px(g,cx-36+rand(i+3)*72,HZ-((age*45+i*9)%60),f[1],2,2)}
  else if(type===2){ // power surge: spikes and flying rubble
    for(let i=0;i<14;i++){const x=cx-26+i*4,h=16+rand(flick+i)*34;line(x,HZ+4,x+(x-cx)*.5,HZ+4-h,i%2?f[1]:f[0],2)}
    for(let i=0;i<12;i++){const x=cx+(rand(i)-.5)*84,up=age*(20+rand(i+5)*40);px(g,x-1,HZ+5-up-1,INK,5,5);px(g,x,HZ+5-up,'#8a5a3a',3,3)}}
  else if(type===3){ // dark spark: black shards with a bright edge
    const r=10+age*40;for(let i=0;i<9;i++){const a=i*T/9+rand(flick+i),d=r*(.6+rand(flick*3+i)*.7),x=cx+Math.cos(a)*d,v=y+Math.sin(a)*d*.8;
      line(x,v,x+Math.cos(a+.6)*11,v+Math.sin(a+.6)*11,f[0],5);line(x,v,x+Math.cos(a+.6)*11,v+Math.sin(a+.6)*11,INK,2)}
    if(age<.2)for(let i=0;i<8;i++)line(cx,y,cx+Math.cos(i*T/8)*55,y+Math.sin(i*T/8)*40,'#ffffff',2)}
  else if(type===4){ // flowing water: two ribbons circling
    for(let w=0;w<2;w++)for(let i=0;i<34;i++){const a=age*7+w*3.14-i*.11,r=24+age*12,s=Math.max(1,5-i/8),x=cx+Math.cos(a)*r,v=y+Math.sin(a)*r*.45-i*.6;
      px(g,x,v,i%9<2?'#ffffff':f[w],s,s)}}
  else if(type===5){ // crescent slashes
    for(let k=0;k<3;k++){const t=age-k*.22;if(t<0||t>.5)continue;const tilt=[-.7,.6,3.5][k],r=26+t*50;
      for(let i=-16;i<=16;i++){const a=tilt+i*.07,w=Math.max(1,6-Math.abs(i)/3),x=cx+Math.cos(a)*r,v=y+Math.sin(a)*r*.75;px(g,x-1,v-1,INK,w+2,w+2);px(g,x,v,Math.abs(i)<8?f[2]:f[0],w,w)}}}
  else if(type===6){ // crushing pressure: cracked ground and speed lines
    for(let i=0;i<8;i++){const d=(i-3.5)*13*Math.min(1,age*3);line(cx,HZ+7,cx+d*.5,HZ+10+rand(i)*7,INK,2);line(cx+d*.5,HZ+10+rand(i)*7,cx+d,HZ+9+rand(i+4)*10,INK)}
    for(let i=0;i<22;i++){const x=cx-52+rand(i)*104,v=((age*130+rand(i+7)*80)%80);line(x,HZ-70+v,x,HZ-60+v,i%3?f[1]:INK)}}
  else if(type===7){ // blade petals
    for(let i=0;i<22;i++){const a=i*.8+age*5,r=10+rand(i)*42*Math.min(1,age*2),x=cx+Math.cos(a)*r,v=y+Math.sin(a)*r*.55-age*14;px(g,x,v,f[i%2],4,2);px(g,x+1,v+2,f[2],2,1)}}
  else if(type===9){ // rune circle
    const r=30*Math.min(1,age*3),ring=(rr,col,n,turn)=>{for(let i=0;i<n;i++){const a=i/n*T+turn;px(g,cx+Math.cos(a)*rr,HZ+6+Math.sin(a)*rr*.32,col,2,2)}};
    ring(r*1.5,f[0],60,0);ring(r,f[1],40,0);ring(r*1.25,f[2],10,age*3);
    for(let i=0;i<6;i++){const a=i/6*T-age*2;line(cx,HZ+6,cx+Math.cos(a)*r,HZ+6+Math.sin(a)*r*.32,f[0])}
    for(let i=0;i<10;i++)line(cx-36+i*8,HZ+4-((age*60+i*11)%48),cx-36+i*8,HZ-((age*60+i*11)%48),f[1])}
  else if(type===10){ // sword judgement: one great blade, two escorts, a shockwave
    const t=Math.min(1,age/.3),e=Math.max(0,Math.min(1,(age-.35)/.25));
    sword(cx,HZ-75+t*t*84,1.2);
    if(age>.35)for(const dx of [-34,34])sword(cx+dx,HZ-40+e*e*48,.72);
    if(age>.28&&age<.9){const r=(age-.28)*110;for(let i=0;i<48;i++){const a=i/48*T;px(g,cx+Math.cos(a)*r,HZ+7+Math.sin(a)*r*.18,i%2?'#ffffff':f[0],2,2)}}}
  else if(type===12){ // frost crown
    const u=Math.min(1,age*3);
    [[-40,26],[-29,42],[-18,22],[18,26],[29,46],[42,30]].forEach(([dx,h],i)=>{const H=h*Math.max(0,Math.min(1,u*1.4-i*.05));
      for(let j=0;j<H;j++){const w=Math.max(1,10*(1-j/H)),x=cx+dx+dx*j/160;px(g,x-w/2-1,HZ+7-j,INK,w+2,1);px(g,x-w/2,HZ+7-j,'#e8fbff',w/2,1);px(g,x,HZ+7-j,'#6fc4ee',w/2,1)}})}
  else if(type===11){ // spirit orbs
    for(let i=0;i<5;i++){const a=i*T/5+age*4;for(let k=0;k<7;k++){const b=a-k*.13,s=Math.max(1,6-k);px(g,cx+Math.cos(b)*34-s/2,y+Math.sin(b)*17-s/2,k<2?f[2]:f[0],s,s)}}}
  g.globalAlpha=1;
}
export function react(choice,kind='spark'){
  if(still)return;
  if(choice!==undefined)target=(choice-1.5)*9;
  jumped=now;burst=kind;
}
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
let now=600;function loop(t){now=still?600:t;if(g&&!document.hidden&&!paused)draw(now);if(!still)setTimeout(()=>requestAnimationFrame(loop),40)}
export function setScene(n){if(n!==scene||!land){scene=n;if(!g)return;build();if((still||paused)&&g)draw(600)}}
export function setHero(look,m='idle'){hero=look;mood=m;if((still||paused)&&g)draw(600)}
export let paused=false;
export function setPaused(v){paused=v;if(v&&g)draw(600)}
export function start(canvas){
  // The canvas fills its box: the pixel width follows the box's shape.
  const fit=()=>{const b=canvas.getBoundingClientRect();if(!b.height)return;const w=Math.min(300,Math.max(110,Math.round(128*b.width/b.height)));
    if(w!==W||!g){W=w;canvas.width=W;canvas.height=128;g=canvas.getContext('2d');g.imageSmoothingEnabled=false;build();draw(still||paused?600:now)}}; // redraw at once: resizing wipes the canvas
  new ResizeObserver(fit).observe(canvas);fit();
  canvas.onclick=()=>react(undefined,'aura');
  requestAnimationFrame(loop);
}

// A throne for a winner, with their own fire and tap pattern playing on repeat.
export function throne(look){
  const cv=document.createElement('canvas');cv.width=120;cv.height=130;cv.className='throne';cv.setAttribute('aria-hidden','true');
  cv.dataset.look=look.join(',');
  const born=performance.now(),c=cv.getContext('2d'),box=(x,y,w,h,col)=>{px(c,x-1,y-1,'#24162e',w+2,h+2);px(c,x,y,col,w,h)};
  const draw=()=>{
    const calm=still||paused||document.body.classList.contains('calm'),t=calm?600:performance.now(),s=t/1000;
    const keep=[g,hero];g=c;hero=cv.dataset.look.split(',').map(Number);
    c.clearRect(0,0,120,130);
    const gold=(x,y,w,h)=>{box(x,y,w,h,'#e0a83a');px(c,x,y,'#ffe58a',w,1);px(c,x,y,'#ffe58a',1,h);px(c,x+w-1,y,'#a86a1e',1,h);px(c,x,y+h-1,'#a86a1e',w,1)};
    for(let y=0;y<6;y++)box(44+y*2,22-y,32-y*4,3,'#e0a83a'); // arched crest
    box(57,11,6,8,'#e8668a');px(c,58,12,'#ffd0dc',2,3);
    box(36,28,48,78,'#8f2430');px(c,40,32,'#b5343f',40,70);
    for(let y=36;y<100;y+=9)for(let x=44+(y%2?0:5);x<78;x+=10){px(c,x,y,'#6e1a26',2,2);px(c,x-1,y-1,'#d4565c');px(c,x+2,y+2,'#8f2430',2,1)} // tufting
    gold(34,24,52,7);for(const x of [40,58,76]){px(c,x,26,'#5fd0ff',3,3);px(c,x,26,'#e2fbff')}
    for(const x of [29,83]){gold(x,30,8,78);for(let y=40;y<100;y+=12){px(c,x+2,y,'#a86a1e',4,2);px(c,x+2,y+2,'#ffe58a',4,1)}gold(x-1,23,10,7);gold(x+2,18,4,4)}
    for(const x of [6,108]){box(x+1,62,4,48,'#4a2e20');gold(x-1,58,8,5);const f=Math.floor(s*9+x)%3;px(c,x,50-f,'#f58a3c',6,8+f);px(c,x+1,52-f,'#ffd45c',4,6);px(c,x+2,54,'#fff7c2',2,4)} // torches
    const fire=FIRES[hero[5]|0];
    const age=(performance.now()-born)/1000,drop=calm?0:Math.max(0,1-age/.6),landed=!drop; // drop in, then the aura bursts
    if(fire&&landed)flame(60,0,s,[...fire]);
    if(!calm&&landed&&(age-.6)%2.2<1.4)pattern(60,(age-.6)%2.2,hero[6]|0);
    drawSlime(bx,hero,'win',s);c.drawImage(buddy,38,HZ-34-(calm?0:Math.floor(s*3)%2)-Math.round(drop*drop*80));
    for(const x of [25,83]){box(x+1,92,10,18,'#7a4a28');for(let y=95;y<108;y+=4)px(c,x+2,y,'#9a6238',8,1);gold(x-1,86,14,7);px(c,x+4,88,'#e8668a',4,3);px(c,x+4,88,'#ffd0dc')}
    gold(28,109,64,8);box(14,119,92,9,'#8a5430');for(let x=18;x<104;x+=12)px(c,x,120,'#5c3a22',1,7);px(c,14,119,'#b57a48',92,1);
    px(c,50,109,'#e0a83a',20,19);px(c,52,109,'#a8323a',16,19);for(const v of [112,122])px(c,58,v,'#d4565c',4,3);
    [g,hero]=keep;
  };
  draw();
  const tick=()=>setTimeout(()=>{if(cv.isConnected){draw();tick()}},60);
  tick();
  return cv;
}
