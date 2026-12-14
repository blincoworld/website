const form=document.querySelector('#guide');
const button=form.querySelector('button');
form.onsubmit=async event=>{
  event.preventDefault();
  button.disabled=true;
  const {firstName,email,consent}=form.elements;
  const touch=Object.fromEntries(new URLSearchParams(location.search));
  touch.variant=form.dataset.variant||'leaky-business';
  touch.referrer=document.referrer;
  const data={firstName:firstName.value,email:email.value,consent:consent.checked,touch};
  try{
    const response=await fetch('/api/local/guide',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
    if(!response.ok||!(await response.json()).requested)throw Error();
    try{sessionStorage.setItem('lb-contact',JSON.stringify({name:data.firstName,email:data.email,expires:Date.now()+900000}))}catch{}
    location.assign('/leaky-business/thank-you');
  }catch{
    document.querySelector('[role=status]').textContent='Please check your details and try again.';
    button.disabled=false;
  }
};
button.disabled=false;
