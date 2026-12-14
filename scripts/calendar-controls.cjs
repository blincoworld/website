if(!process.env.LB_TEST_KEY)throw Error('Set the synthetic local LB_TEST_KEY first');
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
 try{
 const p=await b.newPage({viewport:{width:375,height:850}});p.setDefaultTimeout(3500);
 await p.goto('http://localhost:8797/admin/consultations');
 await p.fill('#login input',process.env.LB_TEST_KEY);await p.click('#login button');
 const settings=p.locator('#calendar details');
 const open=async()=>settings.locator('summary').click();
 const save=async name=>{const refreshed=p.waitForResponse(async r=>r.url().endsWith('/calendar')&&r.request().postDataJSON().action==='view');await settings.getByText(name,{exact:true}).click();assert.equal((await refreshed).status(),200);await p.waitForSelector('text=Calendar updated.')};
 await open();await settings.getByLabel('Start',{exact:true}).fill('10:30');await save('Save working hours');
 await open();assert.equal(await settings.getByLabel('Start',{exact:true}).inputValue(),'10:30');
 await settings.getByLabel('Start',{exact:true}).fill('10:00');await save('Save working hours');
 await open();await save('Block period');await p.waitForSelector('text=Busy 09:00');
 await open();const unblock=await settings.locator('button').filter({hasText:/Unblock/}).first().textContent();await save(unblock);
 await open();await save('Block date');await open();await save(await settings.locator('button').filter({hasText:/Unblock/}).first().textContent());
 console.log('Hours, personal period, full-day block and removal passed');
 }finally{await b.close()}
})()
