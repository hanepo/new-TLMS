"use client";

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/Layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, User, Mail, Shield, BookUser, Edit, CalendarDays, CheckCircle, XCircle } from 'lucide-react';
import Link from 'next/link';
import { User as Teacher } from '@/lib/types'; // Renaming User to Teacher for clarity
import { toast } from 'sonner';
import { UserService } from '@/lib/firestore';

// Force dynamic rendering to ensure data is fresh
export const dynamic = 'force-dynamic';

// Utility to format dates safely
const safeFormatDate = (date: any, fallback: string = 'N/A'): string => {
  try {
    if (!date) return fallback;
    let d = date;
    if (d.toDate && typeof d.toDate === 'function') {
      d = d.toDate();
    } else if (typeof d === 'string') {
      d = new Date(d);
    }
    if (d instanceof Date && !isNaN(d.getTime())) {
      return d.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
    }
    return fallback;
  } catch (error) {
    console.error('Date formatting error:', error);
    return fallback;
  }
};


export default function TeacherDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const teacherId = params?.id as string;
  
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (teacherId) {
      loadTeacherDetails();
    } else {
      router.push('/teachers');
    }
  }, [teacherId]);

  const loadTeacherDetails = async () => {
    try {
      setLoading(true);
      const teacherData = await UserService.getUserById(teacherId);
      
      if (!teacherData) {
        setNotFound(true);
        toast.error('Teacher not found.');
        return;
      }

      setTeacher(teacherData);
    } catch (error) {
      console.error('Error loading teacher details:', error);
      toast.error('Failed to load teacher details.');
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <ProtectedRoute requireRole="coordinator">
        <DashboardLayout>
          {/* Loading Skeleton */}
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="h-48 bg-gray-200 rounded"></div>
              <div className="h-48 bg-gray-200 rounded"></div>
            </div>
            <div className="h-64 bg-gray-200 rounded"></div>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  if (notFound || !teacher) {
    return (
      <ProtectedRoute requireRole="coordinator">
        <DashboardLayout>
          <div className="text-center py-12">
            <User className="h-24 w-24 mx-auto text-gray-400 mb-4" />
            <h1 className="text-2xl font-bold">Teacher Not Found</h1>
            <p className="text-gray-600 mb-6">The teacher you are looking for does not exist.</p>
            <Button asChild>
              <Link href="/teachers">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Teachers
              </Link>
            </Button>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute requireRole="coordinator">
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <Button variant="outline" size="icon" asChild>
                <Link href="/teachers">
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </Button>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold flex items-center">
                  {teacher.name}
                </h1>
                <p className="text-gray-500 mt-1">
                  Details and information for this teacher.
                </p>
              </div>
            </div>
            <Button asChild>
              <Link href={`/teachers/${teacher.id}/edit`}>
                <Edit className="h-4 w-4 mr-2" />
                Edit Teacher
              </Link>
            </Button>
          </div>

          {/* Teacher Information */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center"><User className="mr-2 h-5 w-5 text-indigo-600"/> Personal Information</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <p className="text-sm font-medium text-gray-500">Full Name</p>
                            <p className="text-lg">{teacher.name}</p>
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-500">Email Address</p>
                            <p className="text-lg">{teacher.email}</p>
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-500">Role</p>
                            <Badge variant={teacher.role === 'coordinator' ? 'default' : 'secondary'}>
                                <Shield className="mr-1 h-3 w-3" />
                                {teacher.role === 'coordinator' ? 'SPBT Coordinator' : 'Classroom Teacher'}
                            </Badge>
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-500">Account Status</p>
                             <Badge variant={teacher.isActive ? 'default' : 'destructive'} className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 hover:bg-green-100">
                                {teacher.isActive ? <CheckCircle className="mr-1 h-3 w-3 text-green-600"/> : <XCircle className="mr-1 h-3 w-3"/>}
                                {teacher.isActive ? "Active" : "Inactive"}
                            </Badge>
                        </div>
                    </CardContent>
                </Card>
                
                {teacher.role === 'teacher' && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center"><BookUser className="mr-2 h-5 w-5 text-indigo-600"/> Class Assignments</CardTitle>
                            <CardDescription>Classes managed by this teacher.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {teacher.assignedClasses && teacher.assignedClasses.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {teacher.assignedClasses.map((className) => (
                                        <Badge key={className} variant="outline" className="text-lg py-1 px-3">
                                            {className}
                                        </Badge>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-gray-500">No classes assigned.</p>
                            )}
                        </CardContent>
                    </Card>
                )}
            </div>
            
            <div className="lg:col-span-1">
                 <Card>
                    <CardHeader>
                         <CardTitle className="flex items-center"><CalendarDays className="mr-2 h-5 w-5 text-indigo-600"/> System Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <p className="text-sm font-medium text-gray-500">Date Created</p>
                            <p>{safeFormatDate(teacher.createdAt)}</p>
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-500">Last Updated</p>
                            <p>{safeFormatDate(teacher.updatedAt)}</p>
                        </div>
                         <div>
                            <p className="text-sm font-medium text-gray-500">Teacher ID</p>
                            <p className="font-mono text-xs break-all">{teacher.id}</p>
                        </div>
                    </CardContent>
                </Card>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}