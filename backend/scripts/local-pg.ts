import EmbeddedPostgres from 'embedded-postgres';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '..', '.pgdata');

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: 'dispatcher',
  password: 'dispatcher_dev_pass',
  port: 5432,
  persistent: true,
});

async function main() {
  try {
    await pg.initialise();
  } catch (err) {
    // Directory already initialised on subsequent runs
    const msg = err instanceof Error ? err.message : String(err);
    if (!msg.includes('already exists') && !msg.includes('not empty')) {
      console.warn('Postgres initialise notice:', msg);
    }
  }

  await pg.start();

  try {
    await pg.createDatabase('dispatcher_panel');
    console.log('Created database: dispatcher_panel');
  } catch {
    // Database already exists
  }

  console.log('Local PostgreSQL running on postgresql://dispatcher:dispatcher_dev_pass@localhost:5432/dispatcher_panel');
  console.log('Press Ctrl+C to stop PostgreSQL cleanly.');

  const shutdown = async () => {
    console.log('\nStopping local PostgreSQL...');
    await pg.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Failed to start local PostgreSQL:', err);
  process.exit(1);
});
