/**
 * 🔐 usePermissions Hook
 * Smart permission checking in React components
 */

import { useMemo, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  Permission,
  hasPermission,
  canAccessModule,
  getAccessibleModules,
  getUserPermissions,
  getCurrentUser,
  isAdmin as checkIsAdmin,
} from '../utils/permissions';

export function usePermissions() {
  const user = useMemo(() => getCurrentUser(), []);
  const [localPermissions, setLocalPermissions] = useState<Permission[]>(() => getUserPermissions());

  // SMART: If no permissions in localStorage, fetch from API
  const shouldFetchPermissions = !localPermissions || localPermissions.length === 0;
  
  console.log('🔍 usePermissions Debug:', {
    user: user?.name,
    roleId: user?.roleId,
    localPermissionsCount: localPermissions?.length || 0,
    shouldFetch: shouldFetchPermissions,
  });
  
  const { data: fetchedPermissions, isLoading: isLoadingPermissions } = useQuery({
    queryKey: ['user-permissions', user?.id],
    queryFn: async () => {
      if (!user?.roleId) {
        console.log('❌ No roleId found');
        return null;
      }
      
      console.log('🔄 Fetching permissions from API for role:', user.roleId);
      const response = await api.get(`/roles/${user.roleId}`);
      const roleData = response.data.data;
      
      // Extract permissions
      const perms = roleData.permissions || [];
      console.log('✅ Fetched permissions:', perms.length, 'permissions');
      console.log('📋 Permissions:', perms);
      
      // Update localStorage
      const updatedUser = {
        ...user,
        permissions: perms,
      };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      
      return perms;
    },
    enabled: !!user?.roleId && shouldFetchPermissions,
    staleTime: Infinity, // Cache forever
    retry: 2,
  });

  // Update local permissions when fetched
  useEffect(() => {
    if (fetchedPermissions && fetchedPermissions.length > 0) {
      setLocalPermissions(fetchedPermissions);
    }
  }, [fetchedPermissions]);

  const permissions = localPermissions.length > 0 ? localPermissions : (fetchedPermissions || []);

  const can = useMemo(() => {
    return (module: string, action: string) => {
      return hasPermission(permissions, module, action);
    };
  }, [permissions]);

  const canAccess = useMemo(() => {
    return (module: string) => {
      return canAccessModule(permissions, module);
    };
  }, [permissions]);

  const accessibleModules = useMemo(() => {
    return getAccessibleModules(permissions);
  }, [permissions]);

  const isAdmin = useMemo(() => {
    return checkIsAdmin();
  }, []);

  return {
    user,
    permissions,
    can,
    canAccess,
    accessibleModules,
    isAdmin,
  };
}

