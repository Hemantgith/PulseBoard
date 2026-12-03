import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export const ROLE_LEVELS = {
  Owner: 4,
  Admin: 3,
  Member: 2,
  Viewer: 1,
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [currentTenant, setCurrentTenant] = useState(null);
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Initialize session from token
  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('pulseboard_access_token');
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const res = await api.get('/auth/me');
        setUser(res.data.user);
        setTenants(res.data.tenants || []);

        const savedTenantId = localStorage.getItem('pulseboard_tenant_id');
        const active = res.data.tenants?.find((t) => t.id === savedTenantId) || res.data.tenants?.[0];
        if (active) {
          setCurrentTenant(active);
          localStorage.setItem('pulseboard_tenant_id', active.id);
        }
      } catch (err) {
        console.warn('Session expired or invalid:', err.message);
        logout();
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (email, password, tenantId = null) => {
    setError(null);
    try {
      const res = await api.post('/auth/login', { email, password, tenantId });
      const { user, currentTenant, tenants, tokens } = res.data;

      localStorage.setItem('pulseboard_access_token', tokens.accessToken);
      localStorage.setItem('pulseboard_refresh_token', tokens.refreshToken);
      localStorage.setItem('pulseboard_tenant_id', currentTenant.id);

      setUser(user);
      setCurrentTenant(currentTenant);
      setTenants(tenants);
      return res.data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const register = async (name, email, password, organizationName) => {
    setError(null);
    try {
      const res = await api.post('/auth/register', { name, email, password, organizationName });
      const { user, tenant, tokens } = res.data;

      localStorage.setItem('pulseboard_access_token', tokens.accessToken);
      localStorage.setItem('pulseboard_refresh_token', tokens.refreshToken);
      localStorage.setItem('pulseboard_tenant_id', tenant.id);

      setUser(user);
      setCurrentTenant(tenant);
      setTenants([tenant]);
      return res.data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const switchTenant = async (targetTenantId) => {
    try {
      const res = await api.post('/auth/switch-tenant', { targetTenantId });
      const { currentTenant: newTenant, tokens } = res.data;

      localStorage.setItem('pulseboard_access_token', tokens.accessToken);
      localStorage.setItem('pulseboard_refresh_token', tokens.refreshToken);
      localStorage.setItem('pulseboard_tenant_id', newTenant.id);

      setCurrentTenant(newTenant);
      window.location.reload(); // Refresh state cleanly
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const logout = () => {
    localStorage.removeItem('pulseboard_access_token');
    localStorage.removeItem('pulseboard_refresh_token');
    localStorage.removeItem('pulseboard_tenant_id');
    setUser(null);
    setCurrentTenant(null);
    setTenants([]);
  };

  // RBAC Permission Helpers
  const role = currentTenant?.role || 'Viewer';
  const roleLevel = ROLE_LEVELS[role] || 1;

  const canEditTasks = roleLevel >= ROLE_LEVELS.Member;
  const canManageWorkflows = roleLevel >= ROLE_LEVELS.Admin;
  const canManageMembers = roleLevel >= ROLE_LEVELS.Admin;
  const isOwner = roleLevel === ROLE_LEVELS.Owner;

  return (
    <AuthContext.Provider
      value={{
        user,
        currentTenant,
        tenants,
        role,
        roleLevel,
        canEditTasks,
        canManageWorkflows,
        canManageMembers,
        isOwner,
        loading,
        error,
        login,
        register,
        switchTenant,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
