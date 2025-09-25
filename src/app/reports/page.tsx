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
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { 
  BarChart3, 
  FileText, 
  Download, 
  Calendar,
  TrendingUp,
  Users,
  BookOpen,
  AlertTriangle,
  Clock,
  Filter
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { StudentService, TextbookService, LoanService, IssueService, UserService } from '@/lib/firestore';

interface ReportData {
  title: string;
  description: string;
  icon: React.ComponentType<any>;
  color: string;
  data: any[];
  generateReport: () => void;
}

export default function ReportsPage() {
  const [loading, setLoading] = useState(false);
  const [dateFrom, setDateFrom] = useState(format(new Date(new Date().setMonth(new Date().getMonth() - 1)), 'yyyy-MM-dd'));
  const [dateTo, setDateTo] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [selectedReport, setSelectedReport] = useState('');

  const generateLoanSummary = async () => {
    setLoading(true);
    try {
      // Get real data from Firebase
      const loans = await LoanService.getAllLoans();
      const students = await StudentService.getAllStudents();
      const textbooks = await TextbookService.getAllTextbooks();
      
      // Filter by date range
      const fromDate = new Date(dateFrom);
      const toDate = new Date(dateTo);
      
      const filteredLoans = loans.filter(loan => {
        const loanDate = new Date(loan.borrowDate);
        return loanDate >= fromDate && loanDate <= toDate;
      });

      // Generate CSV content with real data
      let csvContent = "data:text/csv;charset=utf-8,";
      csvContent += "Student Name,Student ID,Class,Textbook Title,Subject,Level,Borrow Date,Due Date,Status\n";
      
      for (const loan of filteredLoans) {
        const student = students.find(s => s.id === loan.studentId);
        const textbook = textbooks.find(t => t.id === loan.textbookId);
        
        if (student && textbook) {
          csvContent += `"${student.name}","${student.studentId}","${student.class}","${textbook.title}","${textbook.subject}","${textbook.level}","${new Date(loan.borrowDate).toLocaleDateString()}","${new Date(loan.expectedReturnDate).toLocaleDateString()}","${loan.status}"\n`;
        }
      }
      
      const encodedUri = encodeURI(csvContent);
      const a = document.createElement('a');
      a.href = encodedUri;
      a.download = `loan-summary-${dateFrom}-to-${dateTo}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      toast.success(`Loan summary report generated! (${filteredLoans.length} records)`);
    } catch (error) {
      console.error('Error generating loan report:', error);
      toast.error('Failed to generate loan report');
    } finally {
      setLoading(false);
    }
  };

  const generateInventoryReport = async () => {
    setLoading(true);
    try {
      // Get real textbook data from Firebase
      const textbooks = await TextbookService.getAllTextbooks();
      
      // Generate CSV with real data
      let csvContent = "data:text/csv;charset=utf-8,";
      csvContent += "Title,ISBN,Subject,Level,Publisher,Edition,Total Quantity,Available,Price,Condition,Status\n";
      
      textbooks.forEach(book => {
        csvContent += `"${book.title}","${book.isbn}","${book.subject}","${book.level}","${book.publisher}","${book.edition}",${book.totalQuantity},${book.availableQuantity},${book.price.toFixed(2)},"${book.condition}","${book.isActive ? 'Active' : 'Inactive'}"\n`;
      });
      
      const encodedUri = encodeURI(csvContent);
      const a = document.createElement('a');
      a.href = encodedUri;
      a.download = `inventory-report-${format(new Date(), 'yyyy-MM-dd')}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      toast.success(`Inventory report generated! (${textbooks.length} textbooks)`);
    } catch (error) {
      console.error('Error generating inventory report:', error);
      toast.error('Failed to generate inventory report');
    } finally {
      setLoading(false);
    }
  };

  const generateOverdueReport = async () => {
    setLoading(true);
    try {
      // Get overdue loans from Firebase
      const overdueLoans = await LoanService.getOverdueLoans();
      const students = await StudentService.getAllStudents();
      const textbooks = await TextbookService.getAllTextbooks();
      
      // Generate CSV with real overdue data
      let csvContent = "data:text/csv;charset=utf-8,";
      csvContent += "Student Name,Student ID,Class,Contact,Parent Contact,Textbook Title,Subject,Borrow Date,Due Date,Days Overdue\n";
      
      for (const loan of overdueLoans) {
        const student = students.find(s => s.id === loan.studentId);
        const textbook = textbooks.find(t => t.id === loan.textbookId);
        
        if (student && textbook) {
          const daysOverdue = Math.floor((new Date().getTime() - new Date(loan.expectedReturnDate).getTime()) / (1000 * 60 * 60 * 24));
          csvContent += `"${student.name}","${student.studentId}","${student.class}","${student.contactNumber || 'N/A'}","${student.parentContact || 'N/A'}","${textbook.title}","${textbook.subject}","${new Date(loan.borrowDate).toLocaleDateString()}","${new Date(loan.expectedReturnDate).toLocaleDateString()}",${daysOverdue}\n`;
        }
      }
      
      const encodedUri = encodeURI(csvContent);
      const a = document.createElement('a');
      a.href = encodedUri;
      a.download = `overdue-report-${format(new Date(), 'yyyy-MM-dd')}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      toast.success(`Overdue report generated! (${overdueLoans.length} overdue loans)`);
    } catch (error) {
      console.error('Error generating overdue report:', error);
      toast.error('Failed to generate overdue report');
    } finally {
      setLoading(false);
    }
  };

  const generateIssuesReport = async () => {
    setLoading(true);
    try {
      // Get issues data from Firebase
      const issues = await IssueService.getAllIssues();
      const students = await StudentService.getAllStudents();
      const textbooks = await TextbookService.getAllTextbooks();
      const users = await UserService.getAllUsers();
      
      // Filter by date range
      const fromDate = new Date(dateFrom);
      const toDate = new Date(dateTo);
      
      const filteredIssues = issues.filter(issue => {
        const issueDate = new Date(issue.reportedDate);
        return issueDate >= fromDate && issueDate <= toDate;
      });

      // Generate CSV with real data
      let csvContent = "data:text/csv;charset=utf-8,";
      csvContent += "Student Name,Student ID,Class,Textbook Title,Subject,Issue Type,Description,Reported Date,Status,Replacement Cost,Reported By\n";
      
      for (const issue of filteredIssues) {
        const student = students.find(s => s.id === issue.studentId);
        const textbook = textbooks.find(t => t.id === issue.textbookId);
        const reporter = users.find(u => u.id === issue.reportedBy);
        
        if (student && textbook) {
          csvContent += `"${student.name}","${student.studentId}","${student.class}","${textbook.title}","${textbook.subject}","${issue.issueType}","${issue.description}","${new Date(issue.reportedDate).toLocaleDateString()}","${issue.status}","${issue.replacementCost ? 'RM ' + issue.replacementCost.toFixed(2) : 'N/A'}","${reporter?.name || 'Unknown'}"\n`;
        }
      }
      
      const encodedUri = encodeURI(csvContent);
      const a = document.createElement('a');
      a.href = encodedUri;
      a.download = `issues-report-${dateFrom}-to-${dateTo}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      toast.success(`Issues report generated! (${filteredIssues.length} issues)`);
    } catch (error) {
      console.error('Error generating issues report:', error);
      toast.error('Failed to generate issues report');
    } finally {
      setLoading(false);
    }
  };

  const reports: ReportData[] = [
    {
      title: 'Loan Summary Report',
      description: 'Complete overview of all loan transactions, including active, returned, and overdue books with student details.',
      icon: FileText,
      color: 'bg-blue-500',
      data: [],
      generateReport: generateLoanSummary
    },
    {
      title: 'Inventory Status Report',
      description: 'Current stock levels, availability, and condition status of all textbooks in the system.',
      icon: BookOpen,
      color: 'bg-green-500',
      data: [],
      generateReport: generateInventoryReport
    },
    {
      title: 'Overdue Books Report',
      description: 'List of all overdue books with student contact information for follow-up actions.',
      icon: Clock,
      color: 'bg-orange-500',
      data: [],
      generateReport: generateOverdueReport
    },
    {
      title: 'Issues and Damages Report',
      description: 'Record of all reported issues including lost, damaged, and stolen textbooks with resolution status.',
      icon: AlertTriangle,
      color: 'bg-red-500',
      data: [],
      generateReport: generateIssuesReport
    }
  ];

  const [quickStats, setQuickStats] = useState({
    totalStudents: 0,
    totalBooks: 0,
    activeLoans: 0,
    overdueBooks: 0,
    issuesReported: 0,
    totalValue: 0
  });

  useEffect(() => {
    loadQuickStats();
  }, []);

  const loadQuickStats = async () => {
    try {
      const [students, textbooks, loans, issues] = await Promise.all([
        StudentService.getAllStudents(),
        TextbookService.getAllTextbooks(),
        LoanService.getAllLoans(),
        IssueService.getAllIssues()
      ]);

      const overdueLoans = loans.filter(loan => {
        try {
          const expectedDate = new Date(loan.expectedReturnDate);
          return !isNaN(expectedDate.getTime()) && expectedDate < new Date();
        } catch {
          return false;
        }
      });

      const totalValue = textbooks.reduce((sum, book) => sum + (book.totalQuantity * book.price), 0);

      setQuickStats({
        totalStudents: students.length,
        totalBooks: textbooks.length,
        activeLoans: loans.length,
        overdueBooks: overdueLoans.length,
        issuesReported: issues.length,
        totalValue
      });
    } catch (error) {
      console.error('Error loading quick stats:', error);
    }
  };

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center">
              <BarChart3 className="h-8 w-8 mr-3 text-indigo-600" />
              Reports & Analytics
            </h1>
            <p className="text-gray-600 mt-1">
              Generate comprehensive reports for loan tracking, inventory management, and system analytics
            </p>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Students</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{quickStats.totalStudents}</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Books</CardTitle>
                <BookOpen className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{quickStats.totalBooks}</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Loans</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{quickStats.activeLoans}</div>
              </CardContent>
            </Card>
            
            <Card className="border-orange-200 bg-orange-50">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Overdue</CardTitle>
                <Clock className="h-4 w-4 text-orange-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-orange-900">{quickStats.overdueBooks}</div>
              </CardContent>
            </Card>
            
            <Card className="border-red-200 bg-red-50">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Issues</CardTitle>
                <AlertTriangle className="h-4 w-4 text-red-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-900">{quickStats.issuesReported}</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Value</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-xl font-bold">RM {quickStats.totalValue.toLocaleString()}</div>
              </CardContent>
            </Card>
          </div>

          {/* Report Filters */}
          <Card>
            <CardHeader>
              <CardTitle>Report Generation Settings</CardTitle>
              <CardDescription>
                Configure date ranges and filters for your reports
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <Label htmlFor="date-from">From Date</Label>
                  <Input
                    id="date-from"
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="date-to">To Date</Label>
                  <Input
                    id="date-to"
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="report-type">Report Type</Label>
                  <Select value={selectedReport} onValueChange={setSelectedReport}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select report type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="loan-summary">Loan Summary</SelectItem>
                      <SelectItem value="inventory">Inventory Status</SelectItem>
                      <SelectItem value="overdue">Overdue Books</SelectItem>
                      <SelectItem value="issues">Issues & Damages</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button 
                    className="w-full bg-indigo-600 hover:bg-indigo-700"
                    disabled={!selectedReport || loading}
                    onClick={() => {
                      const report = reports.find(r => 
                        r.title.toLowerCase().includes(selectedReport.replace('-', ' '))
                      );
                      if (report) report.generateReport();
                    }}
                  >
                    {loading ? (
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Generating...
                      </div>
                    ) : (
                      <div className="flex items-center">
                        <Download className="h-4 w-4 mr-2" />
                        Generate Report
                      </div>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Available Reports */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {reports.map((report, index) => (
              <Card key={index} className="hover:shadow-lg transition-shadow duration-200">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <div className={`p-3 rounded-full ${report.color} mr-4`}>
                      <report.icon className="h-6 w-6 text-white" />
                    </div>
                    {report.title}
                  </CardTitle>
                  <CardDescription className="ml-16">
                    {report.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="ml-16">
                  <div className="flex justify-between items-center">
                    <div className="text-sm text-gray-600">
                      <div className="flex items-center space-x-4">
                        <span className="flex items-center">
                          <Calendar className="h-4 w-4 mr-1" />
                          {format(new Date(dateFrom), 'MMM dd')} - {format(new Date(dateTo), 'MMM dd')}
                        </span>
                        <span className="flex items-center">
                          <FileText className="h-4 w-4 mr-1" />
                          PDF/Excel
                        </span>
                      </div>
                    </div>
                    <Button
                      onClick={report.generateReport}
                      disabled={loading}
                      className="bg-indigo-600 hover:bg-indigo-700"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Generate
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Report Templates */}
          <Card>
            <CardHeader>
              <CardTitle>Scheduled Reports</CardTitle>
              <CardDescription>
                Set up automatic report generation and email delivery
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <BarChart3 className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Scheduled Reports Coming Soon</h3>
                <p className="text-gray-600 mb-4">
                  Automatically generate and email reports on a regular schedule
                </p>
                <Button variant="outline" disabled>
                  <Filter className="h-4 w-4 mr-2" />
                  Set Up Schedule
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}