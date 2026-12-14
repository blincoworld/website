function add(root,tag,text=''){
  const node=document.createElement(tag);node.textContent=text;root.append(node);return node;
}
function field(root,title,type,value=''){
  const node=add(add(root,'label',title),'input');node.type=type;node.value=value;return node;
}
function select(root,title,items){
  const control=add(add(root,'label',title),'select');
  for(const [key,name] of Object.entries(items))control.add(new Option(name,key));
  return control;
}
function button(root,name,run){
  const b=add(root,'button',name);b.type='button';b.onclick=run;return b;
}
const monthName=value=>new Date(value+'-01T12:00Z').toLocaleString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});
const categories={general:'General consultancy',aesthetics:'Aesthetics'};

export function mountCapacity(root,request){
  root.replaceChildren();
  add(root,'h2','Implementation capacity');
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format().slice(0,7);
  const month=field(root,'Implementation month','month',today);
  const notice=add(root,'p');notice.setAttribute('role','status');
  const body=add(root,'div');
  let selected=null,sequence=0;
  month.onchange=()=>load();
  button(root,'Refresh register',()=>load());
  async function load(){
    const current=month.value,version=++sequence;
    body.replaceChildren();notice.textContent='Loading register…';
    try{
      const {totals,register,next}=await request({action:'view',month:current});
      if(sequence!==version||!root.contains(body))return;
      const revision=totals?.revision??0;
      async function change(data){
        if(version!==sequence)return;
        const buttons=body.querySelectorAll('button');
        buttons.forEach(b=>b.disabled=true);
        try{
          await request({...data,month:current,revision});
          if(data.action==='reserve')selected=null;
          if(version===sequence)await load();
        }catch(error){
          notice.textContent=error.message;notice.scrollIntoView({block:'center'});
          buttons.forEach(b=>b.disabled=false);
        }
      }
      notice.textContent=totals?.verified_at?'Reconciled · '+totals.evidence:'Unverified month. Public counts are hidden.';
      add(body,'p',next?'Next verified start month from today · '+monthName(next):'Next available month unconfirmed.');
      if(totals){
        add(body,'h3',totals.reserved+' of '+totals.total_limit+' reserved · '+totals.remaining+' remaining');
        add(body,'p',totals.aesthetics+' aesthetics starts confirmed. Up to '+totals.clinic_remaining+' more fit within the shared limit.');
      }
      const limits=add(body,'details');limits.open=!totals;add(limits,'summary','Monthly limits');
      const total=field(limits,'All new clients (maximum 5)','number',totals?.total_limit??5);
      const clinics=field(limits,'Aesthetics within that total (maximum 2)','number',totals?.aesthetics_limit??2);
      total.min=clinics.min=0;total.max=5;clinics.max=2;
      button(limits,'Save limits',()=>change({action:'limits',total:total.valueAsNumber,clinics:clinics.valueAsNumber}));
      if(!totals){add(body,'p','Save limits to start the register for this month.');return}
      const reserve=add(body,'details');reserve.open=!!selected;add(reserve,'summary','Confirm an implementation start');
      if(selected){
        add(reserve,'p','Linked contact · '+selected.email);
        button(reserve,'Clear contact',()=>{selected=null;load()});
      }
      const ref=field(reserve,'Unique client reference','text',selected?.business||'');ref.maxLength=120;
      const category=select(reserve,'Implementation allocation',categories);
      button(reserve,'Confirm reservation',()=>change({action:'reserve',reference:ref.value,category:category.value,contactId:selected?.id}));
      add(body,'h3','Reservation register');
      if(!register.length)add(body,'p','No starts recorded.');
      for(const row of register){
        const card=add(body,'details');
        add(card,'summary',row.reference+' · '+categories[row.category]+' · '+(row.released_at?'Released':'Confirmed'));
        if(row.email)add(card,'p',row.email);
        add(card,'p','Confirmed '+new Date(row.confirmed_at).toLocaleDateString('en-GB',{timeZone:'Europe/London'}));
        const status=select(card,'Implementation deposit',{none:'None',received:'Received',credited:'Credited',refunded:'Refunded'});
        status.value=row.deposit_status;
        const amount=field(card,'Recorded amount (£)','number',(row.deposit_pence/100).toFixed(2));
        amount.step='0.01';amount.min='0';
        add(card,'small','Record only. No payment or refund will be issued.');
        button(card,'Save deposit record',()=>change({action:'deposit',id:row.id,status:status.value,pence:Math.round(amount.valueAsNumber*100)}));
        if(!row.released_at)button(card,'Release reservation',()=>{
          if(confirm('Release the implementation place for '+row.reference+'?'))change({action:'release',id:row.id});
        });
      }
      const verify=add(body,'details');add(verify,'summary','Reconciliation and public availability');
      add(verify,'p','Check existing clinic and general starts against your agreements. Include offline commitments. Consultation bookings and payments alone do not reserve a place.');
      if(totals.verified_at)button(verify,'Hide availability',()=>change({action:'withdraw'}));
      else{
        const evidence=field(verify,'Reconciliation source or note','text');evidence.maxLength=250;
        button(verify,'Confirm reconciliation and show availability',()=>{
          if(confirm('Have you checked every confirmed start for '+monthName(current)+'?'))change({action:'verify',evidence:evidence.value});
        });
      }
    }catch(error){if(version===sequence)notice.textContent=error.message}
  }
  load();
  return contact=>{selected=contact;load();root.scrollIntoView()};
}
