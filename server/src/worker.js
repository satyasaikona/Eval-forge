const { Worker } = require('bullmq');
const env = require('./config/env');
const prisma = require('./config/db');
const { getRedisConnection } = require('./queues/evaluationQueue');
const { executeTestCaseJob } = require('./services/executionService');

async function startWorker() {
  const connection = getRedisConnection();
  if (!connection) {
    console.error('❌ REDIS_URL is not configured. Worker requires Redis.');
    process.exit(1);
  }

  await prisma.$connect();
  console.log('✅ Worker connected to PostgreSQL');

  const worker = new Worker(
    'evalforge-evaluations',
    async (job) => {
      const { testRunId, testCaseId } = job.data;
      await executeTestCaseJob({ testRunId, testCaseId });
    },
    {
      connection,
      concurrency: 3,
    }
  );

  worker.on('completed', (job) => {
    console.log(`✅ Completed evaluation job ${job.id}`);
  });

  worker.on('failed', (job, err) => {
    console.error(`❌ Evaluation job ${job?.id} failed:`, err.message);
  });

  console.log('🚀 EvalForge BullMQ Worker listening on queue: evalforge-evaluations');
}

startWorker();
