"use client";

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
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
import { ArrowLeft, Save, Edit } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { Issue } from '@/lib/types';
import { IssueService } from '@/lib/firestore';

// Force dynamic rendering for Firebase
export const dynamic = 'force-dynamic';

export default function EditIssuePage() {
  const router = useRouter();
  const params = useParams();
  const issueId = params?.id as string;
  
  const [issue, setIssue] = useState<Issue | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [formData, setFormData] = useState({
    issueType: 'damaged' as 'lost' | 'damaged' | 'stolen',
    description: '',
    status: 'reported' as 'reported' | 'investigating' | 'resolved' | 'closed',
    resolutionNotes: '',
    replacementCost: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (issueId) {
      loadIssue();
    }
  }, [issueId]);

  const loadIssue = async () => {
    try {
      setInitialLoading(true);
      const issueData = await IssueService.getIssueById(issueId);
      
      if (!issueData) {
        setNotFound(true);
        return;
      }

      setIssue(issueData);
      setFormData({
        issueType: issueData.issueType,
        description: issueData.description,
        status: issueData.status,
        resolutionNotes: issueData.resolutionNotes || '',
        replacementCost: issueData.replacementCost?.toString() || ''
      });
      
    } catch (error) {
      console.error('Error loading issue:', error);
      toast.error('Failed to load issue details');
      setNotFound(true);
    } finally {
      setInitialLoading(false);
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    } else if (formData.description.trim().length < 10) {
      newErrors.description = 'Description must be at least 10 characters';
    }

    if (formData.replacementCost && parseFloat(formData.replacementCost) <= 0) {
      newErrors.replacementCost = 'Replacement cost must be greater than 0';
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
      const updateData: Partial<Issue> = {
        issueType: formData.issueType,
        description: formData.description.trim(),
        status: formData.status,
        resolutionNotes: formData.resolutionNotes.trim() || undefined,
        replacementCost: formData.replacementCost ? parseFloat(formData.replacementCost) : undefined
      };

      await IssueService.updateIssue(issueId, updateData);
      
      toast.success('Issue updated successfully!');
      router.push(`/issues/${issueId}`);
      
    } catch (error: any) {
      console.error('Error updating issue:', error);
      toast.error(error.message || 'Failed to update issue');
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

  if (initialLoading) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="space-y-6">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
              <div className="h-96 bg-gray-200 rounded"></div>
            </div>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  if (notFound || !issue) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="space-y-6">
            <div className="text-center py-12">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Issue Not Found</h1>
              <p className="text-gray-600 mb-6">The requested issue could not be found.</p>
              <Button asChild>
                <Link href="/issues">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Issues
                </Link>
              </Button>
            </div>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center space-x-4">
            <Button variant="outline" size="sm" asChild>
              <Link href={`/issues/${issueId}`}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Issue
              </Link>
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                <Edit className="h-8 w-8 mr-3 text-indigo-600" />
                Edit Issue
              </h1>
              <p className="text-gray-600 mt-1">
                Update issue information and resolution status
              </p>
            </div>
          </div>

          {/* Form */}
          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle>Issue Information</CardTitle>
              <CardDescription>
                Update the issue details and resolution status
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Issue Type */}
                <div className="space-y-2">
                  <Label htmlFor="issueType">Issue Type *</Label>
                  <Select
                    value={formData.issueType}
                    onValueChange={(value: 'lost' | 'damaged' | 'stolen') => handleInputChange('issueType', value)}
                    disabled={loading}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="damaged">Damaged</SelectItem>
                      <SelectItem value="lost">Lost</SelectItem>
                      <SelectItem value="stolen">Stolen</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Status */}
                <div className="space-y-2">
                  <Label htmlFor="status">Status *</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value: 'reported' | 'investigating' | 'resolved' | 'closed') => handleInputChange('status', value)}
                    disabled={loading}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="reported">Reported</SelectItem>
                      <SelectItem value="investigating">Investigating</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    placeholder="Detailed description of the issue..."
                    rows={4}
                    className={errors.description ? 'border-red-500' : ''}
                    disabled={loading}
                  />
                  {errors.description && (
                    <p className="text-sm text-red-600">{errors.description}</p>
                  )}
                </div>

                {/* Resolution Notes */}
                <div className="space-y-2">
                  <Label htmlFor="resolutionNotes">Resolution Notes</Label>
                  <Textarea
                    id="resolutionNotes"
                    value={formData.resolutionNotes}
                    onChange={(e) => handleInputChange('resolutionNotes', e.target.value)}
                    placeholder="Notes about investigation or resolution..."
                    rows={3}
                    disabled={loading}
                  />
                </div>

                {/* Replacement Cost */}
                <div className="space-y-2">
                  <Label htmlFor="replacementCost">Replacement Cost (RM)</Label>
                  <Input
                    id="replacementCost"
                    type="number"
                    step="0.01"
                    value={formData.replacementCost}
                    onChange={(e) => handleInputChange('replacementCost', e.target.value)}
                    placeholder="0.00"
                    min="0"
                    className={errors.replacementCost ? 'border-red-500' : ''}
                    disabled={loading}
                  />
                  {errors.replacementCost && (
                    <p className="text-sm text-red-600">{errors.replacementCost}</p>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex justify-end space-x-4 pt-6">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.push(`/issues/${issueId}`)}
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
                        Updating...
                      </div>
                    ) : (
                      <div className="flex items-center">
                        <Save className="h-4 w-4 mr-2" />
                        Update Issue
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