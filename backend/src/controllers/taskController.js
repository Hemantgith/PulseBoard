import { TaskService } from '../services/taskService.js';

export class TaskController {
  static async getTasks(req, res, next) {
    try {
      const { projectId } = req.params;
      const tasks = await TaskService.getTasksByProject(req.tenantId, projectId);
      res.json({
        status: 'success',
        data: { tasks },
      });
    } catch (err) {
      next(err);
    }
  }

  static async getTaskById(req, res, next) {
    try {
      const { id } = req.params;
      const task = await TaskService.getTaskById(req.tenantId, id);
      res.json({
        status: 'success',
        data: { task },
      });
    } catch (err) {
      next(err);
    }
  }

  static async createTask(req, res, next) {
    try {
      const { projectId } = req.params;
      const task = await TaskService.createTask(req.tenantId, projectId, req.body, req.user);
      res.status(201).json({
        status: 'success',
        data: { task },
      });
    } catch (err) {
      next(err);
    }
  }

  static async updateTask(req, res, next) {
    try {
      const { id } = req.params;
      const task = await TaskService.updateTask(req.tenantId, id, req.body, req.user);
      res.json({
        status: 'success',
        data: { task },
      });
    } catch (err) {
      next(err);
    }
  }

  static async moveTask(req, res, next) {
    try {
      const { id } = req.params;
      const { status, order } = req.body;
      const task = await TaskService.moveTask(req.tenantId, id, { status, order }, req.user);
      res.json({
        status: 'success',
        data: { task },
      });
    } catch (err) {
      next(err);
    }
  }

  static async deleteTask(req, res, next) {
    try {
      const { id } = req.params;
      const result = await TaskService.deleteTask(req.tenantId, id, req.user, req.role);
      res.json({
        status: 'success',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
}
