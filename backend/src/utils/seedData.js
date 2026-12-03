import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { Tenant } from '../models/Tenant.js';
import { User } from '../models/User.js';
import { TenantMember, ROLES } from '../models/TenantMember.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { WorkflowRule, TRIGGER_TYPES, ACTION_TYPES } from '../models/WorkflowRule.js';
import { ActivityLog } from '../models/ActivityLog.js';

export const seedDatabase = async () => {
  try {
    await connectDB();
    console.log('[Seed] Connected to database. Cleaning existing data...');

    // Clear existing collections
    await Promise.all([
      Tenant.deleteMany({}),
      User.deleteMany({}),
      TenantMember.deleteMany({}),
      Project.deleteMany({}),
      Task.deleteMany({}),
      WorkflowRule.deleteMany({}),
      ActivityLog.deleteMany({}),
    ]);

    console.log('[Seed] Seeding Organizations...');
    const acmeTenant = await Tenant.create({
      name: 'Acme Corporation',
      slug: 'acme-corp',
      plan: 'enterprise',
      settings: { enableAutomations: true },
    });

    const nexusTenant = await Tenant.create({
      name: 'Nexus Tech Labs',
      slug: 'nexus-tech',
      plan: 'pro',
      settings: { enableAutomations: true },
    });

    console.log('[Seed] Seeding Users...');
    // Create users (password will be automatically hashed by User pre-save hook)
    const ownerUser = await User.create({
      name: 'Olivia Vance (Owner)',
      email: 'owner@acme.com',
      password: 'Password123!',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
      defaultTenantId: acmeTenant._id,
    });

    const adminUser = await User.create({
      name: 'Alex Chen (Admin)',
      email: 'admin@acme.com',
      password: 'Password123!',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      defaultTenantId: acmeTenant._id,
    });

    const memberUser = await User.create({
      name: 'Maya Lin (Member)',
      email: 'member@acme.com',
      password: 'Password123!',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      defaultTenantId: acmeTenant._id,
    });

    const viewerUser = await User.create({
      name: 'Victor Vance (Viewer)',
      email: 'viewer@acme.com',
      password: 'Password123!',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
      defaultTenantId: acmeTenant._id,
    });

    const nexusOwnerUser = await User.create({
      name: 'Noah Nexus',
      email: 'owner@nexus.com',
      password: 'Password123!',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
      defaultTenantId: nexusTenant._id,
    });

    console.log('[Seed] Creating Tenant Memberships with RBAC...');
    await Promise.all([
      TenantMember.create({ tenantId: acmeTenant._id, userId: ownerUser._id, role: ROLES.OWNER }),
      TenantMember.create({ tenantId: acmeTenant._id, userId: adminUser._id, role: ROLES.ADMIN }),
      TenantMember.create({ tenantId: acmeTenant._id, userId: memberUser._id, role: ROLES.MEMBER }),
      TenantMember.create({ tenantId: acmeTenant._id, userId: viewerUser._id, role: ROLES.VIEWER }),
      TenantMember.create({ tenantId: nexusTenant._id, userId: nexusOwnerUser._id, role: ROLES.OWNER }),
    ]);

    console.log('[Seed] Creating Projects...');
    const mobileProject = await Project.create({
      tenantId: acmeTenant._id,
      name: 'Mobile App 3.0 Redesign',
      key: 'MOB',
      description: 'Revamping iOS and Android core UX with SwiftUI and Jetpack Compose',
      ownerId: ownerUser._id,
      taskSeq: 5,
    });

    const cloudProject = await Project.create({
      tenantId: acmeTenant._id,
      name: 'Multi-Region Cloud Migration',
      key: 'CLOUD',
      description: 'Kubernetes cluster deployment across AWS us-east and eu-west',
      ownerId: adminUser._id,
      taskSeq: 3,
    });

    const nexusProject = await Project.create({
      tenantId: nexusTenant._id,
      name: 'Nexus AI Engine',
      key: 'AI',
      description: 'Isolated project strictly owned by Nexus Tech Labs',
      ownerId: nexusOwnerUser._id,
      taskSeq: 1,
    });

    console.log('[Seed] Seeding Tasks for Acme Mobile Project...');
    await Task.create([
      {
        tenantId: acmeTenant._id,
        projectId: mobileProject._id,
        taskKey: 'MOB-1',
        title: 'Design Dark Mode System Tokens & Palette',
        description: 'Create high-contrast Figma color tokens and export to JSON theme variables.',
        status: 'todo',
        priority: 'high',
        order: 0,
        assigneeId: memberUser._id,
        creatorId: adminUser._id,
        tags: ['design', 'tokens', 'ui'],
      },
      {
        tenantId: acmeTenant._id,
        projectId: mobileProject._id,
        taskKey: 'MOB-2',
        title: 'Implement Biometric FaceID / TouchID Auth',
        description: 'Integrate native keychain storage and fallback to PIN verification.',
        status: 'in_progress',
        priority: 'urgent',
        order: 0,
        assigneeId: adminUser._id,
        creatorId: ownerUser._id,
        tags: ['security', 'mobile', 'auth'],
      },
      {
        tenantId: acmeTenant._id,
        projectId: mobileProject._id,
        taskKey: 'MOB-3',
        title: 'Optimize Offline Sync & Conflict Resolution',
        description: 'Implement CRDT or optimistic lock queue for offline mutations.',
        status: 'review',
        priority: 'medium',
        order: 0,
        assigneeId: memberUser._id,
        creatorId: adminUser._id,
        tags: ['backend', 'offline'],
      },
      {
        tenantId: acmeTenant._id,
        projectId: mobileProject._id,
        taskKey: 'MOB-4',
        title: 'Initial App Store Asset Generation',
        description: 'Render screenshots for iPhone 15 Pro and iPad Pro displays.',
        status: 'done',
        priority: 'low',
        order: 0,
        assigneeId: ownerUser._id,
        creatorId: ownerUser._id,
        tags: ['marketing', 'assets'],
      },
      {
        tenantId: acmeTenant._id,
        projectId: mobileProject._id,
        taskKey: 'MOB-5',
        title: 'Setup Push Notifications via APNS & FCM',
        description: 'Configure push certificates and background worker notifications.',
        status: 'todo',
        priority: 'medium',
        order: 1,
        assigneeId: memberUser._id,
        creatorId: memberUser._id,
        tags: ['push', 'infrastructure'],
      },
    ]);

    console.log('[Seed] Seeding Isolated Task for Nexus...');
    await Task.create({
      tenantId: nexusTenant._id,
      projectId: nexusProject._id,
      taskKey: 'AI-1',
      title: 'Confidential Nexus Model Training',
      description: 'This task should NEVER be accessible or visible to Acme Corp users.',
      status: 'in_progress',
      priority: 'urgent',
      order: 0,
      assigneeId: nexusOwnerUser._id,
      creatorId: nexusOwnerUser._id,
      tags: ['top-secret', 'isolated'],
    });

    console.log('[Seed] Seeding Workflow Automation Rules...');
    await WorkflowRule.create([
      {
        tenantId: acmeTenant._id,
        projectId: mobileProject._id,
        name: 'Auto-Triage Completed Tasks',
        description: 'When a task status is changed to Done, automatically set priority to Low and tag as completed',
        isActive: true,
        trigger: {
          type: TRIGGER_TYPES.TASK_STATUS_CHANGED,
        },
        conditions: [
          {
            field: 'status',
            operator: 'equals',
            value: 'done',
          },
        ],
        actions: [
          {
            type: ACTION_TYPES.UPDATE_FIELD,
            payload: { field: 'priority', value: 'low' },
          },
          {
            type: ACTION_TYPES.ADD_TAG,
            payload: { value: 'completed-verified' },
          },
          {
            type: ACTION_TYPES.LOG_ACTIVITY,
            payload: { message: 'Rule applied: Task marked done, auto-triaged priority to Low' },
          },
        ],
        createdById: ownerUser._id,
      },
      {
        tenantId: acmeTenant._id,
        name: 'Urgent Task Auto-Escalation',
        description: 'When a task priority changes to Urgent, automatically add the "escalated" tag and log activity',
        isActive: true,
        trigger: {
          type: TRIGGER_TYPES.TASK_PRIORITY_CHANGED,
        },
        conditions: [
          {
            field: 'priority',
            operator: 'equals',
            value: 'urgent',
          },
        ],
        actions: [
          {
            type: ACTION_TYPES.ADD_TAG,
            payload: { value: 'escalated' },
          },
          {
            type: ACTION_TYPES.LOG_ACTIVITY,
            payload: { message: 'Rule applied: Urgent task auto-escalation triggered' },
          },
        ],
        createdById: adminUser._id,
      },
    ]);

    console.log('----------------------------------------------------');
    console.log('✅ SEEDING COMPLETE! Test accounts:');
    console.log('  Acme Corp (Enterprise):');
    console.log('    - Owner:  owner@acme.com  / Password123!');
    console.log('    - Admin:  admin@acme.com  / Password123!');
    console.log('    - Member: member@acme.com / Password123!');
    console.log('    - Viewer: viewer@acme.com / Password123!');
    console.log('  Nexus Tech Labs (Isolated):');
    console.log('    - Owner:  owner@nexus.com / Password123!');
    console.log('----------------------------------------------------');

    if (process.argv[1].endsWith('seedData.js')) {
      await mongoose.disconnect();
      process.exit(0);
    }
  } catch (error) {
    console.error('Seed Error:', error);
    process.exit(1);
  }
};

if (process.argv[1] && process.argv[1].endsWith('seedData.js')) {
  seedDatabase();
}
