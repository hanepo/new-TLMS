"use client";

import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireRole?: 'coordinator' | 'teacher';
  allowedRoles?: ('coordinator' | 'teacher')[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  children, 
  requireRole,
  allowedRoles = ['coordinator', 'teacher']
}) => {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        // User not authenticated, redirect to login
        router.push('/');
        return;
      }

      // Check role-based access
      if (requireRole && user.role !== requireRole) {
        // User doesn't have required role, redirect to dashboard
        router.push('/dashboard');
        return;
      }

      // Check if user role is in allowed roles
      if (!allowedRoles.includes(user.role)) {
        // User role not allowed, redirect to dashboard
        router.push('/dashboard');
        return;
      }
    }
  }, [user, loading, router, requireRole, allowedRoles]);

  // Show loading screen while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="text-gray-600 text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  // Don't render children if user is not authenticated or doesn't have access
  if (!user) {
    return null;
  }

  // Check role access
  if (requireRole && user.role !== requireRole) {
    return null;
  }

  if (!allowedRoles.includes(user.role)) {
    return null;
  }

  return <>{children}</>;
};