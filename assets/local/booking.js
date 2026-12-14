import {download} from './invite.js';
const $=s=>document.querySelector(s);
const status=$('[role=status]'),current=$('#appointment'),choices=$('#choices');
let token=location.hash.slice(1);
try{
  if(token)sessionStorage.setItem('consultation-key',token);
  else token=sessionStorage.getItem('consultation-key');
  if(token===sessionStorage.getItem('consultation-key'))history.replaceState(null,'',location.pathname);
}catch{}
const zone=Intl.DateTimeFormat().resolvedOptions().timeZone;
const date=t=>new Date(t).toLocaleString('en-GB',{dateStyle:'full',timeStyle:'short',timeZone:zone});
function add(parent,tag,text,click){
  const el=document.createElement(tag);el.textContent=text;
  if(click)el.onclick=click;
  parent.append(el);return el;
}
async function request(action,fields={}){
  const response=await fetch('/api/local/booking',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,action,...fields})});
  if(!response.ok)throw Error(response.status===409?'Availability changed. Refresh to see current times.':
    [404,410].includes(response.status)?'This booking link is invalid or expired. Please use your private link or apply again.':
    'Unable to check your booking. Please try again shortly.');
  return response.json();
}
async function render(action='view',fields={}){
  document.querySelectorAll('button').forEach(b=>b.disabled=true);
  status.textContent='Checking your appointment…';
  try{
    if(action!=='view')await request(action,fields);
    const row=await request('view'),{start,revision}=row;
    const path=start?'/consultation/confirmed':'/consultation/book';
    history.replaceState(null,'',path+location.hash);
    current.replaceChildren();choices.replaceChildren();
    const past=start&&start<=Date.now();
    $('h1').textContent=past?'Your consultation':start?'Consultation confirmed':'Choose your time';
    status.textContent=(action==='cancel'?'Your appointment has been cancelled. ':'')+'Times shown in '+zone+'.';
    if(start){
      add(current,'h2',date(start));
      add(current,'p','Piers will call '+row.phone+' for a 30-minute conversation about your priorities, what you want to achieve and where to start.');
      if(past)return;
      add(current,'button','Download invitation (.ics)',()=>download(row));
      add(current,'p','Save this private link to manage your appointment.');
      const link=add(current,'a','Manage this consultation');link.href=location.origin+'/consultation/book#'+token;
      add(current,'p','If you change or cancel your appointment, update your calendar manually.');
      add(current,'button','Cancel appointment',()=>{if(confirm('Cancel this consultation?'))render('cancel',{revision})});
      add(current,'button','Reschedule',()=>{choices.hidden=false;choices.scrollIntoView()});
    }
    choices.hidden=!!start;
    add(choices,'h2',start?'Choose a new time':'30-minute telephone consultation');
    const available=row.slots.filter(slot=>slot.start!==start);
    if(!available.length)add(choices,'p','No other appointments are currently available. Please check back later.');
    for(const slot of available)add(choices,'button',date(slot.start),()=>{
      if(confirm((start?'Reschedule to ':'Book ')+date(slot.start)+'?'))render('book',{revision,start:slot.start});
    });
  }catch(e){
    status.textContent=e.message;
    current.replaceChildren();choices.replaceChildren();
    add(current,'button','Refresh',()=>render());
    const link=add(current,'a','Application');link.href='/consultation';
  }
  status.focus();
}
render();
