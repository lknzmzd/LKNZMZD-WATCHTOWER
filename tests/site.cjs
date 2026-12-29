const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),site=path.join(root,'public');
const get=p=>fs.readFileSync(path.join(site,p),'utf8');
const readAsset=p=>path.join(site,p,p.endsWith('/')?'index.html':'');
const origin='https://watchtower.example';
const csp=get('_headers').split('Content-Security-Policy: ')[1].split('\n')[0];
const manifest=require('../extension/manifest.json');
const zip=path.join(site,'downloads/Watchtower-Chrome.zip');
assert.equal(require('../package.json').version,manifest.version,'Release versions must match');
assert.ok(get('guide/index.html').includes('Watchtower '+manifest.version));
assert.equal(JSON.parse(fs.readFileSync(path.join(root,'wrangler.jsonc'),'utf8')).assets.directory,'./public');
assert.equal(JSON.parse(get('version.json')).version,manifest.version);
const entries=execFileSync('unzip',['-Z1',zip],{encoding:'utf8'}).trim().split('\n');
const files=fs.readdirSync(path.join(root,'extension'),{recursive:true}).filter(p=>fs.statSync(path.join(root,'extension',p)).isFile());
assert.deepEqual(entries.sort(),files.sort());
for(const f of files)assert.deepEqual(execFileSync('unzip',['-p',zip,f]),fs.readFileSync(path.join(root,'extension',f)));
console.log('PASS every Chrome download file matches the release source');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined});
  try{
    const p=await browser.newPage({acceptDownloads:true});p.setDefaultTimeout(5000);
    const errors=[];
    p.on('pageerror',e=>errors.push(String(e)));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await p.context().route('**/*',route=>{
      const u=new URL(route.request().url());
      if(u.protocol==='file:')return route.continue();
      if(u.origin!==origin){errors.push(u.origin);return route.abort()}
      const file=readAsset(u.pathname);
      if(!fs.existsSync(file)){errors.push(file);return route.fulfill({status:404})}
      return route.fulfill({path:file,headers:{'Content-Security-Policy':csp,...(file.endsWith('.zip')?{'Content-Disposition':'attachment; filename=Watchtower-Chrome.zip'}:{})}});
    });
    for(const page of ['/','/guide/','/cloudflare/','/privacy/','/demo/','/404.html']){
      await p.goto(origin+page);
      await p.evaluate(()=>document.fonts.ready);
      for(const width of [320,390,768,960,1100,1440]){
        await p.setViewportSize({width,height:890});
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'layout overflow '+width+' '+page);
      }
      for(const href of await p.locator('a[href],link[href]').evaluateAll(nodes=>nodes.map(el=>el.href))){
        const url=new URL(href);
        if(url.origin===origin){
          assert.ok(fs.existsSync(readAsset(url.pathname)),'missing '+href);
          if(url.hash)assert.ok(get(url.pathname+'index.html').includes('id="'+url.hash.slice(1)+'"'),'missing anchor '+href);
        }else assert.ok(href.startsWith('https://'));
      }
      if(page==='/demo/')assert.equal(await p.locator('.row.item').count(),7);
    }
    await p.goto(origin);
    await p.locator('header [data-connect]').click();await p.locator('#link[open]').waitFor();await p.click('#dismiss');
    // Chromium hands off top-level downloads outside the simulated HTTPS route.
    // Run the real download against the same built page from the local filesystem.
    await p.goto(require('node:url').pathToFileURL(path.join(site,'index.html')).href);
    const [download]=await Promise.all([p.waitForEvent('download'),p.locator('.hero [download]').click()]);
    assert.deepEqual(fs.readFileSync(await download.path()),fs.readFileSync(zip));
    await p.click('#done');
    await p.goto(origin);
    for(let i=0;i<5;i++){
      await p.locator(`[data-example="${i}"]`).click();
      assert.equal(await p.locator(`[data-example="${i}"]`).getAttribute('aria-pressed'),'true');
      assert.notEqual(await p.textContent('#before'),await p.textContent('#after'));
    }
    console.log('PASS 6 routes, 6 widths, assets and links, example tabs, download, connection dialog');
    await p.evaluate(()=>{
      window.received=[];
      window.chrome={runtime:{sendMessage:async q=>{window.received.push(q.command);return {data:{ok:true}}}}};
    });
    // The test page CSP disallows inline JS. Evaluate the packaged isolated-world hook as a test fixture.
    await p.evaluate(fs.readFileSync(path.join(root,'extension/website.js'),'utf8'));
    await p.locator('html[data-watchtower-connected=yes]').waitFor();
    assert.ok(await p.locator('.connection').isVisible());
    for(const width of [320,375,768,965,1195,1440]){
      await p.setViewportSize({width,height:890});
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'connected header overflow '+width);
    }
    await p.evaluate(()=>document.querySelector('[data-watchtower="dashboard"]').click());
    assert.deepEqual(await p.evaluate(()=>window.received.filter(k=>k!=='probe')),[]);
    await p.keyboard.press('Escape');
    for(const action of ['dashboard','new','activity','settings'])await p.locator(`[data-watchtower="${action}"]`).first().click();
    assert.deepEqual(await p.evaluate(()=>window.received.filter(k=>k!=='probe')),['dashboard','new','activity','settings']);
    await p.evaluate(()=>{
      window.chrome.runtime.sendMessage=()=>new Promise(resolve=>window.finishOldProbe=resolve);
      window.dispatchEvent(new Event('focus'));
      window.chrome.runtime.sendMessage=async()=>({data:{ok:true}});
      window.dispatchEvent(new Event('focus'));
      window.finishOldProbe({error:'Expired'});
    });
    assert.ok(await p.locator('.connection').isVisible(),'a stale probe cannot disconnect a newer session');
    await p.evaluate(()=>{
      window.chrome.runtime.sendMessage=async()=>({error:'Revoked'});
      window.dispatchEvent(new Event('focus'));
    });
    await p.locator('header [data-connect]').waitFor();
    assert.ok(await p.locator('.connection').isHidden());
    await p.evaluate(()=>{
      window.chrome.runtime.sendMessage=async()=>({data:{ok:true}});
      window.dispatchEvent(new Event('pageshow'));
    });
    await p.locator('.connection').waitFor();
    await p.evaluate(()=>window.watchtowerWebsiteStop());
    assert.ok(await p.locator('header [data-connect]').isVisible());
    assert.deepEqual(errors,[]);
    console.log('PASS trusted button handling, synthetic click rejection, four shortcuts and disconnect with stub Chrome messaging');
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
