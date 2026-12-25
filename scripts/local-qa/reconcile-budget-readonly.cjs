// Read the local provider ledger without modifying it or contacting any provider.
const {DatabaseSync}=require('node:sqlite');
const db=new DatabaseSync('artifacts/visual-builder/budget.sqlite',{readOnly:true});
try {
 const row=db.prepare(`SELECT
  sum(CASE WHEN status='completed' AND actual IS NOT NULL THEN max(actual,0) ELSE 0 END) settled,
  sum(CASE WHEN status='completed' AND actual IS NOT NULL THEN 0 ELSE reserved END) held,
  sum(CASE WHEN status='completed' AND actual IS NOT NULL THEN 0 ELSE 1 END) holdCount,
  sum(CASE WHEN actual>reserved THEN 1 ELSE 0 END) overruns FROM reservations`).get();
 const delta=db.prepare(`SELECT sum(CASE WHEN status='completed' AND actual IS NOT NULL THEN max(actual,0)
  ELSE reserved END) exposure FROM reservations WHERE id>610`).get();
 console.log(JSON.stringify({units:'micro-USD',provider:row,providerSinceGuard:delta.exposure,
  note:'Job ledger and overlap require separate correlated evidence. No holds were released.'},null,2));
} finally {db.close();}
