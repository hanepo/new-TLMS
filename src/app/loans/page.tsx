"use client";

import React, { useState, useEffect } from 'react';

// Force dynamic rendering for Firebase
export const dynamic = 'force-dynamic';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/Layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { 
  GraduationCap, 
  Search, 
  Plus,
  MoreHorizontal,
  Eye,
  RotateCcw,
  AlertCircle,
  Clock,
  BookOpen,
  Calendar,
  User
} from 'lucide-react';
import Link from 'next/link';
import { LoanWithDetails, Loan } from '@/lib/types';
import { toast } from 'sonner';
import { LoanService, StudentService, TextbookService, UserService } from '@/lib/firestore';
import { orderBy } from 'firebase/firestore';

// Safe date formatting utility
const safeFormatDate = (date: any, fallback: string = 'N/A'): string => {
  try {
    if (!date) return fallback;
    
    // Handle Firestore timestamp
    if (date.toDate && typeof date.toDate === 'function') {
      date = date.toDate();
    }
    
    // Handle string dates
    if (typeof date === 'string') {
      date = new Date(date);
    }
    
    // Check if valid date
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

// Safe date difference calculation
const safeDateDiff = (date1: any, date2: any): number => {
  try {
    // Convert both dates safely
    let d1 = date1;
    let d2 = date2;
    
    if (d1?.toDate) d1 = d1.toDate();
    if (d2?.toDate) d2 = d2.toDate();
    
    if (typeof d1 === 'string') d1 = new Date(d1);
    if (typeof d2 === 'string') d2 = new Date(d2);
    
    if (d1 instanceof Date && d2 instanceof Date && !isNaN(d1.getTime()) && !isNaN(d2.getTime())) {
      return Math.floor((d1.getTime() - d2.getTime()) / (1000 * 60 * 60 * 24));
    }
    
    return 0;
  } catch (error) {
    console.error('Date difference error:', error);
    return 0;
  }
};

export default function LoansPage() {
  const [loans, setLoans] = useState<LoanWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    loadLoans();
  }, []);

  const loadLoans = async () => {
    try {
      setLoading(true);
      
      // Get ALL loans from Firestore (not just active ones)
      const allLoans: Loan[] = await LoanService.getAll('loans', [
        orderBy('createdAt', 'desc')
      ]);
      
      // Get details for each loan
      const loansWithDetails: LoanWithDetails[] = [];
      for (const loan of allLoans) {
        try {
          const [student, textbook, issuedByUser] = await Promise.all([
            StudentService.getStudentById(loan.studentId),
            TextbookService.getTextbookById(loan.textbookId),
            UserService.getUserById(loan.issuedBy)
          ]);
          
          if (student && textbook && issuedByUser) {
            loansWithDetails.push({
              ...loan,
              student,
              textbook,
              issuedByUser,
              returnedByUser: loan.returnedBy ? (await UserService.getUserById(loan.returnedBy)) || undefined : undefined
            });
          }
        } catch (err) {
          console.error('Error loading loan details:', err);
        }
      }
      
      setLoans(loansWithDetails);
    } catch (error) {
      console.error('Error loading loans:', error);
      toast.error('Failed to load loans');
      // Set empty array on error
      setLoans([]);
    } finally {
      setLoading(false);
    }
  };

   const filteredLoans = loans.filter(loan => {
    try {
      const matchesSearch = 
        loan.student?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        loan.student?.studentId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        loan.textbook?.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        loan.textbook?.isbn?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = filterStatus === 'all' || loan.status === filterStatus;
      
      return matchesSearch && matchesStatus;
    } catch (error) {
      console.error('Filter error:', error);
      return false;
    }
  });

  const getStatusBadge = (loan: LoanWithDetails) => {
    try {
      switch (loan.status) {
        case 'borrowed':
          const today = new Date();
          const diff = safeDateDiff(today, loan.expectedReturnDate);
          if (diff > 0) {
            return { text: 'Overdue', variant: 'destructive' as const };
          } else if (diff >= -3) {
            return { text: 'Due Soon', variant: 'outline' as const };
          }
          return { text: 'Active', variant: 'default' as const };
        case 'returned':
          return { text: 'Returned', variant: 'secondary' as const };
        case 'overdue':
          return { text: 'Overdue', variant: 'destructive' as const };
        case 'lost':
          return { text: 'Lost', variant: 'destructive' as const };
        default:
          return { text: loan.status || 'Unknown', variant: 'default' as const };
      }
    } catch (error) {
      console.error('Status badge error:', error);
      return { text: 'Unknown', variant: 'default' as const };
    }
  };

  const getDaysInfo = (loan: LoanWithDetails) => {
    try {
      const today = new Date();
      
      if (loan.status === 'returned' && loan.actualReturnDate) {
        const totalDays = safeDateDiff(loan.actualReturnDate, loan.borrowDate);
        return totalDays > 0 ? `${totalDays} days borrowed` : 'Same day return';
      }
      
      if (loan.status === 'borrowed' || loan.status === 'overdue') {
        const daysUntilDue = safeDateDiff(loan.expectedReturnDate, today);
        
        if (daysUntilDue < 0) {
          return `${Math.abs(daysUntilDue)} days overdue`;
        } else if (daysUntilDue === 0) {
          return 'Due today';
        }
        return `${daysUntilDue} days remaining`;
      }
      
      return 'N/A';
    } catch (error) {
      console.error('Days info error:', error);
      return 'Date unavailable';
    }
  };

  const handleReturnLoan = async () => {
    toast.info('Redirecting to return process...');
  };

  // Safe statistics calculation
  const activeLoans = loans.filter(loan => loan.status === 'borrowed').length;
  const overdueLoans = loans.filter(loan => {
    try {
      return loan.status === 'borrowed' && safeDateDiff(new Date(), loan.expectedReturnDate) > 0;
    } catch {
      return false;
    }
  }).length;
  const dueSoonLoans = loans.filter(loan => {
    try {
      const diff = safeDateDiff(loan.expectedReturnDate, new Date());
      return loan.status === 'borrowed' && diff >= 0 && diff <= 3;
    } catch {
      return false;
    }
  }).length;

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

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                <GraduationCap className="h-8 w-8 mr-3 text-indigo-600" />
                Loan Management
              </h1>
              <p className="text-gray-600 mt-1">
                Track textbook borrowing and returns, manage overdue books
              </p>
            </div>
            <div className="flex space-x-2">
              <Button asChild variant="outline">
                <Link href="/loans/return">
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Return Book
                </Link>
              </Button>
              <Button asChild className="bg-indigo-600 hover:bg-indigo-700">
                <Link href="/loans/borrow">
                  <Plus className="h-4 w-4 mr-2" />
                  Borrow Book
                </Link>
              </Button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Loans</CardTitle>
                <BookOpen className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{activeLoans}</div>
                <p className="text-xs text-muted-foreground">Currently borrowed</p>
              </CardContent>
            </Card>
            
            <Card className={overdueLoans > 0 ? "border-red-200 bg-red-50" : ""}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Overdue</CardTitle>
                <AlertCircle className={`h-4 w-4 ${overdueLoans > 0 ? 'text-red-600' : 'text-muted-foreground'}`} />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${overdueLoans > 0 ? 'text-red-900' : ''}`}>
                  {overdueLoans}
                </div>
                <p className={`text-xs ${overdueLoans > 0 ? 'text-red-700' : 'text-muted-foreground'}`}>
                  Past due date
                </p>
              </CardContent>
            </Card>
            
            <Card className={dueSoonLoans > 0 ? "border-yellow-200 bg-yellow-50" : ""}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Due Soon</CardTitle>
                <Clock className={`h-4 w-4 ${dueSoonLoans > 0 ? 'text-yellow-600' : 'text-muted-foreground'}`} />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${dueSoonLoans > 0 ? 'text-yellow-900' : ''}`}>
                  {dueSoonLoans}
                </div>
                <p className={`text-xs ${dueSoonLoans > 0 ? 'text-yellow-700' : 'text-muted-foreground'}`}>
                  Due in 3 days
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Loans</CardTitle>
                <User className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{loans.length}</div>
                <p className="text-xs text-muted-foreground">All time</p>
              </CardContent>
            </Card>
          </div>

          {/* Filters and Search */}
          <Card>
            <CardHeader>
              <CardTitle>Search and Filter Loans</CardTitle>
              <CardDescription>
                Find loans by student name, student ID, or textbook title
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <Label htmlFor="search">Search Loans</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      id="search"
                      placeholder="Search by student name, ID, or book title..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="sm:w-48">
                  <Label htmlFor="status-filter">Filter by Status</Label>
                  <select
                    id="status-filter"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="w-full mt-1 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                  >
                    <option value="all">All Status</option>
                    <option value="borrowed">Active/Borrowed</option>
                    <option value="overdue">Overdue</option>
                    <option value="returned">Returned</option>
                    <option value="lost">Lost</option>
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Loans Table */}
          <Card>
            <CardHeader>
              <CardTitle>Loan Records ({filteredLoans.length})</CardTitle>
              <CardDescription>
                Complete list of textbook loans and their status
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Textbook</TableHead>
                      <TableHead>Dates</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>Issued By</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLoans.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">
                          <div className="text-gray-500">
                            <GraduationCap className="h-12 w-12 mx-auto mb-4 opacity-50" />
                            <p>No loans found</p>
                            <p className="text-sm">
                              {searchTerm || filterStatus !== 'all' 
                                ? 'Try adjusting your search or filters' 
                                : 'Start by borrowing a textbook to see loan records here'
                              }
                            </p>
                            <Button asChild className="mt-4 bg-indigo-600 hover:bg-indigo-700">
                              <Link href="/loans/borrow">
                                <Plus className="h-4 w-4 mr-2" />
                                Create First Loan
                              </Link>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredLoans.map((loan) => {
                        const statusBadge = getStatusBadge(loan);
                        const daysInfo = getDaysInfo(loan);
                        return (
                          <TableRow key={loan.id}>
                            <TableCell>
                              <div>
                                <div className="font-medium">{loan.student?.name || 'Unknown Student'}</div>
                                <div className="text-sm text-gray-500">
                                  {loan.student?.studentId || 'N/A'} • {loan.student?.class || 'N/A'}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div>
                                <div className="font-medium">{loan.textbook?.title || 'Unknown Textbook'}</div>
                                <div className="text-sm text-gray-500">
                                  {loan.textbook?.subject || 'N/A'} • {loan.textbook?.level || 'N/A'}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-xs space-y-1">
                                <div className="flex items-center">
                                  <Calendar className="h-3 w-3 mr-1 text-gray-400" />
                                  <span>Borrowed: {safeFormatDate(loan.borrowDate)}</span>
                                </div>
                                <div className="flex items-center">
                                  <Clock className="h-3 w-3 mr-1 text-gray-400" />
                                  <span>Due: {safeFormatDate(loan.expectedReturnDate)}</span>
                                </div>
                                {loan.actualReturnDate && (
                                  <div className="flex items-center text-green-600">
                                    <RotateCcw className="h-3 w-3 mr-1" />
                                    <span>Returned: {safeFormatDate(loan.actualReturnDate)}</span>
                                  </div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={statusBadge.variant}>
                                {statusBadge.text}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm">
                                {daysInfo}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm">{loan.issuedByUser?.name || 'Unknown'}</div>
                            </TableCell>
                            <TableCell className="text-right">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" className="h-8 w-8 p-0">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                  <DropdownMenuItem asChild>
                                    <Link href={`/loans/${loan.id}`}>
                                      <Eye className="mr-2 h-4 w-4" />
                                      View Details
                                    </Link>
                                  </DropdownMenuItem>
                                  {loan.status === 'borrowed' && (
                                    <DropdownMenuItem onClick={() => handleReturnLoan()}>
                                      <RotateCcw className="mr-2 h-4 w-4" />
                                      Process Return
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem className="text-red-600" asChild>
                                    <Link href={`/issues/report?loanId=${loan.id}`}>
                                      <AlertCircle className="mr-2 h-4 w-4" />
                                      Report Issue
                                    </Link>
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

// Safe utility functions for date handling
function getStatusBadge(loan: LoanWithDetails) {
  try {
    switch (loan.status) {
      case 'borrowed':
        const today = new Date();
        const diff = safeDateDiff(today, loan.expectedReturnDate);
        if (diff > 0) {
          return { text: 'Overdue', variant: 'destructive' as const };
        } else if (diff >= -3) {
          return { text: 'Due Soon', variant: 'outline' as const };
        }
        return { text: 'Active', variant: 'default' as const };
      case 'returned':
        return { text: 'Returned', variant: 'secondary' as const };
      case 'overdue':
        return { text: 'Overdue', variant: 'destructive' as const };
      case 'lost':
        return { text: 'Lost', variant: 'destructive' as const };
      default:
        return { text: loan.status || 'Unknown', variant: 'default' as const };
    }
  } catch (error) {
    console.error('Status badge error:', error);
    return { text: 'Unknown', variant: 'default' as const };
  }
}

function getDaysInfo(loan: LoanWithDetails) {
  try {
    const today = new Date();
    
    if (loan.status === 'returned' && loan.actualReturnDate) {
      const totalDays = safeDateDiff(loan.actualReturnDate, loan.borrowDate);
      return totalDays > 0 ? `${totalDays} days borrowed` : 'Same day return';
    }
    
    if (loan.status === 'borrowed' || loan.status === 'overdue') {
      const daysUntilDue = safeDateDiff(loan.expectedReturnDate, today);
      
      if (daysUntilDue < 0) {
        return `${Math.abs(daysUntilDue)} days overdue`;
      } else if (daysUntilDue === 0) {
        return 'Due today';
      }
      return `${daysUntilDue} days remaining`;
    }
    
    return 'N/A';
  } catch (error) {
    console.error('Days info error:', error);
    return 'Date unavailable';
  }
}