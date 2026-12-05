import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import express from 'express';
import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {calculateResults} from '../shared/scoring';
import {assessmentData} from './synthetic-fixture';

test('real submission, saved screen data, generated PDF and webhook numbers share the versioned result; no external services',async()=>{
 // Local-only HTTP, synthetic storage and scraping/AI stubs. Real shared model,
 // email HTML and PDF generator run. No production DB, CRM, email or SMS access.
 await build({entryPoints:['server/routes.ts'],outfile:'test/scoring-routes-fixture.mjs',bundle:true,platform:'node',format:'esm',packages:'external',plugins:[{name:'synthetic-storage-only',setup(b){
  b.onResolve({filter:/^\.\/(storage|scraper|ai-specialist)$/},a=>({path:a.path,namespace:'fixture'}));
  b.onLoad({filter:/.*/,namespace:'fixture'},a=>({contents:a.path==='./storage'?`export const storage={createAssessmentLead:async row=>{globalThis.TEST_SCORING_ROW={id:'TEST-NEW',...row};return globalThis.TEST_SCORING_ROW},getAssessmentLead:async id=>id==='TEST-NEW'?globalThis.TEST_SCORING_ROW:undefined};`:a.path==='./scraper'?`export const scrapeWebsite=()=>{throw Error('SCRAPER FORBIDDEN')};`:`export const suggestSpecialization=()=>{throw Error('AI FORBIDDEN')};export const classifyBusiness=()=>{throw Error('AI FORBIDDEN')};`,loader:'js'}));
 }}]});
 const {registerRoutes}=await import(pathToFileURL(resolve('test/scoring-routes-fixture.mjs')).href);
 const app=express();app.use(express.json({limit:'2mb'}));
 let receive:any;const received=new Promise<any>(r=>receive=r);
 app.post('/TEST-local-webhook',(req,res)=>{receive(req.body);res.json({ok:true});});
 const server=createServer(app);await registerRoutes(server,app);
 await new Promise<void>(r=>server.listen(0,'127.0.0.1',r));const addr=server.address();assert(addr&&typeof addr!=='string');const base=`http://127.0.0.1:${addr.port}`;
 const oldWebhook=process.env.GHL_WEBHOOK_URL;process.env.GHL_WEBHOOK_URL=base+'/TEST-local-webhook';
 try{
  const response=await fetch(base+'/api/assessment/submit',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({assessmentData,contactFirstName:'TEST',contactLastName:'ONLY',contactEmail:'test@example.com',contactPhone:''})});
  assert.equal(response.status,200);assert.deepEqual(await response.json(),{leadId:'TEST-NEW',success:true});
  const saved=await(await fetch(base+'/api/assessment/TEST-NEW')).json();assert.equal(saved.assessmentData.scoring_model_version,'shared-v2');
  const screen=calculateResults(saved.assessmentData);assert.equal(saved.clarityScore,screen.overallScore);
  const timer=setTimeout(()=>receive({timeout:true}),15000);const webhook=await received;clearTimeout(timer);assert(!webhook.timeout,'local webhook was not received');
  assert.equal(Number(webhook.total_monthly_gap),screen.totalMonthlyGap);assert.equal(Number(webhook.overall_score),screen.overallScore);
  assert(webhook.assessment_email_html.includes(screen.totalMonthlyGap.toLocaleString()));
  assert(Buffer.from(webhook.assessment_pdf_base64,'base64').subarray(0,4).equals(Buffer.from('%PDF')));
  const pdf=await fetch(base+'/api/assessment/TEST-NEW/pdf');assert.equal(pdf.status,200);assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0,4).toString(),'%PDF');
  assert.equal(saved.contactEmail,'test@example.com');
 }finally{
  if(oldWebhook===undefined)delete process.env.GHL_WEBHOOK_URL;else process.env.GHL_WEBHOOK_URL=oldWebhook;
  delete (globalThis as any).TEST_SCORING_ROW;await new Promise<void>(r=>server.close(()=>r()));
 }
});
