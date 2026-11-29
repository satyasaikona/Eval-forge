const env = require('./config/env');
const prisma = require('./config/db');
const app = require('./app');

async function startServer() {
  try {
    await prisma.$connect();
    console.log('✅ Connected to PostgreSQL via Prisma');

    app.listen(env.PORT, () => {
      console.log(`🚀 EvalForge API running on http://localhost:${env.PORT}`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
