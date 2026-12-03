import { Task } from '../models/Task.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { WorkflowRule, ACTION_TYPES } from '../models/WorkflowRule.js';
import { emitToProject, emitToTenant } from './socketService.js';

/**
 * Checks if a single condition holds true against the subject data (e.g. task)
 */
export const evaluateCondition = (condition, data) => {
  const { field, operator, value } = condition;
  const actualValue = data[field];

  switch (operator) {
    case 'equals':
      return String(actualValue ?? '') === String(value ?? '');
    case 'not_equals':
      return String(actualValue ?? '') !== String(value ?? '');
    case 'contains':
      if (Array.isArray(actualValue)) {
        return actualValue.some((item) => String(item).toLowerCase().includes(String(value).toLowerCase()));
      }
      return String(actualValue ?? '').toLowerCase().includes(String(value ?? '').toLowerCase());
    case 'in':
      if (Array.isArray(value)) {
        return value.map(String).includes(String(actualValue ?? ''));
      }
      return false;
    case 'greater_than':
      return Number(actualValue) > Number(value);
    case 'less_than':
      return Number(actualValue) < Number(value);
    default:
      return false;
  }
};

/**
 * Evaluates all conditions of a rule against the event context.
 * Returns true if all conditions pass (AND logic).
 */
export const evaluateAllConditions = (conditions, context) => {
  if (!conditions || conditions.length === 0) return true;
  return conditions.every((cond) => evaluateCondition(cond, context));
};

/**
 * Executes an action against the task / project / tenant
 */
export const executeAction = async (action, { task, tenantId, projectId, ruleName }) => {
  const { type, payload } = action;
  let updatedTask = task;

  switch (type) {
    case ACTION_TYPES.UPDATE_FIELD: {
      if (payload.field && payload.value !== undefined) {
        const update = { [payload.field]: payload.value };
        updatedTask = await Task.findOneAndUpdate(
          { _id: task._id, tenantId },
          { $set: update },
          { new: true }
        ).populate('assigneeId', 'name email avatar');
      }
      break;
    }

    case ACTION_TYPES.MOVE_TASK: {
      if (payload.value) {
        updatedTask = await Task.findOneAndUpdate(
          { _id: task._id, tenantId },
          { $set: { status: payload.value } },
          { new: true }
        ).populate('assigneeId', 'name email avatar');
      }
      break;
    }

    case ACTION_TYPES.ASSIGN_USER: {
      if (payload.value) {
        updatedTask = await Task.findOneAndUpdate(
          { _id: task._id, tenantId },
          { $set: { assigneeId: payload.value } },
          { new: true }
        ).populate('assigneeId', 'name email avatar');
      }
      break;
    }

    case ACTION_TYPES.ADD_TAG: {
      if (payload.value) {
        updatedTask = await Task.findOneAndUpdate(
          { _id: task._id, tenantId },
          { $addToSet: { tags: payload.value } },
          { new: true }
        ).populate('assigneeId', 'name email avatar');
      }
      break;
    }

    case ACTION_TYPES.LOG_ACTIVITY: {
      await ActivityLog.create({
        tenantId,
        projectId,
        taskId: task._id,
        actorType: 'automation',
        action: 'AUTOMATION_TRIGGERED',
        details: {
          ruleName,
          message: payload.message || `Automated action performed: ${type}`,
          actionType: type,
        },
      });
      break;
    }

    default:
      console.warn(`[WorkflowEngine] Unknown action type: ${type}`);
  }

  return updatedTask;
};

/**
 * Process a workflow rule against an event
 */
export const processRule = async (rule, eventPayload) => {
  const { task, tenantId, projectId } = eventPayload;
  if (!task) return;

  // Refresh latest task data from DB
  const currentTask = await Task.findOne({ _id: task._id, tenantId }).lean();
  if (!currentTask) return;

  // Match project scope if rule is scoped to specific project
  if (rule.projectId && String(rule.projectId) !== String(projectId)) {
    return;
  }

  // Evaluate conditions
  const conditionsMet = evaluateAllConditions(rule.conditions, currentTask);
  if (!conditionsMet) {
    return;
  }

  console.log(`[WorkflowEngine] Executing Rule '${rule.name}' for Task ${currentTask.taskKey}`);

  let latestTask = currentTask;
  for (const action of rule.actions) {
    latestTask = await executeAction(action, {
      task: latestTask,
      tenantId,
      projectId,
      ruleName: rule.name,
    });
  }

  // Update rule stats
  await WorkflowRule.updateOne(
    { _id: rule._id },
    {
      $inc: { executionCount: 1 },
      $set: { lastExecutedAt: new Date() },
    }
  );

  // Broadcast real-time update to all users viewing this project board
  if (latestTask) {
    emitToProject(tenantId, projectId, 'task:updated', {
      task: latestTask,
      byAutomation: true,
      ruleName: rule.name,
    });

    emitToProject(tenantId, projectId, 'activity:created', {
      actorType: 'automation',
      ruleName: rule.name,
      taskId: latestTask._id,
      taskKey: latestTask.taskKey,
      timestamp: new Date().toISOString(),
    });
  }
};
