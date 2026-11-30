import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { addComment, listComments, purgeComments, cutoffDate } from './commentaires.js';
const migration=readFileSync(new URL('./migrations/0001_commentaires.sql',import.meta.url),'utf8');
function setup(legacy=false){
 const sql=new DatabaseSync(':memory:');
 if(legacy)sql.exec("CREATE TABLE commentaires(id INTEGER PRIMARY KEY AUTOINCREMENT,fiche_id TEXT NOT NULL); INSERT INTO commentaires(fiche_id) VALUES ('ancien');");
 sql.exec(migration);
 const execute=({query,args})=>query.startsWith('SELECT')?{success:true,results:sql.prepare(query).all(...args)}:{success:true,results:[],meta:{changes:sql.prepare(query).run(...args).changes}};
 const db={prepare(query){return {bind(...args){const statement={query,args};return {...statement,async all(){return execute(statement)},async run(){return execute(statement)}}}}},async batch(statements){sql.exec('BEGIN');try{const results=statements.map(execute);sql.exec('COMMIT');return results}catch(e){sql.exec('ROLLBACK');throw e}}};
 return {db,sql};
}
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const now=new Date('2026-11-30T12:00:00.000Z');
test('migration préserve la table historique et indexe les nouveaux commentaires',()=>{const {sql}=setup(true);assert.equal(sql.prepare('SELECT fiche_id FROM commentaires_legacy').get().fiche_id,'ancien');assert.ok(sql.prepare("PRAGMA index_list('commentaires')").all().some(i=>i.name==='idx_commentaires_outil_cree'));});
test('SQL lié, écriture idempotente et conflit',async()=>{const {db,sql}=setup();const payload={id:id(1),texte:"L'outil'); DROP TABLE commentaires; --"};assert.equal((await addComment(db,'outil',payload,'moi@example.org',now)).created,true);assert.equal((await addComment(db,'outil',payload,'moi@example.org',now)).created,false);await assert.rejects(addComment(db,'outil',{...payload,texte:'autre'},'moi@example.org',now),e=>e.status===409);assert.equal(sql.prepare('SELECT count(*) AS n FROM commentaires').get().n,1);assert.equal(sql.prepare('SELECT auteur FROM commentaires').get().auteur,'moi@example.org');});
test('pagination de 20, ordre stable et séparation des outils',async()=>{const {db}=setup();for(let n=1;n<=43;n++)await addComment(db,'outil',{id:id(n),texte:String(n)},null,now);await addComment(db,'autre',{id:id(99),texte:'séparé'},null,now);let cursor=null,items=[];do{const page=await listComments(db,'outil',cursor,now);assert.ok(page.items.length<=20);items.push(...page.items);cursor=page.next}while(cursor);assert.equal(items.length,43);assert.equal(new Set(items.map(x=>x.id)).size,43);assert.deepEqual(items.map(x=>Number(x.texte)),Array.from({length:43},(_,i)=>43-i));await assert.rejects(listComments(db,'outil','invalide',now),e=>e.status===400);});
test('purge à 12 mois et date bissextile',async()=>{const {db,sql}=setup();await addComment(db,'outil',{id:id(1),texte:'ancien'},null,new Date('2025-11-30T11:59:59.999Z'));await addComment(db,'outil',{id:id(2),texte:'limite'},null,new Date('2025-11-30T12:00:00.000Z'));assert.equal((await listComments(db,'outil',null,now)).items.length,1);assert.equal(await purgeComments(db,now),1);assert.equal(sql.prepare('SELECT count(*) AS n FROM commentaires').get().n,1);assert.equal(cutoffDate(new Date('2024-02-29T12:00:00.000Z')),'2023-02-28T12:00:00.000Z');});
test('validation et base absente',async()=>{await assert.rejects(listComments(null,'outil',null,now),e=>e.status===503);const {db}=setup();await assert.rejects(addComment(db,'outil',{id:id(1),texte:'  '},null,now),e=>e.status===400);});
