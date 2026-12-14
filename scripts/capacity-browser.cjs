// Use a fresh local D1 with the two synthetic applications from local-business.cjs.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
if(!process.env.LB_TEST_KEY)throw Error('Set a synthetic local LB_TEST_KEY');
(async()=>{
  const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  try{
    const base='http://localhost:8797';
    const page=await browser.newPage({viewport:{width:375,height:850}});
    page.setDefaultTimeout(4000);
    page.on('dialog',dialog=>dialog.accept());
    const publicPage=await browser.newPage();
    const unauth=await page.request.post(base+'/api/local/capacity',{headers:{Origin:base},data:{action:'view',month:'2026-12'}});
    assert.equal(unauth.status(),401);
    await page.goto(base+'/admin/consultations');
    await page.fill('#login input',process.env.LB_TEST_KEY);
    await page.click('#login button');
    await page.getByText('Industry report',{exact:true}).click();
    await page.locator('#segments').getByText('Cosmetic and private dental practices').waitFor();
    assert.match(await page.textContent('#summary'),/2 downloads/);
    await page.selectOption('#search [name=filter]','waiting');
    await page.selectOption('#search [name=sector]','dental');
    await page.click('#search button');
    await page.waitForFunction(()=>document.querySelectorAll('#records summary').length===1);
    assert.match(await page.textContent('#records summary'),/test1440/);
    const register=page.locator('#capacity');
    const click=async title=>{
      const refresh=page.waitForResponse(r=>r.url().endsWith('/capacity')&&r.request().postDataJSON().action==='view');
      await register.getByText(title,{exact:true}).click();assert.equal((await refresh).status(),200);
      await page.waitForFunction(()=>!document.querySelector('#capacity [role=status]').textContent.includes('Loading'));
    };
    const publicText=async()=>{
      const loaded=publicPage.waitForResponse(r=>r.url().endsWith('/availability'));
      await publicPage.goto(base+'/leaky-business/thank-you');
      await loaded;await publicPage.waitForLoadState('networkidle');
      return publicPage.textContent('[data-availability]');
    };
    await click('Save limits');
    assert.match(await publicText(),/maximum of five/);
    await page.click('#records summary');
    await page.getByText('Link to implementation register').click();
    await register.getByLabel('Unique client reference').fill('Test clinic');
    await register.getByLabel('Implementation allocation').selectOption('aesthetics');
    await click('Confirm reservation');
    await register.getByText('1 of 5 reserved',{exact:false}).waitFor();
    assert.match(await publicText(),/maximum of five/);
    await register.getByText('Reconciliation and public availability').click();
    await register.getByLabel('Reconciliation source or note').fill('Synthetic starts only');
    await click('Confirm reconciliation and show availability');
    assert.match(await publicText(),/4 implementation places remain/);
    await register.locator('summary').filter({hasText:'Test clinic'}).click();
    await register.getByLabel('Implementation deposit').selectOption('received');
    await register.getByLabel('Recorded amount').fill('200');
    await click('Save deposit record');
    await register.locator('summary').filter({hasText:'Test clinic'}).click();
    assert.equal(await register.getByLabel('Recorded amount').inputValue(),'200.00');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await click('Release reservation');
    assert.match(await publicText(),/5 implementation places remain/);
    await register.getByText('Reconciliation and public availability').click();
    await click('Hide availability');
    assert.match(await publicText(),/maximum of five/);
    console.log('Owner authentication, industry report/filter, linked reservation, verification, deposit, release and public fallback passed.');
  }finally{await browser.close()}
})();
