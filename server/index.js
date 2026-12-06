const config = require('./config');
const db = require('./db');
const { createApp } = require('./app');

// First run convenience: if the database is empty, fill it with demo data
if (!db.prepare('SELECT 1 FROM users LIMIT 1').get()) {
  console.log('Empty database detected, loading starter data (run "npm run seed" to reset it any time)...');
  const seed = require('./seed');
  seed.announceAdmin(seed.runSeed().admin);
}

createApp().listen(config.port, () => {
  console.log(`\n  Dukaan is running ->  http://localhost:${config.port}\n  Admin panel        ->  http://localhost:${config.port}/#/admin\n`);
});
