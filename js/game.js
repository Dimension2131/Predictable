import * as net from './net.js';
import Q from './questions.js';
import * as custom from './custom.js';
import {face,goo,lookOf,setLooks} from './slime.js';
import * as scene from './scene.js';
import {throne} from './scene.js';
export let auto=true;
export const setAuto=v=>{auto=v;drawn=''};
const $=id=>document.getElementById(id);
// Timers in seconds, chosen by the host in the lobby: [label, default, choices]. 0 skips the step.
export const TIMES={answer:['Time to answer',20,[15,20,30,45,60]],reveal:['Reveal and chat',12,[8,12,18,30]]};
const secs=k=>ctx().room.meta.settings?.time?.[k]??TIMES[k][1];
const ms=k=>secs(k)*1000;
let ctx,busy=false,key='',mine={},drawn='';
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const shuffle=a=>a.map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
const el=(tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e};
const btn=(text,fn,cls,off)=>{const b=el('button',text,cls);b.type='button';b.disabled=!!off;b.onclick=()=>Promise.resolve(fn()).catch(()=>toast('That didn’t save. Try again.'));return b};
import {toast} from './toast.js';
import * as fx from './fx.js';
let sure='';
const suspense=s=>s.phase==='reveal'&&net.now()<s.endsAt-ms('reveal')+Math.min(3000,ms('reveal')*.25);
const nameOf=n=>ctx().room.players[n]?n:n+' (left)';
const root=()=>'rooms/'+ctx().code;

// Questions seen in earlier games on this device are skipped until the pool runs out.
let seen=[];try{seen=JSON.parse(localStorage.getItem('p.seen'))||[]}catch{}
if(!Array.isArray(seen))seen=[];
function question(used){
  const {room}=ctx(),names=Object.keys(room.players),packs=room.meta.settings?.packs||{};
  const own=packs.custom?custom.usable(names.length):[];
  const pool=[...own,...Q.filter(q=>packs[q.pack]&&(q.pack!=='friends'||names.length>=4))];
  if(!pool.length)return;
  const unused=pool.filter(q=>!used.includes(q.id));
  let fresh=unused.filter(q=>!seen.includes(q.id));
  if(!fresh.length){seen=seen.filter(id=>!pool.some(q=>q.id===id));fresh=unused.length?unused:pool}
  const mineFirst=fresh.filter(q=>q.pack==='custom');
  const q=shuffle(mineFirst.length?mineFirst:fresh)[0];
  seen.push(q.id);try{localStorage.setItem('p.seen',JSON.stringify(seen.slice(-1000)))}catch{}
  return {qid:q.id,text:q.text,opts:q.opts.length&&q.pack!=='friends'?q.opts:shuffle(names).slice(0,4)};
}
// Host only: move to the next turn whose player is online, or to the results.
async function next(queue,i,used){
  const {room}=ctx(),s=room.state;
  queue=queue.map(t=>({...t}));
  if(i>0){ // late joiners go to the end of the current round, and join later rounds
    const rounds=Math.max(...queue.map(t=>t.r))+1,cur=queue[i-1].r;
    for(const n of Object.keys(room.players))if(!queue.some(t=>t.p===n))
      for(let r=cur;r<rounds;r++){const at=queue.map(t=>t.r).lastIndexOf(r);queue.splice(at+1,0,{p:n,r})}
  }
  while(i<queue.length&&!room.players[queue[i].p]?.online)i++;
  const q=i<queue.length&&question(used);
  if(!q)return net.set(root()+'/state',{...s,phase:'results',endsAt:0});
  await net.set(root()+'/state',{turnId:rid(),try:'0',phase:'answer',hot:queue[i].p,...q,i,queue,used:[...used,q.qid],endsAt:net.now()+ms('answer')+(i?0:3000)});
}
export const autoRounds=n=>n<=2?5:n<=6?2:1;
export async function start(){
  const {room}=ctx(),names=Object.entries(room.players).sort((a,b)=>a[1].joinedAt-b[1].joinedAt).map(x=>x[0]);
  const rounds=room.meta.settings?.rounds||autoRounds(names.length);
  const queue=Array.from({length:rounds},(_,r)=>names.map(p=>({p,r}))).flat();
  await net.update(root(),{scores:null,results:null});
  await next(queue,0,[]);
  await net.set(root()+'/meta/status','playing');
}
async function score(){
  const {room,code}=ctx(),s=room.state;
  const all=await net.get(`secrets/${code}/${s.turnId}/${s.try}`)||{};
  const pick=all[s.hot]?.c,up={};
  if(pick===undefined||!room.players[s.hot]?.online)up['results/'+s.turnId]={hot:s.hot,skipped:true};
  else{
    const guesses={};let right=0,wrong=0;
    const add=(n,pts,used)=>{const o=room.scores?.[n]||{};up['scores/'+n]={points:Math.max(0,(o.points||0)+pts),ddUsed:Number(o.ddUsed||0)+(used?1:0)}};
    for(const n of Object.keys(room.players)){
      if(n===s.hot)continue;
      const g=all[n];if(!g){guesses[n]={c:-1,pts:0};continue}
      const ok=g.c===pick,dd=g.dd&&Number(room.scores?.[n]?.ddUsed||0)<(room.meta.settings?.doubles??1),pts=dd?(ok?4:-2):(ok?2:0);
      ok?right++:wrong++;guesses[n]={c:g.c,pts};add(n,pts,dd);
    }
    const split=right>0&&wrong>0;if(split)add(s.hot,2);
    // Two players: a wrong guess earns the hot seat a point and an optional explanation.
    const duel=Object.keys(room.players).length===2&&wrong===1;if(duel)add(s.hot,1);
    up['results/'+s.turnId]={hot:s.hot,pick,guesses,split,duel,before:Object.fromEntries(Object.keys(room.players).map(n=>[n,room.scores?.[n]?.points||0]))};
  }
  await net.update(root(),up);
}
async function hostTick(){
  const {room,me}=ctx(),s=room.state;
  if(room.meta.host!==me||busy)return;
  busy=true;
  try{
    const res=room.results?.[s.turnId],late=net.now()>=s.endsAt;
    if(s.phase==='answer'){
      const locks=room.locks?.[s.turnId]?.[s.try]||{};
      const all=Object.entries(room.players).filter(([,p])=>p.online).every(([n])=>locks[n]);
      if(room.skip?.[s.turnId]&&s.try==='0')await net.set(root()+'/state',{...s,try:'1',...question(s.used),endsAt:net.now()+ms('answer')});
      else if(all||net.now()>=s.endsAt+1200)await net.set(root()+'/state',{...s,phase:'reveal',endsAt:net.now()+ms('reveal')});
    }else if(s.phase==='reveal'){
      if(!res)await score();
      else if(late)await next(s.queue,s.i+1,s.used);
    }
  }catch(e){console.error(e);toast('Game sync failed. Check the database rules.')}
  busy=false;
}
async function choose(c,dd,lock){
  scene.react(c,lock?'love':'spark');
  if(lock&&!document.body.classList.contains('calm'))navigator.vibrate?.(20);
  const {code,me}=ctx(),s=ctx().room.state,path=`${code}/${s.turnId}/${s.try}`;
  const before=mine;mine={c,dd,locked:lock};drawn='';render();
  try{
    if(lock)await net.update('',{[`secrets/${path}/${me}`]:{c,dd},[`rooms/${code}/locks/${s.turnId}/${s.try}/${me}`]:true});
    else await net.set(`secrets/${path}/${me}`,{c,dd});
  }catch(e){mine=before;drawn='';render();throw e}
}
const box=(cls,...kids)=>{const d=el('div','',cls);d.append(...kids.filter(Boolean));return d};
const player=(n,mood,note,size)=>box('player',face(n,mood,size),el('b',n),note&&el('small',note));
// Patch the live screen instead of rebuilding it, so motion, focus and the timer survive updates.
const kid=e=>e.tagName+(e.dataset.k||e.classList[0]||'');
function patch(old,kids){
  const pool=[...old.children];
  kids.forEach((n,at)=>{
    const i=pool.findIndex(o=>o&&kid(o)===kid(n));
    let use=n;if(i>=0){use=sync(pool[i],n);pool[i]=null}
    if(old.children[at]!==use)old.insertBefore(use,old.children[at]||null);
  });
  pool.forEach(o=>o?.remove());
}
function sync(o,n){
  if(o===n)return o;
  if(o.classList.contains('timer'))return o;
  for(const {name} of [...o.attributes])if(name!=='open'&&!n.hasAttribute(name))o.removeAttribute(name);
  for(const {name,value} of n.attributes)if(o.getAttribute(name)!==value)o.setAttribute(name,value);
  o.onclick=n.onclick;
  if(o.classList.contains('throne'))return o; // it redraws itself
  if(o.tagName==='CANVAS'){const c=o.getContext('2d');c.clearRect(0,0,44,44);c.drawImage(n,0,0)}
  else if(o.children.length||n.children.length)patch(o,[...n.children]);
  else if(o.textContent!==n.textContent)o.textContent=n.textContent;
  return o;
}
export function render(){
  const {room,me,code}=ctx(),s=room?.state;if(!s)return;
  const host=room.meta.host===me,hot=s.hot===me,k=s.turnId+s.try;
  if(k!==key){key=k;mine={};drawn='';scrollTo(0,0);
    net.get(`secrets/${code}/${s.turnId}/${s.try}/${me}`).then(v=>{if(v&&key===k&&mine.c===undefined){mine={...v,locked:!!ctx().room?.locks?.[s.turnId]?.[s.try]?.[me]};drawn='';render()}}).catch(()=>{});}
  const res=room.results?.[s.turnId];
  const sig=JSON.stringify([s,res,room.locks?.[s.turnId],room.scores,room.players,host,mine,sure,suspense(s)]);
  const hold=suspense(s);
  setLooks(room.players);
  document.body.dataset.view=s.phase;
  if(auto)scene.setScene(s.phase==='results'?0:Math.floor(3*s.i/s.queue.length));
  if(sig===drawn)return;drawn=sig;
  const star=me; // the scene always shows your own slime
  fx.screen(s.phase==='results'?'results':'turns');
  scene.setHero(lookOf(star),s.phase==='answer'||hold?'idle':res?.skipped?'lose':'win');
  const out=[],add=(...e)=>out.push(...e.filter(Boolean));
  const pts=n=>(hold&&res?.before?res.before[n]:room.scores?.[n]?.points)||0;
  const ranking=Object.keys(room.players).sort((a,b)=>pts(b)-pts(a));
  const place=n=>ranking.findIndex(m=>pts(m)===pts(n))+1;
  const locks=room.locks?.[s.turnId]?.[s.try]||{};
  const open=s.phase==='answer',locked=mine.locked||!!locks[me],limit=room.meta.settings?.doubles??1,left=limit-Number(room.scores?.[me]?.ddUsed||0),used=left<=0;
  if(s.phase==='results'){
    const top=ranking.filter(n=>place(n)===1);
    add(el('h2',top.length>1?`Tie: ${top.join(' and ')}`:`${top[0]} wins!`,'title'));
    const points=n=>pts(n)+(pts(n)===1?' point':' points');
    add(box('court',...top.slice(0,4).map(n=>{const seat=box('seat',throne(lookOf(n)),el('b',n),el('span',points(n)));seat.dataset.k=n;return seat})));
    const next=ranking.filter(n=>place(n)===2||place(n)===3).slice(0,4);
    if(next.length)add(box('runners',...next.map(n=>box('runner',player(n,'idle',points(n),48),el('span',String(place(n)),'rank')))));
    for(const n of ranking.filter(n=>!top.slice(0,4).includes(n)&&!next.includes(n)))add(box(lookOf(top[0])[6]===10&&place(n)>3?'line judged':'line',face(n,'idle',36),el('b',`${place(n)}. ${n}`),el('span',points(n))));
    celebrate(s.turnId);
    const all=Object.values(room.results||{});
    add(el('h2','Friendship map'));
    const read=(a,b)=>all.filter(r=>!r.skipped&&r.hot===b&&r.guesses?.[a]?.c===r.pick).length;
    const ring=ranking.slice(0,10),at=i=>{const a=i/ring.length*6.283-1.571;return[50+36*Math.cos(a),50+36*Math.sin(a)]},links=[];
    ring.forEach((a,i)=>ring.forEach((b,j)=>{if(j<=i)return;const n=read(a,b)+read(b,a);if(!n)return;
      const [x,y]=at(i),[u,v]=at(j),l=el('i','','link');l.style.cssText=`left:${x}%;top:${y}%;width:${Math.hypot(u-x,v-y)}%;height:${Math.min(3+n*3,15)}px;rotate:${Math.atan2(v-y,u-x)}rad`;links.push(l)}));
    add(box('fmap',...links,...ring.map((n,i)=>{const d=box('node',face(n,'idle',48),el('b',n));d.dataset.k=n;d.style.cssText=`left:${at(i)[0]}%;top:${at(i)[1]}%`;return d})));
    add(el('p','Thicker line: those two read each other better.','center'));
    for(const n of ranking){
      const best=Math.max(0,...ranking.filter(h=>h!==n).map(h=>read(n,h)));
      if(best)add(el('p',`${n} reads ${ranking.filter(h=>h!==n&&read(n,h)===best).join(' and ')} best (${best})`,'center'));
    }
    add(host?btn('Play again',()=>net.update(root()+'/meta',{status:'lobby'}),'primary'):el('p','Waiting for the host to play again.','center'));
  }else{
    const up=s.queue[s.i+1],reveal=!open&&res&&!res.skipped;
    add(box('hud',el('span',`Turn ${s.i+1} of ${s.queue.length}`),el('span',up?`Up next: ${up.p}`:'Last turn')));
    const clock=el('b','','clock');clock.id='clock';
    const timer=box('timer',box('fuse',el('i','')),clock);timer.dataset.k=k+s.phase;
    add(box('stage',el('p',hot?'Your turn: answer honestly':`Predict ${nameOf(s.hot)}’s answer`,'role')),
      box('question',el('h2',s.text),timer));
    if(!open&&!res){ // keep the cards on screen while counting, so reveal doesn't re-deal them
      const prev=$('game').querySelector('.cards');
      if(prev?.dataset.k===k){prev.querySelectorAll('.opt').forEach(o=>o.onclick=null);add(prev)}
      add(el('p','Counting…','center'))}
    else if(res?.skipped&&!open)add(el('p',`${s.hot} didn’t answer, so this turn is skipped.`,'center'));
    else{
      const cards=box('cards',...s.opts.map((o,i)=>{
        const c=btn('',()=>choose(i,!!mine.dd,false),'opt',!open||locked);
        c.append(el('span','ABCD'[i],'corner'),el('span',o,'label'));
        if(open){c.setAttribute('aria-pressed',mine.c===i);if(mine.c===i)c.append(box('judge',face(me,'win',38)),el('span',locked?'Locked':'Your pick',locked?'tag ic i-lock':'tag ic i-check'));
          c.classList.toggle('locked',mine.c===i&&!!locked);c.style.setProperty('--goo',goo(me))}
        if(reveal){
          if(res.pick===i&&!hold){c.classList.add('truth');c.append(box('judge',face(s.hot,'win',38)),el('span',`${s.hot}’s pick`,'tag ic i-check'))}
          const here=Object.entries(res.guesses||{}).filter(([,v])=>v.c===i);
          c.append(box('pickers',...here.map(([n,v])=>{const p=player(n,hold?'wait':i===res.pick?'win':'lose',hold?'':`${v.pts>0?'+':''}${v.pts}`,34);if(!hold)p.classList.add(i===res.pick?'hit':'miss');return p})));
        }
        return c;}));
      cards.dataset.k=k;add(cards); // same turn keeps the same cards, so they deal once
    }
    if(open){
      add(box('crowd',...Object.keys(room.players).map(n=>player(n,locks[n]?'locked':'wait',locks[n]?'Locked':'Thinking',44))));
      const extra=!hot?limit&&btn(used?'No double downs left':mine.dd?'Doubled: +4 or -2':`Double down (${left} left)`,()=>mine.c===undefined?toast('Pick a card first.'):choose(mine.c,!mine.dd,false),mine.dd?'doubled':'',locked||used)
        :s.try==='0'?btn(sure===k?'Tap again to skip':'Skip question',()=>{if(sure===k)return net.set(`${root()}/skip/${s.turnId}`,true);sure=k;render()},'',locked):null;
      add(box('actions',extra,btn(locked?'Locked in':'Lock in',()=>choose(mine.c,!!mine.dd,true),'primary',locked||mine.c===undefined)));
    }else if(reveal){
      const g=Object.entries(res.guesses||{}),none=g.filter(([,v])=>v.c<0).map(([n])=>n);
      add(el('p',hold?`And ${s.hot} picked…`:`${g.filter(([,v])=>v.c===res.pick).length} of ${g.length} predicted ${s.hot}${res.split?` · ${s.hot} +2`:res.duel?` · ${s.hot} +1`:''}`,'sum'),!hold&&none.length&&el('p','No guess: '+none.join(', '),'center'));
    }
  }
  const sc=$('game').querySelector('.scores');if(s.phase!=='results'){const d=el('details','','scores');d.open=sc?.open;d.append(el('summary','Scores'),box('board',...ranking.map(n=>box('line',face(n,'idle',32),el('b',n),el('span',String(pts(n)))))));out.splice(1,0,d)}
  patch($('game'),out);
  if(open){const wait=s.endsAt-ms('answer')-net.now();fx.turn({id:s.turnId,first:!s.i&&s.try==='0',wait,fresh:wait>-2000,name:hot?'Your turn':`${s.hot}’s turn`,face:face(s.hot,'idle',96)})}
  if(s.phase==='reveal'&&!hold&&res&&!res.skipped)fx.points(s.turnId,[...Object.entries(res.guesses||{}).map(([n,v])=>[n,v.pts]),[s.hot,(room.scores?.[s.hot]?.points||0)-(res.before?.[s.hot]||0)]].filter(g=>g[1]>0).slice(0,6));
  const news=open?`${hot?'Your turn':'Predict '+s.hot}. ${s.text}`:$('game').querySelector('.sum')?.textContent||'';
  if(news&&$('announce').textContent!==news){$('announce').textContent=news;if(!open)scene.react()}
}
// Confetti once per finished game. The library loads only when needed; the game works without it.
let cheered;
function celebrate(id){
  if(cheered===id||document.body.classList?.contains('calm')||localStorage.getItem('p.confetti'))return;cheered=id;
  import('https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/+esm').then(({default:boom})=>{
    const colors=['#ffd45c','#5fc28a','#e8668a','#6cb0f2','#a17fe0'];
    for(const [x,angle] of [[0,60],[1,120]])boom({particleCount:70,spread:65,angle,origin:{x,y:.75},colors,shapes:['square'],disableForReducedMotion:true});
  }).catch(()=>{});
}
export function init(get){
  ctx=get;
  document.addEventListener('pointerdown',e=>{const d=$('game').querySelector('.scores');if(d?.open&&!d.contains(e.target))d.open=false});
  document.addEventListener('keydown',e=>{ // desktop: A to D or 1 to 4 picks an answer
    if(/INPUT|TEXTAREA/.test(document.activeElement.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;
    if(!$('wardrobe').hidden)return;
    const i=Math.max('abcd'.indexOf(e.key.toLowerCase()),'1234'.indexOf(e.key));
    if(e.key.length===1&&i>=0&&!$('game').hidden)$('game').querySelectorAll('.opt:not([disabled])')[i]?.click();
  });
  setInterval(()=>{const {room}=ctx();if(!room?.state||room.meta.status!=='playing')return;
    const s=room.state,c=$('clock');
    if(c&&s.phase!=='results'){const t=Math.max(0,Math.ceil((s.endsAt-net.now())/1000));const low=t<=5&&s.phase==='answer';c.textContent=low?`${t} s Hurry!`:`${t} s`;c.parentNode.classList.toggle('low',low)}
    if(s.phase==='reveal')render();
    hostTick();
  },500);
  // The fuse follows the clock every frame; the number above still counts whole seconds.
  const burn=()=>{const s=ctx().room?.state,i=$('game').querySelector('.fuse i');
    if(s&&i)i.style.transform=`scaleX(${Math.max(0,Math.min(1,(s.endsAt-net.now())/ms(s.phase)))})`;
    requestAnimationFrame(burn)};
  burn();
}
