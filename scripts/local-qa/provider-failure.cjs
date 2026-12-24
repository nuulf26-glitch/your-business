// A quota rejection is conclusive only when the authenticated bridge supplied
// the provider status, code and request ID. Transport errors remain uncertain.
function verifiedQuotaRejection(response,data){
 const f=data?.providerFailure;
 return response.status===429&&f?.kind==='provider'&&f.status===429&&
  f.code==='credit_balance_exhausted'&&/^req_[A-Za-z0-9]+$/.test(f.requestId||'')?f:null;
}
module.exports={verifiedQuotaRejection};
