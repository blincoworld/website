try{
  const response=await fetch('/api/local/availability',{cache:'no-store'});
  if(response.ok){
    const {message}=await response.json();
    if(message)document.querySelector('[data-availability]').textContent=message;
  }
}catch{/* Retain the evergreen copy. */}
