const {test}=require('node:test'),assert=require('node:assert/strict');
const {verifiedQuotaRejection}=require('../../scripts/local-qa/provider-failure.cjs');
const proof={kind:'provider',status:429,code:'credit_balance_exhausted',requestId:'req_abc123'};
test('only a provider quota rejection with identity is conclusive',()=>{
 assert.deepEqual(verifiedQuotaRejection({status:429},{providerFailure:proof}),proof);
 for(const [status,fields] of [[503,proof],[429,{...proof,code:'rate_limit_exceeded'}],
  [429,{...proof,requestId:null}],[429,{...proof,kind:'transport'}]])
  assert.equal(verifiedQuotaRejection({status},{providerFailure:fields}),null);
 assert.equal(verifiedQuotaRejection({status:429},{}),null);
});
