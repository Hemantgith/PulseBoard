import { ActivityLog } from '../models/ActivityLog.js';

export class ActivityController {
  static async getProjectActivities(req, res, next) {
    try {
      const { projectId } = req.params;
      const { limit = 30 } = req.query;

      const activities = await ActivityLog.find({
        tenantId: req.tenantId,
        projectId,
      })
        .populate('userId', 'name email avatar')
        .populate('taskId', 'taskKey title')
        .sort({ createdAt: -1 })
        .limit(parseInt(limit, 10))
        .lean();

      res.json({
        status: 'success',
        data: { activities },
      });
    } catch (err) {
      next(err);
    }
  }
}
