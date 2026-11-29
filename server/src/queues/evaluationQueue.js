const { Queue } = require('bullmq');
const IORedis = require('ioredis');
const env = require('../config/env');
const { executeTestCaseJob } = require('../services/executionService');

let evaluationQueue = null;
let redisConnection = null;

function getRedisConnection() {
  if (!env.REDIS_URL) return null;
  if (!redisConnection) {
    redisConnection = new IORedis(env.REDIS_URL, {
      maxRetriesPerRequest: null,
    });
  }
  return redisConnection;
}

function getEvaluationQueue() {
  const connection = getRedisConnection();
  if (!connection) return null;
  if (!evaluationQueue) {
    evaluationQueue = new Queue('evalforge-evaluations', {
      connection,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2500,
        },
        removeOnComplete: 500,
        removeOnFail: 500,
      },
    });
  }
  return evaluationQueue;
}

/**
 * Enqueues a batch of test cases for asynchronous execution.
 * Uses BullMQ + Redis when REDIS_URL is configured; otherwise runs asynchronously in-process.
 */
async function enqueueEvaluationBatch(testRunId, testCaseIds) {
  const queue = getEvaluationQueue();

  if (queue) {
    const jobs = testCaseIds.map((testCaseId) => ({
      name: 'evaluate-test-case',
      data: { testRunId, testCaseId },
      opts: {
        jobId: `${testRunId}__${testCaseId}`, // Prevents duplicate jobs
      },
    }));
    await queue.addBulk(jobs);
    return { mode: 'bullmq', count: jobs.length };
  }

  // Fallback async in-process execution (when Redis is not configured in local dev)
  setImmediate(async () => {
    for (const testCaseId of testCaseIds) {
      try {
        await executeTestCaseJob({ testRunId, testCaseId });
      } catch (err) {
        console.error(`In-process execution error for ${testCaseId}:`, err.message);
      }
    }
  });

  return { mode: 'in-process', count: testCaseIds.length };
}

module.exports = {
  getRedisConnection,
  getEvaluationQueue,
  enqueueEvaluationBatch,
};
