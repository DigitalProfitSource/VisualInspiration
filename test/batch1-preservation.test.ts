import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import express from "express";
import { publicPageDestination } from "../shared/public-routes";
import { publicSurface } from "../server/public-surface";
import { assessmentFocus, assessmentNarrative } from "../shared/report-presentation";

const original = (path: string) => execFileSync("git", ["show", `eda262f9:${path}`], {encoding:"utf8"});

test("marketing and legal destinations use current main routes; query attribution survives", () => {
  assert.equal(publicPageDestination("/offers", "?utm_source=TEST"), "https://simplesequence.ai/deployment?utm_source=TEST");
  assert.equal(publicPageDestination("/privacy/"), "https://simplesequence.ai/privacy");
  assert.equal(publicPageDestination("/terms"), "https://simplesequence.ai/terms");
  assert.equal(publicPageDestination("/contact"), "https://simplesequence.ai/book");
  assert.equal(publicPageDestination("/blog/old-post"), "https://simplesequence.ai/");
});

test("saved-result, assessment, PDF, API and asset paths are never redirected", () => {
  for (const path of ["/assessment", "/results", "/api/assessment/TEST-ID", "/api/assessment/TEST-ID/pdf", "/api/assessment/submit", "/api/scrape", "/api/suggest-specialization", "/assets/client.js", "/favicon.png"]) {
    assert.equal(publicPageDestination(path, "?id=TEST-ID&ref=TEST"), null, path);
  }
});

test("persistence, scrape and specialization are preserved; schemas only add optional model version", () => {
  for (const path of ["shared/assessment-schema.ts", "shared/schema.ts", "client/src/lib/types.ts", "client/src/lib/constants.ts", "client/src/hooks/use-website-scrape.ts", "client/src/hooks/use-specialization.ts", "server/storage.ts", "server/db.ts"]) {
    assert.equal(readFileSync(path, "utf8").replace('  scoring_model_version: z.literal("shared-v2").optional(),\n', ""), original(path), path);
  }
});

test("assessment submit and saved-result loading handlers are preserved", () => {
  const server = readFileSync("server/routes.ts", "utf8");
  const baseline = original("server/routes.ts");
  const submit = (source:string) => source.slice(source.indexOf('  app.post("/api/assessment/submit"'), (source.includes('  // Contact changes require') ? source.indexOf('  // Contact changes require') : source.indexOf('  // Update assessment contact info')));
  assert.equal(submit(server).replace('    // New submissions use corrected numeric input handling. Historical rows are untouched.\n    data.assessmentData.scoring_model_version = "shared-v2";\n', ""), submit(baseline));
  const assessment = readFileSync("client/src/pages/assessment.tsx", "utf8");
  const handler = (source:string) => source.slice(source.indexOf('  const handleNext = async'), source.indexOf('  const handleBack ='));
  assert.equal(handler(assessment).replace('      setSubmissionError(null);\n', '').replace('const responseData = await readSubmissionResponse(response);', 'const responseData = await response.json();').replace("        setSubmissionError('We could not confirm your assessment request. Your answers are still here. Please try again or contact hello@simplesequence.ai.');\n", '').replace('const data = {...getValues(), scoring_model_version: "shared-v2" as const};', 'const data = getValues();'), handler(original("client/src/pages/assessment.tsx")));
  const result = readFileSync("client/src/pages/results.tsx", "utf8");
  const loader = (source:string) => source.slice(source.indexOf('  function applyResult('), source.indexOf('  if (!result) {'));
  assert.equal(loader(result).replace('      try {\n        const savedAnswers = JSON.parse(storedAssessmentData);\n        setAssessmentData(savedAnswers);\n        applyResult(calculateResults(savedAnswers));\n      } catch {}', '      try { setAssessmentData(JSON.parse(storedAssessmentData)); } catch {}').replace('if (storedResult && !storedAssessmentData)', 'if (storedResult)'), loader(original("client/src/pages/results.tsx")));
  assert(!server.includes('app.get("/api/leads"'), "bulk listing must not be public");
});

test("display focus is a planning suggestion, independent of historical tier names", () => {
  assert.equal(assessmentFocus({captureScore:{score:70},convertScore:{score:20},compoundScore:{score:60}}).title,"Follow-up and booking");
});

test("HTTP redirect containment preserves local mocked result ID, query, PDF and submit route", async () => {
  // This server has NO database, email, webhook, scraper or external-service imports.
  const app = express();
  app.use(publicSurface);
  app.use(express.json());
  app.get("/assessment", (req,res) => res.json({screen:"assessment", ref:req.query.ref}));
  app.get("/results", (req,res) => res.json({screen:"results", id:req.query.id}));
  app.get("/api/assessment/:id/pdf", (req,res) => res.type("application/pdf").send(`%PDF-TEST ${req.params.id}`));
  app.get("/api/assessment/:id", (req,res) => res.json({id:req.params.id, fixture:true}));
  app.post("/api/assessment/submit", (_req,res) => res.json({leadId:"TEST-LOCAL", success:true}));
  app.use((_req,res) => res.status(404).end());
  const server = app.listen(0,"127.0.0.1");
  await new Promise<void>(resolve=>server.once("listening",resolve));
  const address=server.address();
  assert(address && typeof address!=="string");
  const base=`http://127.0.0.1:${address.port}`;
  try {
    const redirect=await fetch(`${base}/offers?ref=TEST`,{redirect:"manual",headers:{"user-agent":"Googlebot"}});
    assert.equal(redirect.status,302);
    assert.equal(redirect.headers.get("location"),"https://simplesequence.ai/deployment?ref=TEST");
    assert.equal(redirect.headers.get("cache-control"),"no-store");
    const result=await fetch(`${base}/results?id=TEST-EXISTING`);
    assert.deepEqual(await result.json(),{screen:"results",id:"TEST-EXISTING"});
    assert.equal(result.headers.get("x-robots-tag"),"noindex, follow");
    assert.deepEqual(await (await fetch(`${base}/assessment?ref=TEST`)).json(),{screen:"assessment",ref:"TEST"});
    assert.deepEqual(await (await fetch(`${base}/api/assessment/TEST-EXISTING`)).json(),{id:"TEST-EXISTING",fixture:true});
    assert.equal(await (await fetch(`${base}/api/assessment/TEST-EXISTING/pdf`)).text(),"%PDF-TEST TEST-EXISTING");
    assert.equal((await fetch(`${base}/api/assessment/submit`,{method:"POST",headers:{"content-type":"application/json"},body:"{}"})).status,200);
    assert.equal((await fetch(`${base}/api/leads`)).status,404);
  } finally { await new Promise<void>((resolve,reject)=>server.close(error=>error?reject(error):resolve())); }
});


test("report copy withdraws unverified outcomes without changing numeric results or mutating a stored result", () => {
  const original = {
    overallScore: 53, totalMonthlyGap: 19550, annualizedGap: 234600,
    captureScore: {score: 50, blindspots:["78% unsupported claim"], findings:["Self-reported response time"]},
    convertScore: {score: 46, blindspots:["20-35% unsupported claim"]},
    compoundScore: {score: 67, blindspots:["guaranteed reviews"]},
    blindspots:["unsupported proof"], actionPlan:{quickWins:["zero manual work"],supportingActions:["40% claim"]},
    financialNarrative: {currentMonthlyRevenue:30000},
  };
  const snapshot = JSON.stringify(original);
  const display = assessmentNarrative(original);
  for (const key of ['overallScore','totalMonthlyGap','annualizedGap','financialNarrative'] as const) assert.deepEqual(display[key],original[key]);
  for (const key of ['captureScore','convertScore','compoundScore'] as const) assert.equal(display[key].score,original[key].score);
  assert(!JSON.stringify(display).includes('unsupported claim'));
  assert.equal(JSON.stringify(original),snapshot);
});
