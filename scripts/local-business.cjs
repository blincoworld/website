assertTestKey();function assertTestKey(){if(!process.env.LB_TEST_KEY)throw Error('Set LB_TEST_KEY to the synthetic local admin key');}
const {chromium}=require('playwright-core'),assert=require('node:assert');
(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
try{
for(const width of [375,1440]){
 const p=await browser.newPage({viewport:{width,height:850}});p.setDefaultTimeout(5000);
 p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())});
 const base='http://localhost:8797';
 await p.goto(base+"/leaky-business");assert(await fitsGuide());async function fitsGuide(){return p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)}
 await p.fill("[name=firstName]","Example");await p.fill("[name=email]","test"+width+"@example.org");if(width===375)await p.check("[name=consent]");await p.click("button");await p.waitForURL("**/thank-you");
 const dl=p.waitForEvent("download");await p.click("a[download]");assert.equal(await (await dl).failure(),null);await p.click('a[href="/consultation"]');await p.waitForSelector("button:enabled");assert.equal(await p.inputValue("[name=email]"),"test"+width+"@example.org");
 await p.waitForSelector('button:enabled');
 const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
 assert(await fits());
 for(const [k,v] of Object.entries({name:'Example Test',email:'test'+width+'@example.org',phone:'020 7946 0123',business:'Demo',industry:'Windows',trading:'5 years',frustration:'Calls',ambition:'Grow',goal:'Bookings',start:'Soon'}))await p.fill('[name='+k+']',v);
 await p.selectOption('[name=sector]',width===375?'other':'dental');await p.selectOption('[name=turnover]',{index:1});
 for(const name of ['priorities','investment','acknowledged'])await p.locator('[name='+name+']').first().check();
 p.on('dialog',dialog=>dialog.accept());
 await p.click('button');await p.waitForURL('**/consultation/book');
 await p.locator('#choices .slot').first().click();await p.getByRole('button',{name:'Confirm my consultation'}).click();
 await p.waitForURL('**/consultation/confirmed');
 const invite=p.waitForEvent('download');await p.click('#appointment button');
 const ics=require('node:fs').readFileSync(await (await invite).path(),'utf8');
 assert(ics.includes('BEGIN:VEVENT')&&ics.includes('SEQUENCE:1')&&ics.includes('DTSTART:'));
 await p.getByText('Reschedule',{exact:true}).click();
 await p.locator('#choices .slot').first().click();await p.getByRole('button',{name:'Confirm my new time'}).click();
 await p.waitForSelector('#choices[hidden]',{state:'attached'});
 assert(await fits());console.log(width,'booking and invitation ok');
 await p.goto(base+'/admin/consultations');
 for(const pass of ['invalid',process.env.LB_TEST_KEY]){
 await p.fill('#login input',pass);await p.click('#login button');await p.waitForTimeout(250);
 assert.equal(await p.isVisible('section'),pass!=='invalid');}
 await p.waitForSelector('.calendar.week article');
 for(const mode of ['Month','Day','Week']){
   await p.getByRole('button',{name:mode,exact:true}).click();
   await p.waitForSelector('.calendar.'+mode.toLowerCase()+' article');assert(await fits());
 }
 if(!await p.locator('.event').count()){await p.locator('#calendar .toolbar').getByText('Next').click();await p.waitForSelector('.event')}
 await p.locator('.event').first().click();
 await p.waitForSelector('#calendar dd');
 await p.getByText('Cancel appointment',{exact:true}).click();
 await p.waitForSelector('text=Calendar updated.');
 await p.fill('#search input','test'+width);await p.click('#search button');await p.waitForTimeout(200);
 await p.locator('#records summary').first().click();await p.fill('textarea','Synthetic note');await p.click('text=Save note');await p.locator('#records p').first().waitFor();assert(await fits());console.log('admin ok');await p.close()
}
}finally{await browser.close()}
})()
