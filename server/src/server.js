
const env = require('./config/env');
const prisma = require('./config/db');
const app = require('./app');

async function startServer() {
  try {
    await prisma.$connect();
    console.log('Connected to PostgreSQL via Prisma');

    const port = Number(env.PORT);

    app.listen(port, '0.0.0.0', () => {
      console.log(`EvalForge API running on port ${port}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
