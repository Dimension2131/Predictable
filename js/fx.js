import {SKIN,drawSlime,parse,patternAt} from './slime.js';
// Short one-off effects. None of them blocks a tap, and Motion off / reduced motion skips the movement.
const still=()=>document.body.classList.contains('calm')||matchMedia('(prefers-reduced-motion: reduce)').matches;
function layer(cls,...kids){const d=document.createElement('div');d.className=cls;d.setAttribute('aria-hidden','true');d.append(...kids);document.body.append(d);return d}
const text=(tag,t)=>{const e=document.createElement(tag);e.textContent=t;return e};
// Gooey melt: pixel slime in your colour pours over the screen, shows your slime, then drains away.
const POUR=.28,HOLD=.3,DRAIN=.75;
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
export function wipe(){
  if(still())return;document.querySelector('.wipe')?.remove();
  const look=parse(localStorage.getItem('p.look')),[,main,dark,light]=SKIN[look[0]];
  const W=110,H=Math.min(260,Math.round(W*innerHeight/innerWidth)),u=H/100;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  const me=document.createElement('canvas');me.width=me.height=44;drawSlime(me.getContext('2d',{willReadFrequently:true}),look,'win');
  const d=layer('wipe',cv),mask=new Uint8Array(W*H),start=performance.now();
  const at=(x,y)=>x<0||x>=W||y<0||y>=H||mask[y*W+x];
  const blob=(cx,cy,r)=>{for(let y=Math.max(0,cy-r*1.5|0);y<Math.min(H,cy+r*1.5);y++)for(let x=Math.max(0,cx-r|0);x<Math.min(W,cx+r);x++)if((x-cx)**2/(r*r)+(y-cy)**2/(r*r*2.2)<1)mask[y*W+x]=1};
  const frame=()=>{
    const t=(performance.now()-start)/1000;if(t>POUR+HOLD+DRAIN||!d.isConnected)return d.remove();
    const down=t/POUR,out=(t-POUR-HOLD)/DRAIN;mask.fill(0);g.clearRect(0,0,W,H);
    for(let x=0;x<W;x++){ // every column runs at its own speed, which makes the drips
      const n=Math.sin(x*.16)*.62+Math.sin(x*.34+2)*.38;
      const foot=down>=1?H:ease(down*(1+n*.35))*H*1.25+n*14*u,head=out>0?ease(out*(1.3+n*.3)-.04)*H*1.3+n*9*u-9*u:0;
      for(let y=Math.max(0,head|0);y<Math.min(H,foot);y++)mask[y*W+x]=1;
    }
    for(let i=0;i<6;i++){const x=9+i*18+(i%3)*3,p=(t*1.5+i*.37)%1;if(down<1.6||(out>.05&&out<.9))blob(x,p*H*1.2,2+i%3)} // falling drops
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(!mask[y*W+x])continue;
      const body=patternAt(look[9],x,y,dark,light)||main;
      g.fillStyle=!(at(x-1,y)&&at(x+1,y)&&at(x,y-1)&&at(x,y+1))?'#24162e':!at(x-3,y-3)?light:!at(x+3,y+3)?dark:body;g.fillRect(x,y,1,1)}
    // your slime rides in the goo: it arrives once the screen is covered and slides out with it
    const size=Math.min(66,H),y=(H-size)/2+(out>0?ease(out*1.15)*H:0),pop=ease((t-POUR*.7)/.18);
    if(pop){const w=size*(1+.12*Math.sin(Math.min(1,pop)*3.14)),h=size*pop;g.imageSmoothingEnabled=false;g.drawImage(me,(W-w)/2,y+(size-h),w,h)}
    requestAnimationFrame(frame);
  };
  frame();
}
let last;
export function screen(name){if(last&&last!==name)wipe();last=name} // turns <-> results happen inside one view
let seenTurn,flown;
export function turn({id,first,wait,fresh,name,face}){
  if(seenTurn===id)return;seenTurn=id;
  if(first&&wait>0){ // 3, 2, 1: the host adds these seconds to the first turn's timer
    const n=text('b',''),d=layer('countdown',face,n),end=performance.now()+Math.min(wait,3000);
    const tick=()=>{const left=Math.ceil((end-performance.now())/1000);if(left<=0)return d.remove();n.textContent=left;setTimeout(tick,100)};tick();
  }else if(fresh&&!still()){const d=layer('turnIntro',face,text('b',name));setTimeout(()=>d.remove(),1300)}
}
export function points(id,gains){
  if(flown===id)return;flown=id;
  const from=document.querySelector('#game .truth'),to=document.querySelector('#game .scores summary');
  if(still()||!from||!to)return;
  const a=from.getBoundingClientRect(),b=to.getBoundingClientRect();
  gains.forEach(([name,n],i)=>setTimeout(()=>{
    const d=layer('flyer',text('b',`${name} +${n}`)),x=a.left+a.width/2,y=a.top+a.height/2,dx=b.left+b.width/2-x,dy=b.top+b.height/2-y;
    d.style.left=x+'px';d.style.top=y+'px';
    d.animate([{transform:'translate(-50%,-50%) scale(.6)',opacity:0},{transform:'translate(-50%,-90%) scale(1.15)',opacity:1,offset:.25},{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.7)`,opacity:.9}],{duration:850,easing:'cubic-bezier(.5,0,.3,1)'}).onfinish=()=>d.remove();
  },i*180));
}
