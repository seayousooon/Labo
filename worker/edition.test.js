import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
// Importe les mêmes fichiers texte que Wrangler, sans exécuter le JS navigateur.
registerHooks({ load(url, context, next) {
  if (/\.(html|css)$/.test(url) || /\/consentement\.js$/.test(url))
    return { format:'module', source:'export default '+JSON.stringify(readFileSync(new URL(url),'utf8')), shortCircuit:true };
  return next(url,context);
} });
const pair = await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const issuer='https://icy-frost-20ce.cloudflareaccess.com';
const env={ACCESS_TEAM_DOMAIN:issuer.slice(8),ACCESS_AUD:'integration'};
const jwk={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'integration',alg:'RS256'};
globalThis.fetch=async url => {
  if(String(url)===issuer+'/cdn-cgi/access/certs')return Response.json({keys:[jwk]});
  if(String(url)==='https://challenges.cloudflare.com/turnstile/v0/siteverify')return Response.json({success:true,hostname:'example.com',action:'soumission'});
  throw Error('Requête inattendue');
};
const worker=(await import('./index.js')).default;
const encode=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
async function jwt(changes={}) {
  const text=encode({alg:'RS256',kid:'integration'})+'.'+encode({sub:'user',email:'signed@example.com',iss:issuer,aud:env.ACCESS_AUD,exp:Math.floor(Date.now()/1000)+300,...changes});
  return text+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(text))).toString('base64url');
}
const req=(path,method='GET',token,body)=>new Request('https://example.com'+path,{method,headers:{Origin:'https://example.com','Content-Type':'application/json',...(token?{'Cf-Access-Jwt-Assertion':token}:{})},...(body?{body:JSON.stringify(body)}:{})});
test('Worker complet : chaque demande edition est gardée avant stockage',async()=>{
  for(const path of ['/edition','/edition/','/edition/outils.html','/edition/api/etat','/edition/api/outils/a']) {
    assert.equal((await worker.fetch(req(path),{})).status,503);
    for(const token of [undefined,'faux',await jwt({aud:'autre'}),await jwt({exp:1})])
      assert.equal((await worker.fetch(req(path,'GET',token),env)).status,401);
  }
  const good=await jwt();
  assert.equal((await worker.fetch(req('/edition/outils.html','GET',good),env)).status,200);
  const state=await worker.fetch(req('/edition/api/etat','GET',good),{...env,OUTILS:{}});
  assert.deepEqual(await state.json(),{ecriture:true,edition:'/edition/outils.html'});
  assert.equal((await worker.fetch(req('/edition/','GET',good),env)).headers.get('Location'),'/edition/outils.html');
});
test('anciens chemins : aucune écriture, même avec un jeton valide',async()=>{
  for(const path of ['/api/initialiser','/api/outils/a','/api/outils/a/commentaires','/contact','/api/consentement'])
    for(const method of ['POST','PUT','PATCH','DELETE'])
      assert.equal((await worker.fetch(req(path,method,await jwt(),{}),env)).status,404);
});
// Adaptateur HTMLRewriter de test : déclenche les callbacks sur une vraie ligne du HTML.
class Rewriter {
  handlers=new Map();
  on(selector,handler){this.handlers.set(selector,handler);return this;}
}
Rewriter.prototype.transform=function(response){
  return {text:async()=>{
    const html=await response.text();
    const match=/<tr data-outil-id="([^"]+)"[^>]*>(.*?)<\/tr>/.exec(html);
    let endRow; this.handlers.get('tr[data-outil-id]').element({getAttribute:()=>match[1],onEndTag:fn=>{endRow=fn;}});
    for(const cell of match[2].matchAll(/<(td|th)\b[^>]*>(.*?)<\/(?:td|th)>/g)){
      const handler=this.handlers.get('tr[data-outil-id] > '+cell[1]);let end;
      handler.element({onEndTag:fn=>{end=fn;}});handler.text({text:cell[2].replace(/<[^>]*>/g,'')});end();
    }
    endRow();return html;
  }};
};
globalThis.HTMLRewriter=Rewriter;
test('initialisation et modification R2 : auteur signé en métadonnées, jamais dans la réponse',async()=>{
  const writes=[];let savedTool;
  const bucket={head:async()=>null,put:async(key,value,options)=>{writes.push({key,value,options});if(key.startsWith('fiches/'))savedTool=JSON.parse(value);return {etag:'b'.repeat(32)};},get:async()=>({json:async()=>savedTool,etag:'a'.repeat(32)})};
  const config={...env,OUTILS:bucket,TURNSTILE_SITE_KEY:'public',TURNSTILE_SECRET_KEY:'test-secret',TURNSTILE_ACTION:'soumission'};
  const token=await jwt();
  assert.equal((await worker.fetch(req('/edition/api/initialiser','POST',token,{}),config)).status,200);
  assert.equal(writes.length,2);
  for(const write of writes)assert.equal(write.options.customMetadata.auteur_email,'signed@example.com');
  const response=await worker.fetch(req('/edition/api/outils/'+savedTool.outilId,'PUT',token,{fiche:{...savedTool,nom:'Nom corrigé'},version:'a'.repeat(32),turnstileToken:'test'}),config);
  assert.equal(response.status,200);assert.doesNotMatch(await response.text(),/signed@example.com|auteur_email/);
  assert.equal(writes.at(-1).options.customMetadata.auteur_email,'signed@example.com');
});
