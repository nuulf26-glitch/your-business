// Single bounded development tick. Never configure a production transport here.
const url = new URL(process.env.DATABASE_URL);
if (process.env.NODE_ENV !== 'test' || !['localhost', '127.0.0.1'].includes(url.hostname) ||
    url.pathname !== '/cyb_e2e' || url.search) throw Error('Use an isolated local cyb_e2e database');
const { DbService } = require('../dist/database');
const { runMockNotices } = require('../dist/launch-notices');
const db = new DbService();
runMockNotices(db).then(messages => console.log('Simulated reminders delivered', messages.length))
  .finally(() => db.$disconnect());
