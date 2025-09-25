"use client";

import React, { useState } from 'react';

// Force dynamic rendering for Firebase
export const dynamic = 'force-dynamic';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/Layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { UserPlus, ArrowLeft, Save } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { Student } from '@/lib/types';
import { StudentService } from '@/lib/firestore';

const classes = [
  { value: '1A', label: '1A - Form 1' },
  { value: '1B', label: '1B - Form 1' },
  { value: '1C', label: '1C - Form 1' },
  { value: '2A', label: '2A - Form 2' },
  { value: '2B', label: '2B - Form 2' },
  { value: '2C', label: '2C - Form 2' },
  { value: '3A', label: '3A - Form 3' },
  { value: '3B', label: '3B - Form 3' },
  { value: '3C', label: '3C - Form 3' },
  { value: '4A', label: '4A - Form 4' },
  { value: '4B', label: '4B - Form 4' },
  { value: '4C', label: '4C - Form 4' },
  { value: '5A', label: '5A - Form 5' },
  { value: '5B', label: '5B - Form 5' },
  { value: '5C', label: '5C - Form 5' }
];

export default function AddStudentPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    studentId: '',
    class: '',
    contactNumber: '',
    parentContact: '',
    address: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Student name is required';
    }

    if (!formData.studentId.trim()) {
      newErrors.studentId = 'Student ID is required';
    } else if (!/^S\d{7}$/.test(formData.studentId.trim())) {
      newErrors.studentId = 'Student ID must be in format S followed by 7 digits (e.g., S2024001)';
    }

    if (!formData.class) {
      newErrors.class = 'Class selection is required';
    }

    if (formData.contactNumber && !/^01\d-\d{7,8}$/.test(formData.contactNumber.trim())) {
      newErrors.contactNumber = 'Contact number must be in format 01X-XXXXXXX';
    }

    if (formData.parentContact && !/^01\d-\d{7,8}$/.test(formData.parentContact.trim())) {
      newErrors.parentContact = 'Parent contact must be in format 01X-XXXXXXX';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error('Please fix the form errors before submitting');
      return;
    }

    setLoading(true);

    try {
      // Get form level from class
      const level = `Form ${formData.class.charAt(0)}`;

      const studentData: Omit<Student, 'id' | 'createdAt' | 'updatedAt'> = {
        name: formData.name.trim(),
        studentId: formData.studentId.trim().toUpperCase(),
        class: formData.class,
        level,
        contactNumber: formData.contactNumber.trim() || undefined,
        parentContact: formData.parentContact.trim() || undefined,
        address: formData.address.trim() || undefined,
        isActive: true
      };

      // Save to Firestore
      await StudentService.createStudent(studentData);
      
      toast.success('Student added successfully!');
      router.push('/students');
      
    } catch (error: any) {
      console.error('Error adding student:', error);
      toast.error(error.message || 'Failed to add student');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (name: string, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center space-x-4">
            <Button variant="outline" size="sm" asChild>
              <Link href="/students">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Students
              </Link>
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                <UserPlus className="h-8 w-8 mr-3 text-indigo-600" />
                Add New Student
              </h1>
              <p className="text-gray-600 mt-1">
                Register a new student in the system
              </p>
            </div>
          </div>

          {/* Form */}
          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle>Student Information</CardTitle>
              <CardDescription>
                Enter the student's details below. Fields marked with * are required.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Name */}
                <div className="space-y-2">
                  <Label htmlFor="name">Student Name *</Label>
                  <Input
                    id="name"
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    placeholder="Enter full name (e.g., Ahmad bin Ali Rahman)"
                    className={errors.name ? 'border-red-500' : ''}
                    disabled={loading}
                  />
                  {errors.name && (
                    <p className="text-sm text-red-600">{errors.name}</p>
                  )}
                </div>

                {/* Student ID */}
                <div className="space-y-2">
                  <Label htmlFor="studentId">Student ID *</Label>
                  <Input
                    id="studentId"
                    type="text"
                    value={formData.studentId}
                    onChange={(e) => handleInputChange('studentId', e.target.value.toUpperCase())}
                    placeholder="S2024001"
                    className={errors.studentId ? 'border-red-500' : ''}
                    disabled={loading}
                  />
                  {errors.studentId && (
                    <p className="text-sm text-red-600">{errors.studentId}</p>
                  )}
                  <p className="text-xs text-gray-500">
                    Format: S followed by 7 digits (e.g., S2024001)
                  </p>
                </div>

                {/* Class */}
                <div className="space-y-2">
                  <Label htmlFor="class">Class *</Label>
                  <Select
                    value={formData.class}
                    onValueChange={(value) => handleInputChange('class', value)}
                    disabled={loading}
                  >
                    <SelectTrigger className={errors.class ? 'border-red-500' : ''}>
                      <SelectValue placeholder="Select a class" />
                    </SelectTrigger>
                    <SelectContent>
                      {classes.map((cls) => (
                        <SelectItem key={cls.value} value={cls.value}>
                          {cls.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.class && (
                    <p className="text-sm text-red-600">{errors.class}</p>
                  )}
                </div>

                {/* Contact Numbers */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="contactNumber">Student Contact</Label>
                    <Input
                      id="contactNumber"
                      type="text"
                      value={formData.contactNumber}
                      onChange={(e) => handleInputChange('contactNumber', e.target.value)}
                      placeholder="012-3456789"
                      className={errors.contactNumber ? 'border-red-500' : ''}
                      disabled={loading}
                    />
                    {errors.contactNumber && (
                      <p className="text-sm text-red-600">{errors.contactNumber}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="parentContact">Parent/Guardian Contact</Label>
                    <Input
                      id="parentContact"
                      type="text"
                      value={formData.parentContact}
                      onChange={(e) => handleInputChange('parentContact', e.target.value)}
                      placeholder="012-9876543"
                      className={errors.parentContact ? 'border-red-500' : ''}
                      disabled={loading}
                    />
                    {errors.parentContact && (
                      <p className="text-sm text-red-600">{errors.parentContact}</p>
                    )}
                  </div>
                </div>

                {/* Address */}
                <div className="space-y-2">
                  <Label htmlFor="address">Home Address</Label>
                  <Textarea
                    id="address"
                    value={formData.address}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    placeholder="Enter home address"
                    rows={3}
                    disabled={loading}
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex justify-end space-x-4 pt-6">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.push('/students')}
                    disabled={loading}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-700"
                    disabled={loading}
                  >
                    {loading ? (
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Adding Student...
                      </div>
                    ) : (
                      <div className="flex items-center">
                        <Save className="h-4 w-4 mr-2" />
                        Add Student
                      </div>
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