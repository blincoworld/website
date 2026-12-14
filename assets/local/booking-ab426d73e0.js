import {download} from './invite.js';
const $=s=>document.querySelector(s);
const status=$('[role=status]'),current=$('#appointment'),choices=$('#choices');
const view={eyebrow:$('#eyebrow'),title:$('h1'),intro:$('#intro'),summary:$('#summary'),prepare:$('#prepare'),signoff:$('#signoff')};
let token=location.hash.slice(1);
try{
  if(token)sessionStorage.setItem('consultation-key',token);
  else token=sessionStorage.getItem('consultation-key');
  if(token===sessionStorage.getItem('consultation-key'))history.replaceState(null,'',location.pathname);
}catch{}
const zone=Intl.DateTimeFormat().resolvedOptions().timeZone;
const fmt=(t,o)=>new Date(t).toLocaleString('en-GB',{timeZone:zone,...o});
const day=t=>fmt(t,{weekday:'long',day:'numeric',month:'long'});
const fullDay=t=>fmt(t,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const time=t=>fmt(t,{hour:'2-digit',minute:'2-digit'});
const zoneName=t=>{try{return new Intl.DateTimeFormat('en-GB',{timeZone:zone,timeZoneName:'long'}).formatToParts(new Date(t)).find(p=>p.type==='timeZoneName').value}catch{return zone}};
function add(parent,tag,text,attrs={}){
  const el=document.createElement(tag);if(text)el.textContent=text;
  for(const [k,v] of Object.entries(attrs))k==='onclick'?el.onclick=v:el.setAttribute(k,v);
  parent.append(el);return el;
}
function icon(parent,name){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('aria-hidden','true');
  const use=document.createElementNS('http://www.w3.org/2000/svg','use');use.setAttribute('href','#i-'+name);svg.append(use);parent.prepend(svg);return svg;
}
function fact(list,name,label,text){const row=add(list,'div');add(row,'dt',label);icon(add(row,'dd',text),name)}
async function request(action,fields={}){
  const response=await fetch('/api/local/booking',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,action,...fields})});
  if(!response.ok)throw Error(response.status===409?'That time has just been taken, or your appointment changed. Please choose from the times below.':
    [404,410].includes(response.status)?'This booking link is invalid or has expired. Please use the private link you were given, or apply again.':
    'We couldn\'t check your booking just now. Please try again in a moment.');
  return response.json();
}
function page({eyebrow,title,intro,confirmed}){
  view.eyebrow.textContent=eyebrow;view.title.textContent=title;
  view.intro.textContent=intro||'';view.intro.hidden=!intro;
  view.summary.hidden=!!confirmed;view.summary.parentElement.classList.toggle('booking-grid--solo',!!confirmed);view.prepare.hidden=view.signoff.hidden=confirmed!=='upcoming';
}
function scheduler(row,start,revision){
  choices.replaceChildren();
  add(choices,'h2',start?'Choose a new time':'Choose a time');
  const first=row.slots.find(slot=>slot.start!==start);
  add(choices,'p','Times are shown in '+zoneName(first?.start||Date.now())+'.',{class:'zone'});
  const available=row.slots.filter(slot=>slot.start!==start);
  if(!available.length){
    add(choices,'p',start?'No other appointments are available right now. Please check back later.':
      'There are no appointments available right now. Please check back later, or email piers@piersblinco.com.',{class:'empty'});
    return;
  }
  const days=new Map();
  for(const slot of available){const key=day(slot.start);if(!days.has(key))days.set(key,[]);days.get(key).push(slot)}
  let chosen=null;
  const bar=document.createElement('div');bar.className='confirm-bar';bar.hidden=true;
  const picked=add(bar,'p','');
  const confirm=add(bar,'button',start?'Confirm my new time':'Confirm my consultation',{class:'btn',type:'button'});
  confirm.onclick=()=>chosen&&render('book',{revision,start:chosen.start});
  for(const [label,slots] of days){
    const group=add(choices,'div','',{class:'day',role:'group','aria-label':label});
    add(group,'h3',label);
    const grid=add(group,'div','',{class:'slots'});
    for(const slot of slots){
      const b=add(grid,'button',time(slot.start),{class:'slot',type:'button','aria-pressed':'false','aria-label':label+', '+time(slot.start)});
      b.onclick=()=>{
        choices.querySelectorAll('.slot[aria-pressed=true]').forEach(x=>x.setAttribute('aria-pressed','false'));
        b.setAttribute('aria-pressed','true');chosen=slot;
        const note=document.createElement('span');note.textContent='30-minute telephone consultation';
        picked.replaceChildren(document.createTextNode(fullDay(slot.start)+' at '+time(slot.start)),note);
        bar.hidden=false;
      };
    }
  }
  choices.append(bar);
}
async function render(action='view',fields={}){
  document.querySelectorAll('main button').forEach(b=>b.disabled=true);
  status.textContent=action==='view'?'Checking your appointment…':'Updating your appointment…';
  try{
    if(action!=='view')await request(action,fields);
    const row=await request('view'),{start,revision}=row;
    history.replaceState(null,'',(start?'/consultation/confirmed':'/consultation/book')+location.hash);
    current.replaceChildren();choices.replaceChildren();
    const past=start&&start<=Date.now();
    status.textContent=action==='cancel'?'Your appointment has been cancelled.':'';
    if(start){
      page(past?{eyebrow:'Your business consultation',title:'Your consultation',confirmed:'past'}:
        {eyebrow:'Your consultation is confirmed',title:'You\'re booked. Let\'s make the most of our time together.',
         intro:'I\'m looking forward to learning more about your business and exploring where we could make the biggest difference.',confirmed:'upcoming'});
      current.hidden=false;
      add(current,'p',fullDay(start),{class:'when'});
      add(current,'p',time(start)+' · '+zoneName(start),{class:'time'});
      const facts=add(current,'dl','',{class:'facts'});
      fact(facts,'clock','Duration','30 minutes.');
      fact(facts,'phone','Format','A telephone call. I\'ll call you on '+row.phone+'.');
      if(past)return;
      const actions=add(current,'div','',{class:'actions'});
      const cal=add(actions,'button','Add to my calendar',{class:'btn',type:'button'});icon(cal,'calendar');
      cal.onclick=()=>download(row);
      const manage=add(current,'div','',{class:'manage'});
      add(manage,'h3','Need to change something?');
      add(manage,'p','Save this private link to manage your appointment. If you reschedule or cancel, please update your calendar too.');
      const links=add(manage,'div','',{class:'row'});
      add(links,'a','Manage this consultation',{href:location.origin+'/consultation/book#'+token});
      add(links,'button','Reschedule',{class:'btn btn--ghost',type:'button',onclick:()=>{scheduler(row,start,revision);choices.hidden=false;choices.scrollIntoView({block:'start'})}});
      add(links,'button','Cancel appointment',{class:'btn btn--quiet',type:'button',onclick:()=>{if(confirm('Cancel this consultation?'))render('cancel',{revision})}});
      choices.hidden=true;
    }else{
      page({eyebrow:'Your business consultation',title:'Let\'s put a date in the diary.',
        intro:'Choose a time that works for you, and we\'ll spend 30 minutes exploring the opportunities inside your business.'});
      current.hidden=true;
      scheduler(row,null,revision);choices.hidden=false;
    }
  }catch(e){
    status.textContent=e.message;
    current.replaceChildren();choices.replaceChildren();choices.hidden=true;current.hidden=false;
    const actions=add(current,'div','',{class:'actions'});
    add(actions,'button','Try again',{class:'btn',type:'button',onclick:()=>render()});
    add(actions,'a','Back to the application',{class:'btn btn--ghost',href:'/consultation'});
  }
  if(action!=='view'||status.textContent)status.focus();
}
render();
