// Original slime mascot. A look is [colour, hat, eyes, face, neck]. Add unlockable gear to these lists.
export const PARTS=['Colour','Hat','Eyes','Face','Neck','Fire','Tap pattern'];
const SKIN=[['Mint','#58c99a','#2f9372','#c4f2da'],['Berry','#e8668a','#b83f68','#ffc2cf'],['Sun','#f6c043','#c58420','#ffeaa6'],['Plum','#a17fe0','#6f50ab','#ddccff'],['Sky','#6cb0f2','#3f74c0','#cbe6ff'],['Tangerine','#f58a3c','#bb5a1c','#ffd0a6'],['Snow','#e4ecf5','#9fb0c8','#ffffff'],['Slate','#7d88a8','#4c5474','#b9c2da'],['Cherry','#e0483f','#9c2622','#ffa59c'],['Lime','#a9d63c','#6f961f','#e2f5a0']];
export const LISTS=[SKIN.map(s=>s[0]),['No hat','Wizard hat','Crown','Cap','Sprout','Headphones','Party hat','Chef hat','Pirate hat','Halo','Ribbon'],['Bright','Sleepy','Dots','Starry','Winking'],['Nothing','Glasses','Shades','Eyepatch','Moustache'],['Nothing','Scarf','Bow tie','Medal','Cape','Bell'],['Gold','Blue flame','Toxic','Sakura','Void','Rainbow','No fire'],['Overlord bolts','Shadow rise','Power surge','Dark spark','Water flow','Crescent slash','Heavy pressure','Blade petals','No pattern']];
const INK='#24162e',GOLD='#ffd45c',RED='#d8452f';
const px=(c,x,y,col,w=1,h=1)=>{c.fillStyle=col;c.fillRect(x|0,y|0,w,h)};
const oval=(c,cx,cy,rx,ry,col)=>{for(let y=-ry;y<=ry;y++){const w=Math.round(rx*Math.sqrt(1-y*y/(ry+.5)**2));px(c,cx-w,cy+y,col,w*2,1)}};
const HATS=[null,
  c=>{for(let i=0;i<15;i++){const w=2+i;px(c,18-w/2+(i<5?(5-i)/2:0),3+i,'#4a3a9a',w,1)}px(c,7,18,'#32256e',22,3);px(c,11,16,GOLD,14,2);px(c,17,9,GOLD,2,4);px(c,16,10,GOLD,4,2)},
  c=>{px(c,11,13,GOLD,14,6);for(const x of [11,17,23])px(c,x,9,GOLD,2,4);px(c,11,17,'#c58420',14,2);px(c,17,14,RED,2,3)},
  c=>{oval(c,18,17,9,4,RED);px(c,8,18,'#a52f25',27,3);px(c,16,12,'#fff',4,2)},
  c=>{px(c,17,11,'#2f8a34',2,7);oval(c,13,10,4,2,'#56b23c');oval(c,23,8,4,2,'#86cc48')},
  c=>{px(c,9,13,INK,18,3);px(c,6,15,INK,4,8);px(c,26,15,INK,4,8);px(c,3,21,RED,5,9);px(c,28,21,RED,5,9)},
  c=>{for(let i=0;i<14;i++)px(c,18-i/2,4+i,(i/3|0)%2?'#6cb0f2':'#e8668a',i+1,1);oval(c,18,3,2,2,GOLD)},
  c=>{for(const x of [13,18,23])oval(c,x,9,5,4,'#fff');px(c,11,11,'#fff',14,8);px(c,11,16,'#b9c2da',14,1)},
  c=>{oval(c,18,14,9,5,INK);px(c,5,17,INK,26,3);px(c,5,17,GOLD,26,1);px(c,16,11,'#fff',4,3);px(c,15,15,'#fff',6,1)},
  c=>{px(c,10,8,GOLD,16,2);px(c,8,10,GOLD,3,2);px(c,25,10,GOLD,3,2);px(c,10,12,GOLD,16,2)},
  c=>{oval(c,22,15,4,3,'#ff8fbe');oval(c,32,15,4,3,'#ff8fbe');oval(c,27,16,2,2,'#c94f86')}];

// Neckwear sits below the mouth, curves with the body and moves as the slime breathes.
const wrap=(c,q,rx,col,shade,h)=>{const w=rx-1;for(let x=22-w;x<22+w;x++){const d=(x-21.5)/w,y=34+q+Math.round(3*(1-d*d));px(c,x,y,INK);px(c,x,y+1,col,1,h);px(c,x,y+h,shade)}};
const block=(c,list)=>{for(const [x,y,w,h] of list)px(c,x-1,y-1,INK,w+2,h+2);for(const [x,y,w,h,col] of list)px(c,x,y,col,w,h)};
const NECK=[null,
  (c,q,rx)=>{wrap(c,q,rx,RED,'#9c2622',3);block(c,[[28,39+q,5,4,RED]]);px(c,28,40+q,'#ffd0a6',5,1);for(const x of [28,30,32])px(c,x,43+q,RED)},
  (c,q)=>{const y=39+q;block(c,[[15,y-3,2,7,RED],[17,y-2,2,5,RED],[19,y-1,2,3,RED],[27,y-3,2,7,RED],[25,y-2,2,5,RED],[23,y-1,2,3,RED]]);block(c,[[21,y-1,2,3,'#9c2622']]);px(c,15,y-3,'#ff9d86',2,1);px(c,27,y-3,'#ff9d86',2,1)},
  (c,q)=>{for(let i=0;i<6;i++){px(c,13+i*1.4,34+q+i,'#3f74c0',3,1);px(c,28-i*1.4,34+q+i,'#6cb0f2',3,1)}oval(c,22,39+q,4,3,INK);oval(c,22,39+q,3,2,GOLD);px(c,21,38+q,'#fff6c8',2,1);px(c,21,40+q,'#c58420',2,1)},
  null,
  (c,q,rx)=>{wrap(c,q,rx,RED,'#9c2622',2);block(c,[[20,37+q,4,1,GOLD],[19,38+q,6,3,GOLD],[18,41+q,8,1,'#c58420']]);px(c,20,38+q,'#fff6c8',1,2);px(c,21,42+q,INK,2,1)}];

export function drawSlime(c,look,mood='idle',s=1){
  const [co=0,hat=0,eyes=0,fc=0,neck=0]=look,[,main,dark,light]=SKIN[co]||SKIN[0];
  const happy=mood==='win',shut=mood==='locked',q=happy||shut?0:Math.round(Math.sin(s*3)),top=17+q,rx=15+q,ey=27+q;
  c.clearRect(0,0,44,44);
  if(neck===4){oval(c,22,34,19,8,'#8a2440');px(c,3,34,'#8a2440',38,8)} // cape sits behind
  const dome=(cx,y0,w,col)=>{for(let y=y0;y<=(col===dark?41:39);y++){const t=(y-y0)/((col===dark?41:39)-y0),k=t<.7?Math.sqrt(1-((.7-t)/.7)**2):1-((t-.7)/.3)**2*.2;const h=Math.max(2,Math.round(w*k));px(c,cx-h,y,col,h*2,1)}};
  dome(22,top,rx,dark);dome(21,top+1,rx-2,main);
  oval(c,22,37,9,2,light);px(c,12,top+5,light,3,4);px(c,13,top+4,light,4,2);oval(c,31,34,2,2,light);
  if(!hat){px(c,21,top-2,main,4,2);px(c,23,top-4,main,3,2)}
  const blink=s%3.4<.14;
  [14,25].forEach((x,i)=>{
    if(happy){px(c,x,ey+2,INK,1,2);px(c,x+1,ey,INK,3,2);px(c,x+4,ey+2,INK,1,2)}
    else if(shut)px(c,x,ey+3,INK,5,2);
    else if(mood==='wait'){px(c,x,ey,'#fff',5,5);px(c,x+2,ey,INK,3,3)}
    else if(blink||(eyes===4&&i))px(c,x,ey+2,INK,5,1);
    else if(eyes===1){px(c,x,ey+1,INK,5,1);px(c,x+1,ey+2,INK,3,3)}
    else if(eyes===2)px(c,x+1,ey+1,INK,3,3);
    else{px(c,x,ey,INK,5,6);px(c,x+1,ey+1,'#fff',2,2);px(c,x+3,ey+4,'#fff');if(eyes===3){px(c,x+2,ey,GOLD,1,5);px(c,x,ey+2,GOLD,5,1)}}
  });
  px(c,10,ey+6,'#ff8f9c',3,2);px(c,31,ey+6,'#ff8f9c',3,2);
  if(mood==='lose'){px(c,20,ey+7,INK,4,1);px(c,19,ey+8,INK);px(c,24,ey+8,INK)}else if(mood==='wait')px(c,21,ey+7,INK,3,3);else px(c,20,ey+6,INK,4,happy?3:1);
  if(fc===1){for(const x of [13,24]){px(c,x,ey-1,INK,7,1);px(c,x,ey+6,INK,7,1);px(c,x,ey,INK,1,6);px(c,x+6,ey,INK,1,6)}px(c,20,ey+1,INK,4,1)}
  if(fc===2){px(c,12,ey,INK,9,5);px(c,23,ey,INK,9,5);px(c,21,ey+1,INK,2,1);px(c,14,ey+1,'#8fd0ff',2,1);px(c,25,ey+1,'#8fd0ff',2,1)}
  if(fc===3){oval(c,27,ey+2,4,3,INK);for(let i=0;i<22;i++)px(c,11+i,ey-6+i/3,INK)}
  if(fc===4){px(c,15,ey+5,'#4a2c1c',6,2);px(c,23,ey+5,'#4a2c1c',6,2);px(c,13,ey+4,'#4a2c1c',2,2);px(c,29,ey+4,'#4a2c1c',2,2)}
  if(neck&&neck!==4)NECK[neck](c,q,rx);
  if(HATS[hat]){c.save();c.translate(4,q-1);HATS[hat](c);c.restore()}
  const d=c.getImageData(0,0,44,44).data,on=(x,y)=>x>=0&&x<44&&y>=0&&y<44&&d[(y*44+x)*4+3]>0;
  for(let y=0;y<44;y++)for(let x=0;x<44;x++)if(!on(x,y)&&(on(x-1,y)||on(x+1,y)||on(x,y-1)||on(x,y+1)))px(c,x,y,INK);
}
let looks={};
export const parse=v=>{const a=String(v??'').split(',');return LISTS.map((l,i)=>Math.min(Math.abs(a[i]|0),l.length-1))}; // older saves get the first choice
export function lookOf(name){
  if(looks[name]!==undefined)return parse(looks[name]);
  let h=0;for(const ch of name)h=(h*31+ch.charCodeAt(0))>>>0;return [h%10,0,0,0,0];
}
export const setLooks=players=>{for(const [n,p] of Object.entries(players||{}))p.look===undefined?delete looks[n]:looks[n]=p.look};
export const goo=name=>SKIN[lookOf(name)?.[0]||0]?.[1]||SKIN[0][1];
export function face(name,mood='idle',size=48,look=lookOf(name)){
  const e=document.createElement('canvas');e.width=e.height=44;e.className='face '+mood;e.setAttribute('aria-hidden','true');
  e.style.width=e.style.height=size*1.15+'px';drawSlime(e.getContext('2d',{willReadFrequently:true}),look,mood);return e;
}
