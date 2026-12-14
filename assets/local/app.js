import {mountCapacity} from "./capacity.js";
import {mountCalendar} from "./calendar.js";
const $=selector=>document.querySelector(selector);
const status=$('[role=status]');
function message(text){status.textContent=text;if(text) status.focus()}
let key='';
async function api(path,data){
  const headers={'Content-Type':'application/json'};
  if(key) headers.Authorization='Bearer '+key;
  const response=await fetch('/api/local/'+path,data?{method:'POST',body:JSON.stringify(data),headers}:{});
  if(!response.ok&&path==='capacity')throw Error((await response.json()).error||'Unable to update this month.');
  if(!response.ok) throw Error(response.status===401?'Check your administrator key.':response.status===409?'The appointment changed. Refresh the calendar.':response.status===422?
    'Please check your answers, including the phone number.':'Unable to process your request. Please try again.');
  return response.json();
}
function element(tag,text){const el=document.createElement(tag);el.textContent=text;return el}
const form=$('#application');
if(form){
  try{
    const contact=JSON.parse(sessionStorage.getItem("lb-contact"));
    sessionStorage.removeItem("lb-contact");
    if(contact?.expires>Date.now()){form.elements.name.value=contact.name;form.elements.email.value=contact.email}
  }catch{}
  const submit=$('button');
  try{
    const options=await api('options');
    for(const [id,label] of Object.entries(options.industries))form.elements.sector.add(new Option(label,id));
    for(const band of options.turnover) form.elements.turnover.add(new Option(band,band));
    function choice(name,value,text,type){
      const label=element('label','');
      const field=Object.assign(document.createElement('input'),{name,value,type,required:type==='radio'});
      label.append(field,text);
      $('#'+name).append(label);
    }
    options.priorities.forEach(value=>choice('priorities',value,value,'checkbox'));
    for(const [value,text] of Object.entries(options.investment)) choice('investment',value,text,'radio');
    message('');
    form.onsubmit=async event=>{
      event.preventDefault();
      const fields=new FormData(form);
      const priorities=fields.getAll('priorities');
      if(!priorities.length){message('Select at least one priority.');$('input[name=priorities]').focus();return}
      submit.disabled=true;
      try{
        const touch=Object.fromEntries(new URLSearchParams(location.search));
        touch.referrer=document.referrer;
        const result=await api('apply',{...Object.fromEntries(fields),timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,acknowledged:fields.has('acknowledged'),priorities,touch});
        if(result.token){location.assign('/consultation/book#'+result.token);return}
        form.hidden=true;
        message(result.qualification==='qualified'?'Thank you. Your application qualifies for a consultation.':
          'Thank you for sharing your plans. A consultation may be more useful when you’re ready to invest in improvements.');
      }catch(error){message(error.message);submit.disabled=false}
    };
    submit.disabled=false;
  }catch(error){message(error.message)}
}else{
  let offset=0,linkClient;
  const login=$('#login'), section=$('section'), records=$('#records');
  async function load(){
    try{
      const data=await api('records',{...Object.fromEntries(new FormData($('#search'))),offset});
      const names={...data.industries,unclassified:'Industry not provided'};
      if(!login.hidden){
        mountCalendar($('#calendar'),data=>api('calendar',data));
        linkClient=mountCapacity($('#capacity'),data=>api('capacity',data));
        const industry=$('#search').elements.sector;
        industry.length=1;
        for(const [id,name] of Object.entries(names))industry.add(new Option(name,id));
      }
      $('#segments').replaceChildren();
      for(const group of data.segments){
        $('#segments').append(element('h3',names[group.sector]),element('p',
          group.contacts+' contacts · '+group.applicants+' applicants · '+group.qualified+' qualified · '+group.clients+' clients'));
      }
      login.hidden=true;section.hidden=false;
      $('#summary').textContent=Object.entries(data.summary).map(([label,n])=>n+' '+label).join(' · ');
      records.replaceChildren();
      for(const row of data.records.slice(0,50)){
        const item=element('details','');
        item.append(element('summary',row.email+' · '+(row.client_at?'Client':row.waiting?'Qualified, awaiting booking':row.qualification||'Guide request')));
        item.append(element('p',names[row.sector]));
        if(row.requested_at)item.append(element('p',row.downloaded_at?'Guide served · '+new Date(row.downloaded_at).toLocaleDateString('en-GB'):'Guide requested'));
        for(const [title,value] of [['First visit',row.first_touch],['Latest visit',row.latest_touch]]){
          const touch=JSON.parse(value);
          if(Object.keys(touch).length)item.append(element('p',title+' · '+Object.entries(touch).map(([k,v])=>k+' '+v).join(' · ')));
        }
        const reserve=element('button','Link to implementation register');
        reserve.onclick=()=>linkClient({id:row.id,email:row.email,business:JSON.parse(row.answers||'{}').business});
        const client=element('button',row.client_at?'Remove client status':'Mark as client');
        client.onclick=async()=>{
          if(!confirm(client.textContent+' for '+row.email+'? This does not change implementation reservations.'))return;
          try{await api('client',{id:row.id,client:!row.client_at});await load()}catch(error){message(error.message)}
        };
        item.append(client,reserve);
        const list=element('dl','');
        for(const [label,value] of Object.entries(JSON.parse(row.answers||'{}')))
          list.append(element('dt',label),element('dd',String(value)));
        item.append(list);
        const history=JSON.parse(row.history||'[]');
        if(history.length)item.append(element('h3','Appointment history · London time'));
        for(const event of history){
          const when=new Date(event.slot).toLocaleString('en-GB',{timeZone:'Europe/London'});
          item.append(element('p',when+' · '+event.action+(event.outcome?' · '+event.outcome:'')));
        }
        const deliveries=JSON.parse(row.deliveries||'[]');
        if(deliveries.length)item.append(element('h3','Guide and MailerLite deliveries'));
        for(const job of deliveries){
          item.append(element('p',job.kind+' · '+job.state+(job.error?' · '+job.error:'')+(job.attempts>1?' · '+job.attempts+' attempts':'')));
          if(job.state!=='review')continue;
          for(const action of ['retry','dismiss']){
            const button=element('button',action==='retry'?'Retry '+job.kind:'Dismiss '+job.kind);
            button.onclick=async()=>{
              if(!confirm(action==='retry'?'Retry this delivery? Check first that the email did not already arrive.':'Dismiss this delivery without sending?'))return;
              try{await api('outbox',{id:job.id,action});await load()}catch(error){message(error.message)}
            };
            item.append(button);
          }
        }
        for(const note of JSON.parse(row.notes)) item.append(element('p',note));
        const note=element('textarea',''),save=element('button','Save note');
        note.setAttribute('aria-label','New prospect note');note.maxLength=3000;
        save.onclick=async()=>{
          if(!note.value.trim())return;
          save.disabled=true;
          try{await api('note',{id:row.id,note:note.value});note.before(element('p',note.value));note.value=''}
          catch(error){message(error.message)}finally{save.disabled=false}
        };
        item.append(note,save);records.append(item);
      }
      $('#previous').disabled=!offset;$('#next').disabled=data.records.length<=50;
      message(data.records.length?'':'No matching records.');
    }catch(error){message(error.message)}
  }
  login.onsubmit=e=>{e.preventDefault();key=$('#login input').value;login.reset();load()};
  $('#logout').onclick=()=>{key='';records.replaceChildren();location.reload()};
  $('#search').onsubmit=e=>{e.preventDefault();offset=0;load()};
  $('#previous').onclick=()=>{offset-=50;load()};
  $('#next').onclick=()=>{offset+=50;load()};
  window.addEventListener('pagehide',()=>{records.replaceChildren();$('#calendar').replaceChildren();$('#capacity').replaceChildren();$('#segments').replaceChildren();section.hidden=true;key='';login.hidden=false});
}
