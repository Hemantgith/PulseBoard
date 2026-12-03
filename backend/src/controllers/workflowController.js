import { WorkflowRule } from '../models/WorkflowRule.js';
import { NotFoundError } from '../utils/errors.js';
import { processRule } from '../services/workflowEngine.js';
import { Task } from '../models/Task.js';

export class WorkflowController {
  static async getWorkflows(req, res, next) {
    try {
      const { projectId } = req.query;
      const query = { tenantId: req.tenantId };
      if (projectId) {
        query.$or = [{ projectId }, { projectId: null }];
      }

      const rules = await WorkflowRule.find(query)
        .populate('createdById', 'name email avatar')
        .populate('projectId', 'name key')
        .sort({ createdAt: -1 })
        .lean();

      res.json({
        status: 'success',
        data: { rules },
      });
    } catch (err) {
      next(err);
    }
  }

  static async getWorkflowById(req, res, next) {
    try {
      const { id } = req.params;
      const rule = await WorkflowRule.findOne({ _id: id, tenantId: req.tenantId })
        .populate('createdById', 'name email avatar')
        .populate('projectId', 'name key')
        .lean();

      if (!rule) {
        throw new NotFoundError('Workflow rule not found');
      }

      res.json({
        status: 'success',
        data: { rule },
      });
    } catch (err) {
      next(err);
    }
  }

  static async createWorkflow(req, res, next) {
    try {
      const { name, description, projectId, trigger, conditions, actions, isActive } = req.body;

      const rule = await WorkflowRule.create({
        tenantId: req.tenantId,
        projectId: projectId || null,
        name,
        description: description || '',
        trigger,
        conditions: conditions || [],
        actions,
        isActive: isActive !== undefined ? isActive : true,
        createdById: req.user._id,
      });

      const populated = await WorkflowRule.findById(rule._id)
        .populate('createdById', 'name email avatar')
        .populate('projectId', 'name key');

      res.status(201).json({
        status: 'success',
        data: { rule: populated },
      });
    } catch (err) {
      next(err);
    }
  }

  static async updateWorkflow(req, res, next) {
    try {
      const { id } = req.params;
      const updates = req.body;

      const rule = await WorkflowRule.findOneAndUpdate(
        { _id: id, tenantId: req.tenantId },
        { $set: updates },
        { new: true }
      )
        .populate('createdById', 'name email avatar')
        .populate('projectId', 'name key');

      if (!rule) {
        throw new NotFoundError('Workflow rule not found');
      }

      res.json({
        status: 'success',
        data: { rule },
      });
    } catch (err) {
      next(err);
    }
  }

  static async deleteWorkflow(req, res, next) {
    try {
      const { id } = req.params;
      const rule = await WorkflowRule.findOneAndDelete({ _id: id, tenantId: req.tenantId });
      if (!rule) {
        throw new NotFoundError('Workflow rule not found');
      }

      res.json({
        status: 'success',
        message: 'Workflow rule deleted',
      });
    } catch (err) {
      next(err);
    }
  }

  static async testWorkflow(req, res, next) {
    try {
      const { id } = req.params;
      const { taskId } = req.body;

      const rule = await WorkflowRule.findOne({ _id: id, tenantId: req.tenantId });
      if (!rule) {
        throw new NotFoundError('Workflow rule not found');
      }

      const task = await Task.findOne({ _id: taskId, tenantId: req.tenantId });
      if (!task) {
        throw new NotFoundError('Test task not found in this organization');
      }

      await processRule(rule, {
        tenantId: req.tenantId,
        projectId: task.projectId,
        task,
      });

      const refreshedTask = await Task.findById(task._id);

      res.json({
        status: 'success',
        message: `Workflow '${rule.name}' executed manually against task ${task.taskKey}`,
        data: { task: refreshedTask },
      });
    } catch (err) {
      next(err);
    }
  }
}
