import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import { connectDB } from './config/db.js';
import { setupSocketIO } from './sockets/socketHandler.js';
import { startAutomationWorker } from './queues/worker.js';
import { errorHandler } from './middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDistPath = path.resolve(__dirname, '../../frontend/dist');

// Route Imports
import authRoutes from './routes/authRoutes.js';
import tenantRoutes from './routes/tenantRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import workflowRoutes from './routes/workflowRoutes.js';
import activityRoutes from './routes/activityRoutes.js';

const app = express();
const server = http.createServer(app);

// Global Middlewares
app.use(
  cors({
    origin: [config.clientUrl, 'http://localhost:5173', 'http://localhost:3000'],
    credentials: true,
  })
);
app.use(express.json());

// Health Check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'PulseBoard Core API',
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/tenants', tenantRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/workflows', workflowRoutes);
app.use('/api/activities', activityRoutes);

// Serve built frontend assets in production if available
if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io') || req.path === '/health') {
      return next();
    }
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
}

// Centralized Error Handling
app.use(errorHandler);

// Server bootstrap
const startServer = async () => {
  try {
    // 1. Connect MongoDB
    await connectDB();

    // 2. Setup Socket.io with Redis Adapter
    await setupSocketIO(server);

    // 3. Start BullMQ Worker
    startAutomationWorker();

    // 4. Start HTTP Server
    server.listen(config.port, () => {
      console.log(`================================================`);
      console.log(`🚀 PulseBoard Backend running on port ${config.port}`);
      console.log(`📡 Real-time Socket.io active on ws://localhost:${config.port}`);
      console.log(`⚙️  Environment: ${config.nodeEnv}`);
      console.log(`================================================`);
    });
  } catch (err) {
    console.error('Fatal Server Startup Error:', err);
    process.exit(1);
  }
};

startServer();

export { app, server };
