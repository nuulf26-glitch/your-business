import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { Prisma } from '@prisma/client';

describe('checkout migration compatibility', () => {
  it('models the nullable unique column without adding it to order reads or writes', () => {
    // Generate DDL in memory only. No connection to a database or shadow database.
    const result = spawnSync(process.execPath, [
      resolve('node_modules/prisma/build/index.js'), 'migrate', 'diff', '--from-empty',
      '--to-schema-datamodel', resolve('prisma/schema.prisma'), '--script'
    ], { encoding: 'utf8', env: { ...process.env, DATABASE_URL: 'postgresql://localhost/unused' } });
    expect(result.status).toBe(0);
    const table = result.stdout.match(/CREATE TABLE "Order" \(([\s\S]*?)\n\);/);
    expect(table?.[1]).toMatch(/"checkoutKey" TEXT,/);
    expect(result.stdout).toContain('CREATE UNIQUE INDEX "Order_checkoutKey_key" ON "Order"("checkoutKey")');
    expect(Prisma.OrderScalarFieldEnum).not.toHaveProperty('checkoutKey');
  }, 30000);
});
