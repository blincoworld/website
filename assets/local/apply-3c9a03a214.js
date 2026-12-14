// Consultation application (/consultation). The same requests and fields as the original form logic in app.js,
// which the admin dashboard still uses; this file adds the branded outcome screens only.
const $=selector=>document.querySelector(selector);
const form=$('#application'),status=$('[role=status]'),submit=form.querySelector('button[type=submit]');
function message(text){status.textContent=text;if(text)status.focus()}
async function api(path,data){
  const response=await fetch('/api/local/'+path,data?{method:'POST',body:JSON.stringify(data),headers:{'Content-Type':'application/json'}}:{});
  if(!response.ok)throw Error(response.status===409?'Something changed while you were applying. Please refresh the page and try again.':response.status===422?
    'Please check your answers, including the phone number.':'We couldn\'t send your application just now. Please try again in a moment.');
  return response.json();
}
function element(tag,text,className){const el=document.createElement(tag);el.textContent=text;if(className)el.className=className;return el}
function outcome(title,paragraphs,link){
  const panel=element('section','','outcome');panel.setAttribute('aria-live','polite');
  const heading=element('h2',title);heading.tabIndex=-1;panel.append(heading);
  for(const text of paragraphs)panel.append(element('p',text));
  if(link){const a=element('a',link.text,'btn btn--ghost');a.href=link.href;if(link.download)a.setAttribute('download','');panel.append(a)}
  $('#apply').replaceChildren(panel);heading.focus();panel.scrollIntoView({block:'start'});
}
try{
  const contact=JSON.parse(sessionStorage.getItem('lb-contact'));
  sessionStorage.removeItem('lb-contact');
  if(contact?.expires>Date.now()){form.elements.name.value=contact.name;form.elements.email.value=contact.email}
}catch{}
try{
  const options=await api('options');
  for(const [id,label] of Object.entries(options.industries))form.elements.sector.add(new Option(label,id));
  for(const band of options.turnover)form.elements.turnover.add(new Option(band,band));
  function choice(name,value,text,type){
    const label=element('label','');
    const field=Object.assign(document.createElement('input'),{name,value,type,required:type==='radio'});
    label.append(field,text);
    $('#'+name+' .options').append(label);
  }
  options.priorities.forEach(value=>choice('priorities',value,value,'checkbox'));
  for(const [value,text] of Object.entries(options.investment))choice('investment',value,text,'radio');
  status.textContent='';
  form.onsubmit=async event=>{
    event.preventDefault();
    const fields=new FormData(form);
    const priorities=fields.getAll('priorities');
    if(!priorities.length){message('Please choose at least one thing you\'d like to improve.');$('input[name=priorities]').focus();return}
    submit.disabled=true;
    try{
      const touch=Object.fromEntries(new URLSearchParams(location.search));
      touch.referrer=document.referrer;
      const result=await api('apply',{...Object.fromEntries(fields),timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,acknowledged:fields.has('acknowledged'),priorities,touch});
      if(result.token){location.assign('/consultation/book#'+result.token);return}
      if(result.qualification==='qualified')outcome('Thank you. Your application qualifies for a consultation.',
        ['I\'ve received your answers and I\'m looking forward to learning more about your business.']);
      else outcome('Thank you for sharing your plans.',
        ['A consultation may be more useful when you\'re ready to invest in improvements.',
         'In the meantime, The Leaky Business guide is yours to keep. Start with the leak that feels most familiar.'],
        {text:'Download The Leaky Business',href:'/api/local/download',download:true});
    }catch(error){message(error.message);submit.disabled=false}
  };
  submit.disabled=false;
}catch(error){message(error.message)}
