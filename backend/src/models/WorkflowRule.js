import mongoose from 'mongoose';

export const TRIGGER_TYPES = {
  TASK_STATUS_CHANGED: 'TASK_STATUS_CHANGED',
  TASK_CREATED: 'TASK_CREATED',
  TASK_PRIORITY_CHANGED: 'TASK_PRIORITY_CHANGED',
  TASK_ASSIGNED: 'TASK_ASSIGNED',
};

export const ACTION_TYPES = {
  UPDATE_FIELD: 'UPDATE_FIELD',
  MOVE_TASK: 'MOVE_TASK',
  ASSIGN_USER: 'ASSIGN_USER',
  ADD_TAG: 'ADD_TAG',
  LOG_ACTIVITY: 'LOG_ACTIVITY',
};

const conditionSchema = new mongoose.Schema(
  {
    field: { type: String, required: true }, // e.g. "status", "priority", "assigneeId", "tags"
    operator: {
      type: String,
      enum: ['equals', 'not_equals', 'contains', 'in', 'greater_than', 'less_than'],
      default: 'equals',
    },
    value: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { _id: false }
);

const actionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: Object.values(ACTION_TYPES),
      required: true,
    },
    payload: {
      field: { type: String }, // e.g. "priority", "status", "tags"
      value: { type: mongoose.Schema.Types.Mixed }, // e.g. "urgent", "done", "urgent-tag"
      message: { type: String }, // e.g. for activity log or notification
    },
  },
  { _id: false }
);

const workflowRuleSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null, // null means global to all projects in tenant
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Rule name is required'],
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    trigger: {
      type: {
        type: String,
        enum: Object.values(TRIGGER_TYPES),
        required: true,
      },
      config: {
        type: mongoose.Schema.Types.Mixed,
        default: {},
      },
    },
    conditions: {
      type: [conditionSchema],
      default: [],
    },
    actions: {
      type: [actionSchema],
      required: true,
      validate: [v => Array.isArray(v) && v.length > 0, 'At least one action is required'],
    },
    createdById: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    executionCount: {
      type: Number,
      default: 0,
    },
    lastExecutedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

workflowRuleSchema.index({ tenantId: 1, 'trigger.type': 1, isActive: 1 });

export const WorkflowRule = mongoose.model('WorkflowRule', workflowRuleSchema);
