const stamp=time=>new Date(time).toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z');
export function invitation({id,start,end,revision},now=Date.now()){
  if(!/^[a-f0-9-]{36}$/.test(id)||!Number.isSafeInteger(revision)||!Number.isFinite(start)||!(end>start))throw Error('Invalid appointment');
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Piers Blinco//Consultations//EN','CALSCALE:GREGORIAN',
    'BEGIN:VEVENT','UID:'+id+'@piersblinco.com','SEQUENCE:'+revision,'DTSTAMP:'+stamp(now),
    'DTSTART:'+stamp(start),'DTEND:'+stamp(end),'SUMMARY:Telephone consultation with Piers Blinco',
    'DESCRIPTION:Piers Blinco will call the number on the application.',
    'LOCATION:Telephone','STATUS:CONFIRMED','TRANSP:OPAQUE','END:VEVENT','END:VCALENDAR',''].join('\r\n');
}
export function download(row){
  const file=new Blob([invitation(row)],{type:'text/calendar;charset=utf-8'});
  const link=document.createElement('a');
  link.download='consultation.ics';link.href=URL.createObjectURL(file);link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
