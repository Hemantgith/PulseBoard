import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user, currentTenant } = useAuth();
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [activeProjectUsers, setActiveProjectUsers] = useState([]);
  const [currentProjectId, setCurrentProjectId] = useState(null);
  const [liveActivities, setLiveActivities] = useState([]);
  const [remoteCursors, setRemoteCursors] = useState({});

  useEffect(() => {
    const token = localStorage.getItem('pulseboard_access_token');
    if (!user || !token) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setIsConnected(false);
      }
      return;
    }

    const socketInstance = io(window.location.origin, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socketInstance.on('connect', () => {
      console.log('[Socket] Connected to real-time server:', socketInstance.id);
      setIsConnected(true);

      if (currentTenant) {
        socketInstance.emit('join:tenant', { tenantId: currentTenant.id });
      }
    });

    socketInstance.on('disconnect', () => {
      console.log('[Socket] Disconnected');
      setIsConnected(false);
    });

    socketInstance.on('presence:updated', ({ projectId, users }) => {
      setActiveProjectUsers(users || []);
    });

    socketInstance.on('activity:created', (activity) => {
      setLiveActivities((prev) => [activity, ...prev.slice(0, 49)]);
    });

    socketInstance.on('cursor:moved', (cursorData) => {
      setRemoteCursors((prev) => ({
        ...prev,
        [cursorData.userId]: {
          ...cursorData,
          lastSeen: Date.now(),
        },
      }));
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, [user, currentTenant?.id]);

  // Handle Project Room Join & Leave
  const joinProject = (projectId) => {
    if (!socket || !projectId || !currentTenant) return;

    if (currentProjectId && currentProjectId !== projectId) {
      socket.emit('leave:project', { projectId: currentProjectId });
    }

    setCurrentProjectId(projectId);
    socket.emit('join:project', { projectId, tenantId: currentTenant.id });
  };

  const leaveProject = (projectId) => {
    if (!socket || !projectId) return;
    socket.emit('leave:project', { projectId });
    if (currentProjectId === projectId) {
      setCurrentProjectId(null);
      setActiveProjectUsers([]);
    }
  };

  const emitCursorMove = (projectId, x, y, activeTaskId = null) => {
    if (!socket || !projectId) return;
    socket.emit('cursor:move', { projectId, x, y, activeTaskId });
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        activeProjectUsers,
        liveActivities,
        remoteCursors,
        joinProject,
        leaveProject,
        emitCursorMove,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
