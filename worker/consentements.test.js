import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { consentVersion, saveConsent, consentRoute, purgeConsents, proofCutoff, validateConsent } from './consentements.js';
import contactWorker from './contact-index.js';
const migration = readFileSync(new URL('./migrations/0002_consentements.sql',import.meta.url),'utf8');
const browser = readFileSync(new URL('../consentement.js',import.meta.url),'utf8');
const origin = 'https://labo.allonsalaplage.workers.dev';
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const payload = n => ({id:id(n),version:consentVersion,choix:{}});
function setup() {
 const sql = new DatabaseSync(':memory:'); sql.exec(migration);
 const execute = ({query,args}) => query.startsWith('SELECT')
   ? {success:true,results:sql.prepare(query).all(...args)}
   : {success:true,results:[],meta:{changes:sql.prepare(query).run(...args).changes}};
 const db = {prepare(query){return {bind(...args){const s={query,args};return {...s,async run(){return execute(s)},async all(){return execute(s)}}}}},
   async batch(statements){sql.exec('BEGIN');try{const results=statements.map(execute);sql.exec('COMMIT');return results}catch(error){sql.exec('ROLLBACK');throw error}}};
 return {sql,db};
}
function request(body, options={}) {
 const {origin:from=origin,method='POST',contentType='application/json',headers={}}=options;
 return new Request('https://labo-contact-public.allonsalaplage.workers.dev/api/consentement', {
  method,headers:{...(from?{Origin:from}:{}),'Content-Type':contentType,...headers},
  ...(method==='POST'?{body:typeof body==='string'?body:JSON.stringify(body)}:{})
 });
}
test('migration idempotente et quatre champs, sans IP, navigateur ou identité',()=>{
 const {sql}=setup();sql.exec(migration);
 assert.deepEqual(sql.prepare('PRAGMA table_info(consentements)').all().map(row=>row.name),['id','version','choix','cree_le']);
 assert.ok(sql.prepare('PRAGMA index_list(consentements)').all().some(row=>row.name==='idx_consentements_expiration'));
 assert.ok(browser.includes(`const VERSION = '${consentVersion}'`));
});
test('preuve liée, date serveur et nouvel essai idempotent sans glissement de date',async()=>{
 const {sql,db}=setup(), date=new Date('2026-12-14T12:00:00Z');
 assert.equal((await saveConsent(db,payload(1),date)).created,true);
 assert.equal((await saveConsent(db,payload(1),new Date('2026-12-15T12:00:00Z'))).created,false);
 const row=sql.prepare('SELECT * FROM consentements').get();
 assert.deepEqual({...row},{id:id(1),version:consentVersion,choix:'{}',cree_le:date.toISOString()});
 sql.prepare('UPDATE consentements SET choix=? WHERE id=?').run('{"ancienneFinalite":false}',id(1));
 await assert.rejects(saveConsent(db,payload(1)),e=>e.status===409);
});
test('refuse champs manquants, finalités inconnues, valeurs non booléennes et injections',()=>{
 for(const body of [null,[],{}, {...payload(1),version:'ancienne'}, {...payload(1),id:"'); DROP TABLE consentements; --"},
  {...payload(1),choix:null},{...payload(1),choix:[]},{...payload(1),choix:{videos:true}},
  {...payload(1),choix:{statistiques:'oui'}},{...payload(1),ip:'127.0.0.1'},
  {...payload(1),email:'test@example.org'},{...payload(1),date:'2000-01-01'},
  JSON.parse('{"id":"'+id(1)+'","version":"'+consentVersion+'","choix":{"__proto__":true}}')])
   assert.throws(()=>validateConsent(body),e=>e.status===400);
});
test('POST public, trois origines exactes, CORS et aucune lecture publique',async()=>{
 const {sql,db}=setup();
 for(const [n,from] of [origin,'https://seayousooon.github.io','https://labo-outils.allonsalaplage.workers.dev'].entries()) {
  const response=await contactWorker.fetch(request(payload(n+1),{origin:from,headers:{'User-Agent':'NE-PAS-STOCKER','CF-Connecting-IP':'192.0.2.1'}}),{DB:db});
  assert.equal(response.status,201);assert.equal(response.headers.get('Access-Control-Allow-Origin'),from);assert.equal(response.headers.get('Set-Cookie'),null);
 }
 assert.equal(sql.prepare('SELECT COUNT(*) n FROM consentements').get().n,3);
 for(const from of [null,'null','https://evil.example','https://labo.allonsalaplage.workers.dev.evil.example'])
  assert.equal((await consentRoute(request(payload(99),{origin:from}),{DB:db})).status,403);
 assert.equal((await consentRoute(request(null,{method:'GET'}),{DB:db})).status,405);
 const preflight=await consentRoute(request(null,{method:'OPTIONS',headers:{'Access-Control-Request-Method':'POST'}}),{DB:db});
 assert.equal(preflight.status,204);assert.equal(preflight.headers.get('Access-Control-Allow-Methods'),'POST');
});
test('refuse type, JSON invalide, charge trop grande et base indisponible',async()=>{
 assert.equal((await consentRoute(request(payload(1),{contentType:'text/plain'}),{})).status,415);
 assert.equal((await consentRoute(request('JSON invalide'),{})).status,400);
 assert.equal((await consentRoute(request('x'.repeat(4097)),{})).status,413);
 assert.equal((await consentRoute(request(payload(1)),{})).status,503);
 assert.equal((await consentRoute(request(payload(1)),{DB:{batch(){throw Error('détail secret')}}})).status,503);
 const response=await consentRoute(request(payload(1)),{DB:{batch(){throw Error('détail secret')}}});assert.ok(!(await response.text()).includes('secret'));
});
test('purge à 13 mois calendaires, frontière exacte et fin de mois',async()=>{
 const {sql,db}=setup();const now=new Date('2026-12-14T12:00:00Z');
 assert.equal(proofCutoff(now),'2025-11-14T12:00:00.000Z');
 assert.equal(proofCutoff(new Date('2026-03-31T12:00:00Z')),'2025-02-28T12:00:00.000Z');
 assert.equal(proofCutoff(new Date('2025-03-31T12:00:00Z')),'2024-02-29T12:00:00.000Z');
 await saveConsent(db,payload(1),new Date('2025-11-14T11:59:59.999Z'));
 await saveConsent(db,payload(2),new Date('2025-11-14T12:00:00.000Z'));
 assert.equal(await purgeConsents(db,now),1);assert.equal(sql.prepare('SELECT COUNT(*) n FROM consentements').get().n,1);
});
