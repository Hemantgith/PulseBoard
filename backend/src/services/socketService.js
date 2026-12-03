let ioInstance = null;

export const setSocketIO = (io) => {
  ioInstance = io;
};

export const getSocketIO = () => ioInstance;

export const emitToTenant = (tenantId, event, data) => {
  if (!ioInstance) return;
  const room = `tenant:${tenantId.toString()}`;
  ioInstance.to(room).emit(event, data);
};

export const emitToProject = (tenantId, projectId, event, data) => {
  if (!ioInstance) return;
  const room = `project:${projectId.toString()}`;
  ioInstance.to(room).emit(event, data);
};

export const emitToUser = (userId, event, data) => {
  if (!ioInstance) return;
  const room = `user:${userId.toString()}`;
  ioInstance.to(room).emit(event, data);
};
