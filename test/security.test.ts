import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import express from 'express';
import {securityHeaders} from '../server/security-headers';
import {assessmentData} from './synthetic-fixture';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

test('production route registration denies bulk reads and contact writes; preserves saved result/PDF routes', async()=>{
 const fixture={id:'TEST-EXISTING',contactName:'TEST ONLY',contactEmail:'qa@example.com',assessmentData,contactSubmittedAt:new Date('2026-12-04')};
 await build({entryPoints:['server/routes.ts'],outfile:'test/routes-fixture.mjs',bundle:true,platform:'node',format:'esm',packages:'external',plugins:[{name:'local-fixtures-only',setup(b){
  b.onResolve({filter:/^\.\/(storage|scraper|ai-specialist|pdf-generator|email-template)$/},a=>({path:a.path,namespace:'fixture'}));
  b.onLoad({filter:/.*/,namespace:'fixture'},a=>{
   if(a.path==='./storage')return {contents:`export const storage={getAssessmentLead:async id=>id==='TEST-EXISTING'?${JSON.stringify(fixture)}:undefined,getLeads:()=>{throw Error('BULK READ REACHED')},updateAssessmentLeadContact:()=>{throw Error('CONTACT WRITE REACHED')}}`,loader:'js'};
   if(a.path==='./pdf-generator')return {contents:`export const generateAssessmentPDF=async()=>Buffer.from('%PDF-TEST synthetic report');`,loader:'js'};
   if(a.path==='./email-template')return {contents:`export const generateAssessmentEmailHTML=()=>{throw Error('EMAIL GENERATOR REACHED')}`,loader:'js'};
   if(a.path==='./scraper')return {contents:`export const scrapeWebsite=()=>{throw Error('SCRAPER REACHED')}`,loader:'js'};
   return {contents:`export const suggestSpecialization=()=>{throw Error('AI REACHED')};export const classifyBusiness=()=>{throw Error('AI REACHED')}`,loader:'js'};
  });
 }}]});
 const {registerRoutes}=await import(pathToFileURL(resolve('test/routes-fixture.mjs')).href);
 const app=express();app.disable('x-powered-by');app.use(securityHeaders);app.use(express.json());const server=createServer(app);await registerRoutes(server,app);app.use('/api',(_req,res)=>res.status(404).json({error:'Not found'}));
 await new Promise<void>(r=>server.listen(0,'127.0.0.1',r));const addr=server.address();assert(addr&&typeof addr!=='string');const base=`http://127.0.0.1:${addr.port}`;
 try {
  for(const p of ['/api/leads','/api/not-a-route']){const r=await fetch(base+p);assert.equal(r.status,404);assert.match(r.headers.get('content-type')??'',/application\/json/);assert.equal(r.headers.get('x-powered-by'),null);assert.equal(r.headers.get('x-content-type-options'),'nosniff');assert.equal(r.headers.get('referrer-policy'),'strict-origin-when-cross-origin');assert.equal(r.headers.get('x-frame-options'),'SAMEORIGIN');assert.equal(r.headers.get('content-security-policy'),"frame-ancestors 'self'");assert.equal(r.headers.get('strict-transport-security'),'max-age=31536000');assert.deepEqual(await r.json(),{error:'Not found'});}
  const write=await fetch(base+'/api/assessment/TEST-EXISTING/contact',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({contactName:'DO NOT WRITE',contactEmail:'qa@example.com'})});assert.equal(write.status,403);
  const result=await fetch(base+'/api/assessment/TEST-EXISTING');assert.equal(result.status,200);assert.equal((await result.json()).id,'TEST-EXISTING');
  const pdf=await fetch(base+'/api/assessment/TEST-EXISTING/pdf');assert.equal(pdf.status,200);assert.match(pdf.headers.get('content-type')??'',/application\/pdf/);assert.match(await pdf.text(),/^%PDF/);
  assert.equal((await fetch(base+'/api/assessment/TEST-MISSING')).status,404);
 }finally{await new Promise<void>(r=>server.close(()=>r()));}
});

test('security controls persist while models, storage and result/submission handlers are preserved',()=>{
 const old=(p:string)=>execFileSync('git',['show',`eda262f9:${p}`],{encoding:'utf8'});
 for(const p of ['shared/schema.ts','server/storage.ts'])assert.equal(readFileSync(p,'utf8'),old(p));
 const current=readFileSync('server/routes.ts','utf8');const original=old('server/routes.ts');
 for(const [start,end] of [['  // Assessment submission endpoint','  // Update assessment contact info'],['  // Get assessment by ID','  // Direct PDF endpoint']]){
  const extract=(s:string)=>s.slice(s.indexOf(start),end==='  // Update assessment contact info'?s.indexOf('  // Contact changes require'):s.indexOf(end));
  if(end==='  // Update assessment contact info')assert.equal(current.slice(current.indexOf(start),current.indexOf('  // Contact changes require')).replace('    // New submissions use corrected numeric input handling. Historical rows are untouched.\n    data.assessmentData.scoring_model_version = "shared-v2";\n',''),original.slice(original.indexOf(start),original.indexOf(end)));
  else assert.equal(extract(current),extract(original));
 }
 const index=readFileSync('server/index.ts','utf8');assert(!index.includes('capturedJsonResponse'));assert(!index.includes('originalResJson'));
});
