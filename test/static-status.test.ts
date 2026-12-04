import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {build} from 'esbuild';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

test('production static handler preserves tool URLs and gives real 404s for unknown pages/assets',async()=>{
 await build({entryPoints:['server/static.ts'],outfile:'dist/static-fixture.cjs',bundle:true,platform:'node',format:'cjs',packages:'external'});
 const module=await import(pathToFileURL(resolve('dist/static-fixture.cjs')).href);
 const serveStatic=module.serveStatic??module.default.serveStatic;
 const app=express();serveStatic(app);const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));const a=server.address();assert(a&&typeof a!=='string');
 try{for(const [path,status] of [['/assessment',200],['/results?id=TEST-EXISTING',200],['/TEST-CODEX-unknown',404],['/assets/TEST-CODEX-missing.js',404]] as const){assert.equal((await fetch(`http://127.0.0.1:${a.port}${path}`)).status,status,path);}
 assert.equal((await fetch(`http://127.0.0.1:${a.port}/TEST-CODEX-bot`,{headers:{'user-agent':'Googlebot'}})).status,404);
 }finally{await new Promise<void>(r=>server.close(()=>r()));}
});
