// One toast timer for the whole app, so an older message can't cut a newer one short.
let timer;
export function toast(text){
  const el=document.getElementById('toast');
  el.textContent=text;
  clearTimeout(timer);
  timer=setTimeout(()=>el.textContent='',3500);
}