"use client";

import React, { useState, useEffect, Suspense } from 'react';

// Force dynamic rendering for Firebase
export const dynamic = 'force-dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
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
import { AlertTriangle, ArrowLeft, Save, Search, GraduationCap } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { Issue, LoanWithDetails } from '@/lib/types';
import { useAuth } from '@/contexts/AuthContext';
import { LoanService, StudentService, TextbookService, IssueService, UserService } from '@/lib/firestore';

function ReportIssueForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState<LoanWithDetails | null>(null);
  const [availableLoans, setAvailableLoans] = useState<LoanWithDetails[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    issueType: 'damaged' as 'lost' | 'damaged' | 'stolen',
    description: '',
    replacementCost: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Load active loans for selection
  useEffect(() => {
    loadActiveLoans();
  }, []);

  const loadActiveLoans = async () => {
    try {
      setSearchLoading(true);
      
      // Get active loans from Firestore
      const loans = await LoanService.getActiveLoans();
      
      // Get details for each loan
      const loansWithDetails: LoanWithDetails[] = [];
      for (const loan of loans) {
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
              issuedByUser
            });
          }
        } catch (err) {
          console.error('Error loading loan details:', err);
        }
      }
      
      setAvailableLoans(loansWithDetails);

      // Pre-select loan if loanId is in URL
      const loanIdFromUrl = searchParams.get('loanId');
      if (loanIdFromUrl) {
        const preSelectedLoan = loansWithDetails.find(loan => loan.id === loanIdFromUrl);
        if (preSelectedLoan) {
          setSelectedLoan(preSelectedLoan);
        }
      }
      
    } catch (error) {
      console.error('Error loading active loans:', error);
      toast.error('Failed to load active loans');
      setAvailableLoans([]);
    } finally {
      setSearchLoading(false);
    }
  };

  const filteredLoans = availableLoans.filter(loan => 
    loan.student?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    loan.student?.studentId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    loan.textbook?.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    loan.textbook?.isbn?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!selectedLoan) {
      newErrors.loan = 'Please select an active loan';
    }

    if (!formData.issueType) {
      newErrors.issueType = 'Please select issue type';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Please provide a detailed description';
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
      if (!selectedLoan || !user) {
        throw new Error('Missing required data');
      }

      const issueData: Omit<Issue, 'id' | 'createdAt' | 'updatedAt'> = {
        loanId: selectedLoan.id,
        studentId: selectedLoan.studentId,
        textbookId: selectedLoan.textbookId,
        issueType: formData.issueType,
        description: formData.description.trim(),
        reportedDate: new Date(),
        reportedBy: user.id,
        status: 'reported',
        replacementCost: formData.replacementCost ? parseFloat(formData.replacementCost) : undefined
      };

      // Save to Firestore
      await IssueService.createIssue(issueData);
      
      toast.success('Issue reported successfully!');
      router.push('/issues');
      
    } catch (error: any) {
      console.error('Error reporting issue:', error);
      toast.error(error.message || 'Failed to report issue');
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

  const handleLoanSelect = (loan: LoanWithDetails) => {
    setSelectedLoan(loan);
    if (errors.loan) {
      setErrors(prev => ({ ...prev, loan: '' }));
    }
  };

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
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
                Report Textbook Issue
              </h1>
              <p className="text-gray-600 mt-1">
                Report lost, damaged, or stolen textbooks
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Loan Selection */}
            <Card>
              <CardHeader>
                <CardTitle>Find Active Loan</CardTitle>
                <CardDescription>
                  Search for the loan associated with the problematic textbook
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="search">Search Active Loans</Label>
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

                {errors.loan && (
                  <p className="text-sm text-red-600">{errors.loan}</p>
                )}

                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {searchLoading ? (
                    <div className="text-center py-4">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600 mx-auto mb-2"></div>
                      <p className="text-sm text-gray-500">Loading active loans...</p>
                    </div>
                  ) : filteredLoans.length === 0 ? (
                    <div className="text-center py-8">
                      <div className="text-gray-500">
                        <AlertTriangle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>No active loans found</p>
                        <p className="text-sm">
                          {searchTerm 
                            ? 'Try a different search term or clear the search' 
                            : 'You need active loans to report issues. Start by creating loans first.'
                          }
                        </p>
                        <div className="flex flex-col sm:flex-row gap-2 mt-4">
                          <Button asChild className="bg-indigo-600 hover:bg-indigo-700">
                            <Link href="/loans/borrow">
                              <GraduationCap className="h-4 w-4 mr-2" />
                              Create New Loan
                            </Link>
                          </Button>
                          {searchTerm && (
                            <Button variant="outline" onClick={() => setSearchTerm('')}>
                              Clear Search
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    filteredLoans.map((loan) => (
                      <div
                        key={loan.id}
                        className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                          selectedLoan?.id === loan.id 
                            ? 'border-indigo-500 bg-indigo-50' 
                            : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                        onClick={() => handleLoanSelect(loan)}
                      >
                        <div className="space-y-1">
                          <div className="font-medium">{loan.student.name}</div>
                          <div className="text-sm text-gray-500">
                            {loan.student.studentId} • {loan.student.class}
                          </div>
                          <div className="font-medium text-gray-900">{loan.textbook.title}</div>
                          <div className="text-sm text-gray-500">
                            {loan.textbook.subject} • ISBN: {loan.textbook.isbn}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {selectedLoan && (
                  <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-sm text-green-800">
                      ✓ Selected: {selectedLoan.student.name} - {selectedLoan.textbook.title}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Issue Report Form */}
            <Card>
              <CardHeader>
                <CardTitle>Issue Details</CardTitle>
                <CardDescription>
                  Provide details about the textbook issue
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
                      <SelectTrigger className={errors.issueType ? 'border-red-500' : ''}>
                        <SelectValue placeholder="Select issue type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="damaged">Damaged</SelectItem>
                        <SelectItem value="lost">Lost</SelectItem>
                        <SelectItem value="stolen">Stolen</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.issueType && (
                      <p className="text-sm text-red-600">{errors.issueType}</p>
                    )}
                  </div>

                  {/* Description */}
                  <div className="space-y-2">
                    <Label htmlFor="description">Description *</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => handleInputChange('description', e.target.value)}
                      placeholder="Provide detailed description of the issue..."
                      rows={4}
                      className={errors.description ? 'border-red-500' : ''}
                      disabled={loading}
                    />
                    {errors.description && (
                      <p className="text-sm text-red-600">{errors.description}</p>
                    )}
                    <p className="text-xs text-gray-500">
                      Minimum 10 characters. Be specific about the damage or circumstances.
                    </p>
                  </div>

                  {/* Replacement Cost */}
                  <div className="space-y-2">
                    <Label htmlFor="replacementCost">Estimated Replacement Cost (RM)</Label>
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
                    <p className="text-xs text-gray-500">
                      Leave empty if cost is unknown. This can be updated later.
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex justify-end space-x-4 pt-6">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => router.push('/issues')}
                      disabled={loading}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      className="bg-red-600 hover:bg-red-700"
                      disabled={loading || !selectedLoan}
                    >
                      {loading ? (
                        <div className="flex items-center">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          Reporting Issue...
                        </div>
                      ) : (
                        <div className="flex items-center">
                          <Save className="h-4 w-4 mr-2" />
                          Report Issue
                        </div>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Information Card */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Important Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-sm text-gray-600">
                • Issues can only be reported for active textbook loans
              </p>
              <p className="text-sm text-gray-600">
                • Provide as much detail as possible to help with investigation
              </p>
              <p className="text-sm text-gray-600">
                • The system will automatically notify relevant coordinators
              </p>
              <p className="text-sm text-red-600 font-medium">
                • For immediate emergencies, contact the school office directly
              </p>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

export default function ReportIssuePage() {
  return (
    <Suspense fallback={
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
    }>
      <ReportIssueForm />
    </Suspense>
  );
}