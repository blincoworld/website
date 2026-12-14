assertTestKey();function assertTestKey(){if(!process.env.LB_TEST_KEY)throw Error('Set LB_TEST_KEY to the synthetic local admin key');}
const {chromium}=require('playwright-core'),assert=require('node:assert');
(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
try{
for(const width of [375,1440]){
 const p=await browser.newPage({viewport:{width,height:850}});p.setDefaultTimeout(2500);
 p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())});
 const base='http://localhost:8797';
 await p.goto(base+"/leaky-business");assert(await fitsGuide());async function fitsGuide(){return p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)}
 await p.fill("[name=firstName]","Example");await p.fill("[name=email]","test"+width+"@example.org");if(width===375)await p.check("[name=consent]");await p.click("button");await p.waitForURL("**/thank-you");
 const dl=p.waitForEvent("download");await p.click("a[download]");assert.equal(await (await dl).failure(),null);await p.click('a[href="/consultation"]');await p.waitForSelector("button:enabled");assert.equal(await p.inputValue("[name=email]"),"test"+width+"@example.org");
 await p.waitForSelector('button:enabled');
 const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
 assert(await fits());
 for(const [k,v] of Object.entries({name:'Example Test',email:'test'+width+'@example.org',phone:'020 7946 0123',business:'Demo',industry:'Windows',trading:'5 years',frustration:'Calls',ambition:'Grow',goal:'Bookings',start:'Soon'}))await p.fill('[name='+k+']',v);
 await p.selectOption('select',{index:1});
 for(const name of ['priorities','investment','acknowledged'])await p.locator('[name='+name+']').first().check();
 await p.click('button');await p.waitForTimeout(300);console.log(width,await p.textContent('[role=status]'));
 await p.goto(base+'/admin/consultations');
 for(const pass of ['invalid',process.env.LB_TEST_KEY]){
 await p.fill('#login input',pass);await p.click('#login button');await p.waitForTimeout(250);
 assert.equal(await p.isVisible('section'),pass!=='invalid');}
 await p.fill('#search input','test'+width);await p.click('#search button');await p.waitForTimeout(200);
 await p.locator('summary').first().click();await p.fill('textarea','Synthetic note');await p.click('text=Save note');await p.waitForSelector('text=Synthetic note');assert(await fits());console.log('admin ok');await p.close()
}
}finally{await browser.close()}
})()
