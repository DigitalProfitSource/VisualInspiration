import test from 'node:test';
import assert from 'node:assert/strict';
import {generateAssessmentEmailHTML} from '../server/email-template';
test('user-supplied report fields cannot inject HTML into generated email',()=>{
 const data={contactName:'<script>alert(1)</script> TEST',businessName:'<img src=x onerror=alert(1)>',industry:'TEST',niche:'TEST',teamSize:'2–5',avgJobValue:'2500',monthlyLeadVolume:'45',overallScore:50,captureScore:50,captureFindings:['<a href="https://evil.invalid">injected</a>'],convertScore:50,convertFindings:[],compoundScore:50,compoundFindings:[],blindspots:[],quickWins:[],supportingActions:[],totalMonthlyGap:100,annualizedGap:1200,recommendedTier:'TEST',tierReason:'TEST'};
 const email=generateAssessmentEmailHTML(data);
 assert(!email.includes('<script>'));assert(!email.includes('<img src=x'));assert(!email.includes('<a href="https://evil.invalid">'));
 assert(email.includes('&lt;img src=x'));assert(email.includes('&lt;script&gt;'));
});
