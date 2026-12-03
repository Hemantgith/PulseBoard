import { Task } from '../models/Task.js';
import { Project } from '../models/Project.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { dispatchDomainEvent } from '../queues/automationQueue.js';
import { TRIGGER_TYPES } from '../models/WorkflowRule.js';
import { emitToProject } from './socketService.js';
import { NotFoundError, ForbiddenError, BadRequestError } from '../utils/errors.js';

export class TaskService {
  static async getTasksByProject(tenantId, projectId) {
    return Task.find({ tenantId, projectId })
      .populate('assigneeId', 'name email avatar')
      .populate('creatorId', 'name email avatar')
      .sort({ order: 1, createdAt: 1 })
      .lean();
  }

  static async getTaskById(tenantId, taskId) {
    const task = await Task.findOne({ _id: taskId, tenantId })
      .populate('assigneeId', 'name email avatar')
      .populate('creatorId', 'name email avatar')
      .lean();

    if (!task) {
      throw new NotFoundError('Task not found in this tenant organization');
    }
    return task;
  }

  static async createTask(tenantId, projectId, taskData, user) {
    const project = await Project.findOne({ _id: projectId, tenantId });
    if (!project) {
      throw new NotFoundError('Project not found in this tenant organization');
    }

    // Increment project sequence counter atomically
    const updatedProject = await Project.findOneAndUpdate(
      { _id: projectId, tenantId },
      { $inc: { taskSeq: 1 } },
      { new: true }
    );

    const taskKey = `${updatedProject.key}-${updatedProject.taskSeq}`;

    // Compute task order inside its column
    const highestOrderTask = await Task.findOne({
      tenantId,
      projectId,
      status: taskData.status || 'todo',
    })
      .sort({ order: -1 })
      .select('order')
      .lean();

    const order = highestOrderTask ? highestOrderTask.order + 1 : 0;

    const task = await Task.create({
      ...taskData,
      tenantId,
      projectId,
      taskKey,
      creatorId: user._id,
      order,
    });

    const populatedTask = await Task.findById(task._id)
      .populate('assigneeId', 'name email avatar')
      .populate('creatorId', 'name email avatar')
      .lean();

    // Log Activity
    await ActivityLog.create({
      tenantId,
      projectId,
      taskId: task._id,
      userId: user._id,
      actorType: 'user',
      action: 'TASK_CREATED',
      details: { title: task.title, taskKey: task.taskKey },
    });

    // Real-time broadcast
    emitToProject(tenantId, projectId, 'task:created', { task: populatedTask });
    emitToProject(tenantId, projectId, 'activity:created', {
      actorType: 'user',
      userName: user.name,
      action: `created task ${taskKey}: "${task.title}"`,
      taskId: task._id,
      taskKey,
      timestamp: new Date().toISOString(),
    });

    // Dispatch BullMQ automation event
    await dispatchDomainEvent(TRIGGER_TYPES.TASK_CREATED, {
      tenantId,
      projectId,
      task: populatedTask,
      actorUserId: user._id,
    });

    return populatedTask;
  }

  static async updateTask(tenantId, taskId, updates, user) {
    const originalTask = await Task.findOne({ _id: taskId, tenantId }).lean();
    if (!originalTask) {
      throw new NotFoundError('Task not found in this tenant organization');
    }

    // Capture state changes for automations
    const statusChanged = updates.status && updates.status !== originalTask.status;
    const priorityChanged = updates.priority && updates.priority !== originalTask.priority;
    const assigneeChanged =
      updates.assigneeId !== undefined &&
      String(updates.assigneeId || '') !== String(originalTask.assigneeId || '');

    const updatedTask = await Task.findOneAndUpdate(
      { _id: taskId, tenantId },
      { $set: updates },
      { new: true }
    )
      .populate('assigneeId', 'name email avatar')
      .populate('creatorId', 'name email avatar')
      .lean();

    // Log Activity
    let actionDescription = 'updated task';
    if (statusChanged) actionDescription = `moved task to ${updates.status}`;
    else if (priorityChanged) actionDescription = `changed priority to ${updates.priority}`;
    else if (assigneeChanged) actionDescription = `reassigned task`;

    await ActivityLog.create({
      tenantId,
      projectId: updatedTask.projectId,
      taskId: updatedTask._id,
      userId: user._id,
      actorType: 'user',
      action: 'TASK_UPDATED',
      details: {
        taskKey: updatedTask.taskKey,
        changes: updates,
      },
    });

    // Emit real-time event
    emitToProject(tenantId, updatedTask.projectId, 'task:updated', {
      task: updatedTask,
      updatedBy: { id: user._id, name: user.name },
    });

    emitToProject(tenantId, updatedTask.projectId, 'activity:created', {
      actorType: 'user',
      userName: user.name,
      action: `${actionDescription} on ${updatedTask.taskKey}`,
      taskId: updatedTask._id,
      taskKey: updatedTask.taskKey,
      timestamp: new Date().toISOString(),
    });

    // Dispatch BullMQ automation triggers
    if (statusChanged) {
      await dispatchDomainEvent(TRIGGER_TYPES.TASK_STATUS_CHANGED, {
        tenantId,
        projectId: updatedTask.projectId,
        task: updatedTask,
        previousTask: originalTask,
        actorUserId: user._id,
      });
    }

    if (priorityChanged) {
      await dispatchDomainEvent(TRIGGER_TYPES.TASK_PRIORITY_CHANGED, {
        tenantId,
        projectId: updatedTask.projectId,
        task: updatedTask,
        previousTask: originalTask,
        actorUserId: user._id,
      });
    }

    if (assigneeChanged) {
      await dispatchDomainEvent(TRIGGER_TYPES.TASK_ASSIGNED, {
        tenantId,
        projectId: updatedTask.projectId,
        task: updatedTask,
        previousTask: originalTask,
        actorUserId: user._id,
      });
    }

    return updatedTask;
  }

  static async moveTask(tenantId, taskId, { status, order }, user) {
    return this.updateTask(tenantId, taskId, { status, order }, user);
  }

  static async deleteTask(tenantId, taskId, user, role) {
    const task = await Task.findOne({ _id: taskId, tenantId });
    if (!task) {
      throw new NotFoundError('Task not found in this tenant organization');
    }

    // Role check: Only Owner, Admin, or the Creator (if Member) can delete
    if (role === 'Viewer') {
      throw new ForbiddenError('Viewers cannot delete tasks');
    }
    if (role === 'Member' && String(task.creatorId) !== String(user._id)) {
      throw new ForbiddenError('Members can only delete tasks they created');
    }

    await Task.deleteOne({ _id: taskId, tenantId });

    // Real-time broadcast
    emitToProject(tenantId, task.projectId, 'task:deleted', {
      taskId: task._id,
      projectId: task.projectId,
      taskKey: task.taskKey,
    });

    return { success: true, taskId: task._id };
  }
}
