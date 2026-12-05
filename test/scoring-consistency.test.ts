import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calculateResults} from '../shared/scoring';
import {calculateResults as screenCalculation} from '../client/src/lib/scoring';
import {assessmentData} from './synthetic-fixture';
import {AssessmentDataSchema} from '../shared/assessment-schema';
const fixtures=JSON.parse(readFileSync('test/legacy-scoring-fixtures.json','utf8'));
test('all historical synthetic reports retain exact original server results without mutation',()=>{
 for(const {name,data,expected} of fixtures.cases){const before=JSON.stringify(data);assert.deepEqual(calculateResults(data),expected,name);assert.equal(JSON.stringify(data),before);}
});
test('screen imports the identical shared calculation; modern exact numbers and legacy bands both work',()=>{
 assert.equal(screenCalculation,calculateResults);
 const base={...assessmentData,monthly_sales_volume:'0',scoring_model_version:'shared-v2' as const};
 const modern=calculateResults(base);
 assert.equal(modern.monthlyLeads,45);assert.equal(modern.closeRate,0.4);assert.equal(modern.financialNarrative.foundMoneyPotential,250*.08*2500);
 const zero=calculateResults({...base,monthly_lead_volume:'0',close_rate:'0',dormant_leads:'0'});
 assert.equal(zero.monthlyLeads,0);assert.equal(zero.closeRate,0);assert.equal(zero.financialNarrative.foundMoneyPotential,0);
 const legacy=calculateResults({...base,monthly_lead_volume:'26-50 leads/month',close_rate:'4-5 out of 10 (40-50%)',dormant_leads:'100–499'});
 assert.equal(legacy.monthlyLeads,38);assert.equal(legacy.closeRate,.45);
 assert(!Object.hasOwn(modern.financialNarrative,'dbrAnnualPotential'));
});
test('modern zero-penalty answers cannot receive fallback penalties',()=>{
 const data:any={...assessmentData,scoring_model_version:'shared-v2'};
 for(const [key,schema] of Object.entries(AssessmentDataSchema.shape) as any){if(schema._def.typeName==='ZodEnum') data[key]=schema.options[0];}
 const best=calculateResults(data);
 const worse=calculateResults({...data,quote_followup:'Nothing (once we quote, we wait for them to decide)',no_show_recovery:"No (once they no-show, they're gone)",pipeline_tracking:'No, we mostly rely on memory and informal tools'});
 assert(best.convertScore.score>worse.convertScore.score);
 assert(Number.isFinite(best.totalMonthlyGap));assert(best.overallScore>=0&&best.overallScore<=100);
});
