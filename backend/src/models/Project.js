import mongoose from 'mongoose';

const columnSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    order: { type: Number, required: true },
    color: { type: String, default: '#6366f1' },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
    },
    key: {
      type: String,
      required: [true, 'Project key is required (e.g. ENG)'],
      uppercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    columns: {
      type: [columnSchema],
      default: [
        { id: 'todo', name: 'To Do', order: 0, color: '#94a3b8' },
        { id: 'in_progress', name: 'In Progress', order: 1, color: '#3b82f6' },
        { id: 'review', name: 'In Review', order: 2, color: '#f59e0b' },
        { id: 'done', name: 'Done', order: 3, color: '#10b981' },
      ],
    },
    taskSeq: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['active', 'archived'],
      default: 'active',
    },
  },
  { timestamps: true }
);

// Unique project key within a tenant
projectSchema.index({ tenantId: 1, key: 1 }, { unique: true });

export const Project = mongoose.model('Project', projectSchema);
