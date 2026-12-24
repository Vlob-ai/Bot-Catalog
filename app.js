(()=>{
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const preview=$('#pics'), home=$('#home'), view=$('#view'), main=$('main');
const cards=all('#gallery .tile'), input=$('.find input'), group=$('#group');
const grid=$('#gallery .grid');
if(cards.length){
 const collections=new Map([...group.options].slice(1).map(o=>[o.value,o.text]));
 const {docs,rank,normalize}=gallerySearch(cards,collections);
 const selected=new Set(), buttons=new Map(), chips=$('#chips'), more=$('#more');
 const names=[...new Set(docs.flatMap(d=>d.tags))].sort((a,b)=>a.localeCompare(b));
 const popular=['Female','Male','Fantasy','Romance','Sci-fi'];
 const close=document.createElement('h3');
 close.className='close';close.textContent='Close matches';
 let expanded=false,typing=false,debounce,lastQuery,ranked;
 function update(){
  const q=input.value;
  if(lastQuery!==q){ranked=rank(q);lastQuery=q}
  const counts=new Map(), available=new Set(), results=[], required=[...selected];
  for(const row of ranked){
   const {tags,groups}=row.doc;
   if(!required.every(t=>tags.includes(t)))continue;
   for(const k of groups)available.add(k);
   if(group.value&&!groups.includes(group.value))continue;
   results.push(row);
   for(const t of tags)counts.set(t,(counts.get(t)||0)+1);
  }
  for(const o of group.options)o.disabled=!!o.value&&!o.selected&&!available.has(o.value);
  for(const [tag,btn] of buttons){
   const count=counts.get(tag)||0,active=selected.has(tag);
   btn.hidden=!active&&(!count||(!expanded&&!popular.includes(tag)));
   if(btn.getAttribute('aria-pressed')!==String(active))btn.setAttribute('aria-pressed',String(active));
   if(btn.lastChild.textContent!==String(count))btn.lastChild.textContent=count;
  }
  more.hidden=!expanded&&![...counts.keys()].some(t=>!popular.includes(t)&&!selected.has(t));
  more.setAttribute('aria-expanded',String(expanded));
  more.textContent=expanded?'Fewer tags':'More tags';
  $('#reset').hidden=!q&&!selected.size&&!group.value;
  const partial=results.findIndex(row=>!row.full);
  const nodes=results.map(r=>r.doc.card);
  if(partial>=0)nodes.splice(partial,0,close);
  // Keep DOM order identical to visual order for keyboard and assistive technology.
  if(nodes.length!==grid.children.length||nodes.some((el,i)=>el!==grid.children[i]))grid.replaceChildren(...nodes);
  $('#count').textContent=results.length;
  $('#status').textContent=results.length?results.length+(results.length===1?' result':' results')+(partial<0?'':', '+(results.length-partial)+(results.length-partial===1?' close match':' close matches')):'No matches. Try another tag or clear filters.';
  $('#empty').hidden=!!results.length;
  const collection=[...collections].find(([,v])=>normalize(v).replace(/ collection$/,'')===normalize(q));
  const active=group.value||collection?.[0];
  for(const a of all('#sets a'))a.hidden=!active||!a.getAttribute('href').endsWith('/'+active+(preview?'':'.html'));
 }
 function save(edit=false){
  const url=new URL(location.href);
  url.search='';url.hash='';
  if(input.value)url.searchParams.set('q',input.value);
  for(const t of selected)url.searchParams.append('tag',t);
  if(group.value)url.searchParams.set('c',group.value);
  if(url.href!==location.href)history[edit&&typing?'replaceState':'pushState'](null,'',url);
  typing=edit;clearTimeout(debounce);
  if(edit)debounce=setTimeout(()=>typing=false,1000);
  update();
 }
 function restore(){
  const params=new URLSearchParams(location.search||location.hash.slice(1));
  typing=false;
  input.value=params.get('q')||'';
  group.value=collections.has(params.get('c'))?params.get('c'):'';
  selected.clear();
  for(const tag of [...params.getAll('tag'),...params.getAll('t')]){
   const known=names.find(n=>normalize(n)===normalize(tag));
   if(known)selected.add(known);
  }
  update();
 }
 for(const tag of new Set([...popular,...names])){
  if(!names.includes(tag))continue;
  const btn=document.createElement('button');
  if(popular.includes(tag))btn.className='popular';
  btn.append(tag,' ',document.createElement('span'));
  btn.onclick=()=>{
   if(selected.has(tag))selected.delete(tag);
   else{selected.add(tag);expanded=false}
   save();
   if(btn.hidden)(more.hidden?input:more).focus();
   else btn.scrollIntoView({block:'nearest'});
  };
  chips.append(btn);buttons.set(tag,btn);
 }
 more.onclick=()=>{
  expanded=!expanded;update();
  if(!expanded)more.scrollIntoView({block:'nearest'});
  if(expanded)chips.querySelector('button:not([hidden])[aria-pressed="false"]:not(.popular)')?.focus({preventScroll:true});
 };
 input.oninput=()=>save(true);
 input.onblur=()=>typing=false;
 group.onchange=()=>save();
 $('#reset').onclick=()=>{
  selected.clear();input.value=group.value='';expanded=false;save();input.focus();
 };
 window.addEventListener('popstate',restore);
 window.addEventListener('pageshow',e=>{if(e.persisted)restore()});
 restore();
 if(location.hash==='#search')requestAnimationFrame(()=>input.focus());
 if(preview)document.addEventListener('click',e=>{
  const link=e.target.closest('.profile-tags a');
  if(!link||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  history.pushState(null,'',link.href);
  restore();window.dispatchEvent(new Event('hashchange'));
  input.focus();$('#gallery').scrollIntoView();
 });
}
// Leave profile URLs unchanged. Remember the gallery for its return links in this tab.
if(!preview){
 try{
  if(cards.length){
   const remember=e=>{
    const a=e.target.closest('a[href]');
    if(a&&a.matches('.tile,.feature,#sets a'))sessionStorage.setItem('gallery:'+a.href,location.href);
   };
   document.addEventListener('click',remember);
   document.addEventListener('auxclick',remember);
  }else{
   const back=$('.back'),saved=sessionStorage.getItem('gallery:'+location.href);
   if(saved&&new URL(saved).pathname.replace(/index\.html$/,'')===new URL(back.href).pathname.replace(/index\.html$/,'')&&new URL(saved).origin===location.origin){
    back.href=$('.brand').href=saved;
   }
  }
 }catch{}
}
$('.surprise').onclick=()=>{
 if(!cards.length){location.href=$('.back').href.split(/[?#]/)[0]+'?surprise';return}
 const choices=all('#gallery .tile').filter(a=>a.href!==location.href);
 const pool=choices.length?choices:cards;
 pool[Math.floor(Math.random()*pool.length)].click();
};
if(!preview&&location.search==='?surprise'&&cards.length){
 location.replace(cards[Math.floor(Math.random()*cards.length)].href);
}

const [pics,motion]=preview?JSON.parse(preview.textContent):[{},{}];
function enableMotion(){
 for(const btn of all('[data-motion]')){
  const pic=btn.previousElementSibling,still=pic.src;
  btn.onclick=()=>{
   const play=pic.src===still;
   pic.src=play?(preview?motion[btn.dataset.motion]:btn.dataset.motion):still;
   btn.textContent=play?'Stop animation':'Play animation';
  };
 }
}
if(preview){
 function hydrate(parent){
  for(const img of parent.querySelectorAll('[data-pic]'))img.src=pics[img.dataset.pic];
 }
 hydrate(home);
 let scroll=0,previous;
 function route(){
  currentHash=location.hash;
  const id=location.hash.slice(1),tpl=document.getElementById(id);
  if(id==='main')return;
  for(const dialog of all('dialog[open]'))dialog.close();
  const detail=tpl instanceof HTMLTemplateElement&&!!tpl.dataset.title;
  if(!home.hidden&&detail){scroll=window.scrollY;previous=document.activeElement}
  home.hidden=detail;view.hidden=!detail;$('.back').hidden=!detail;
  view.replaceChildren();
  document.title=(detail?tpl.dataset.title+' | ':'')+'Vid’s characters';
  document.body.style.cssText=detail?tpl.dataset.theme:'';
  if(detail){
   view.append(tpl.content.cloneNode(true));hydrate(view);enableMotion();
   const request=$('[data-request]');
   if(request)request.onclick=()=>{
    $('#request form').reset();$('#bot').value=request.dataset.request;$('#request').showModal();
   };
   for(const link of all('[data-offsite]'))link.onclick=()=>$('#offline').showModal();
   main.focus({preventScroll:true});window.scrollTo(0,0);
  }else{
   if(location.hash==='#gallery')$('#gallery').scrollIntoView();
   else if(previous){previous.focus({preventScroll:true});window.scrollTo(0,scroll)}
  }
 }
 history.scrollRestoration='manual';
 $('.skip').onclick=e=>{e.preventDefault();main.focus()};
 // Back between a tag URL and a profile can also change the query string.
 window.addEventListener('popstate',()=>{
  if(home.hidden||location.hash.startsWith('#b/')||location.hash.startsWith('#c/'))route();
 });
 window.addEventListener('hashchange',()=>{
  if(location.hash!==currentHash||home.hidden&&location.hash==='#gallery')route();
 });
 let currentHash;
 route();
}else enableMotion();
document.documentElement.classList.add('ready');
})();
