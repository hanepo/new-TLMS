"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/Layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, AlertTriangle, Edit, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { IssueWithDetails } from '@/lib/types';
import { toast } from 'sonner';
import { IssueService, LoanService, StudentService, TextbookService, UserService } from '@/lib/firestore';

// Force dynamic rendering for Firebase
export const dynamic = 'force-dynamic';

// Safe date formatting utility
const safeFormatDate = (date: any, fallback: string = 'N/A'): string => {
  try {
    if (!date) return fallback;
    if (date.toDate && typeof date.toDate === 'function') {
      date = date.toDate();
    }
    if (typeof date === 'string') {
      date = new Date(date);
    }
    if (date instanceof Date && !isNaN(date.getTime())) {
      return date.toLocaleDateString('en-US', { 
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

export default function IssueDetailsPage() {
  const params = useParams();
  const issueId = params?.id as string;
  
  const [issue, setIssue] = useState<IssueWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (issueId) {
      loadIssueDetails();
    }
  }, [issueId]);

  const loadIssueDetails = async () => {
    try {
      setLoading(true);
      
      // Get issue from Firestore
      const issueData = await IssueService.getIssueById(issueId);
      
      if (!issueData) {
        setNotFound(true);
        return;
      }

      // Get related data
      const [loan, student, textbook, reportedByUser] = await Promise.all([
        LoanService.getLoanById(issueData.loanId),
        StudentService.getStudentById(issueData.studentId),
        TextbookService.getTextbookById(issueData.textbookId),
        UserService.getUserById(issueData.reportedBy)
      ]);

      if (loan && student && textbook && reportedByUser) {
        const resolvedByUser = issueData.resolvedBy ? 
          await UserService.getUserById(issueData.resolvedBy) : undefined;

        setIssue({
          ...issueData,
          loan,
          student,
          textbook,
          reportedByUser,
          resolvedByUser: resolvedByUser || undefined
        });
      } else {
        setNotFound(true);
      }
      
    } catch (error) {
      console.error('Error loading issue details:', error);
      toast.error('Failed to load issue details');
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'reported':
        return { text: 'Reported', variant: 'outline' as const, color: 'bg-yellow-100 text-yellow-800' };
      case 'investigating':
        return { text: 'Investigating', variant: 'default' as const, color: 'bg-blue-100 text-blue-800' };
      case 'resolved':
        return { text: 'Resolved', variant: 'secondary' as const, color: 'bg-green-100 text-green-800' };
      case 'closed':
        return { text: 'Closed', variant: 'secondary' as const, color: 'bg-gray-100 text-gray-800' };
      default:
        return { text: status, variant: 'default' as const, color: 'bg-gray-100 text-gray-800' };
    }
  };

  const getIssueTypeColor = (type: string) => {
    switch (type) {
      case 'lost':
        return 'bg-red-100 text-red-800';
      case 'damaged':
        return 'bg-yellow-100 text-yellow-800';
      case 'stolen':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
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
              <AlertTriangle className="h-24 w-24 mx-auto text-gray-400 mb-4" />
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

  const statusBadge = getStatusBadge(issue.status);

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button variant="outline" size="sm" asChild>
                <Link href="/issues">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Issues
                </Link>
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                  <AlertTriangle className="h-8 w-8 mr-3 text-red-600" />
                  Issue Details
                </h1>
                <p className="text-gray-600 mt-1">
                  Complete information about this textbook issue
                </p>
              </div>
            </div>
            <div className="flex space-x-2">
              <Button asChild variant="outline">
                <Link href={`/issues/${issue.id}/edit`}>
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Issue
                </Link>
              </Button>
              {(issue.status === 'reported' || issue.status === 'investigating') && (
                <Button className="bg-green-600 hover:bg-green-700">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Mark as Resolved
                </Button>
              )}
            </div>
          </div>

          {/* Issue Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Issue Information */}
            <Card>
              <CardHeader>
                <CardTitle>Issue Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500">Issue Type</p>
                  <Badge className={`${getIssueTypeColor(issue.issueType)}`}>
                    {issue.issueType.charAt(0).toUpperCase() + issue.issueType.slice(1)}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Status</p>
                  <Badge variant={statusBadge.variant}>{statusBadge.text}</Badge>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Reported Date</p>
                  <p>{safeFormatDate(issue.reportedDate)}</p>
                </div>
                {issue.resolvedDate && (
                  <div>
                    <p className="text-sm text-gray-500">Resolved Date</p>
                    <p className="text-green-600">{safeFormatDate(issue.resolvedDate)}</p>
                  </div>
                )}
                {issue.replacementCost && (
                  <div>
                    <p className="text-sm text-gray-500">Replacement Cost</p>
                    <p className="font-medium text-lg">RM {issue.replacementCost.toFixed(2)}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Student & Textbook */}
            <Card>
              <CardHeader>
                <CardTitle>Affected Items</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500">Student</p>
                  <p className="font-medium">{issue.student.name}</p>
                  <p className="text-sm text-gray-600">{issue.student.studentId} • {issue.student.class}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Textbook</p>
                  <p className="font-medium">{issue.textbook.title}</p>
                  <p className="text-sm text-gray-600">{issue.textbook.subject} • {issue.textbook.level}</p>
                  <p className="text-xs text-gray-500">ISBN: {issue.textbook.isbn}</p>
                </div>
              </CardContent>
            </Card>

            {/* Personnel */}
            <Card>
              <CardHeader>
                <CardTitle>Personnel Involved</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500">Reported By</p>
                  <p className="font-medium">{issue.reportedByUser.name}</p>
                  <p className="text-sm text-gray-600">{issue.reportedByUser.email}</p>
                </div>
                {issue.resolvedByUser && (
                  <div>
                    <p className="text-sm text-gray-500">Resolved By</p>
                    <p className="font-medium">{issue.resolvedByUser.name}</p>
                    <p className="text-sm text-gray-600">{issue.resolvedByUser.email}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Description and Notes */}
          <Card>
            <CardHeader>
              <CardTitle>Issue Description</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500 mb-2">Description</p>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-gray-900">{issue.description}</p>
                  </div>
                </div>
                
                {issue.resolutionNotes && (
                  <div>
                    <p className="text-sm text-gray-500 mb-2">Resolution Notes</p>
                    <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                      <p className="text-green-900">{issue.resolutionNotes}</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}