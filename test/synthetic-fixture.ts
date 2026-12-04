// Synthetic local-only data. No customer records or external requests.
import { AssessmentDataSchema } from "../shared/assessment-schema";
function value(schema:any):any {
 const d=schema._def;
 if(d.typeName==='ZodOptional') return undefined;
 if(d.typeName==='ZodDefault') return d.defaultValue();
 if(d.typeName==='ZodEnum') return d.values[1] ?? d.values[0];
 if(d.typeName==='ZodString') return 'TEST';
 if(d.typeName==='ZodNumber') return 3;
 if(d.typeName==='ZodBoolean') return true;
 if(d.typeName==='ZodArray') return [value(d.type)];
 if(d.typeName==='ZodObject') return Object.fromEntries(Object.entries(d.shape()).map(([k,v])=>[k,value(v)]));
 if(d.typeName==='ZodUnion') return value(d.options[0]);
 throw Error(d.typeName);
}
const raw={...value(AssessmentDataSchema),business_name:'TEST ONLY — Example Service Company',website_url:'example.com',industry:'Home Services',niche_specificity:'Example service',avg_job_value:'2500',monthly_sales_volume:'12',ad_spend:'1000',monthly_lead_volume:'45',dormant_leads:'250',close_rate:'40',contact_first_name:'Test',contact_last_name:'Reviewer',contact_email:'reviewer@example.com',contact_phone:'',revenue_pain:[{value:'Missed calls',severity:3}]};
export const assessmentData=AssessmentDataSchema.parse(raw);

export const rawAssessmentData = raw;
