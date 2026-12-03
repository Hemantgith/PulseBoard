import mongoose from 'mongoose';

const tenantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Tenant name is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: [true, 'Tenant slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    plan: {
      type: String,
      enum: ['free', 'starter', 'pro', 'enterprise'],
      default: 'pro',
    },
    settings: {
      allowMemberInvites: { type: Boolean, default: true },
      enableAutomations: { type: Boolean, default: true },
      defaultProjectColumns: [
        {
          id: { type: String, default: 'todo' },
          name: { type: String, default: 'To Do' },
          order: { type: Number, default: 0 },
        },
        {
          id: { type: String, default: 'in_progress' },
          name: { type: String, default: 'In Progress' },
          order: { type: Number, default: 1 },
        },
        {
          id: { type: String, default: 'review' },
          name: { type: String, default: 'In Review' },
          order: { type: Number, default: 2 },
        },
        {
          id: { type: String, default: 'done' },
          name: { type: String, default: 'Done' },
          order: { type: Number, default: 3 },
        },
      ],
    },
  },
  { timestamps: true }
);

export const Tenant = mongoose.model('Tenant', tenantSchema);
