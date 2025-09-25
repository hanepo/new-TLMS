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
import { 
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { GraduationCap, ArrowLeft, Save, Check, ChevronsUpDown } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { Student, Textbook, Loan } from '@/lib/types';
import { StudentService, TextbookService, LoanService } from '@/lib/firestore';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

export default function BorrowBookPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [textbooks, setTextbooks] = useState<Textbook[]>([]);
  const [openStudentCombobox, setOpenStudentCombobox] = useState(false);
  const [openTextbookCombobox, setOpenTextbookCombobox] = useState(false);
  
  const [formData, setFormData] = useState({
    studentId: '',
    textbookId: '',
    expectedReturnDate: '',
    conditionWhenBorrowed: 'good' as 'new' | 'good' | 'fair' | 'damaged',
    notes: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [studentsList, textbooksList] = await Promise.all([
        StudentService.getAllStudents(),
        TextbookService.getAvailableTextbooks()
      ]);
      setStudents(studentsList);
      setTextbooks(textbooksList);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load students and textbooks');
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.studentId) {
      newErrors.studentId = 'Please select a student';
    }

    if (!formData.textbookId) {
      newErrors.textbookId = 'Please select a textbook';
    }

    if (!formData.expectedReturnDate) {
      newErrors.expectedReturnDate = 'Expected return date is required';
    } else {
      const returnDate = new Date(formData.expectedReturnDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (returnDate <= today) {
        newErrors.expectedReturnDate = 'Return date must be in the future';
      }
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
      const loanData: Omit<Loan, 'id' | 'createdAt' | 'updatedAt'> = {
        studentId: formData.studentId,
        textbookId: formData.textbookId,
        borrowDate: new Date(),
        expectedReturnDate: new Date(formData.expectedReturnDate),
        status: 'borrowed',
        conditionWhenBorrowed: formData.conditionWhenBorrowed,
        notes: formData.notes.trim(),
        issuedBy: user?.id || ''
      };

      await LoanService.createLoan(loanData);
      
      toast.success('Book borrowed successfully!');
      router.push('/loans');
      
    } catch (error: any) {
      console.error('Error creating loan:', error);
      toast.error(error.message || 'Failed to process loan');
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

  const selectedStudent = students.find(s => s.id === formData.studentId);
  const selectedTextbook = textbooks.find(t => t.id === formData.textbookId);

  // Calculate suggested return date (30 days from now)
  const suggestedReturnDate = new Date();
  suggestedReturnDate.setDate(suggestedReturnDate.getDate() + 30);
  const suggestedDateString = suggestedReturnDate.toISOString().split('T')[0];

  // Set default return date if not set
  useEffect(() => {
    if (!formData.expectedReturnDate) {
      setFormData(prev => ({ ...prev, expectedReturnDate: suggestedDateString }));
    }
  }, [suggestedDateString, formData.expectedReturnDate]);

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
                Borrow Textbook
              </h1>
              <p className="text-gray-600 mt-1">
                Process a new textbook loan for a student
              </p>
            </div>
          </div>

          {/* Form */}
          <Card className="max-w-4xl">
            <CardHeader>
              <CardTitle>Loan Information</CardTitle>
              <CardDescription>
                Select a student and textbook to create a new loan record
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Student Selection */}
                <div className="space-y-2">
                  <Label>Select Student *</Label>
                  <Popover open={openStudentCombobox} onOpenChange={setOpenStudentCombobox}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={openStudentCombobox}
                        className={`w-full justify-between ${errors.studentId ? 'border-red-500' : ''}`}
                        disabled={loading}
                      >
                        {selectedStudent ? (
                          <div className="flex items-center">
                            <span className="font-medium">{selectedStudent.name}</span>
                            <span className="ml-2 text-sm text-gray-500">
                              ({selectedStudent.studentId} • {selectedStudent.class})
                            </span>
                          </div>
                        ) : (
                          "Search and select a student..."
                        )}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0" align="start">
                      <Command>
                        <CommandInput placeholder="Search students..." />
                        <CommandList>
                          <CommandEmpty>No students found.</CommandEmpty>
                          <CommandGroup>
                            {students.map((student) => (
                              <CommandItem
                                key={student.id}
                                value={`${student.name} ${student.studentId} ${student.class}`}
                                onSelect={() => {
                                  handleInputChange('studentId', student.id);
                                  setOpenStudentCombobox(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    formData.studentId === student.id ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                <div>
                                  <div className="font-medium">{student.name}</div>
                                  <div className="text-sm text-gray-500">
                                    {student.studentId} • {student.class} • {student.level}
                                  </div>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  {errors.studentId && (
                    <p className="text-sm text-red-600">{errors.studentId}</p>
                  )}
                </div>

                {/* Textbook Selection */}
                <div className="space-y-2">
                  <Label>Select Textbook *</Label>
                  <Popover open={openTextbookCombobox} onOpenChange={setOpenTextbookCombobox}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={openTextbookCombobox}
                        className={`w-full justify-between ${errors.textbookId ? 'border-red-500' : ''}`}
                        disabled={loading}
                      >
                        {selectedTextbook ? (
                          <div className="flex items-center">
                            <span className="font-medium">{selectedTextbook.title}</span>
                            <span className="ml-2 text-sm text-gray-500">
                              ({selectedTextbook.subject} • {selectedTextbook.level} • {selectedTextbook.availableQuantity} available)
                            </span>
                          </div>
                        ) : (
                          "Search and select a textbook..."
                        )}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0" align="start">
                      <Command>
                        <CommandInput placeholder="Search textbooks..." />
                        <CommandList>
                          <CommandEmpty>No available textbooks found.</CommandEmpty>
                          <CommandGroup>
                            {textbooks.map((textbook) => (
                              <CommandItem
                                key={textbook.id}
                                value={`${textbook.title} ${textbook.subject} ${textbook.level} ${textbook.isbn}`}
                                onSelect={() => {
                                  handleInputChange('textbookId', textbook.id);
                                  setOpenTextbookCombobox(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    formData.textbookId === textbook.id ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                <div>
                                  <div className="font-medium">{textbook.title}</div>
                                  <div className="text-sm text-gray-500">
                                    {textbook.subject} • {textbook.level} • ISBN: {textbook.isbn}
                                  </div>
                                  <div className="text-xs text-green-600">
                                    {textbook.availableQuantity} books available
                                  </div>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  {errors.textbookId && (
                    <p className="text-sm text-red-600">{errors.textbookId}</p>
                  )}
                </div>

                {/* Loan Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="expectedReturnDate">Expected Return Date *</Label>
                    <Input
                      id="expectedReturnDate"
                      type="date"
                      value={formData.expectedReturnDate}
                      onChange={(e) => handleInputChange('expectedReturnDate', e.target.value)}
                      className={errors.expectedReturnDate ? 'border-red-500' : ''}
                      disabled={loading}
                    />
                    {errors.expectedReturnDate && (
                      <p className="text-sm text-red-600">{errors.expectedReturnDate}</p>
                    )}
                    <p className="text-xs text-gray-500">
                      Suggested: {suggestedReturnDate.toLocaleDateString()} (30 days from today)
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="condition">Book Condition When Borrowed</Label>
                    <Select
                      value={formData.conditionWhenBorrowed}
                      onValueChange={(value: 'new' | 'good' | 'fair' | 'damaged') => 
                        handleInputChange('conditionWhenBorrowed', value)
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
                  </div>
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes (Optional)</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => handleInputChange('notes', e.target.value)}
                    placeholder="Any additional notes about this loan..."
                    rows={3}
                    disabled={loading}
                  />
                </div>

                {/* Selected Items Summary */}
                {(selectedStudent || selectedTextbook) && (
                  <Card className="bg-blue-50 border-blue-200">
                    <CardHeader>
                      <CardTitle className="text-lg">Loan Summary</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {selectedStudent && (
                        <div>
                          <h4 className="font-medium text-gray-900">Student:</h4>
                          <div className="bg-white p-3 rounded border">
                            <div className="font-medium">{selectedStudent.name}</div>
                            <div className="text-sm text-gray-500">
                              {selectedStudent.studentId} • {selectedStudent.class} • {selectedStudent.level}
                            </div>
                            {selectedStudent.contactNumber && (
                              <div className="text-sm text-gray-500">
                                Contact: {selectedStudent.contactNumber}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {selectedTextbook && (
                        <div>
                          <h4 className="font-medium text-gray-900">Textbook:</h4>
                          <div className="bg-white p-3 rounded border">
                            <div className="font-medium">{selectedTextbook.title}</div>
                            <div className="text-sm text-gray-500">
                              {selectedTextbook.subject} • {selectedTextbook.level} • ISBN: {selectedTextbook.isbn}
                            </div>
                            <div className="text-sm text-gray-500">
                              Publisher: {selectedTextbook.publisher} • Edition: {selectedTextbook.edition}
                            </div>
                            <div className="flex items-center space-x-2 mt-2">
                              <Badge variant="outline">
                                {selectedTextbook.availableQuantity} available
                              </Badge>
                              <Badge variant="secondary">
                                RM {selectedTextbook.price.toFixed(2)}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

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
                    disabled={loading || !selectedStudent || !selectedTextbook}
                  >
                    {loading ? (
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Processing Loan...
                      </div>
                    ) : (
                      <div className="flex items-center">
                        <Save className="h-4 w-4 mr-2" />
                        Create Loan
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