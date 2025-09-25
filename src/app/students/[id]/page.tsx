"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/Layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Users, BookOpen, Edit } from 'lucide-react';
import Link from 'next/link';
import { Student, LoanWithDetails } from '@/lib/types';
import { toast } from 'sonner';
import { StudentService, LoanService, TextbookService, UserService } from '@/lib/firestore';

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
        month: 'short', 
        day: 'numeric' 
      });
    }
    return fallback;
  } catch (error) {
    console.error('Date formatting error:', error);
    return fallback;
  }
};

export default function StudentDetailsPage() {
  const params = useParams();
  const studentId = params?.id as string;
  
  const [student, setStudent] = useState<Student | null>(null);
  const [studentLoans, setStudentLoans] = useState<LoanWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (studentId) {
      loadStudentDetails();
    }
  }, [studentId]);

  const loadStudentDetails = async () => {
    try {
      setLoading(true);
      
      // Get student from Firestore
      const studentData = await StudentService.getStudentById(studentId);
      
      if (!studentData) {
        setNotFound(true);
        return;
      }

      setStudent(studentData);

      // Get student's loans
      const loans = await LoanService.getStudentLoans(studentId);
      
      // Get details for each loan
      const loansWithDetails: LoanWithDetails[] = [];
      for (const loan of loans) {
        try {
          const [textbook, issuedByUser] = await Promise.all([
            TextbookService.getTextbookById(loan.textbookId),
            UserService.getUserById(loan.issuedBy)
          ]);
          
          if (textbook && issuedByUser) {
            loansWithDetails.push({
              ...loan,
              student: studentData,
              textbook,
              issuedByUser,
              returnedByUser: loan.returnedBy ? (await UserService.getUserById(loan.returnedBy)) || undefined : undefined
            });
          }
        } catch (err) {
          console.error('Error loading loan details:', err);
        }
      }
      
      setStudentLoans(loansWithDetails);
      
    } catch (error) {
      console.error('Error loading student details:', error);
      toast.error('Failed to load student details');
      setNotFound(true);
    } finally {
      setLoading(false);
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

  if (notFound || !student) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="space-y-6">
            <div className="text-center py-12">
              <Users className="h-24 w-24 mx-auto text-gray-400 mb-4" />
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Student Not Found</h1>
              <p className="text-gray-600 mb-6">The requested student could not be found.</p>
              <Button asChild>
                <Link href="/students">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Students
                </Link>
              </Button>
            </div>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  const activeLoans = studentLoans.filter(loan => loan.status === 'borrowed');
  const totalLoans = studentLoans.length;

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button variant="outline" size="sm" asChild>
                <Link href="/students">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Students
                </Link>
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                  <Users className="h-8 w-8 mr-3 text-indigo-600" />
                  {student.name}
                </h1>
                <p className="text-gray-600 mt-1">
                  Student details and loan history
                </p>
              </div>
            </div>
            <Button asChild>
              <Link href={`/students/${student.id}/edit`}>
                <Edit className="h-4 w-4 mr-2" />
                Edit Student
              </Link>
            </Button>
          </div>

          {/* Student Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500">Full Name</p>
                  <p className="font-medium text-lg">{student.name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Student ID</p>
                  <p className="font-mono text-lg">{student.studentId}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Class & Level</p>
                  <div className="flex space-x-2">
                    <Badge variant="outline">{student.class}</Badge>
                    <Badge variant="secondary">{student.level}</Badge>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Status</p>
                  <Badge variant={student.isActive ? "default" : "secondary"}>
                    {student.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Contact Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500">Student Contact</p>
                  <p>{student.contactNumber || 'Not provided'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Parent/Guardian Contact</p>
                  <p>{student.parentContact || 'Not provided'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Home Address</p>
                  <p>{student.address || 'Not provided'}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Loan Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Loans</CardTitle>
                <BookOpen className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{activeLoans.length}</div>
                <p className="text-xs text-muted-foreground">Currently borrowed</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Loans</CardTitle>
                <BookOpen className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalLoans}</div>
                <p className="text-xs text-muted-foreground">All time</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Returned</CardTitle>
                <BookOpen className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {studentLoans.filter(loan => loan.status === 'returned').length}
                </div>
                <p className="text-xs text-muted-foreground">Successfully returned</p>
              </CardContent>
            </Card>
          </div>

          {/* Loan History */}
          <Card>
            <CardHeader>
              <CardTitle>Loan History</CardTitle>
              <CardDescription>
                Complete history of textbook loans for this student
              </CardDescription>
            </CardHeader>
            <CardContent>
              {studentLoans.length === 0 ? (
                <div className="text-center py-8">
                  <BookOpen className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-500">No loan history found</p>
                  <p className="text-sm text-gray-500">This student hasnt borrowed any textbooks yet</p>
                  <Button asChild className="mt-4 bg-indigo-600 hover:bg-indigo-700">
                    <Link href={`/loans/borrow?studentId=${student.id}`}>
                      <BookOpen className="h-4 w-4 mr-2" />
                      Create First Loan
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {studentLoans.map((loan) => (
                    <div key={loan.id} className="border rounded-lg p-4 hover:bg-gray-50">
                      <div className="flex justify-between items-start">
                        <div className="space-y-2">
                          <h3 className="font-medium">{loan.textbook.title}</h3>
                          <p className="text-sm text-gray-500">
                            {loan.textbook.subject} • {loan.textbook.level} • ISBN: {loan.textbook.isbn}
                          </p>
                          <div className="flex items-center space-x-4 text-sm text-gray-600">
                            <span>Borrowed: {safeFormatDate(loan.borrowDate)}</span>
                            <span>Due: {safeFormatDate(loan.expectedReturnDate)}</span>
                            {loan.actualReturnDate && (
                              <span className="text-green-600">
                                Returned: {safeFormatDate(loan.actualReturnDate)}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right space-y-2">
                          <Badge variant={
                            loan.status === 'borrowed' ? 'default' :
                            loan.status === 'returned' ? 'secondary' :
                            loan.status === 'overdue' ? 'destructive' : 'outline'
                          }>
                            {loan.status.charAt(0).toUpperCase() + loan.status.slice(1)}
                          </Badge>
                          <div>
                            <Button asChild size="sm" variant="outline">
                              <Link href={`/loans/${loan.id}`}>
                                View Details
                              </Link>
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}