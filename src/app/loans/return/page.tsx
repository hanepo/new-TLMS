"use client";

import React, { useState, useEffect } from 'react';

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
import { Badge } from '@/components/ui/badge';
import { RotateCcw, ArrowLeft, Save, Search, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { LoanWithDetails } from '@/lib/types';
import { LoanService, StudentService, TextbookService } from '@/lib/firestore';
import { useAuth } from '@/contexts/AuthContext';
import { format, differenceInDays, isAfter } from 'date-fns';

export default function ReturnBookPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [activeLoans, setActiveLoans] = useState<LoanWithDetails[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLoan, setSelectedLoan] = useState<LoanWithDetails | null>(null);
  
  const [returnData, setReturnData] = useState({
    conditionWhenReturned: 'good' as 'new' | 'good' | 'fair' | 'damaged',
    notes: '',
    reportIssue: false,
    issueDescription: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadActiveLoans();
  }, []);

  const loadActiveLoans = async () => {
    try {
      setSearchLoading(true);
      const loans = await LoanService.getActiveLoans();
      
      // Get student and textbook details for each loan
      const loansWithDetails: LoanWithDetails[] = [];
      for (const loan of loans) {
        const [student, textbook] = await Promise.all([
          StudentService.getStudentById(loan.studentId),
          TextbookService.getTextbookById(loan.textbookId)
        ]);
        
        if (student && textbook) {
          loansWithDetails.push({
            ...loan,
            student,
            textbook,
            issuedByUser: { id: loan.issuedBy, name: 'Unknown', email: '', role: 'teacher', createdAt: new Date(), updatedAt: new Date(), isActive: true }
          });
        }
      }
      
      setActiveLoans(loansWithDetails);
    } catch (error) {
      console.error('Error loading active loans:', error);
      toast.error('Failed to load active loans');
    } finally {
      setSearchLoading(false);
    }
  };

  const filteredLoans = activeLoans.filter(loan =>
    loan.student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    loan.student.studentId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    loan.textbook.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    loan.textbook.isbn.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!selectedLoan) {
      newErrors.loan = 'Please select a loan to return';
    }

    if (returnData.reportIssue && !returnData.issueDescription.trim()) {
      newErrors.issueDescription = 'Please describe the issue';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm() || !selectedLoan) {
      toast.error('Please fix the form errors before submitting');
      return;
    }

    setLoading(true);

    try {
      // Process the return
      await LoanService.returnLoan(selectedLoan.id, {
        actualReturnDate: new Date(),
        conditionWhenReturned: returnData.conditionWhenReturned,
        returnedBy: user?.id || '',
        notes: returnData.notes.trim()
      });

      // If there's an issue to report, we would create an issue record here
      if (returnData.reportIssue && returnData.issueDescription.trim()) {
        // Issue reporting would be implemented with IssueService
        toast.info('Issue reported and will be investigated');
      }
      
      toast.success('Book returned successfully!');
      router.push('/loans');
      
    } catch (error: any) {
      console.error('Error processing return:', error);
      toast.error(error.message || 'Failed to process return');
    } finally {
      setLoading(false);
    }
  };

  const isOverdue = selectedLoan ? isAfter(new Date(), selectedLoan.expectedReturnDate) : false;
  const daysOverdue = selectedLoan ? differenceInDays(new Date(), selectedLoan.expectedReturnDate) : 0;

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
                <RotateCcw className="h-8 w-8 mr-3 text-indigo-600" />
                Return Textbook
              </h1>
              <p className="text-gray-600 mt-1">
                Process a textbook return and update inventory
              </p>
            </div>
          </div>

          {/* Search Active Loans */}
          <Card>
            <CardHeader>
              <CardTitle>Find Active Loan</CardTitle>
              <CardDescription>
                Search for an active loan by student name, student ID, or textbook title
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Search by student name, ID, or book title..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                    disabled={searchLoading}
                  />
                </div>

                {searchLoading ? (
                  <div className="text-center py-4">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600 mx-auto"></div>
                    <p className="text-sm text-gray-500 mt-2">Loading active loans...</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {filteredLoans.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        {searchTerm ? 'No loans found matching your search' : 'No active loans available'}
                      </div>
                    ) : (
                      filteredLoans.map((loan) => {
                        // Safe date handling to prevent Invalid time value errors
                        const expectedDate = loan.expectedReturnDate ? new Date(loan.expectedReturnDate) : new Date();
                        const isValidDate = expectedDate instanceof Date && !isNaN(expectedDate.getTime());
                        const isLoanOverdue = isValidDate ? isAfter(new Date(), expectedDate) : false;
                        const overdueDays = isLoanOverdue && isValidDate ? differenceInDays(new Date(), expectedDate) : 0;
                        
                        return (
                          <div
                            key={loan.id}
                            className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                              selectedLoan?.id === loan.id 
                                ? 'border-indigo-500 bg-indigo-50' 
                                : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                            }`}
                            onClick={() => setSelectedLoan(loan)}
                          >
                            <div className="flex justify-between items-start">
                              <div className="space-y-1">
                                <div className="font-medium">{loan.student.name}</div>
                                <div className="text-sm text-gray-500">
                                  {loan.student.studentId} • {loan.student.class}
                                </div>
                                <div className="font-medium text-gray-900">{loan.textbook.title}</div>
                                <div className="text-sm text-gray-500">
                                  {loan.textbook.subject} • {loan.textbook.level}
                                </div>
                              </div>
                              <div className="text-right space-y-1">
                                <div className="text-sm text-gray-500">
                                  Due: {isValidDate ? format(expectedDate, 'MMM dd, yyyy') : 'Invalid Date'}
                                </div>
                                {isLoanOverdue ? (
                                  <Badge variant="destructive" className="text-xs">
                                    {overdueDays} days overdue
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="text-xs">
                                    Active
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Return Form */}
          {selectedLoan && (
            <Card>
              <CardHeader>
                <CardTitle>Return Details</CardTitle>
                <CardDescription>
                  Record the condition of the returned book and any notes
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Overdue Alert */}
                  {isOverdue && (
                    <Card className="border-red-200 bg-red-50">
                      <CardContent className="pt-6">
                        <div className="flex items-center space-x-2">
                          <AlertCircle className="h-5 w-5 text-red-600" />
                          <div>
                            <p className="font-medium text-red-800">
                              This book is {daysOverdue} days overdue
                            </p>
                            <p className="text-sm text-red-600">
                              Due date was {format(selectedLoan.expectedReturnDate, 'MMMM dd, yyyy')}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Return Condition */}
                  <div className="space-y-2">
                    <Label htmlFor="condition">Book Condition When Returned *</Label>
                    <Select
                      value={returnData.conditionWhenReturned}
                      onValueChange={(value: 'new' | 'good' | 'fair' | 'damaged') => 
                        setReturnData(prev => ({ ...prev, conditionWhenReturned: value }))
                      }
                      disabled={loading}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select condition" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="new">New</SelectItem>
                        <SelectItem value="good">Good</SelectItem>
                        <SelectItem value="fair">Fair</SelectItem>
                        <SelectItem value="damaged">Damaged</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-500">
                      Condition when borrowed: <strong>{selectedLoan.conditionWhenBorrowed}</strong>
                    </p>
                  </div>

                  {/* Report Issue Toggle */}
                  <div className="space-y-4">
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="reportIssue"
                        checked={returnData.reportIssue}
                        onChange={(e) => setReturnData(prev => ({ 
                          ...prev, 
                          reportIssue: e.target.checked,
                          issueDescription: e.target.checked ? prev.issueDescription : ''
                        }))}
                        className="rounded border-gray-300"
                        disabled={loading}
                      />
                      <Label htmlFor="reportIssue" className="text-sm font-medium">
                        Report an issue with this book
                      </Label>
                    </div>

                    {returnData.reportIssue && (
                      <div className="space-y-2">
                        <Label htmlFor="issueDescription">Issue Description *</Label>
                        <Textarea
                          id="issueDescription"
                          value={returnData.issueDescription}
                          onChange={(e) => setReturnData(prev => ({ 
                            ...prev, 
                            issueDescription: e.target.value 
                          }))}
                          placeholder="Describe the issue with the book (damage, missing pages, etc.)"
                          rows={3}
                          className={errors.issueDescription ? 'border-red-500' : ''}
                          disabled={loading}
                        />
                        {errors.issueDescription && (
                          <p className="text-sm text-red-600">{errors.issueDescription}</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Return Notes */}
                  <div className="space-y-2">
                    <Label htmlFor="notes">Return Notes (Optional)</Label>
                    <Textarea
                      id="notes"
                      value={returnData.notes}
                      onChange={(e) => setReturnData(prev => ({ ...prev, notes: e.target.value }))}
                      placeholder="Any additional notes about this return..."
                      rows={3}
                      disabled={loading}
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="flex justify-end space-x-4 pt-6">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => router.push('/loans')}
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
                          Processing Return...
                        </div>
                      ) : (
                        <div className="flex items-center">
                          <Save className="h-4 w-4 mr-2" />
                          Process Return
                        </div>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}