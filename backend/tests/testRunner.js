import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import { seedDatabase } from '../src/utils/seedData.js';
import { User } from '../src/models/User.js';
import { Tenant } from '../src/models/Tenant.js';
import { Project } from '../src/models/Project.js';
import { Task } from '../src/models/Task.js';
import { WorkflowRule } from '../src/models/WorkflowRule.js';
import { generateTokens } from '../src/utils/tokenUtils.js';
import { TaskService } from '../src/services/taskService.js';
import { processRule } from '../src/services/workflowEngine.js';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failed++;
  }
}

async function runAllTests() {
  console.log('====================================================');
  console.log('🧪 RUNNING PULSEBOARD MULTI-TENANCY & RBAC TEST SUITE');
  console.log('====================================================\n');

  try {
    await seedDatabase();

    // Fetch seeded records
    const acmeTenant = await Tenant.findOne({ slug: 'acme-corp' });
    const nexusTenant = await Tenant.findOne({ slug: 'nexus-tech' });

    const ownerUser = await User.findOne({ email: 'owner@acme.com' });
    const adminUser = await User.findOne({ email: 'admin@acme.com' });
    const memberUser = await User.findOne({ email: 'member@acme.com' });
    const viewerUser = await User.findOne({ email: 'viewer@acme.com' });
    const nexusOwnerUser = await User.findOne({ email: 'owner@nexus.com' });

    const acmeProject = await Project.findOne({ tenantId: acmeTenant._id });
    const nexusProject = await Project.findOne({ tenantId: nexusTenant._id });

    const acmeTask = await Task.findOne({ tenantId: acmeTenant._id });
    const nexusTask = await Task.findOne({ tenantId: nexusTenant._id });

    // TEST SUITE 1: JWT & Tenant Claim
    console.log('📋 Test Group 1: JWT Generation & Tenant Scoping');
    const tokens = generateTokens({
      userId: ownerUser._id.toString(),
      email: ownerUser.email,
      tenantId: acmeTenant._id.toString(),
    });
    assert(tokens.accessToken && tokens.refreshToken, 'Generates valid access + refresh token pair');

    // TEST SUITE 2: Strict Multi-Tenant Isolation
    console.log('\n🔒 Test Group 2: Strict Multi-Tenant Isolation');
    
    // Attempt 1: Fetching Tenant A task using Tenant B scope
    let crossTenantErrorCaught = false;
    try {
      await TaskService.getTaskById(nexusTenant._id, acmeTask._id);
    } catch (err) {
      crossTenantErrorCaught = true;
      assert(err.statusCode === 404 || err.statusCode === 403, 'Cross-tenant task read rejected with 404/403');
    }
    assert(crossTenantErrorCaught, 'Nexus Tenant cannot access Acme Task');

    // Attempt 2: Updating Nexus task using Acme Tenant ID
    let crossTenantUpdateBlocked = false;
    try {
      await TaskService.updateTask(acmeTenant._id, nexusTask._id, { title: 'Hacked Title' }, ownerUser);
    } catch (err) {
      crossTenantUpdateBlocked = true;
    }
    assert(crossTenantUpdateBlocked, 'Cross-tenant task modification strictly blocked');

    // TEST SUITE 3: RBAC Role Permissions
    console.log('\n🛡️ Test Group 3: RBAC Permissions Enforcement');

    // Viewer attempting to delete a task
    let viewerDeleteBlocked = false;
    try {
      await TaskService.deleteTask(acmeTenant._id, acmeTask._id, viewerUser, 'Viewer');
    } catch (err) {
      viewerDeleteBlocked = true;
      assert(err.statusCode === 403, 'Viewer role forbidden from deleting task (403)');
    }
    assert(viewerDeleteBlocked, 'Viewer cannot delete tasks');

    // Member creating a task
    const newTask = await TaskService.createTask(
      acmeTenant._id,
      acmeProject._id,
      {
        title: 'New Member Created Task',
        description: 'Testing member permission',
        status: 'todo',
        priority: 'high',
      },
      memberUser
    );
    assert(newTask && newTask.taskKey.startsWith('MOB-'), `Member successfully created task (${newTask.taskKey})`);

    // TEST SUITE 4: Workflow Automation Engine (Trigger -> Condition -> Action)
    console.log('\n⚡ Test Group 4: Workflow Automation Engine');

    const rule = await WorkflowRule.findOne({
      tenantId: acmeTenant._id,
      name: 'Auto-Triage Completed Tasks',
    });

    assert(rule !== null, 'Found "Auto-Triage Completed Tasks" rule');

    // Create a high-priority task in 'todo'
    const triageTestTask = await TaskService.createTask(
      acmeTenant._id,
      acmeProject._id,
      {
        title: 'Automation Verification Task',
        description: 'Will be moved to done to test workflow trigger',
        status: 'todo',
        priority: 'urgent',
      },
      memberUser
    );

    // Simulate task move to 'done'
    const updatedDoneTask = await TaskService.updateTask(
      acmeTenant._id,
      triageTestTask._id,
      { status: 'done' },
      memberUser
    );

    // Manually execute rule process (verifying condition matching & action execution)
    await processRule(rule, {
      tenantId: acmeTenant._id,
      projectId: acmeProject._id,
      task: updatedDoneTask,
    });

    const triagedTask = await Task.findById(triageTestTask._id);
    assert(triagedTask.priority === 'low', 'Automation Action: Task priority automatically lowered to "low"');
    assert(triagedTask.tags.includes('completed-verified'), 'Automation Action: Tag "completed-verified" added');

    const updatedRule = await WorkflowRule.findById(rule._id);
    assert(updatedRule.executionCount >= 1, `Automation Rule executionCount incremented (${updatedRule.executionCount})`);

    // SUMMARY
    console.log('\n====================================================');
    console.log(`📊 TEST RESULTS: ${passed} PASSED | ${failed} FAILED`);
    console.log('====================================================\n');

    await mongoose.disconnect();
    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Test Suite Fatal Error:', err);
    await mongoose.disconnect();
    process.exit(1);
  }
}

runAllTests();
