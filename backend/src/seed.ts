import { connectDatabase, disconnectDatabase } from './config/db.js';
import { runAllSeeds } from './services/seedService.js';

async function run() {
  try {
    await connectDatabase();
    await runAllSeeds();
    console.log('[Seed] Selesai.');
  } catch (err) {
    console.error('[Seed] Error:', err);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

void run();
