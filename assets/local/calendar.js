import {download} from './invite.js';
const zone='Europe/London';
const london=t=>new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:zone}).format(t);
const time=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:zone});
const iso=d=>new Date(d).toISOString().slice(0,10);
const shift=(key,n)=>iso(Date.parse(key)+86400000*n);
const label=(key,options={weekday:'short',day:'numeric',month:'short'})=>new Date(key).toLocaleDateString('en-GB',{...options,timeZone:'UTC'});
export function range(key,mode){
  const d=new Date(key);
  if(mode==='month')return [key.slice(0,8)+'01',iso(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0))];
  if(mode==='week'){
    const start=shift(key,-((d.getUTCDay()+6)%7));return [start,shift(start,6)];
  }
  return [key,key];
}
function add(parent,tag,text='',click){
  const item=document.createElement(tag);item.textContent=text;
  if(click){item.type='button';item.onclick=click}
  parent.append(item);return item;
}
function field(parent,title,type,value){
  const input=add(add(parent,'label',title),'input');input.type=type;input.value=value;return input;
}
export function mountCalendar(root,api){
  let mode='week',focus=london(Date.now()),serial=0;
  root.replaceChildren();
  add(root,'h2','Appointment calendar');
  add(root,'p','London time · Aesthetics and general consultancy');
  const toolbar=add(root,'div');toolbar.className='toolbar';
  const title=add(root,'h3'),status=add(root,'p'),grid=add(root,'div'),detail=add(root,'div'),settings=add(root,'div');
  status.setAttribute('role','status');
  const date=field(toolbar,'Go to date','date',focus);
  date.onchange=()=>{if(date.value){focus=date.value;load()}};
  const tabs=['day','week','month'].map(view=>add(toolbar,'button',view[0].toUpperCase()+view.slice(1),()=>{mode=view;load()}));
  function move(n){
    const day=new Date(focus);
    focus=mode==='month'?iso(Date.UTC(day.getUTCFullYear(),day.getUTCMonth()+n,1)):shift(focus,n*(mode==='week'?7:1));
    load();
  }
  add(toolbar,'button','Previous',()=>move(-1));
  add(toolbar,'button','Today',()=>{focus=london(Date.now());load()});
  add(toolbar,'button','Next',()=>move(1));
  add(toolbar,'button','Refresh',()=>load());
  async function change(data){
    try{await api(data);await load();status.textContent='Calendar updated.'}
    catch(e){status.textContent=e.message;status.scrollIntoView()}
  }
  function show(row,slots){
    detail.replaceChildren();
    add(detail,'h3',row.first_name+' · '+row.clinic_name);
    add(detail,'p',label(london(row.slot))+' · '+time(row.slot)+'–'+time(row.end_at)+' · '+(row.outcome||'Booked'));
    add(detail,'p',row.email+' · '+row.phone+' · '+(row.timezone||zone));
    const list=add(detail,'dl');
    const answers=row.answers?JSON.parse(row.answers):{bookingSystem:row.booking_system,priority:row.priority};
    for(const [key,value] of Object.entries(answers)){add(list,'dt',key);add(list,'dd',String(value))}
    const identity={id:row.id,revision:row.appointment_revision};
    if(row.slot>Date.now()){
      add(detail,'button','Download invitation (.ics)',()=>download({...identity,start:row.slot,end:row.end_at}));
      const select=add(add(detail,'label','New appointment time'),'select');
      for(const slot of slots)select.add(new Option(label(slot.date)+' · '+time(slot.start),slot.start));
      add(detail,'button','Reschedule appointment',()=>{
        if(select.value&&confirm('Move this appointment to '+select.selectedOptions[0].text+'?'))change({...identity,action:'book',start:Number(select.value)});
      }).disabled=!slots.length;
      add(detail,'button','Cancel appointment',()=>{if(confirm('Cancel this appointment?'))change({...identity,action:'cancel'})});
    }else for(const action of ['completed','no-show'])add(detail,'button','Mark '+action,()=>change({...identity,action}));
    detail.scrollIntoView({block:'nearest'});
  }
  function controls({config,blocks,slots,busy}){
    const panel=add(settings,'details');add(panel,'summary','Working hours and availability blocks');
    add(panel,'p','Both funnels use these hours. Existing appointments remain booked. Visitors need 24 hours’ notice.');
    const days=add(panel,'div');days.className='toolbar';
    const boxes=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((name,i)=>{
      const box=field(days,name,'checkbox',i);box.checked=config.weekdays.includes(i);return box;
    });
    const start=field(panel,'Start','time',config.start),end=field(panel,'Finish','time',config.end);
    add(panel,'button','Save working hours',()=>change({action:'hours',weekdays:boxes.filter(b=>b.checked).map(b=>+b.value),start:start.value,end:end.value}));
    add(panel,'h3','Personal commitments and holidays');
    const from=field(panel,'First date','date',focus),begin=field(panel,'From','time','09:00');
    const until=field(panel,'Last date','date',focus),finish=field(panel,'Until','time','17:00');
    from.onchange=()=>{if(until.value<from.value)until.value=from.value};
    add(panel,'button','Block period',()=>change({action:'busy',date:from.value,start:begin.value,until:until.value,end:finish.value}));
    for(const b of busy)add(panel,'button','Unblock '+london(b.start_at)+' '+time(b.start_at)+' – '+london(b.end_at)+' '+time(b.end_at),
      ()=>change({action:'free',id:b.id}));
    const holiday=field(panel,'Block a whole day','date',focus);
    add(panel,'button','Block date',()=>change({action:'block',key:holiday.value}));
    const select=add(add(panel,'label','Block an available appointment'),'select');
    for(const slot of slots)select.add(new Option(label(slot.date)+' · '+time(slot.start),slot.start));
    add(panel,'button','Block time',()=>change({action:'block',key:select.value})).disabled=!slots.length;
    for(const key of blocks){
      const text=key.includes('-')?key:london(+key)+' '+time(+key);
      add(panel,'button','Unblock '+text,()=>change({action:'unblock',key}));
    }
  }
  async function load(){
    const n=++serial;
    const [from,to]=range(focus,mode);
    date.value=focus;tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.textContent.toLowerCase()===mode)));
    title.textContent=mode==='month'?label(from,{month:'long',year:'numeric'}):label(from)+(from===to?'':' – '+label(to))+' '+to.slice(0,4);
    status.textContent='Loading…';grid.replaceChildren();detail.replaceChildren();settings.replaceChildren();
    try{
      const data=await api({action:'view',from,to});
      if(n!==serial||!root.contains(grid))return;
      status.textContent='';
      grid.className='calendar '+mode;
      if(mode==='month')for(let i=0;i<(new Date(from).getUTCDay()+6)%7;i++)add(grid,'i');
      for(let key=from;key<=to;key=shift(key,1)){
        const cell=add(grid,'article');
        if(key===data.today)cell.className='today';
        add(cell,'button',label(key),()=>{focus=key;mode='day';load()});
        if(data.blocks.includes(key))add(cell,'small','Blocked');
        else if(!data.config.weekdays.includes(new Date(key).getUTCDay()))add(cell,'small','Closed');
        else if(mode!=='month')add(cell,'small',data.config.start+'–'+data.config.end);
        for(const b of data.busy)if(london(b.start_at)<=key&&london(b.end_at-1)>=key)
          add(cell,'small','Busy '+(key===london(b.start_at)?time(b.start_at):'00:00')+'–'+(key===london(b.end_at)?time(b.end_at):'24:00'));
        for(const block of data.blocks)if(!block.includes('-')&&london(+block)===key)add(cell,'small',time(+block)+' blocked');
        for(const row of data.appointments.filter(a=>london(a.slot)===key)){
          add(cell,'button',time(row.slot)+' · '+(row.answers?'Consultancy':'Aesthetics')+' · '+row.first_name,()=>show(row,data.slots)).className='event';
        }
        if(mode==='day')for(const slot of data.slots.filter(s=>s.date===key))
          add(cell,'button','Block '+time(slot.start),()=>change({action:'block',key:String(slot.start)}));
      }
      controls(data);
    }catch(e){status.textContent=e.message}
  }
  load();
}
