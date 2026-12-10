import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { ensureDefaultAdmin, ensureDefaultSettings, seedSampleCatalog } from './services/seedService.js';
import {
  startNotificationRetryWorker,
  stopNotificationRetryWorker,
} from './services/telegramService.js';

async function bootstrap() {
  try {
    await connectDatabase();
    await ensureDefaultAdmin();
    await ensureDefaultSettings();

    if (env.useMemoryDb) {
      await seedSampleCatalog();
    }

    startNotificationRetryWorker();

    const app = createApp();
    const server = app.listen(env.port, () => {
      console.log(`[Server] Warung TOC API berjalan di http://localhost:${env.port}`);
    });

    const shutdown = async () => {
      console.log('[Server] Menutup server dengan aman...');
      stopNotificationRetryWorker();
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('[Server] Gagal menjalankan backend:', err);
    process.exit(1);
  }
}

void bootstrap();
