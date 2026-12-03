import { Worker } from 'bullmq';
import { config } from '../config/env.js';
import { WorkflowRule } from '../models/WorkflowRule.js';
import { processRule } from '../services/workflowEngine.js';

let automationWorker = null;

export const startAutomationWorker = () => {
  try {
    automationWorker = new Worker(
      'pulseboard-automations',
      async (job) => {
        const { eventType, tenantId, projectId, task } = job.data;
        console.log(`[BullMQ Worker] Processing Job ${job.id} - Event: ${eventType} (Task: ${task?.taskKey || task?._id})`);

        // Fetch active workflow rules matching tenant and trigger
        const rules = await WorkflowRule.find({
          tenantId,
          'trigger.type': eventType,
          isActive: true,
        });

        if (rules.length === 0) {
          return { processed: 0, matched: 0 };
        }

        let executedCount = 0;
        for (const rule of rules) {
          try {
            await processRule(rule, { tenantId, projectId, task });
            executedCount++;
          } catch (ruleErr) {
            console.error(`[BullMQ Worker] Error executing rule '${rule.name}':`, ruleErr);
          }
        }

        return { processed: rules.length, executed: executedCount };
      },
      {
        connection: {
          host: config.redis.host,
          port: config.redis.port,
          password: config.redis.password,
          maxRetriesPerRequest: null,
        },
        concurrency: 5,
      }
    );

    automationWorker.on('completed', (job, result) => {
      console.log(`[BullMQ Worker] Job ${job.id} completed. Rules evaluated: ${result?.processed || 0}`);
    });

    automationWorker.on('failed', (job, err) => {
      console.error(`[BullMQ Worker] Job ${job?.id} failed with error: ${err.message}`);
    });

    automationWorker.on('error', (err) => {
      console.warn(`[BullMQ Worker] Connection warning: ${err.message}`);
    });

    console.log('[BullMQ Worker] Automation worker started successfully');
    return automationWorker;
  } catch (err) {
    console.warn(`[BullMQ Worker] Failed to start worker (${err.message}). In-memory fallback will handle events.`);
    return null;
  }
};
