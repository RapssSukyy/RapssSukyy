'use strict';
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PORTFOLIO_PLAYWRIGHT || 'playwright');

const root = path.resolve(__dirname, '../docs');
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.webp':'image/webp', '.woff2':'font/woff2', '.json':'application/json' };
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
  if (pathname === '/favicon.ico') { res.writeHead(204).end(); return; }
  if (!pathname.startsWith('/RapssSukyy/')) { res.writeHead(404).end(); return; }
  let file = path.resolve(root, '.' + pathname.slice('/RapssSukyy'.length));
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file,'index.html');
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end(); return; }
  res.setHeader('Content-Type',mime[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});

async function main() {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const base = 'http://127.0.0.1:' + server.address().port + '/RapssSukyy';
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    for (const [width,height] of [[1440,1000],[1920,1080],[1024,768],[768,1024],[390,844],[320,720]]) {
      const page = await browser.newPage({ viewport:{width,height}, deviceScaleFactor:1 });
      const errors=[];
      page.on('pageerror',error=>errors.push(String(error)));
      page.on('console',message=>{ if(message.type()==='error') errors.push(message.text()); });
      const overflow = async () => assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), 'Horizontal overflow at '+width+' on '+page.url());
      await page.goto(base + '/', {waitUntil:'networkidle'});
      await overflow();
      assert.equal(await page.locator('.project').count(),5);
      assert.equal(await page.locator('h1').count(),1);
      await page.locator('#activity-list li').first().waitFor();
      await page.waitForFunction(()=>document.querySelectorAll('#activity-list li').length===3);
      await page.locator('.screenshot-button').first().scrollIntoViewIfNeeded();
      await page.locator('.screenshot-button').last().scrollIntoViewIfNeeded();
      await page.waitForFunction(()=>[...document.querySelectorAll('main img')].every(img=>img.complete&&img.naturalWidth>0));
      assert.ok(await page.evaluate(async()=>{await document.fonts.ready;return document.fonts.check('700 16px Bricolage')&&document.fonts.check('600 16px Jakarta')}));
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      if (process.env.PORTFOLIO_PREVIEW_DIR && [1440,390].includes(width)) {
        fs.mkdirSync(process.env.PORTFOLIO_PREVIEW_DIR,{recursive:true});
        await page.screenshot({path:path.join(process.env.PORTFOLIO_PREVIEW_DIR,'portfolio-'+width+'.png'),fullPage:true,animations:'disabled'});
      }
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').getAttribute('class'),'skip');
      if(width<=680){await page.getByRole('button',{name:'Menu'}).click();assert.equal(await page.locator('.menu').getAttribute('aria-expanded'),'true');await page.keyboard.press('Escape');assert.equal(await page.locator('.menu').getAttribute('aria-expanded'),'false');}
      await page.locator('.screenshot-button').first().click();
      assert.equal(await page.locator('#image-dialog').evaluate(d=>d.open),true);
      await page.keyboard.press('Escape');
      assert.equal(await page.locator(':focus').getAttribute('data-image'),'desktop');
      assert.equal(await page.locator('#demo-frame').getAttribute('src'),null);
      await page.getByRole('link',{name:'Open calculator',exact:true}).click();
      assert.equal(await page.locator('#demo-dialog').evaluate(d=>d.open),true);
      const embed=page.frameLocator('#demo-frame');
      await embed.getByRole('button',{name:'Multiply'}).click();
      assert.equal(await embed.locator('#result').innerText(),'36');
      await page.locator('#demo-dialog button').click();
      await page.waitForFunction(()=>!document.querySelector('#demo-frame').hasAttribute('src'));
      assert.equal(await page.locator('#demo-frame').getAttribute('src'),null);
      await page.getByRole('link',{name:'Open date demo'}).click();
      await embed.getByRole('button',{name:'Calculate days'}).click();
      assert.equal(await embed.locator('#result').innerText(),'Pair 1: 5 days\nPair 2: 2 days');
      await page.locator('#demo-dialog button').click();
      await page.waitForFunction(()=>!document.querySelector('#demo-frame').hasAttribute('src'));
      await page.goto(base+'/demo/calculator.html');
      await overflow();
      await page.getByRole('button',{name:'Multiply'}).click();
      assert.equal(await page.locator('#result').innerText(),'36');
      await page.getByRole('button',{name:'Divide'}).click();
      assert.equal(await page.locator('#result').innerText(),'4');
      await page.locator('#number2').fill('0');
      await page.getByRole('button',{name:'Divide'}).click();
      assert.equal(await page.locator('#result').innerText(),'Cannot divide by zero.');
      await page.locator('#number1').fill('2.5');
      await page.locator('#number2').fill('4');
      await page.getByRole('button',{name:'Multiply'}).click();
      assert.equal(await page.locator('#result').innerText(),'10');
      await page.locator('#number1').fill('');
      assert.equal(await page.locator('#number1').evaluate(e=>e.checkValidity()),false);
      await page.getByRole('link',{name:'Try date difference'}).click();
      await overflow();
      await page.getByRole('button',{name:'Calculate days'}).click();
      assert.equal(await page.locator('#result').innerText(),'Pair 1: 5 days\nPair 2: 2 days');
      await page.locator('#date1').fill('2024-03-01');
      await page.locator('#date2').fill('2024-02-28');
      await page.locator('#date3').fill('2026-12-14');
      await page.locator('#date4').fill('2026-12-14');
      await page.getByRole('button',{name:'Calculate days'}).click();
      assert.equal(await page.locator('#result').innerText(),'Pair 1: 2 days\nPair 2: 0 days');
      await page.locator('#date1').fill('2026-12-13');
      await page.locator('#date2').fill('2026-12-14');
      await page.getByRole('button',{name:'Calculate days'}).click();
      assert.equal(await page.locator('#result').innerText(),'Pair 1: 1 day\nPair 2: 0 days');
      assert.deepEqual(errors,[]);
      console.log('PASS '+width+'×'+height+': navigation, image, keyboard focus, overflow, calculator, date differences, console');
      await page.close();
    }
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
}
main().catch(err=>{console.error(err);process.exitCode=1;});
