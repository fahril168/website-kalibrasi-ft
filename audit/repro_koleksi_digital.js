const { chromium } = require("playwright");

(async()=>{
 const browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 page.on('console',m=>console.log('CONSOLE',m.type(),m.text()));
 page.on('pageerror',e=>console.log('PAGEERROR',e.message));
 page.on('requestfailed',r=>console.log('FAILED',r.method(),r.url(),r.failure()?.errorText));
 page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.request().method(),r.url())});
 await page.goto('http://localhost:5173/login',{waitUntil:'networkidle'});
 await page.getByPlaceholder('E1E100001 atau nama@example.com').fill('mahasiswa@example.com');
 await page.locator('#password').fill('GantiSaya123!');
 await Promise.all([
  page.waitForResponse(r=>r.url().includes('/auth/login')),
  page.getByRole('button',{name:'Masuk ke Portal'}).click()
 ]);
 await page.waitForLoadState('networkidle');
 console.log('AFTER_LOGIN',page.url());
 const link=page.getByText('Koleksi Digital',{exact:true}).last();
 console.log('LINK_COUNT',await page.getByText('Koleksi Digital',{exact:true}).count());
 await link.click();
 await page.waitForTimeout(1500);
 console.log('AFTER_CLICK',page.url());
 console.log('BODY',(await page.locator('body').innerText()).slice(0,1000));
 await page.screenshot({path:'audit/repro_koleksi_digital.png',fullPage:true});
 await browser.close();
})();
