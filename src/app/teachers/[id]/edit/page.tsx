"use client";

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/Layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { ArrowLeft, Save, Edit, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { User as Teacher } from '@/lib/types';
import { UserService } from '@/lib/firestore';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

const availableClasses = ['1A', '1B', '1C', '2A', '2B', '2C', '3A', '3B', '3C', '4A', '4B', '4C', '5A', '5B', '5C'];

export default function EditTeacherPage() {
  const router = useRouter();
  const params = useParams();
  const teacherId = params?.id as string;
  
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'teacher' as 'teacher' | 'coordinator',
    assignedClasses: [] as string[]
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (teacherId) {
      loadTeacher();
    }
  }, [teacherId]);

  const loadTeacher = async () => {
    try {
      setInitialLoading(true);
      const teacherData = await UserService.getUserById(teacherId);
      
      if (!teacherData) {
        setNotFound(true);
        toast.error('Teacher not found.');
        return;
      }

      setTeacher(teacherData);
      setFormData({
        name: teacherData.name,
        email: teacherData.email,
        role: teacherData.role,
        assignedClasses: teacherData.assignedClasses || []
      });
      
    } catch (error) {
      console.error('Error loading teacher:', error);
      toast.error('Failed to load teacher details');
      setNotFound(true);
    } finally {
      setInitialLoading(false);
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Full name is required';
    if (!formData.role) newErrors.role = 'Role is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.error('Please check the form for errors.');
      return;
    }

    setLoading(true);

    try {
      const updateData: Partial<Teacher> = {
        name: formData.name.trim(),
        role: formData.role,
        // If role is coordinator, assigned classes should be an empty array
        assignedClasses: formData.role === 'teacher' ? formData.assignedClasses : []
      };

      await UserService.updateUser(teacherId, updateData);
      
      toast.success('Teacher updated successfully!');
      router.push(`/teachers/${teacherId}`);
      
    } catch (error: any) {
      console.error('Error updating teacher:', error);
      toast.error(error.message || 'Failed to update teacher');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };
  
  const handleRoleChange = (value: 'teacher' | 'coordinator') => {
    setFormData(prev => ({ ...prev, role: value }));
    if (errors.role) setErrors(prev => ({ ...prev, role: '' }));
  };
  
  const handleClassToggle = (className: string) => {
    setFormData(prev => {
        const newClasses = prev.assignedClasses.includes(className)
            ? prev.assignedClasses.filter(c => c !== className)
            : [...prev.assignedClasses, className];
        return { ...prev, assignedClasses: newClasses };
    });
  };

  if (initialLoading) {
    return (
      <ProtectedRoute requireRole="coordinator">
        <DashboardLayout>
            {/* Skeleton Loader */}
            <div className="animate-pulse space-y-6">
              <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
              <div className="h-96 bg-gray-200 rounded max-w-2xl"></div>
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
              <h1 className="text-2xl font-bold mb-2">Teacher Not Found</h1>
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
          <div className="flex items-center space-x-4">
             <Button variant="outline" size="sm" asChild>
              <Link href={`/teachers/${teacherId}`}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Details
              </Link>
            </Button>
            <div>
              <h1 className="text-3xl font-bold flex items-center">
                <Edit className="h-8 w-8 mr-3 text-indigo-600" />
                Edit Teacher
              </h1>
              <p className="text-gray-500 mt-1">
                Update details for {teacher.name}
              </p>
            </div>
          </div>

          {/* Form Card */}
          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle>Teacher Information</CardTitle>
              <CardDescription>
                Modify the teacher's details below. Email address cannot be changed.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name *</Label>
                  <Input id="name" name="name" value={formData.name} onChange={handleInputChange} className={errors.name ? 'border-red-500' : ''} disabled={loading} />
                  {errors.name && <p className="text-sm text-red-600">{errors.name}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input id="email" name="email" value={formData.email} disabled />
                  <p className="text-xs text-gray-500">Email cannot be changed.</p>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="role">Role *</Label>
                    <Select value={formData.role} onValueChange={handleRoleChange} disabled={loading}>
                        <SelectTrigger className={errors.role ? 'border-red-500' : ''}>
                            <SelectValue placeholder="Select a role" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="teacher">Classroom Teacher</SelectItem>
                            <SelectItem value="coordinator">SPBT Coordinator</SelectItem>
                        </SelectContent>
                    </Select>
                    {errors.role && <p className="text-sm text-red-600">{errors.role}</p>}
                </div>

                {formData.role === 'teacher' && (
                  <Card className="pt-4 bg-gray-50 dark:bg-gray-800/50">
                    <CardContent>
                        <Label>Assigned Classes</Label>
                        <p className="text-sm text-gray-500 mb-4">Select the classes this teacher will manage.</p>
                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                            {availableClasses.map(className => (
                                <div key={className} className="flex items-center space-x-2">
                                    <Checkbox
                                        id={`class-${className}`}
                                        checked={formData.assignedClasses.includes(className)}
                                        onCheckedChange={() => handleClassToggle(className)}
                                        disabled={loading}
                                    />
                                    <Label htmlFor={`class-${className}`} className="font-normal">{className}</Label>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                  </Card>
                )}

                <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="outline" onClick={() => router.push(`/teachers/${teacherId}`)} disabled={loading}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={loading}>
                        {loading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Saving...
                            </>
                        ) : (
                            <>
                                <Save className="mr-2 h-4 w-4" />
                                Save Changes
                            </>
                        )}
                    </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}