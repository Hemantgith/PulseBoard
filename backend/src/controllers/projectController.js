import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { NotFoundError } from '../utils/errors.js';
import { emitToTenant } from '../services/socketService.js';

export class ProjectController {
  static async getProjects(req, res, next) {
    try {
      const projects = await Project.find({ tenantId: req.tenantId, status: 'active' })
        .populate('ownerId', 'name email avatar')
        .sort({ createdAt: -1 })
        .lean();

      // Include task count summary for each project
      const projectIds = projects.map((p) => p._id);
      const taskCounts = await Task.aggregate([
        { $match: { tenantId: req.tenantId, projectId: { $in: projectIds } } },
        { $group: { _id: '$projectId', total: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } } } },
      ]);

      const countMap = {};
      taskCounts.forEach((tc) => {
        countMap[tc._id.toString()] = tc;
      });

      const enrichedProjects = projects.map((p) => ({
        ...p,
        stats: countMap[p._id.toString()] || { total: 0, completed: 0 },
      }));

      res.json({
        status: 'success',
        data: { projects: enrichedProjects },
      });
    } catch (err) {
      next(err);
    }
  }

  static async getProjectById(req, res, next) {
    try {
      const { id } = req.params;
      const project = await Project.findOne({ _id: id, tenantId: req.tenantId })
        .populate('ownerId', 'name email avatar')
        .lean();

      if (!project) {
        throw new NotFoundError('Project not found in this organization');
      }

      res.json({
        status: 'success',
        data: { project },
      });
    } catch (err) {
      next(err);
    }
  }

  static async createProject(req, res, next) {
    try {
      const { name, key, description, columns } = req.body;

      const project = await Project.create({
        tenantId: req.tenantId,
        name,
        key: key.toUpperCase(),
        description: description || '',
        ownerId: req.user._id,
        ...(columns ? { columns } : {}),
      });

      const populated = await Project.findById(project._id).populate('ownerId', 'name email avatar');

      emitToTenant(req.tenantId, 'project:created', { project: populated });

      res.status(201).json({
        status: 'success',
        data: { project: populated },
      });
    } catch (err) {
      next(err);
    }
  }

  static async updateProject(req, res, next) {
    try {
      const { id } = req.params;
      const { name, description, columns, status } = req.body;

      const project = await Project.findOneAndUpdate(
        { _id: id, tenantId: req.tenantId },
        { $set: { ...(name && { name }), ...(description !== undefined && { description }), ...(columns && { columns }), ...(status && { status }) } },
        { new: true }
      ).populate('ownerId', 'name email avatar');

      if (!project) {
        throw new NotFoundError('Project not found');
      }

      emitToTenant(req.tenantId, 'project:updated', { project });

      res.json({
        status: 'success',
        data: { project },
      });
    } catch (err) {
      next(err);
    }
  }

  static async deleteProject(req, res, next) {
    try {
      const { id } = req.params;
      const project = await Project.findOneAndDelete({ _id: id, tenantId: req.tenantId });
      if (!project) {
        throw new NotFoundError('Project not found');
      }

      // Cleanup project tasks
      await Task.deleteMany({ projectId: id, tenantId: req.tenantId });

      emitToTenant(req.tenantId, 'project:deleted', { projectId: id });

      res.json({
        status: 'success',
        message: 'Project and associated tasks deleted',
      });
    } catch (err) {
      next(err);
    }
  }
}
