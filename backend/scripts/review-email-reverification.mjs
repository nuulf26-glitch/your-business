// Standalone operator procedure. Never run from startup, deploy or Prisma migrations.
import { PrismaClient } from '@prisma/client';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';

async function review() {
  const [file, action = '--dry-run', digest, ...extra] = process.argv.slice(2);
  assert(file && !extra.length && (action === '--dry-run' ? !digest : action === '--apply' && /^[a-f0-9]{64}$/.test(digest)));
  const scope = JSON.parse(await readFile(file, 'utf8'));
  const url = new URL(process.env.DATABASE_URL);
  assert(url.hostname && url.hostname === scope.hostname);
  assert(scope.database && url.pathname === '/' + scope.database);
  assert((url.searchParams.get('schema') || 'public') === 'public');
  assert((url.port || '5432') === scope.port);
  const cutoff = new Date(scope.createdBefore);
  assert(cutoff.toISOString() === scope.createdBefore && cutoff < new Date());
  const validIds = ids => Array.isArray(ids) && ids.every(id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(id)) && new Set(ids).size === ids.length;
  assert(validIds(scope.ownerIds) && scope.ownerIds.length > 0 && scope.ownerIds.length <= 250);
  assert(validIds(scope.protectedIds) && scope.privilegedAccessReviewed === true);
  const where = {
    id: { in: scope.ownerIds, notIn: scope.protectedIds },
    role: 'OWNER', passwordHash: {not:null}, googleIdentity: {is:null},
    createdAt: {lt:cutoff}, emailVerifiedAt: {lt:cutoff}
  };
  const db = new PrismaClient();
  try {
    const result = await db.$transaction(async tx => {
      const targets = await tx.user.findMany({
        where, orderBy: {id:'asc'}, select: {id:true, emailVerifiedAt:true}
      });
      const userIds = targets.map(row => row.id);
      const tokens = {where:{userId:{in:userIds}}};
      const counts = {
        requested:scope.ownerIds.length, eligible:targets.length,
        excluded:scope.ownerIds.length-targets.length,
        sessions:await tx.session.count(tokens),
        pendingLinks:await tx.verificationToken.count(tokens)
      };
      const fingerprint = createHash('sha256').update(JSON.stringify({scope, targets, counts})).digest('hex');
      if (action === '--apply') {
        assert(targets.length && fingerprint === digest);
        const users = await tx.user.updateMany({where,data:{emailVerifiedAt:null}});
        assert(users.count === counts.eligible);
        assert((await tx.session.deleteMany(tokens)).count === counts.sessions);
        assert((await tx.verificationToken.deleteMany(tokens)).count === counts.pendingLinks);
      }
      return {action,...counts,fingerprint};
    }, {isolationLevel:'Serializable'});
    console.log(JSON.stringify(result));
  } finally {
    await db.$disconnect();
  }
}

review().catch(() => {
  console.error('Review failed. Check scope, database identity, permissions, and current dry-run fingerprint. Confirm database state before retrying.');
  process.exitCode = 1;
});
