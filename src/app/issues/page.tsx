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
  AlertTriangle, 
  Search, 
  Plus, 
  MoreHorizontal,
  Eye,
  Edit,
  CheckCircle,
  Clock,
  FileText,
  DollarSign
} from 'lucide-react';
import Link from 'next/link';
import { IssueWithDetails } from '@/lib/types';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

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

import { LoanService, StudentService, TextbookService, UserService, IssueService } from '@/lib/firestore';

export default function IssuesPage() {
  const { user } = useAuth();
  const [issues, setIssues] = useState<IssueWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    loadIssues();
  }, []);

  const loadIssues = async () => {
    try {
      setLoading(true);
      const allIssues = await IssueService.getAllIssues();
      
      // Get details for each issue
      const issuesWithDetails: IssueWithDetails[] = [];
      for (const issue of allIssues) {
        try {
          const [loan, student, textbook, reportedByUser] = await Promise.all([
            LoanService.getLoanById(issue.loanId),
            StudentService.getStudentById(issue.studentId),
            TextbookService.getTextbookById(issue.textbookId),
            UserService.getUserById(issue.reportedBy)
          ]);
          
          if (loan && student && textbook && reportedByUser) {
            issuesWithDetails.push({
              ...issue,
              loan,
              student,
              textbook,
              reportedByUser,
              resolvedByUser: issue.resolvedBy ? (await UserService.getUserById(issue.resolvedBy)) || undefined : undefined
            });
          }
        } catch (err) {
          console.error('Error loading issue details:', err);
        }
      }
      
      setIssues(issuesWithDetails);
    } catch (error) {
      console.error('Error loading issues:', error);
      toast.error('Failed to load issues');
    } finally {
      setLoading(false);
    }
  };

  const filteredIssues = issues.filter(issue => {
    const matchesSearch = issue.student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         issue.student.studentId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         issue.textbook.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         issue.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || issue.status === filterStatus;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'reported':
        return { text: 'Reported', variant: 'outline' as const };
      case 'investigating':
        return { text: 'Investigating', variant: 'default' as const };
      case 'resolved':
        return { text: 'Resolved', variant: 'secondary' as const };
      case 'closed':
        return { text: 'Closed', variant: 'secondary' as const };
      default:
        return { text: status, variant: 'default' as const };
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

  const handleResolveIssue = async (issueId: string) => {
    try {
      await IssueService.resolveIssue(issueId, {
        status: 'resolved',
        resolutionNotes: 'Marked as resolved by coordinator',
        resolvedBy: user?.id || '',
        resolvedDate: new Date()
      });
      await loadIssues(); // Refresh the list
      toast.success('Issue marked as resolved');
    } catch (error) {
      toast.error('Failed to resolve issue');
    }
  };

  const unresolvedIssues = issues.filter(issue => issue.status === 'investigating' || issue.status === 'reported').length;
  const totalCost = issues.reduce((sum, issue) => sum + (issue.replacementCost || 0), 0);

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
                <AlertTriangle className="h-8 w-8 mr-3 text-indigo-600" />
                Issue Management
              </h1>
              <p className="text-gray-600 mt-1">
                Track and manage textbook issues including lost, damaged, and stolen books
              </p>
            </div>
            <Button asChild className="bg-indigo-600 hover:bg-indigo-700">
              <Link href="/issues/report">
                <Plus className="h-4 w-4 mr-2" />
                Report New Issue
              </Link>
            </Button>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Issues</CardTitle>
                <FileText className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{issues.length}</div>
                <p className="text-xs text-muted-foreground">All time</p>
              </CardContent>
            </Card>
            
            <Card className={unresolvedIssues > 0 ? "border-red-200 bg-red-50" : ""}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Unresolved</CardTitle>
                <Clock className={`h-4 w-4 ${unresolvedIssues > 0 ? 'text-red-600' : 'text-muted-foreground'}`} />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${unresolvedIssues > 0 ? 'text-red-900' : ''}`}>
                  {unresolvedIssues}
                </div>
                <p className={`text-xs ${unresolvedIssues > 0 ? 'text-red-700' : 'text-muted-foreground'}`}>
                  Need attention
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Resolved</CardTitle>
                <CheckCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {issues.filter(issue => issue.status === 'resolved' || issue.status === 'closed').length}
                </div>
                <p className="text-xs text-muted-foreground">Completed cases</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Cost</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">RM {totalCost.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground">Replacement cost</p>
              </CardContent>
            </Card>
          </div>

          {/* Filters and Search */}
          <Card>
            <CardHeader>
              <CardTitle>Search and Filter Issues</CardTitle>
              <CardDescription>
                Find issues by student name, textbook title, or description
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <Label htmlFor="search">Search Issues</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      id="search"
                      placeholder="Search by student, book title, or description..."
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
                    <option value="reported">Reported</option>
                    <option value="investigating">Investigating</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Issues Table */}
          <Card>
            <CardHeader>
              <CardTitle>Issue Records ({filteredIssues.length})</CardTitle>
              <CardDescription>
                Complete list of reported textbook issues
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student & Book</TableHead>
                      <TableHead>Issue Type</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Cost</TableHead>
                      <TableHead>Dates</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredIssues.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">
                          <div className="text-gray-500">
                            <AlertTriangle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                            <p>No issues found matching your criteria</p>
                            <p className="text-sm">Try adjusting your search or filters</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredIssues.map((issue) => {
                        const statusBadge = getStatusBadge(issue.status);
                        return (
                          <TableRow key={issue.id}>
                            <TableCell>
                              <div className="space-y-1">
                                <div className="font-medium">{issue.student.name}</div>
                                <div className="text-sm text-gray-500">
                                  {issue.student.studentId} • {issue.student.class}
                                </div>
                                <div className="text-sm font-medium text-gray-900">
                                  {issue.textbook.title}
                                </div>
                                <div className="text-xs text-gray-500">
                                  {issue.textbook.subject} • {issue.textbook.level}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge className={`text-xs ${getIssueTypeColor(issue.issueType)}`}>
                                {issue.issueType.charAt(0).toUpperCase() + issue.issueType.slice(1)}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="max-w-xs">
                                <p className="text-sm text-gray-900 line-clamp-2">
                                  {issue.description}
                                </p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={statusBadge.variant}>
                                {statusBadge.text}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm">
                                {issue.replacementCost ? `RM ${issue.replacementCost.toFixed(2)}` : '-'}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-xs space-y-1">
                                <div>Reported: {safeFormatDate(issue.reportedDate)}</div>
                                {issue.resolvedDate && (
                                  <div className="text-green-600">
                                    Resolved: {safeFormatDate(issue.resolvedDate)}
                                  </div>
                                )}
                              </div>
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
                                    <Link href={`/issues/${issue.id}`}>
                                      <Eye className="mr-2 h-4 w-4" />
                                      View Details
                                    </Link>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem asChild>
                                    <Link href={`/issues/${issue.id}/edit`}>
                                      <Edit className="mr-2 h-4 w-4" />
                                      Edit Issue
                                    </Link>
                                  </DropdownMenuItem>
                                  {(issue.status === 'reported' || issue.status === 'investigating') && (
                                    <>
                                      <DropdownMenuSeparator />
                                      <DropdownMenuItem onClick={() => handleResolveIssue(issue.id)}>
                                        <CheckCircle className="mr-2 h-4 w-4" />
                                        Mark as Resolved
                                      </DropdownMenuItem>
                                    </>
                                  )}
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