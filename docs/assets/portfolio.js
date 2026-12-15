
const menu=document.querySelector('.menu'),nav=document.querySelector('#navigation');
const setMenu=(open)=>{menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open);menu.textContent=open?'Close':'Menu'};
menu.addEventListener('click',()=>setMenu(menu.getAttribute('aria-expanded')!=='true'));nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){setMenu(false);menu.focus()}});
const links=[...nav.querySelectorAll('a')]; const updateActive=()=>{let active=null;for(const a of links){if(document.querySelector(a.hash).getBoundingClientRect().top<=innerHeight*.35)active=a} for(const a of links){if(a===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')}}; window.addEventListener('scroll',updateActive,{passive:true});window.addEventListener('resize',updateActive);updateActive();
const dialog=document.querySelector('#image-dialog'), modalImage=dialog.querySelector('img');let lastButton=null;
document.querySelectorAll('[data-image]').forEach(button=>button.addEventListener('click',()=>{lastButton=button;const img=button.querySelector('img');modalImage.src=img.src;modalImage.alt=img.alt;dialog.showModal();dialog.querySelector('button').focus()}));dialog.querySelector('button').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>lastButton?.focus());

const demoDialog=document.querySelector('#demo-dialog'), frame=document.querySelector('#demo-frame');
const demos={calculator:{url:'demo/calculator.html',title:'Calculator'},'date-difference':{url:'demo/date-difference.html',title:'Date difference'}};
let demoTrigger;
document.querySelectorAll('[data-demo]').forEach(link=>link.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!demoDialog.showModal)return;
  const demo=demos[link.dataset.demo]; if(!demo)return;
  e.preventDefault();demoTrigger=link;
  document.querySelector('#demo-title').textContent=demo.title;
  document.querySelector('#standalone-demo').href=demo.url;
  frame.title=demo.title+' interactive preview';frame.src=demo.url;
  demoDialog.showModal();demoDialog.querySelector('button').focus();
}));
demoDialog.querySelector('button').addEventListener('click',()=>demoDialog.close());
demoDialog.addEventListener('close',()=>{frame.removeAttribute('src');demoTrigger?.focus()});

const names=new Set(['mini-hadir-disini','ujian-java-script','belajar-laravel','ULTAH-ADEK','national-girlfriend-day','the-little-gift-of-september']);
function validSnapshot(data){
  return data&&typeof data.updated_at==='string'&&Number.isFinite(Date.parse(data.updated_at))&&Array.isArray(data.projects)&&data.projects.length===names.size&&new Set(data.projects.map(p=>p.name)).size===names.size&&data.projects.every(p=>names.has(p.name)&&typeof p.pushed_at==='string'&&Number.isFinite(Date.parse(p.pushed_at))&&p.html_url==='https://github.com/RapssSukyy/'+p.name);
}
async function getSnapshot(url){const response=await fetch(url,{signal:AbortSignal.timeout(6000),credentials:'omit'});if(!response.ok)throw Error('Activity unavailable');const data=await response.json();if(!validSnapshot(data))throw Error('Invalid snapshot');return data;}
function renderActivity(data){
  const list=document.querySelector('#activity-list');list.replaceChildren();
  const fmt=new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'UTC'});
  [...data.projects].sort((a,b)=>Date.parse(b.pushed_at)-Date.parse(a.pushed_at)).slice(0,3).forEach(p=>{
    const li=document.createElement('li'),a=document.createElement('a'),time=document.createElement('time');
    a.href=p.html_url;a.textContent=p.name;time.dateTime=p.pushed_at;time.textContent=fmt.format(new Date(p.pushed_at));li.append(a,time);list.append(li);
  });
  document.querySelector('#activity-status').textContent='Cached snapshot: '+fmt.format(new Date(data.updated_at))+' (UTC). Push dates, not contribution counts.';
}
(async()=>{
  try{
    let data=await getSnapshot('data/activity.json');
    renderActivity(data);
    if(location.hostname==='rapsssukyy.github.io'){
      try{const fresh=await getSnapshot('https://raw.githubusercontent.com/RapssSukyy/RapssSukyy/main/docs/data/activity.json');if(Date.parse(fresh.updated_at)>=Date.parse(data.updated_at))renderActivity(fresh);}
      catch{/* retain the validated local snapshot */}
    }
  }catch{document.querySelector('#activity-status').textContent='Cached activity unavailable. View GitHub for current activity.';}
})();
