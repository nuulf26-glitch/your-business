const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');

// Standard short-context USD per million tokens. Values also equal micro-USD/token.
const PRICES = Object.freeze({
  'gpt-5.4-2026-03-05': { input: 2.5, output: 15 },
  'gpt-5.4-mini-2026-03-17': { input: 0.75, output: 4.5 }
});
const CAP = 27_000_000;
function openLedger(filename) {
  fs.mkdirSync(path.dirname(filename), {recursive:true});
  const db = new DatabaseSync(filename);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=10000;
    CREATE TABLE IF NOT EXISTS reservations (
      id INTEGER PRIMARY KEY, model TEXT NOT NULL, stage TEXT NOT NULL,
      reserved INTEGER NOT NULL, created TEXT NOT NULL, actual INTEGER, status TEXT NOT NULL
    );`);
  return db;
}
function estimateReservation(model, body, imageCount=0) {
  const p=PRICES[model];
  if(!p || !Number.isSafeInteger(imageCount) || imageCount<0 || imageCount>2 ||
      !Number.isSafeInteger(body.max_output_tokens) || body.max_output_tokens<1 || body.max_output_tokens>8000)
    throw Error('Unsupported model or request bounds.');
  // The caller supplies text separately from image data. Budget a conservative 30k
  // image tokens per screenshot and framing margin. Never release reservations.
  const textBytes=Buffer.byteLength(JSON.stringify(body),'utf8');
  if(textBytes>64000) throw Error('Text request exceeds the cost bound.');
  return Math.ceil((textBytes+4096+30000*imageCount)*p.input + body.max_output_tokens*p.output);
}
function reserve(db, model, stage, amount, additionalExposure=0, runGuard=null) {
  if(!Number.isSafeInteger(amount)||amount<=0||!Number.isSafeInteger(additionalExposure)||additionalExposure<0) throw Error('Invalid reservation.');
  db.exec('BEGIN IMMEDIATE');
  try {
    if(db.prepare('SELECT id FROM reservations WHERE actual > reserved LIMIT 1').get())
      throw Error('A provider usage overrun requires reconciliation before further spending.');
    // Completed responses with validated usage are settled at the conservative
    // price calculation. All in-flight, failed and unknown calls retain their hold.
    const used=Number(db.prepare("SELECT coalesce(sum(CASE WHEN status='completed' AND actual IS NOT NULL THEN max(actual,0) ELSE reserved END),0) AS total FROM reservations").get().total);
    if(stage.startsWith('hero-image')&&Number(db.prepare("SELECT count(*) AS n FROM reservations WHERE stage LIKE 'hero-image%'").get().n)>=8)
      throw Error('The eight approved image attempts have been reserved.');
    if(runGuard) {
      if(!Number.isSafeInteger(runGuard.startId)||!Number.isSafeInteger(runGuard.maxMicros)||
          runGuard.maxMicros<1||runGuard.maxMicros>2768086) throw Error('Invalid authorized run guard.');
      const since=Number(db.prepare("SELECT coalesce(sum(CASE WHEN status='completed' AND actual IS NOT NULL THEN max(actual,0) ELSE reserved END),0) n FROM reservations WHERE id>?").get(runGuard.startId).n);
      if(since+amount>runGuard.maxMicros) throw Error('Authorized run reservation cap reached.');
    }
    if(used+amount+additionalExposure>CAP) throw Error('Approved $27 cumulative reservation cap reached.');
    const id=db.prepare("INSERT INTO reservations(model,stage,reserved,created,status) VALUES(?,?,?,?,'reserved')")
      .run(model,stage,amount,new Date().toISOString()).lastInsertRowid;
    db.exec('COMMIT'); return id;
  } catch(e) { db.exec('ROLLBACK'); throw e; }
}
function record(db,id,model,usage,status) {
  const p=PRICES[model];
  const valid=Number.isSafeInteger(usage?.input_tokens)&&usage.input_tokens>=0&&
    Number.isSafeInteger(usage?.output_tokens)&&usage.output_tokens>=0;
  const actual=valid?Math.ceil(usage.input_tokens*p.input+usage.output_tokens*p.output):null;
  const row=db.prepare('SELECT reserved FROM reservations WHERE id=?').get(id);
  db.prepare('UPDATE reservations SET actual=?,status=? WHERE id=?').run(actual,status,id);
  if(actual!==null && actual>row.reserved) throw Error('Provider usage exceeded the conservative reservation. Stop and reconcile.');
}
function recordImage(db,id,usage,status) {
  const valid=Number.isSafeInteger(usage?.input_tokens)&&usage.input_tokens>=0&&
    Number.isSafeInteger(usage?.output_tokens)&&usage.output_tokens>=0;
  // Image input is charged at most $8/M and output at $30/M for the pinned model.
  const actual=valid?Math.ceil(usage.input_tokens*8+usage.output_tokens*30):null;
  const row=db.prepare('SELECT reserved FROM reservations WHERE id=?').get(id);
  db.prepare('UPDATE reservations SET actual=?,status=? WHERE id=?').run(actual,status,id);
  if(actual!==null&&actual>row.reserved)throw Error('Image usage exceeded the conservative reservation. Stop and reconcile.');
}
module.exports={PRICES,CAP,openLedger,estimateReservation,reserve,record,recordImage};
