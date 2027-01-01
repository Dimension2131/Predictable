import * as net from './net.js';
import * as custom from './custom.js';
import {face,lookOf,setLooks,parse,LISTS,PARTS,itemIcon} from './slime.js';
import * as scene from './scene.js';
import * as chat from './chat.js';
import * as game from './game.js';
import {toast} from './toast.js';
import {wipe} from './fx.js';
const $=id=>document.getElementById(id);
const PACKS={films:'Films and series',sport:'Sport',games:'Games and Pokémon',what:'Hypotheticals',habits:'Habits',friends:'Friend group',duo:'Just us two',spicy:'Spicy (18+)',custom:'Your questions'};
const store={get:k=>{try{return localStorage.getItem('p.'+k)}catch{return null}},set:(k,v)=>{try{v?localStorage.setItem('p.'+k,v):localStorage.removeItem('p.'+k)}catch{}}};
let me=store.get('name'),code,room,stops=[],timers=[],wake,busy=false;

const SCENES=['Auto','Day','Dusk','Storm'];let pickScene=+store.get('scene')||0;
function applyScene(){$('mode').textContent='Scene: '+SCENES[pickScene];game.setAuto(!pickScene);scene.setScene(pickScene?pickScene-1:0);if(room)render()}
$('mode').onclick=()=>{pickScene=(pickScene+1)%4;store.set('scene',pickScene||null);applyScene()};
// Slime wardrobe: saved on the device, with the account, and on the seat so friends see it.
let look=parse(store.get('look')||'0,0,0,0,0');
function wear(){
  const v=look.join(',');store.set('look',v);scene.setHero(look);
  $('preview').replaceChildren(face('','idle',96,look));
  paint();
}
function saveLook(){
  const v=look.join(',');
  if(me)net.set(`me/${me}/look`,v).catch(()=>{});
  if(room&&me)net.set(`rooms/${code}/players/${me}/look`,v).catch(()=>toast('Could not share your slime.'));
}
// Tabs of picture tiles. Fire and tap patterns are named buttons, previewed on your slime.
const TABS={Body:[0,9,2,3],Gear:[1,8,4,7],Effects:[5,6]};let tab='Body';
function paint(){for(const b of $('picks').querySelectorAll('[data-part]')){
  const i=+b.dataset.part,v=+b.dataset.v;b.setAttribute('aria-pressed',look[i]===v);
  if(i!==5&&i!==6){const name=document.createElement('span');name.textContent=LISTS[i][v];
    b.replaceChildren(itemIcon(i,v,look)||Object.assign(document.createElement('i'),{textContent:'–'}),name)}}}
function openTab(name){
  tab=name;const bar=document.createElement('div');bar.className='tabs';
  for(const t in TABS){const b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-pressed',t===name);b.onclick=()=>openTab(t);bar.append(b)}
  const page=document.createElement('div');page.className='page';
  for(const i of TABS[name]){const h=document.createElement('p'),row=document.createElement('div');h.textContent=PARTS[i];row.className='tiles';
    LISTS[i].forEach((label,v)=>{const b=document.createElement('button');b.type='button';b.dataset.part=i;b.dataset.v=v;b.title=label;b.setAttribute('aria-label',label);
      if(i===5||i===6)b.textContent=label;
      b.onclick=()=>{look[i]=v;wear();scene.react(undefined,i===5||i===6?'aura':'spark')};row.append(b)});
    page.append(h,row)}
  $('picks').replaceChildren(bar,page);paint();
}
let opener;const wardrobe=o=>{$('wardrobe').hidden=!o;if(o){openTab(tab);wear();$('picks').querySelector('button').focus()}else{saveLook();opener?.focus()}};
document.querySelectorAll('.dress').forEach(b=>b.onclick=()=>{opener=b;wardrobe(true)});
$('done').onclick=()=>wardrobe(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('wardrobe').hidden)wardrobe(false)});
$('rand').onclick=()=>{look=LISTS.map(l=>Math.random()*l.length|0);wear();scene.react()};
let mode='join';
function setMode(m){mode=m;document.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));
  $('roomField').hidden=m!=='join';$('submit').textContent=m==='join'?'Join room':'Create room';fail('')}
document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>setMode(b.dataset.m));
function fail(t=''){
  const id=/^Username|name is taken/.test(t)?'user':/PIN|Wait 10/.test(t)?'pin':/room code|Room not found|Room is full|room has ended|that room/i.test(t)?'room':'';
  for(const f of ['user','pin','room']){$('e-'+f).textContent=f===id?t:'';$(f).setAttribute('aria-invalid',f===id)}
  const shown=id&&!$(id).closest('[hidden]');$('error').textContent=shown?'':t;if(shown)$(id).focus();
}
function show(view){if($(view).hidden){scrollTo(0,0);if($('loading').hidden)wipe()}for(const v of ['home','lobby','game'])$(v).hidden=v!==view;$('loading').hidden=$('fail').hidden=true;
  if(view!=='game')document.body.dataset.view=view;}
function remembered(){const on=!!me;$('who').hidden=!on;$('creds').hidden=on;$('whoName').textContent=me||''}

async function ensureSignedIn(){
  if(me&&await net.resume(me))return;
  if(me){me=null;store.set('name');remembered();throw Error('Please enter your name and PIN again.')}
  const display=$('user').value.trim(),name=display.toLowerCase(),pin=$('pin').value;
  if(!/^[a-z0-9_]{2,16}$/.test(name))throw Error('Username: 2 to 16 letters, numbers or _.');
  if(!/^\d{6}$/.test(pin))throw Error('PIN must be 6 digits.');
  await net.signIn(name,display,pin);
  me=name;store.set('name',name);$('pin').value='';remembered();
}

async function syncLook(){ // a saved slime follows the username, never the previous person on this device
  let v;try{v=(await net.get(`me/${me}`))?.look}catch{return} // can't read: change nothing
  const owner=store.get('lookOwner'),other=owner!==me;
  if(v&&(other||!store.get('look'))){look=parse(v);wear()}
  else{if(owner&&other){look=parse('');wear()}saveLook()}
  store.set('lookOwner',me);
}
async function cleanup(){
  const all=await net.get('roomIndex')||{};
  for(const [c,at] of Object.entries(all))if(at<net.now()-864e5-6e4){
    await net.set('rooms/'+c,null).catch(()=>{});
    await net.set('secrets/'+c,null).catch(()=>{});
    await net.set('roomIndex/'+c,null).catch(()=>{});
  }
}

async function create(){
  cleanup().catch(()=>{});
  const L='ABCDEFGHJKMNPQRSTUVWXYZ';
  for(let i=0;i<8;i++){
    const c=Array.from({length:4},()=>L[Math.random()*L.length|0]).join('');
    const ok=await net.claim(`rooms/${c}/meta`,{host:me,heartbeat:net.stamp(),createdAt:net.stamp(),status:'lobby',settings:{rounds:0,packs:{films:true,what:true,habits:true}}}).catch(()=>false);
    if(ok){await net.set('roomIndex/'+c,net.stamp()).catch(()=>{});return join(c)}
  }
  throw Error('Could not create a room. Try again.');
}

// Online players refresh the heartbeat (a new host takes over if needed), so 2 minutes of silence means everyone left.
async function liveRoom(c){
  const m=await net.get(`rooms/${c}/meta`);
  if(!m||net.now()-m.heartbeat<12e4)return m;
  // The rules only allow deleting a day-old room, in this order. Younger ones just stay closed.
  if(net.now()-m.createdAt>864e5+6e4)(async()=>{for(const p of ['rooms/','secrets/','roomIndex/'])await net.set(p+c,null)})().catch(()=>{});
  return null;
}

// Seconds left before a removed player may rejoin. The database rules enforce the same 20 s.
const blocked=async c=>{const at=await net.get(`rooms/${c}/banned/${me}`).catch(()=>null);return at?Math.max(0,Math.ceil((at+20e3-net.now())/1000)):0};
let closing=false;
async function gone(c){if(closing)return;home(await blocked(c)?'The host removed you from that room. You can rejoin in 20 seconds.':'That room has ended.')}
async function join(c){
  if(!await liveRoom(c))throw Error('That room has closed or doesn’t exist.');
  const wait=await blocked(c);
  if(wait)throw Error(`You were removed from that room. Try again in ${wait} s.`);
  const seats=await net.get(`rooms/${c}/seats`)||{};
  let seat=Object.keys(seats).find(k=>seats[k]===me);
  for(let i=0;seat===undefined&&i<15;i++)
    if(!seats[i]&&await net.claim(`rooms/${c}/seats/${i}`,me))seat=String(i);
  if(seat===undefined)throw Error('Room is full.');
  const path=`rooms/${c}/players/${me}`;
  const old=await net.get(path).catch(()=>null);
  await net.set(path,{seat:String(seat),joinedAt:old?.joinedAt||net.stamp(),online:true,look:look.join(',')});
  enter(c,!!old);
}

function enter(c,back){
  code=c;store.set('room',c);history.replaceState(null,'','?room='+c);
  let prev;
  stops=[net.presence(`rooms/${c}/players/${me}/online`),
    net.watch('rooms/'+c,v=>{
      if(!v?.meta||!v.players?.[me])return gone(c);
      room=v;const names=Object.keys(v.players);
      if(prev){names.filter(n=>!prev.names.includes(n)).forEach(n=>toast(n+' joined'));
        prev.names.filter(n=>!names.includes(n)).forEach(n=>toast(n+' left'));
        if(prev.host!==me&&v.meta.host===me)toast('You’re the host now.')}
      prev={names,host:v.meta.host};render();
    },()=>gone(c))];
  timers=[setInterval(beat,3000),setInterval(takeover,1000)];
  if(back)toast('Welcome back, '+me);
}

let listSig='',starting=false;const known=new Set();
const ordered=()=>Object.entries(room.players).sort((a,b)=>a[1].joinedAt-b[1].joinedAt);
// When this device was last in its room. A recent visit (reload, app switch) goes straight back in.
const REJOIN=10*60e3;
const touch=()=>{if(room)store.set('lastSeen',String(Date.now()))};
document.addEventListener('visibilitychange',touch);addEventListener('pagehide',touch);
function beat(){touch();if(room?.meta.host===me)net.set(`rooms/${code}/meta/heartbeat`,net.stamp()).catch(()=>{})}
function takeover(){
  if(!room||room.meta.host===me||busy)return;
  const rank=ordered().filter(([n,p])=>p.online&&n!==room.meta.host).findIndex(([n])=>n===me);
  const limit=(room.meta.status==='lobby'?60000:10000)+rank*3000;
  if(rank<0||net.now()-room.meta.heartbeat<limit)return;
  busy=true;net.update(`rooms/${code}/meta`,{host:me,heartbeat:net.stamp()}).catch(()=>{}).finally(()=>busy=false);
}

async function keepAwake(on){
  try{if(on&&!wake){wake=await navigator.wakeLock.request('screen');wake.onrelease=()=>wake=null}else if(!on&&wake)await wake.release()}catch{}
}

function render(){
  const {meta}=room,host=meta.host===me;
  keepAwake(host);setLooks(room.players);chat.render();
  if(meta.status!=='lobby')menu.close();
  if(meta.status==='playing'&&room.state){show('game');return game.render()}
  show('lobby');scene.setHero(look);
  const list=ordered(),set=meta.settings||{},packs=set.packs||{};
  $('code').textContent=code;$('count').textContent=`Players ${list.length}/15`;
  const sig=code+JSON.stringify(list.map(([n,p])=>[n,p.online,p.look,n===meta.host]));
  const rows=list.map(([n,p])=>{
    const li=document.createElement('li'),a=face(n,p.online?'idle':'locked',56);
    const t=document.createElement('span'),m=document.createElement('small');
    m.textContent=[n===me&&'You',n===meta.host&&'Host',!p.online&&'Offline'].filter(Boolean).join(', ');
    t.append(n,m);li.append(a,t);li.classList.toggle('off',!p.online);
    if(n!==me){const d=document.createElement('button');d.type='button';d.className='dots ic i-more';
      d.setAttribute('aria-label','Options for '+n);d.onclick=()=>openMenu(n);li.append(d)}
    if(!known.has(code+n)){known.add(code+n);li.classList.add('new')}return li});
  if(list.length<2){const li=document.createElement('li');li.className='empty';const b=document.createElement('button');b.type='button';b.textContent='+ Invite a friend';
    b.onclick=()=>copy(b,location.href,'Invite link copied');li.append(b);rows.push(li)}
  if(sig!==listSig){listSig=sig;$('players').replaceChildren(...rows)}
  if(menu.open&&!room.players[target])menu.close();else if(menu.open)fillMenu();
  $('hostNote').textContent=host?'You’re the host. Pick what to play.':'Only the host can change these.';
  $('rounds').disabled=!host;
  const n=list.filter(([,p])=>p.online).length;
  for(const b of document.querySelectorAll('[data-pack]')){b.setAttribute('aria-pressed',!!packs[b.dataset.pack]);
    b.disabled=!host||(b.dataset.pack==='friends'&&n<4&&!packs.friends)}
  if(document.activeElement!==$('rounds'))$('rounds').value=set.rounds||'';
  const r=set.rounds||game.autoRounds(list.length);
  $('turns').textContent=`${set.rounds?'':'Auto: '}${r} ${r===1?'round':'rounds'}, ${r*list.length} turns`;
  const usable=Object.keys(packs).filter(k=>k==='friends'?n>=4:k==='custom'?host&&custom.usable(n).length||!host:true).length;
  for(const b of document.querySelectorAll('[data-time]')){
    const k=b.dataset.time;b.setAttribute('aria-pressed',+b.dataset.v===(set.time?.[k]??game.TIMES[k][1]));b.disabled=!host;
  }
  for(const b of $('doubles').children){b.setAttribute('aria-pressed',+b.dataset.doubles===(set.doubles??1));b.disabled=!host}
  $('closeRoom').hidden=!host;
  $('mine').hidden=!host;
  $('why').textContent=n<2?'Need 1 more player to start.':!usable?'Pick at least one question pack.':host?'Ready when you are.':'Lobby is ready. Waiting for the host.';
  $('start').disabled=!(host&&n>=2&&usable);
}
// Options behind the ⋮ on a friend's card. Mute is for everyone, the rest for the host.
const menu=$('menu');let target,armed=false;
function openMenu(n){target=n;armed=false;fillMenu();menu.showModal()}
function fillMenu(){
  const host=room.meta.host===me,p=room.players[target];
  $('menuName').textContent=target;
  $('mHost').hidden=$('mKick').hidden=!host;$('mHost').disabled=!p.online;
  $('mKick').textContent=armed?'Tap again to remove':'Remove from room';
  $('mMute').textContent=chat.isMuted(target)?'Unmute in chat':'Mute in chat';
}
$('mHost').onclick=()=>{const n=target;menu.close();net.set(`rooms/${code}/meta/host`,n).then(()=>toast(n+' is the host now.'),()=>toast('Could not change the host.'))};
$('mMute').onclick=()=>{chat.toggleMute(target);menu.close()};
$('mKick').onclick=()=>{
  if(!armed){armed=true;return fillMenu()}
  const n=target,seat=room.players[n].seat;menu.close();
  net.update('rooms/'+code,{['banned/'+n]:net.stamp(),['players/'+n]:null,['seats/'+seat]:null}).catch(()=>toast('Could not remove. Publish the new database rules.'));
};
$('mClose').onclick=()=>menu.close();
game.init(()=>({room,code,me}));chat.init(()=>({room,code,me}));
$('start').onclick=()=>{
  if(starting)return;starting=true;$('start').setAttribute('aria-busy','true');
  game.start().catch(e=>{console.error(e);toast(/permission/i.test(e.message)?'Could not start. Check the database rules.':'Could not start. Reload and try again.')})
    .finally(()=>{starting=false;$('start').removeAttribute('aria-busy')});
};

function home(msg){
  stops.forEach(s=>s());timers.forEach(clearInterval);stops=[];timers=[];room=null;keepAwake(false);
  chat.render();store.set('room');history.replaceState(null,'',location.pathname);show('home');fail(msg);
}

// Deleting the room sends everyone home. The order matters to the database rules.
async function closeRoom(){
  const c=code;closing=true;
  try{await net.set('roomIndex/'+c,null);await net.set('rooms/'+c,null)}
  catch(e){console.error(e);closing=false;return toast('Could not close. Publish the new database rules.')}
  net.set('secrets/'+c,null).catch(()=>{});
  home('Room closed.');closing=false;
}
let sureClose;
const calmClose=()=>{clearTimeout(sureClose);sureClose=0;$('closeRoom').textContent='Close room'};
$('closeRoom').onclick=()=>{
  if(!sureClose){$('closeRoom').textContent='Tap again to close it for everyone';sureClose=setTimeout(calmClose,4000);return}
  calmClose();closeRoom();
};
for(const n of [0,1,2,3]){
  const b=document.createElement('button');b.type='button';b.dataset.doubles=n;b.textContent=n||'Off';
  b.onclick=()=>net.set(`rooms/${code}/meta/settings/doubles`,n).catch(()=>toast('Could not save. Try again.'));
  $('doubles').append(b);
}
async function leave(){
  const path=`rooms/${code}`,next=ordered().find(([n,p])=>n!==me&&p.online),seat=room.players[me].seat;
  if(room.meta.host===me&&next)await net.set(path+'/meta/host',next[0]);
  net.stopPresence(`${path}/players/${me}/online`);
  const c=code;home();
  await net.update('rooms/'+c,{['players/'+me]:null,['seats/'+seat]:null});
}

async function act(fn){
  fail();document.querySelectorAll('.go').forEach(b=>b.disabled=true);
  $('submit').setAttribute('aria-busy','true');
  try{await fn()}catch(e){fail(e.message||'Something went wrong. Try again.')}
  $('submit').removeAttribute('aria-busy');$('loading').hidden=true;document.querySelectorAll('.go').forEach(b=>b.disabled=false);
}
$('form').onsubmit=e=>{e.preventDefault();act(async()=>{
  const c=$('room').value.trim().toUpperCase();
  if(mode==='join'&&c.length!==4)throw Error('Enter the 4-letter room code.');
  await ensureSignedIn();await syncLook();await(mode==='join'?join(c):create())})};
const tools=document.querySelector('.tools');
document.addEventListener('pointerdown',e=>{if(!tools.contains(e.target))tools.open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&tools.open){tools.open=false;tools.querySelector('summary').focus()}});
$('switch').onclick=()=>{me=null;store.set('name');remembered();$('user').focus()};
$('leave').onclick=()=>leave().catch(()=>toast('Could not leave cleanly.'));
const copy=(b,t,m)=>navigator.clipboard.writeText(t).then(()=>{
  toast(m);b.dataset.label||=b.textContent;b.textContent='Copied';b.classList.add('ic','i-check');
  clearTimeout(b.timer);b.timer=setTimeout(()=>{b.textContent=b.dataset.label;b.classList.remove('ic','i-check')},1500);
},()=>toast('Copy failed: '+t));
$('copyCode').onclick=()=>copy($('copyCode'),code,'Code copied');
$('copyLink').onclick=()=>copy($('copyLink'),location.href,'Invite link copied');
for(const [k,label] of Object.entries(PACKS)){
  const b=document.createElement('button');b.type='button';b.dataset.pack=k;b.textContent=label+(k==='friends'?' (4+ players)':'');
  let asked;const rest=()=>{clearTimeout(asked);asked=0;b.textContent=label+(k==='friends'?' (4+ players)':'')};
  b.onclick=()=>{
    const on=b.getAttribute('aria-pressed')==='true';
    if(k==='spicy'&&!on&&!asked){b.textContent='Tap again if everyone is 18+';asked=setTimeout(rest,5000);return}
    rest();net.set(`rooms/${code}/meta/settings/packs/${k}`,on?null:true).catch(()=>toast('Could not save. Try again.'));
  };
  $('packs').append(b);
}
for(const [k,[label,,choices]] of Object.entries(game.TIMES)){
  const row=document.createElement('div'),title=document.createElement('p'),list=document.createElement('div');
  row.setAttribute('role','group');row.setAttribute('aria-label',label);title.textContent=label;list.className='chips';
  for(const v of choices){
    const b=document.createElement('button');b.type='button';b.dataset.time=k;b.dataset.v=v;b.textContent=v?v+' s':'Off';
    b.onclick=()=>net.set(`rooms/${code}/meta/settings/time/${k}`,v).catch(()=>toast('Could not save. Try again.'));
    list.append(b);
  }
  row.append(title,list);$('times').append(row);
}
const count=()=>{const n=custom.parse($('own').value).length;$('ownCount').textContent=n+(n===1?' question ready':' questions ready')};
$('own').value=custom.raw();$('keep').checked=custom.kept();count();$('own').oninput=count;
$('useOwn').onclick=()=>{
  custom.save($('own').value,$('keep').checked);count();
  const any=custom.parse().length>0;
  net.set(`rooms/${code}/meta/settings/packs/custom`,any||null).then(()=>toast(any?'Your questions are in the game.':'Your questions are cleared.'),()=>toast('Could not save. Try again.'));
  render();
};
$('rounds').onchange=e=>net.set(`rooms/${code}/meta/settings/rounds`,Math.min(30,Math.max(0,Math.floor(+e.target.value)||0))).catch(()=>toast('Could not save. Try again.'));

$('room').value=(new URLSearchParams(location.search).get('room')||'').toUpperCase().slice(0,4);
remembered();setMode('join');
const motion=off=>{scene.setPaused(off);document.body.classList.toggle('calm',off);$('motion').textContent=off?'Motion: off':'Motion: on';store.set('calm',off?'1':null)};
$('motion').onclick=()=>motion(!scene.paused);
const party=on=>{$('confetti').textContent=on?'Confetti: on':'Confetti: off';$('confetti').setAttribute('aria-pressed',!on?false:true);store.set('confetti',on?null:'off')};
$('confetti').onclick=()=>party(!!store.get('confetti'));party(!store.get('confetti'));
scene.start($('sky'));motion(!!store.get('calm'));wear();applyScene();
if(!net.configured){show('home');fail('Add your apiKey and appId to js/firebase-config.js.');document.querySelectorAll('.go').forEach(b=>b.disabled=true)}
else act(async()=>{
  try{await net.init()}catch(e){console.error(e);return window.loadFailed()}
  // Say so when the connection drops, instead of looking frozen. Silent until the first connect.
  let online=false;
  net.watch('.info/connected',v=>{online||=!!v;$('offline').hidden=!online||!!v},()=>{});
  const last=store.get('room'),asked=$('room').value;
  if(me&&!await net.resume(me)){me=null;store.set('name');remembered()}
  else if(last&&(!asked||asked===last)){
    const alive=await liveRoom(last).catch(()=>null);
    if(alive&&me&&Date.now()-store.get('lastSeen')<REJOIN){
      try{return await join(last)}catch(e){show('home');throw e}
    }
    $('room').value=alive?last:''; // been away a while: start on home and offer the old room
    if(alive)toast(`Room ${last} is still open. Tap Join room to go back.`);
    else{store.set('room');history.replaceState(null,'',location.pathname)}
  }
  show('home');
});
