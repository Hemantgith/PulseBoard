# ⚡ PulseBoard

> Multi-Tenant SaaS Project Management Platform with Real-Time Collaboration & BullMQ Workflow Automation.

Built with **React.js**, **Node.js + Express.js**, **MongoDB (Mongoose)**, **Redis**, **Socket.io** (with `@socket.io/redis-adapter`), **BullMQ**, and **JWT**.

---

## 🚀 Key Features

### 1. Multi-Tenancy & Strict RBAC Isolation
- **Tenant Scoping**: All resources (Projects, Tasks, Workflow Rules, Activity Logs) are strictly scoped to a `tenantId`.
- **RBAC Roles**:
  - `Owner`: Full access, billing, organization settings, role promotions.
  - `Admin`: Manage projects, workflow automations, invite & manage members.
  - `Member`: Create/edit assigned and team tasks, move Kanban cards, add tags.
  - `Viewer`: Strict read-only access (UI controls automatically disabled).
- **Zero Cross-Tenant Leakage**: Enforced by custom Express middleware (`requireTenant`, `requireRole`, `requireMinRole`) preventing cross-tenant access even with valid tokens for other tenants.

### 2. Real-Time Collaboration Layer
- **Socket.io + Redis Adapter**: Clustered WebSocket broadcasting across horizontal server instances via `@socket.io/redis-adapter`.
- **Live Board Sync**: Automatic updates for task creation, drag-and-drop movements, field edits, and deletions.
- **Live Presence & Cursors**: Avatars showing active collaborators currently viewing each project board.

### 3. Asynchronous BullMQ Automation Engine
- **Decoupled Job Queue**: Asynchronous processing powered by BullMQ and Redis, keeping API response times near instantaneous.
- **Trigger → Condition → Action Architecture**:
  - **Triggers**: `TASK_STATUS_CHANGED`, `TASK_PRIORITY_CHANGED`, `TASK_CREATED`, `TASK_ASSIGNED`.
  - **Conditions**: `equals`, `not_equals`, `contains`, `in`, etc.
  - **Actions**: `UPDATE_FIELD`, `MOVE_TASK`, `ADD_TAG`, `ASSIGN_USER`, `LOG_ACTIVITY`.
- **Live Sync on Automation**: Real-time broadcasts notify connected users when rules execute.

---

## 🛠️ Quick Start

### 1. Start MongoDB & Redis (via Docker Compose)
```bash
docker-compose up -d
```

### 2. Seed Demo Database
```bash
npm run seed
```
This sets up two isolated tenants (**Acme Corp** and **Nexus Tech Labs**) and 5 test accounts:
- `owner@acme.com` / `Password123!` (Owner)
- `admin@acme.com` / `Password123!` (Admin)
- `member@acme.com` / `Password123!` (Member)
- `viewer@acme.com` / `Password123!` (Viewer)
- `owner@nexus.com` / `Password123!` (Owner of isolated Nexus Org)

### 3. Run Backend & Frontend Concurrently
```bash
npm run dev
```
- Backend runs on: `http://localhost:5000`
- Frontend runs on: `http://localhost:5173`

---

## 🚢 Production Deployment Options

### Option A: Complete Docker Compose Production Stack
To deploy the entire production stack (MongoDB + Redis + Express Backend + Nginx Reverse Proxy Frontend on port 80):
```bash
docker-compose -f docker-compose.prod.yml up -d --build
```

### Option B: Cloud PaaS Deployment (Render, Railway, Fly.io, AWS)
PulseBoard includes a root multi-stage [`Dockerfile`](file:///c:/Users/katam/Desktop/PulseBoard/Dockerfile) that builds the React frontend and packages it inside the Node.js Express production server:
1. Connect your repository to **Render**, **Railway**, or **Fly.io**.
2. For **Render**, use the included [`render.yaml`](file:///c:/Users/katam/Desktop/PulseBoard/render.yaml) Blueprint to automatically provision MongoDB, Redis, and the Web Service.
3. Configure environment variables using [`.env.production.example`](file:///c:/Users/katam/Desktop/PulseBoard/.env.production.example).

---

## 🧪 Running Automated Tests

Run the multi-tenant isolation, RBAC permissions, and BullMQ workflow engine test suite:
```bash
npm run test:backend
```
