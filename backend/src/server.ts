import app from './app';
import { env } from './config/env';
import { connectDB } from './config/db';
import { seedDatabase } from './seed/seedDatabase';
import { initRashifalCron } from './jobs/rashifalCron';
import { initScheduleReminderCron } from './jobs/scheduleReminderCron';
import { initAbandonedCartCron } from './jobs/abandonedCartCron';

const startServer = async (): Promise<void> => {
  // Connect to MongoDB Atlas
  await connectDB();

  // Ensure DB is seeded with production data
  await seedDatabase().catch((err) => {
    console.warn('⚠️ Seeding error during startup (continuing):', err.message);
  });

  // Initialize Daily Rashifal midnight cron job
  initRashifalCron();
  // Initialize 30-min scheduled consultation reminder cron job
  initScheduleReminderCron();
  // Initialize abandoned cart detection & recovery reminder cron job
  initAbandonedCartCron();

  const server = app.listen(env.PORT, () => {
    console.log(`🚀 Rudhvi REST API listening on port ${env.PORT} in [${env.NODE_ENV}] mode`);
    console.log(`📡 Base URL: http://localhost:${env.PORT}${env.API_PREFIX}`);
  });

  const gracefulShutdown = (signal: string) => {
    console.log(`\n🛑 Received ${signal}. Shutting down gracefully...`);
    server.close(() => {
      console.log('💤 HTTP server closed.');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
};

startServer().catch((error) => {
  console.error('❌ Failed to start server:', error);
  process.exit(1);
});
