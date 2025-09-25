"use client";

import React, { useState, useEffect } from 'react';

// Force dynamic rendering for Firebase
export const dynamic = 'force-dynamic';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/Layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Users, 
  BookOpen, 
  GraduationCap, 
  AlertCircle,
  TrendingUp,
  Calendar,
  Clock,
  Package
} from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { DashboardStats, Loan, Issue, Student, Textbook } from '@/lib/types';
import { StudentService, TextbookService, LoanService, IssueService } from '@/lib/firestore';

interface ActivityItem {
  id: string;
  type: 'loan' | 'return' | 'issue' | 'overdue' | 'student' | 'textbook';
  description: string;
  time: string;
  status: 'success' | 'warning' | 'error' | 'info';
  createdAt: Date;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalStudents: 0,
    totalTextbooks: 0,
    totalLoans: 0,
    activeLoans: 0,
    overdueLoans: 0,
    totalIssues: 0,
    unresolvedIssues: 0,
    lowStockBooks: 0
  });
  const [recentActivities, setRecentActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load data in parallel for better performance
      const [students, textbooks, activeLoans, allIssues] = await Promise.all([
        StudentService.getAllStudents(),
        TextbookService.getAllTextbooks(),
        LoanService.getActiveLoans(),
        IssueService.getAllIssues()
      ]);

      const lowStockBooks = textbooks.filter(book => 
        book.availableQuantity > 0 && book.availableQuantity <= 5
      );

      const today = new Date();
      const overdueLoans = activeLoans.filter(loan => {
        try {
          const expectedDate = new Date(loan.expectedReturnDate);
          return !isNaN(expectedDate.getTime()) && expectedDate < today;
        } catch {
          return false;
        }
      });

      setStats({
        totalStudents: students.length,
        totalTextbooks: textbooks.length,
        totalLoans: activeLoans.length,
        activeLoans: activeLoans.length,
        overdueLoans: overdueLoans.length,
        totalIssues: allIssues.length,
        unresolvedIssues: allIssues.filter(issue => issue.status === 'reported' || issue.status === 'investigating').length,
        lowStockBooks: lowStockBooks.length
      });

      // Generate recent activities from real data
      await loadRecentActivities(students, textbooks, activeLoans, allIssues);
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      // Keep default values on error
    } finally {
      setLoading(false);
    }
  };

  const loadRecentActivities = async (students: Student[], textbooks: Textbook[], loans: Loan[], issues: Issue[]) => {
    const activities: ActivityItem[] = [];

    try {
      // Recent students (last 5)
      const recentStudents = students
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 2);
      
      recentStudents.forEach(student => {
        activities.push({
          id: `student-${student.id}`,
          type: 'student',
          description: `New student registered: ${student.name} (${student.class})`,
          time: getTimeAgo(student.createdAt),
          status: 'success',
          createdAt: student.createdAt
        });
      });

      // Recent textbooks (last 3)
      const recentBooks = textbooks
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 2);
      
      recentBooks.forEach(book => {
        activities.push({
          id: `book-${book.id}`,
          type: 'textbook',
          description: `New textbook added: ${book.title} (${book.totalQuantity} units)`,
          time: getTimeAgo(book.createdAt),
          status: 'info',
          createdAt: book.createdAt
        });
      });

      // Recent loans (last 5)
      const recentLoans = loans
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 3);
      
      for (const loan of recentLoans) {
        try {
          const [student, textbook] = await Promise.all([
            StudentService.getStudentById(loan.studentId),
            TextbookService.getTextbookById(loan.textbookId)
          ]);
          
          if (student && textbook) {
            const today = new Date();
            const expectedDate = new Date(loan.expectedReturnDate);
            const isOverdue = !isNaN(expectedDate.getTime()) && expectedDate < today;
            
            activities.push({
              id: `loan-${loan.id}`,
              type: isOverdue ? 'overdue' : (loan.status === 'returned' ? 'return' : 'loan'),
              description: loan.status === 'returned' 
                ? `${student.name} returned ${textbook.title}`
                : isOverdue
                ? `${textbook.title} is overdue (Student: ${student.name})`
                : `${student.name} borrowed ${textbook.title}`,
              time: getTimeAgo(loan.createdAt),
              status: isOverdue ? 'error' : (loan.status === 'returned' ? 'success' : 'success'),
              createdAt: loan.createdAt
            });
          }
        } catch (err) {
          console.error('Error loading loan details for activity:', err);
        }
      }

      // Recent issues (last 3)
      const recentIssues = issues
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 2);
      
      for (const issue of recentIssues) {
        try {
          const [student, textbook] = await Promise.all([
            StudentService.getStudentById(issue.studentId),
            TextbookService.getTextbookById(issue.textbookId)
          ]);
          
          if (student && textbook) {
            activities.push({
              id: `issue-${issue.id}`,
              type: 'issue',
              description: `${textbook.title} reported as ${issue.issueType} by ${student.name}`,
              time: getTimeAgo(issue.createdAt),
              status: 'warning',
              createdAt: issue.createdAt
            });
          }
        } catch (err) {
          console.error('Error loading issue details for activity:', err);
        }
      }

      // Sort all activities by creation date and take the most recent 5
      const sortedActivities = activities
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5);

      setRecentActivities(sortedActivities);
      
    } catch (error) {
      console.error('Error loading recent activities:', error);
      // Show empty activities on error
      setRecentActivities([]);
    }
  };

  const getTimeAgo = (date: Date): string => {
    try {
      const now = new Date();
      const diffMs = now.getTime() - new Date(date).getTime();
      const diffMins = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
      if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
      if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
      return new Date(date).toLocaleDateString();
    } catch (error) {
      return 'Recently';
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const StatCard = ({ 
    title, 
    value, 
    description, 
    icon: Icon, 
    color, 
    trend,
    href 
  }: {
    title: string;
    value: string | number;
    description: string;
    icon: React.ComponentType<any>;
    color: string;
    trend?: number;
    href?: string;
  }) => {
    const cardContent = (
      <Card className="hover:shadow-lg transition-shadow duration-200">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-gray-600">
            {title}
          </CardTitle>
          <div className={`p-2 rounded-full ${color}`}>
            <Icon className="h-4 w-4 text-white" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-gray-900">{value}</div>
          <p className="text-xs text-gray-500 mt-1">
            {description}
          </p>
          {trend !== undefined && (
            <div className={`flex items-center mt-2 text-xs ${
              trend >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              <TrendingUp className="h-3 w-3 mr-1" />
              {trend >= 0 ? '+' : ''}{trend}% from last month
            </div>
          )}
        </CardContent>
      </Card>
    );

    return href ? <Link href={href}>{cardContent}</Link> : cardContent;
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader className="space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                  </CardHeader>
                </Card>
              ))}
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
          {/* Welcome Section */}
          <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-lg p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold">
                  {getGreeting()}, {user?.name}!
                </h1>
                <p className="text-indigo-100 mt-1">
                  Welcome to the Textbook Loan Management System. Here's your overview for today.
                </p>
              </div>
              <div className="hidden md:block">
                <div className="bg-white/20 backdrop-blur-sm rounded-lg p-4">
                  <Calendar className="h-8 w-8 text-white" />
                </div>
              </div>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Total Students"
              value={stats.totalStudents.toLocaleString()}
              description="Registered students"
              icon={Users}
              color="bg-blue-500"
              trend={5}
              href="/students"
            />
            <StatCard
              title="Total Textbooks"
              value={stats.totalTextbooks.toLocaleString()}
              description="Books in inventory"
              icon={BookOpen}
              color="bg-green-500"
              trend={2}
              href="/textbooks"
            />
            <StatCard
              title="Active Loans"
              value={stats.activeLoans.toLocaleString()}
              description={`${stats.totalLoans.toLocaleString()} total loans`}
              icon={GraduationCap}
              color="bg-purple-500"
              trend={-3}
              href="/loans"
            />
            <StatCard
              title="Pending Issues"
              value={stats.unresolvedIssues}
              description={`${stats.totalIssues} total issues`}
              icon={AlertCircle}
              color="bg-red-500"
              href="/issues"
            />
          </div>

          {/* Alert Cards */}
          {(stats.overdueLoans > 0 || stats.lowStockBooks > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {stats.overdueLoans > 0 && (
                <Card className="border-orange-200 bg-orange-50">
                  <CardHeader>
                    <CardTitle className="flex items-center text-orange-800">
                      <Clock className="h-5 w-5 mr-2" />
                      Overdue Books
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-orange-900">{stats.overdueLoans}</div>
                    <p className="text-orange-700 text-sm">Books are overdue and need immediate attention</p>
                    <Button size="sm" className="mt-3 bg-orange-600 hover:bg-orange-700">
                      <Link href="/loans?filter=overdue">View Overdue Loans</Link>
                    </Button>
                  </CardContent>
                </Card>
              )}

              {stats.lowStockBooks > 0 && (
                <Card className="border-yellow-200 bg-yellow-50">
                  <CardHeader>
                    <CardTitle className="flex items-center text-yellow-800">
                      <Package className="h-5 w-5 mr-2" />
                      Low Stock Alert
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-yellow-900">{stats.lowStockBooks}</div>
                    <p className="text-yellow-700 text-sm">Textbooks are running low in stock</p>
                    <Button size="sm" className="mt-3 bg-yellow-600 hover:bg-yellow-700">
                      <Link href="/textbooks?filter=low-stock">View Low Stock Books</Link>
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Recent Activities */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Recent Activities</CardTitle>
                  <CardDescription>Latest transactions and system activities</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {recentActivities.length === 0 ? (
                      <div className="text-center py-8">
                        <div className="text-gray-500">
                          <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                          <p>No recent activities</p>
                          <p className="text-sm">Activities will appear here as you use the system</p>
                        </div>
                      </div>
                    ) : (
                      recentActivities.map((activity) => (
                        <div key={activity.id} className="flex items-start space-x-3 p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                          <div className={`
                            p-2 rounded-full flex-shrink-0
                            ${activity.status === 'success' ? 'bg-green-100 text-green-600' : ''}
                            ${activity.status === 'warning' ? 'bg-yellow-100 text-yellow-600' : ''}
                            ${activity.status === 'error' ? 'bg-red-100 text-red-600' : ''}
                            ${activity.status === 'info' ? 'bg-blue-100 text-blue-600' : ''}
                          `}>
                            {activity.type === 'loan' && <GraduationCap className="h-4 w-4" />}
                            {activity.type === 'return' && <BookOpen className="h-4 w-4" />}
                            {activity.type === 'issue' && <AlertCircle className="h-4 w-4" />}
                            {activity.type === 'overdue' && <Clock className="h-4 w-4" />}
                            {activity.type === 'student' && <Users className="h-4 w-4" />}
                            {activity.type === 'textbook' && <BookOpen className="h-4 w-4" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-gray-900">{activity.description}</p>
                            <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Quick Actions */}
            <div>
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                  <CardDescription>Common tasks and shortcuts</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button asChild className="w-full justify-start" variant="outline">
                    <Link href="/loans/borrow">
                      <GraduationCap className="h-4 w-4 mr-2" />
                      Borrow Book
                    </Link>
                  </Button>
                  <Button asChild className="w-full justify-start" variant="outline">
                    <Link href="/loans/return">
                      <BookOpen className="h-4 w-4 mr-2" />
                      Return Book
                    </Link>
                  </Button>
                  <Button asChild className="w-full justify-start" variant="outline">
                    <Link href="/students/add">
                      <Users className="h-4 w-4 mr-2" />
                      Add Student
                    </Link>
                  </Button>
                  <Button asChild className="w-full justify-start" variant="outline">
                    <Link href="/issues/report">
                      <AlertCircle className="h-4 w-4 mr-2" />
                      Report Issue
                    </Link>
                  </Button>
                  <Button asChild className="w-full justify-start" variant="outline">
                    <Link href="/reports">
                      <TrendingUp className="h-4 w-4 mr-2" />
                      View Reports
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}