const app = require('./app');
const config = require('./config');
const { initDb, closeDb } = require('./db/database');

async function startServer() {
  try {
    // 1. Enforce strict production invariants (fails fast if insecure defaults are used)
    config.validateProductionConfig();

    // 2. Initialize database schema
    await initDb();

    // 3. Start HTTP server
    const server = app.listen(config.port, () => {
      console.log('====================================================');
      console.log(`⚡ ${config.appName} v${config.appVersion} online`);
      console.log(`   Port:         ${config.port}`);
      console.log(`   Environment:  ${config.nodeEnv}`);
      console.log(`   Health Check: http://localhost:${config.port}/api/v1/health`);
      console.log(`   API Index:    http://localhost:${config.port}/api`);
      console.log('====================================================');
    });

    // Graceful Shutdown
    async function handleShutdown(signal) {
      console.log(`\n[Server] Received ${signal}. Starting graceful shutdown...`);
      server.close(async () => {
        console.log('[Server] HTTP connections closed.');
        try {
          await closeDb();
          console.log('[Database] Database connections closed.');
        } catch (err) {
          console.error('[Database] Error closing database:', err.message);
        }
        process.exit(0);
      });

      // Force termination if graceful shutdown stalls
      setTimeout(() => {
        console.error('[Server] Forcing shutdown after timeout.');
        process.exit(1);
      }, 10000);
    }

    process.on('SIGTERM', () => handleShutdown('SIGTERM'));
    process.on('SIGINT', () => handleShutdown('SIGINT'));
  } catch (err) {
    console.error('[Server] Fatal startup error:', err.message);
    process.exit(1);
  }
}

startServer();
