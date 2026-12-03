import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createRedisClient } from '../config/redis.js';
import { verifyAccessToken } from '../utils/tokenUtils.js';
import { User } from '../models/User.js';
import { TenantMember } from '../models/TenantMember.js';
import { setSocketIO } from '../services/socketService.js';
import { config } from '../config/env.js';

// In-memory presence map: projectId -> Map(socketId -> { userId, name, email, avatar, role, lastSeen })
const projectPresence = new Map();

export const setupSocketIO = async (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: [config.clientUrl, 'http://localhost:5173', 'http://localhost:3000'],
      credentials: true,
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
  });

  // Attempt Redis Adapter initialization
  try {
    const pubClient = createRedisClient();
    const subClient = pubClient.duplicate();

    await Promise.race([
      Promise.all([
        new Promise((resolve) => pubClient.once('ready', resolve)),
        new Promise((resolve) => subClient.once('ready', resolve)),
      ]),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Redis timeout')), 2000)),
    ]);

    io.adapter(createAdapter(pubClient, subClient));
    console.log('[Socket.io] Redis adapter connected and enabled for multi-instance clustering');
  } catch (err) {
    console.warn(`[Socket.io] Running in single-instance mode (Redis adapter skipped: ${err.message})`);
  }

  // Socket Authentication Middleware
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        return next(new Error('Authentication error: Token missing'));
      }

      const decoded = verifyAccessToken(token);
      const user = await User.findById(decoded.userId).lean();
      if (!user || user.status !== 'active') {
        return next(new Error('Authentication error: User not found or inactive'));
      }

      socket.user = {
        id: user._id.toString(),
        _id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
      };

      next();
    } catch (err) {
      return next(new Error(`Authentication error: ${err.message}`));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    console.log(`[Socket] Connected: user=${user.name} (${user.id}), socketId=${socket.id}`);

    // Join user's personal room
    socket.join(`user:${user.id}`);

    // Join tenant room
    socket.on('join:tenant', async ({ tenantId }) => {
      if (!tenantId) return;

      // Verify membership
      const membership = await TenantMember.findOne({
        tenantId,
        userId: user.id,
        status: 'active',
      }).lean();

      if (membership) {
        const tenantRoom = `tenant:${tenantId}`;
        socket.join(tenantRoom);
        socket.tenantId = tenantId;
        socket.role = membership.role;
        console.log(`[Socket] User ${user.name} joined tenant room: ${tenantRoom}`);
      }
    });

    // Join project board room & register presence
    socket.on('join:project', async ({ projectId, tenantId }) => {
      if (!projectId) return;

      const projectRoom = `project:${projectId}`;
      socket.join(projectRoom);
      socket.currentProjectId = projectId;

      // Track presence
      if (!projectPresence.has(projectId)) {
        projectPresence.set(projectId, new Map());
      }

      const presenceData = {
        socketId: socket.id,
        userId: user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: socket.role || 'Member',
        joinedAt: new Date().toISOString(),
      };

      projectPresence.get(projectId).set(socket.id, presenceData);

      // Broadcast updated presence to everyone in the project room
      const activeUsers = Array.from(projectPresence.get(projectId).values());
      io.to(projectRoom).emit('presence:updated', {
        projectId,
        users: activeUsers,
      });

      console.log(`[Socket] User ${user.name} joined project ${projectId}. Active: ${activeUsers.length}`);
    });

    // Leave project board room
    socket.on('leave:project', ({ projectId }) => {
      if (!projectId) return;
      const projectRoom = `project:${projectId}`;
      socket.leave(projectRoom);

      if (projectPresence.has(projectId)) {
        projectPresence.get(projectId).delete(socket.id);
        if (projectPresence.get(projectId).size === 0) {
          projectPresence.delete(projectId);
        } else {
          const activeUsers = Array.from(projectPresence.get(projectId).values());
          io.to(projectRoom).emit('presence:updated', {
            projectId,
            users: activeUsers,
          });
        }
      }
      delete socket.currentProjectId;
    });

    // Real-time live cursor / active card viewing
    socket.on('cursor:move', ({ projectId, x, y, activeTaskId }) => {
      if (!projectId) return;
      socket.to(`project:${projectId}`).emit('cursor:moved', {
        userId: user.id,
        name: user.name,
        avatar: user.avatar,
        x,
        y,
        activeTaskId,
      });
    });

    // Disconnect cleanup
    socket.on('disconnect', () => {
      console.log(`[Socket] Disconnected: user=${user.name}, socketId=${socket.id}`);
      if (socket.currentProjectId && projectPresence.has(socket.currentProjectId)) {
        const projectId = socket.currentProjectId;
        const projectMap = projectPresence.get(projectId);
        projectMap.delete(socket.id);

        if (projectMap.size === 0) {
          projectPresence.delete(projectId);
        } else {
          io.to(`project:${projectId}`).emit('presence:updated', {
            projectId,
            users: Array.from(projectMap.values()),
          });
        }
      }
    });
  });

  setSocketIO(io);
  return io;
};
