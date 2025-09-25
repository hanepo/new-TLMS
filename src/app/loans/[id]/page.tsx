"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/Layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, GraduationCap, Calendar, Clock, User, BookOpen, RotateCcw, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { LoanWithDetails } from '@/lib/types';
import { toast } from 'sonner';
import { LoanService, StudentService, TextbookService, UserService } from '@/lib/firestore';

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

export default function LoanDetailsPage() {
  const params = useParams();
  const loanId = params?.id as string;
  
  const [loan, setLoan] = useState<LoanWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (loanId) {
      loadLoanDetails();
    }
  }, [loanId]);

  const loadLoanDetails = async () => {
    try {
      setLoading(true);
      
      // Get loan from Firestore
      const loanData = await LoanService.getLoanById(loanId);
      
      if (!loanData) {
        setNotFound(true);
        return;
      }

      // Get related data
      const [student, textbook, issuedByUser] = await Promise.all([
        StudentService.getStudentById(loanData.studentId),
        TextbookService.getTextbookById(loanData.textbookId),
        UserService.getUserById(loanData.issuedBy)
      ]);

      if (student && textbook && issuedByUser) {
        const returnedByUser = loanData.returnedBy ? 
          await UserService.getUserById(loanData.returnedBy) : undefined;

        setLoan({
          ...loanData,
          student,
          textbook,
          issuedByUser,
          returnedByUser: returnedByUser || undefined
        });
      } else {
        setNotFound(true);
      }
      
    } catch (error) {
      console.error('Error loading loan details:', error);
      toast.error('Failed to load loan details');
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'borrowed':
        return { text: 'Active', variant: 'default' as const };
      case 'returned':
        return { text: 'Returned', variant: 'secondary' as const };
      case 'overdue':
        return { text: 'Overdue', variant: 'destructive' as const };
      case 'lost':
        return { text: 'Lost', variant: 'destructive' as const };
      default:
        return { text: status, variant: 'default' as const };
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

  if (notFound || !loan) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="space-y-6">
            <div className="text-center py-12">
              <GraduationCap className="h-24 w-24 mx-auto text-gray-400 mb-4" />
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Loan Not Found</h1>
              <p className="text-gray-600 mb-6">The requested loan could not be found.</p>
              <Button asChild>
                <Link href="/loans">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Loans
                </Link>
              </Button>
            </div>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  const statusBadge = getStatusBadge(loan.status);

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center space-x-4">
            <Button variant="outline" size="sm" asChild>
              <Link href="/loans">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Loans
              </Link>
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                <GraduationCap className="h-8 w-8 mr-3 text-indigo-600" />
                Loan Details
              </h1>
              <p className="text-gray-600 mt-1">
                Complete information about this textbook loan
              </p>
            </div>
          </div>

          {/* Loan Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Student Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <User className="h-5 w-5 mr-2" />
                  Student Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-gray-500">Student Name</p>
                  <p className="font-medium">{loan.student.name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Student ID</p>
                  <p className="font-mono">{loan.student.studentId}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Class</p>
                  <Badge variant="outline">{loan.student.class}</Badge>
                </div>
                {loan.student.contactNumber && (
                  <div>
                    <p className="text-sm text-gray-500">Contact</p>
                    <p>{loan.student.contactNumber}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Textbook Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BookOpen className="h-5 w-5 mr-2" />
                  Textbook Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-gray-500">Title</p>
                  <p className="font-medium">{loan.textbook.title}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">ISBN</p>
                  <p className="font-mono">{loan.textbook.isbn}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Subject & Level</p>
                  <div className="flex space-x-2">
                    <Badge variant="outline">{loan.textbook.subject}</Badge>
                    <Badge variant="secondary">{loan.textbook.level}</Badge>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Publisher</p>
                  <p>{loan.textbook.publisher}</p>
                </div>
              </CardContent>
            </Card>

            {/* Loan Status */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Clock className="h-5 w-5 mr-2" />
                  Loan Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-gray-500">Status</p>
                  <Badge variant={statusBadge.variant}>{statusBadge.text}</Badge>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Borrowed Date</p>
                  <p className="flex items-center">
                    <Calendar className="h-4 w-4 mr-1 text-gray-400" />
                    {safeFormatDate(loan.borrowDate)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Due Date</p>
                  <p className="flex items-center">
                    <Clock className="h-4 w-4 mr-1 text-gray-400" />
                    {safeFormatDate(loan.expectedReturnDate)}
                  </p>
                </div>
                {loan.actualReturnDate && (
                  <div>
                    <p className="text-sm text-gray-500">Actual Return Date</p>
                    <p className="flex items-center text-green-600">
                      <RotateCcw className="h-4 w-4 mr-1" />
                      {safeFormatDate(loan.actualReturnDate)}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Detailed Information */}
          <Card>
            <CardHeader>
              <CardTitle>Loan Details</CardTitle>
              <CardDescription>
                Complete loan transaction information
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-500">Condition When Borrowed</p>
                    <p className="capitalize font-medium">{loan.conditionWhenBorrowed}</p>
                  </div>
                  {loan.conditionWhenReturned && (
                    <div>
                      <p className="text-sm text-gray-500">Condition When Returned</p>
                      <p className="capitalize font-medium">{loan.conditionWhenReturned}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-gray-500">Issued By</p>
                    <p className="font-medium">{loan.issuedByUser.name}</p>
                    <p className="text-sm text-gray-500">{loan.issuedByUser.email}</p>
                  </div>
                  {loan.returnedByUser && (
                    <div>
                      <p className="text-sm text-gray-500">Returned By</p>
                      <p className="font-medium">{loan.returnedByUser.name}</p>
                      <p className="text-sm text-gray-500">{loan.returnedByUser.email}</p>
                    </div>
                  )}
                </div>
                
                <div className="space-y-4">
                  {loan.notes && (
                    <div>
                      <p className="text-sm text-gray-500">Notes</p>
                      <p className="text-gray-900">{loan.notes}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-gray-500">Loan Created</p>
                    <p>{safeFormatDate(loan.createdAt)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Last Updated</p>
                    <p>{safeFormatDate(loan.updatedAt)}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          {loan.status === 'borrowed' && (
            <Card>
              <CardHeader>
                <CardTitle>Available Actions</CardTitle>
                <CardDescription>
                  Actions you can perform on this loan
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex space-x-4">
                  <Button asChild className="bg-green-600 hover:bg-green-700">
                    <Link href={`/loans/return?loanId=${loan.id}`}>
                      <RotateCcw className="h-4 w-4 mr-2" />
                      Process Return
                    </Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href={`/issues/report?loanId=${loan.id}`}>
                      <AlertTriangle className="h-4 w-4 mr-2" />
                      Report Issue
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}