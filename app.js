(()=>{
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const preview=$('#pics'), home=$('#home'), view=$('#view'), main=$('main');
const cards=all('#gallery .tile'), input=$('.find input'), tag=$('#tag'), group=$('#group');
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const query=new URLSearchParams(location.hash.slice(1));
const groups=new Map();
if(group)for(const o of group.options){
 if(!o.value)continue;
 const name=norm(o.text);
 groups.set(name,o.value);
 if(name.endsWith(' collection'))groups.set(name.slice(0,-11),o.value);
}
function filter(){
 const q=norm(input.value), collection=groups.get(q);
 let count=0;
 for(const a of cards){
  const membership=a.dataset.groups.split('|');
  a.hidden=!!((tag.value&&!a.dataset.tags.split('|').includes(tag.value))||
   (group.value&&!membership.includes(group.value))||
   (collection?!membership.includes(collection):!norm(a.searchText+' '+a.dataset.tags+' '+a.dataset.info).includes(q)));
  if(!a.hidden)count++;
 }
 $('#count').textContent=count;
 $('#empty').hidden=!!count;
 const active=group.value||collection;
 for(const a of all('#sets a'))a.hidden=!active||!a.getAttribute('href').endsWith('/'+active+(preview?'':'.html'));
}
if(cards.length){
 for(const a of cards)a.searchText=a.querySelector('strong').textContent+' '+a.querySelector('small').textContent;
 function save(){
  filter();
  if(!preview)history.replaceState({gallery:true,q:input.value,t:tag.value,c:group.value},'');
 }
 for(const el of [input,group,tag])el.addEventListener('input',save);
 $('#empty button').onclick=()=>{input.value=tag.value=group.value='';save();input.focus()};
 if(!preview){
  const restore=()=>{
   const state=history.state?.gallery?history.state:Object.fromEntries(query);
   if('q' in state){
    input.value=state.q;tag.value=state.t||'';group.value=state.c||'';
    filter();
    if(!history.state?.gallery&&query.has('y'))window.scrollTo(0,+query.get('y'));
   }else filter();
  };
  window.addEventListener('pageshow',restore);restore();
  if(location.hash==='#search')requestAnimationFrame(()=>input.focus());
 }
 filter();
}
function context(){
 if(preview)return '';
 if(!cards.length)return query.has('q')?location.hash:'';
 return '#'+new URLSearchParams({q:input.value,c:group.value,t:tag.value,y:Math.round(scrollY)});
}
if(!preview){
 for(const a of all('a[href]')){
  const href=a.getAttribute('href');
  if(!href.endsWith('.html'))continue;
  if(!cards.length)a.href=href+context();
  else for(const event of ['click','auxclick'])a.addEventListener(event,()=>{a.href=href+context()});
 }
}
$('.surprise').onclick=()=>{
 if(!cards.length){location.href=$('.back').href.split('#')[0]+'?surprise'+context();return}
 const choices=cards.filter(a=>!a.hidden&&a.href!==location.href);
 const pool=choices.length?choices:cards;
 const pick=pool[Math.floor(Math.random()*pool.length)].getAttribute('href');
 location.href=preview?pick:pick.split('#')[0]+context();
};
if(!preview&&location.search==='?surprise'&&cards.length){
 location.replace(cards[Math.floor(Math.random()*cards.length)].href+context());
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
   if(previous)previous.focus({preventScroll:true});window.scrollTo(0,scroll);
  }
 }
 history.scrollRestoration='manual';
 $('.skip').onclick=e=>{e.preventDefault();main.focus()};
 window.addEventListener('hashchange',route);route();
}else enableMotion();
document.documentElement.classList.add('ready');
})();
