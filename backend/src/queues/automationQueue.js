import { Queue } from 'bullmq';
import { config } from '../config/env.js';
import { WorkflowRule } from '../models/WorkflowRule.js';
import { processRule } from '../services/workflowEngine.js';

const QUEUE_NAME = 'pulseboard-automations';
let automationQueue = null;
let useQueueFallback = false;

export const getAutomationQueue = () => {
  if (!automationQueue && !useQueueFallback) {
    try {
      automationQueue = new Queue(QUEUE_NAME, {
        connection: {
          host: config.redis.host,
          port: config.redis.port,
          password: config.redis.password,
          maxRetriesPerRequest: null,
        },
        defaultJobOptions: {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 1000,
          },
          removeOnComplete: 100,
          removeOnFail: 500,
        },
      });

      automationQueue.on('error', (err) => {
        console.warn(`[BullMQ] Queue connection issue: ${err.message}. Enabling direct async fallback.`);
        useQueueFallback = true;
      });
    } catch (err) {
      console.warn(`[BullMQ] Failed to initialize queue (${err.message}). Using direct fallback.`);
      useQueueFallback = true;
    }
  }
  return automationQueue;
};

/**
 * Dispatches a domain event (e.g. TASK_STATUS_CHANGED) to the automation queue.
 * Decoupled from the HTTP request/response cycle.
 */
export const dispatchDomainEvent = async (eventType, payload) => {
  const { tenantId, projectId, task, previousTask, actorUserId } = payload;

  const jobData = {
    eventType,
    tenantId: tenantId.toString(),
    projectId: projectId.toString(),
    taskId: task._id.toString(),
    task,
    previousTask,
    actorUserId: actorUserId ? actorUserId.toString() : null,
    timestamp: new Date().toISOString(),
  };

  const queue = getAutomationQueue();

  if (queue && !useQueueFallback) {
    try {
      const jobId = `${eventType}_${task._id}_${Date.now()}`;
      await queue.add(eventType, jobData, { jobId });
      return;
    } catch (err) {
      console.warn(`[BullMQ] Failed to enqueue job: ${err.message}. Processing directly.`);
    }
  }

  // Fallback: asynchronous in-process execution (so request response is not blocked)
  setImmediate(async () => {
    try {
      const rules = await WorkflowRule.find({
        tenantId,
        'trigger.type': eventType,
        isActive: true,
      });

      for (const rule of rules) {
        await processRule(rule, { tenantId, projectId, task });
      }
    } catch (err) {
      console.error('[AutomationFallback] Error processing rules:', err);
    }
  });
};
