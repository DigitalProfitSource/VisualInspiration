import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readSubmissionResponse} from '../shared/submission-response';
test('rejected or malformed requests cannot be interpreted as submission success',async()=>{
 for(const response of [new Response('{}',{status:400}),new Response('{}',{status:500}),new Response('not JSON'),Response.json({error:'invalid'}),Response.json({success:false,leadId:null})])await assert.rejects(readSubmissionResponse(response));
 assert.deepEqual(await readSubmissionResponse(Response.json({success:true,leadId:'TEST-ID'})),{success:true,leadId:'TEST-ID'});
 assert.deepEqual(await readSubmissionResponse(Response.json({success:true,leadId:null})),{success:true,leadId:null});
});
test('crawler previews and script-failure fallback retain real policy/contact paths',()=>{
 for(const name of ['client/index.html','client/index-bot.html']){
  const html=readFileSync(name,'utf8');assert(html.includes('https://app.simplesequence.ai/assessment-share.jpg'));assert(html.includes('name="robots" content="noindex, follow"'));assert(html.includes('https://simplesequence.ai/privacy'));assert(html.includes('https://simplesequence.ai/terms'));assert(html.includes('mailto:hello@simplesequence.ai'));
 }
 assert(readFileSync('client/index.html','utf8').includes('If it does not open'));
});
