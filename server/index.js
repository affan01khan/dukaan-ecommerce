const config = require('./config');
const db = require('./db');
const { createApp } = require('./app');

(async () => {
  await db.ready;
  // First run convenience: if the database is empty, fill it with starter data (npm run seed resets it any time)
  if (!(await db.prepare('SELECT 1 AS x FROM users LIMIT 1').get())) {
    console.log('Empty database detected, loading starter data...');
    const seed = require('./seed');
    seed.announceAdmin((await seed.runSeed()).admin);
  }
  createApp().listen(config.port, () => {
    console.log(`\n  Dukaan is running ->  http://localhost:${config.port}\n  Admin panel        ->  http://localhost:${config.port}/#/admin\n`);
  });
})().catch((e) => { console.error('Could not start:', e.message); process.exit(1); });
