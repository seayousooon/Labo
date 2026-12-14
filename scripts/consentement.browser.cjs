// Tests navigateur réels ; la fixture vidéo est servie uniquement par ce serveur local.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(root, 'consentement.js'), 'utf8');
const fixtures = `<!doctype html><html lang="fr"><head><title>Fixture locale uniquement</title><link rel="stylesheet" href="/consentement.css"><script>window.LaboConsentUsages=[{id:'videos',label:'Vidéos YouTube',description:'Charger une vidéo externe.'},{id:'statistiques',label:'Statistiques',description:'Mesurer les visites.'}];</script><script defer src="/consentement.js"></script></head><body><h1>Test local</h1><a href="/cookies.html" data-consent-open>Paramétrer vos choix</a><iframe title="Vidéo de test" data-consent-usage="videos" data-consent-src="https://www.youtube-nocookie.com/embed/TESTLOCAL"></iframe></body></html>`;
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/fixture.html') { res.setHeader('Content-Type','text/html; charset=utf-8'); return res.end(fixtures); }
  let pathname = url.pathname === '/' ? '/index.html' : url.pathname;
  if (!path.extname(pathname) && fs.existsSync(path.join(root, pathname + '.html'))) pathname += '.html';
  const target = path.resolve(root, '.' + decodeURIComponent(pathname));
  if (!target.startsWith(root + path.sep)) {res.writeHead(403);return res.end();}
  try { res.setHeader('Content-Type', target.endsWith('.js') ? 'text/javascript' : target.endsWith('.css') ? 'text/css' : 'text/html; charset=utf-8');res.end(fs.readFileSync(target)); }
  catch {res.writeHead(404);res.end();}
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({headless:true});
  let assertions = 0;
  async function context(options) {
    const ctx = await browser.newContext(options);ctx.setDefaultTimeout(10000);
    await ctx.route('https://labo-contact-public.allonsalaplage.workers.dev/api/consentement', route => route.fulfill({status:201,headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/json',body:JSON.stringify({id:JSON.parse(route.request().postData()).id,date:new Date().toISOString()})}));
    // Les appels fonctionnels du catalogue sont hors de cet exercice et simulés.
    await ctx.route(/^https:\/\/labo-catalogue-public\./, route => route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/json',body:JSON.stringify({fiches:{},next:null})}));
    return ctx;
  }
  try {
    for (const pathname of ['/cookies.html', '/cookies']) {
      const c = await context(); const p = await c.newPage(); await p.goto(origin + pathname);
      assert.equal(await p.locator('.consent-panel').isVisible(), false, pathname);
      assert.equal(await p.evaluate(()=>localStorage.getItem('labo.consentement')), null);
      await p.getByRole('link',{name:'Ouvrir le panneau « Paramétrer vos choix »',exact:true}).click();
      assert.equal(await p.locator('.consent-panel').isVisible(), true);
      await p.getByRole('link',{name:'Lire la liste des cookies et services',exact:true}).click();
      assert.equal(await p.locator('.consent-panel').isVisible(), false);
      assert.equal(await p.evaluate(()=>localStorage.getItem('labo.consentement')), null);
      await p.getByRole('link',{name:'politique de données personnelles',exact:true}).click();
      assert.match(new URL(p.url()).pathname,/donnees-personnelles/);
      await c.close(); assertions++;
    }
    for (const hidden of [false, true]) {
      const c = await context(); const p = await c.newPage(); await p.goto(origin + '/index.html');
      await p.locator('.consent-panel').waitFor({state:'visible'});
      if (hidden) await p.addStyleTag({content:'.consent-panel{display:none!important}'});
      assert.equal(await p.evaluate(()=>localStorage.getItem('labo.consentement')),null);
      await p.locator('footer').getByRole('link',{name:'Contact',exact:true}).click();
      assert.match(new URL(p.url()).pathname,/contact/);
      await c.close(); assertions++;
    }
    const ctx = await context(); const page = await ctx.newPage();const calls=[];
    page.on('request',req=>calls.push(req.url()));
    await page.goto(origin+'/contact.html');
    await page.locator('.consent-panel').waitFor({state:'visible'});
    assert.equal(await page.evaluate(()=>localStorage.getItem('labo.consentement')), null);
    assert.equal(calls.some(url=>/google|youtube|challenges\.cloudflare/.test(url)),false); assert.equal(calls.some(url=>url.includes('/api/consentement')),false); assertions++;
    const styles = await page.locator('[data-consent-first] button').evaluateAll(nodes=>nodes.map(n=>{const s=getComputedStyle(n);return [s.backgroundColor,s.color,s.border,s.padding,s.fontWeight,n.getBoundingClientRect().height];}));
    assert.deepEqual(styles[0],styles[1]);assert.deepEqual(styles[1],styles[2]);assertions++;
    await page.getByRole('button',{name:'Tout refuser',exact:true}).click();
    const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('labo.consentement')));
    assert.equal(stored.version,'2026-12-14');assert.equal(Object.keys(stored.choices).length,0);assert.ok(Date.parse(stored.expires)>Date.parse(stored.date));
    await page.reload();assert.equal(await page.locator('.consent-panel').isVisible(),false);
    assert.equal(calls.some(url=>/google|youtube|challenges\.cloudflare/.test(url)),false);assertions++;
    await page.getByRole('link',{name:'Paramétrer vos choix',exact:true}).click();
    await page.getByRole('button',{name:'Personnaliser',exact:true}).click();assert.equal(await page.getByRole('switch').count(),0);
    await page.getByRole('button',{name:'Enregistrer mes choix'}).click();assertions++;
    let securityRequests=0;await ctx.route(/^https:\/\/labo-contact-public\.[^/]+\/contact$/,route=>route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/json',body:JSON.stringify({siteKey:'TEST',action:'soumission'})}));
    await ctx.route('https://challenges.cloudflare.com/**',route=>{securityRequests++;return route.fulfill({contentType:'text/javascript',body:'window.turnstile={render:()=>1};'});});
    await page.getByRole('button',{name:'Activer la vérification pour envoyer'}).click();await page.waitForFunction(()=>typeof window.turnstile?.render === "function").catch(async error=>{console.error('Contact :',await page.locator('#contact-status').textContent(),calls);throw error;});
    assert.equal(securityRequests,1);assertions++;
    await page.getByRole('link',{name:'Paramétrer vos choix',exact:true}).click();
    await page.keyboard.press('Escape');assert.equal(await page.locator('.consent-panel').isVisible(),false);assertions++;
    for (const kind of ['expired','version','invalid']) {
      await page.evaluate(kind=>{
        const v=JSON.parse(localStorage.getItem('labo.consentement'));
        if(kind==='expired'){v.date='2025-01-01T00:00:00.000Z';v.expires='2025-07-01T00:00:00.000Z';}
        if(kind==='version')v.version='ancienne';
        localStorage.setItem('labo.consentement',kind==='invalid'?'INVALID':JSON.stringify(v));
      },kind);
      await page.reload();await page.locator('.consent-panel').waitFor({state:'visible'});
      await page.keyboard.press('Escape');assertions++;
    }
    console.log("Contact : arrivée sans tiers, mémorisation, refus, Turnstile explicite, expiration/version OK.");
    await ctx.close();
    const proofCtx=await context();const pp=await proofCtx.newPage();const proofs=[];let fail=false;
    await proofCtx.route('https://labo-contact-public.allonsalaplage.workers.dev/api/consentement',route=>{
      const value=JSON.parse(route.request().postData());proofs.push(value);
      return route.fulfill({status:fail?503:201,headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/json',body:JSON.stringify({id:value.id})});
    });
    await pp.goto(origin+'/index.html');assert.equal(proofs.length,0);
    await Promise.all([pp.waitForResponse(r=>r.url().endsWith('/api/consentement')),pp.getByRole('button',{name:'Tout refuser',exact:true}).click()]);
    await pp.waitForFunction(()=>document.querySelector('.consent-notice').textContent.includes('Preuve serveur'));
    assert.deepEqual(Object.keys(proofs[0]).sort(),['choix','id','version']);assert.equal(proofs[0].version,'2026-12-14');
    for(const choice of ['Personnaliser','Tout accepter']) {
      await pp.locator('footer').getByRole('link',{name:'Paramétrer vos choix',exact:true}).click();await pp.getByRole('button',{name:choice,exact:true}).click();
      if(choice==='Personnaliser')await pp.getByRole('button',{name:'Enregistrer mes choix'}).click();
      await pp.waitForTimeout(100);
    }
    assert.equal(proofs.length,3);assert.equal(new Set(proofs.map(p=>p.id)).size,3);
    fail=true;await pp.locator('footer').getByRole('link',{name:'Paramétrer vos choix',exact:true}).click();await pp.getByRole('button',{name:'Tout refuser',exact:true}).click();
    await pp.getByRole('button',{name:'Réessayer l’envoi des preuves'}).waitFor({state:'visible'});
    assert.equal(await pp.locator('.consent-panel').isVisible(),false);fail=false;
    await pp.getByRole('button',{name:'Réessayer l’envoi des preuves'}).click();await pp.getByRole('button',{name:'Réessayer l’envoi des preuves'}).waitFor({state:'hidden'});
    assert.equal(proofs.at(-1).id,proofs.at(-2).id);await proofCtx.close();assertions++;
    const fixtureCtx=await context();const fixture=await fixtureCtx.newPage();let videoRequests=0;
    await fixtureCtx.route('https://www.youtube-nocookie.com/**',route=>{videoRequests++;return route.fulfill({contentType:'text/html',body:'<p>Vidéo simulée pour le test</p>'});});
    await fixture.goto(origin+'/fixture.html');assert.equal(videoRequests,0);
    await fixture.getByRole('button',{name:'Personnaliser',exact:true}).click();
    assert.deepEqual(await fixture.getByRole('switch').evaluateAll(ns=>ns.map(n=>n.checked)),[false,false]);
    await fixture.getByRole('switch',{name:'Vidéos YouTube'}).check();
    await fixture.getByRole('button',{name:'Enregistrer mes choix'}).click();
    await fixture.waitForFunction(()=>document.querySelector('iframe').hasAttribute('src'));
    assert.equal(videoRequests,1);assert.equal(await fixture.evaluate(()=>LaboConsentement.permits('statistiques')),false);assertions++;
    await fixture.evaluate(()=>{window.statsStarted=0;LaboConsentement.register('statistiques',()=>statsStarted++,()=>statsStarted--);});
    assert.equal(await fixture.evaluate(()=>statsStarted),0);
    await fixture.getByRole('link',{name:'Paramétrer vos choix',exact:true}).click();await fixture.getByRole('button',{name:'Personnaliser',exact:true}).click();
    assert.deepEqual(await fixture.getByRole('switch').evaluateAll(ns=>ns.map(n=>n.checked)),[true,false]);
    // Tab reste dans la boîte native et Échap retire aussi la vidéo.
    for(let i=0;i<12;i++){await fixture.keyboard.press('Tab');assert.equal(await fixture.evaluate(()=>document.querySelector('dialog').contains(document.activeElement)),true);}
    for(let i=0;i<12;i++){await fixture.keyboard.press('Shift+Tab');assert.equal(await fixture.evaluate(()=>document.querySelector('dialog').contains(document.activeElement)),true);}
    await fixture.keyboard.press('Escape');assert.equal(await fixture.locator('iframe').getAttribute('src'),null);assertions++;
    await fixture.getByRole('link',{name:'Paramétrer vos choix',exact:true}).focus();await fixture.keyboard.press('Enter');
    await fixture.getByRole('button',{name:'Tout accepter',exact:true}).focus();await fixture.keyboard.press('Enter');
    assert.equal(await fixture.evaluate(()=>statsStarted),1);assert.equal(await fixture.evaluate(()=>LaboConsentement.permits('videos')),true);
    await fixture.getByRole('link',{name:'Paramétrer vos choix',exact:true}).click();await fixture.getByRole('button',{name:'Tout refuser',exact:true}).click();assert.equal(await fixture.evaluate(()=>statsStarted),0);assertions++;
    await fixtureCtx.close();
    const blocked=await context();await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('bloqué');}}));
    const bp=await blocked.newPage();await bp.goto(origin+'/index.html');await bp.getByRole('button',{name:'Tout refuser',exact:true}).click();
    assert.match(await bp.locator('.consent-notice').textContent(),/stockage est indisponible/);await blocked.close();assertions++;
    const mobile=await context({viewport:{width:360,height:640}});const mp=await mobile.newPage();await mp.goto(origin+'/index.html');
    assert.equal(await mp.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await mp.getByRole('button',{name:'Tout refuser',exact:true}).click();await mobile.close();assertions++;
    const pages=fs.readdirSync(root).filter(p=>p.endsWith('.html'));
    for(const file of pages){const c=await context();const p=await c.newPage();const calls=[];p.on('request',r=>calls.push(r.url()));await p.goto(origin+'/'+file);await p.waitForTimeout(100);
      assert.equal(calls.some(url=>/googleapis\.com|gstatic\.com|youtube(-nocookie)?\.com|challenges\.cloudflare\.com/.test(url)),false,file);
      assert.equal(await p.locator('footer [data-consent-open]').count(),1,file);await c.close();}
    console.log(`Navigateur Chromium : ${assertions} scénarios et ${pages.length} pages vérifiés ; réseau, choix, personnalisation, révocation, clavier, expiration, version, stockage bloqué, mobile.`);
  } finally {await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
