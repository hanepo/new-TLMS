"use client";

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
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
import { BookOpen, ArrowLeft, Save } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { Textbook } from '@/lib/types';
import { TextbookService } from '@/lib/firestore';

// Force dynamic rendering for Firebase
export const dynamic = 'force-dynamic';

const subjects = [
  'Mathematics', 'English', 'Science', 'History', 'Geography', 
  'Chemistry', 'Physics', 'Biology', 'Malay Language', 'Moral Studies',
  'Islamic Studies', 'Art', 'Music', 'Physical Education'
];

const levels = [
  'Form 1', 'Form 2', 'Form 3', 'Form 4', 'Form 5'
];

const conditions = [
  { value: 'new', label: 'New' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
  { value: 'damaged', label: 'Damaged' }
];

export default function EditTextbookPage() {
  const router = useRouter();
  const params = useParams();
  const textbookId = params?.id as string;
  
  const [textbook, setTextbook] = useState<Textbook | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    isbn: '',
    subject: '',
    level: '',
    publisher: '',
    edition: '',
    totalQuantity: '',
    price: '',
    condition: 'new' as 'new' | 'good' | 'fair' | 'damaged',
    description: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (textbookId) {
      loadTextbook();
    }
  }, [textbookId]);

  const loadTextbook = async () => {
    try {
      setInitialLoading(true);
      const textbookData = await TextbookService.getTextbookById(textbookId);
      
      if (!textbookData) {
        setNotFound(true);
        return;
      }

      setTextbook(textbookData);
      setFormData({
        title: textbookData.title,
        isbn: textbookData.isbn,
        subject: textbookData.subject,
        level: textbookData.level,
        publisher: textbookData.publisher,
        edition: textbookData.edition || '',
        totalQuantity: textbookData.totalQuantity.toString(),
        price: textbookData.price.toString(),
        condition: textbookData.condition,
        description: textbookData.description || ''
      });
      
    } catch (error) {
      console.error('Error loading textbook:', error);
      toast.error('Failed to load textbook details');
      setNotFound(true);
    } finally {
      setInitialLoading(false);
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Book title is required';
    }

    if (!formData.isbn.trim()) {
      newErrors.isbn = 'ISBN is required';
    } else if (!/^[\d-]+$/.test(formData.isbn.trim())) {
      newErrors.isbn = 'ISBN should contain only numbers and dashes';
    }

    if (!formData.subject) {
      newErrors.subject = 'Subject is required';
    }

    if (!formData.level) {
      newErrors.level = 'Level is required';
    }

    if (!formData.publisher.trim()) {
      newErrors.publisher = 'Publisher is required';
    }

    if (!formData.totalQuantity) {
      newErrors.totalQuantity = 'Quantity is required';
    } else if (parseInt(formData.totalQuantity) <= 0) {
      newErrors.totalQuantity = 'Quantity must be greater than 0';
    }

    if (!formData.price) {
      newErrors.price = 'Price is required';
    } else if (parseFloat(formData.price) <= 0) {
      newErrors.price = 'Price must be greater than 0';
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
      if (!textbook) {
        throw new Error('Textbook data not loaded');
      }

      const updateData: Partial<Textbook> = {
        title: formData.title.trim(),
        isbn: formData.isbn.trim(),
        subject: formData.subject,
        level: formData.level,
        publisher: formData.publisher.trim(),
        edition: formData.edition.trim() || '2024',
        totalQuantity: parseInt(formData.totalQuantity),
        price: parseFloat(formData.price),
        condition: formData.condition,
        description: formData.description.trim() || undefined,
        // Keep available quantity unchanged unless total quantity changed
        availableQuantity: parseInt(formData.totalQuantity) !== textbook.totalQuantity 
          ? Math.min(textbook.availableQuantity, parseInt(formData.totalQuantity))
          : textbook.availableQuantity
      };

      await TextbookService.updateTextbook(textbookId, updateData);
      
      toast.success('Textbook updated successfully!');
      router.push(`/textbooks/${textbookId}`);
      
    } catch (error: any) {
      console.error('Error updating textbook:', error);
      toast.error(error.message || 'Failed to update textbook');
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

  if (initialLoading) {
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

  if (notFound || !textbook) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="space-y-6">
            <div className="text-center py-12">
              <BookOpen className="h-24 w-24 mx-auto text-gray-400 mb-4" />
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Textbook Not Found</h1>
              <p className="text-gray-600 mb-6">The requested textbook could not be found.</p>
              <Button asChild>
                <Link href="/textbooks">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Textbooks
                </Link>
              </Button>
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
          <div className="flex items-center space-x-4">
            <Button variant="outline" size="sm" asChild>
              <Link href={`/textbooks/${textbookId}`}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Textbook
              </Link>
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                <BookOpen className="h-8 w-8 mr-3 text-indigo-600" />
                Edit Textbook
              </h1>
              <p className="text-gray-600 mt-1">
                Update {textbook.title} information
              </p>
            </div>
          </div>

          {/* Form */}
          <Card className="max-w-4xl">
            <CardHeader>
              <CardTitle>Textbook Information</CardTitle>
              <CardDescription>
                Update the textbook details below. Fields marked with * are required.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Basic Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="title">Book Title *</Label>
                    <Input
                      id="title"
                      type="text"
                      value={formData.title}
                      onChange={(e) => handleInputChange('title', e.target.value)}
                      placeholder="e.g., Mathematics Form 2"
                      className={errors.title ? 'border-red-500' : ''}
                      disabled={loading}
                    />
                    {errors.title && (
                      <p className="text-sm text-red-600">{errors.title}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="isbn">ISBN *</Label>
                    <Input
                      id="isbn"
                      type="text"
                      value={formData.isbn}
                      onChange={(e) => handleInputChange('isbn', e.target.value)}
                      placeholder="e.g., 978-967-65-4321-0"
                      className={errors.isbn ? 'border-red-500' : ''}
                      disabled={loading}
                    />
                    {errors.isbn && (
                      <p className="text-sm text-red-600">{errors.isbn}</p>
                    )}
                  </div>
                </div>

                {/* Subject and Level */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="subject">Subject *</Label>
                    <Select
                      value={formData.subject}
                      onValueChange={(value) => handleInputChange('subject', value)}
                      disabled={loading}
                    >
                      <SelectTrigger className={errors.subject ? 'border-red-500' : ''}>
                        <SelectValue placeholder="Select subject" />
                      </SelectTrigger>
                      <SelectContent>
                        {subjects.map((subject) => (
                          <SelectItem key={subject} value={subject}>
                            {subject}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.subject && (
                      <p className="text-sm text-red-600">{errors.subject}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="level">Level *</Label>
                    <Select
                      value={formData.level}
                      onValueChange={(value) => handleInputChange('level', value)}
                      disabled={loading}
                    >
                      <SelectTrigger className={errors.level ? 'border-red-500' : ''}>
                        <SelectValue placeholder="Select level" />
                      </SelectTrigger>
                      <SelectContent>
                        {levels.map((level) => (
                          <SelectItem key={level} value={level}>
                            {level}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.level && (
                      <p className="text-sm text-red-600">{errors.level}</p>
                    )}
                  </div>
                </div>

                {/* Publisher and Edition */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="publisher">Publisher *</Label>
                    <Input
                      id="publisher"
                      type="text"
                      value={formData.publisher}
                      onChange={(e) => handleInputChange('publisher', e.target.value)}
                      placeholder="e.g., Pearson Malaysia"
                      className={errors.publisher ? 'border-red-500' : ''}
                      disabled={loading}
                    />
                    {errors.publisher && (
                      <p className="text-sm text-red-600">{errors.publisher}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edition">Edition</Label>
                    <Input
                      id="edition"
                      type="text"
                      value={formData.edition}
                      onChange={(e) => handleInputChange('edition', e.target.value)}
                      placeholder="e.g., 2024"
                      disabled={loading}
                    />
                  </div>
                </div>

                {/* Quantity, Price, and Condition */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="totalQuantity">Total Quantity *</Label>
                    <Input
                      id="totalQuantity"
                      type="number"
                      value={formData.totalQuantity}
                      onChange={(e) => handleInputChange('totalQuantity', e.target.value)}
                      placeholder="e.g., 100"
                      min="1"
                      className={errors.totalQuantity ? 'border-red-500' : ''}
                      disabled={loading}
                    />
                    {errors.totalQuantity && (
                      <p className="text-sm text-red-600">{errors.totalQuantity}</p>
                    )}
                    <p className="text-xs text-gray-500">
                      Current available: {textbook?.availableQuantity}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="price">Price (RM) *</Label>
                    <Input
                      id="price"
                      type="number"
                      step="0.01"
                      value={formData.price}
                      onChange={(e) => handleInputChange('price', e.target.value)}
                      placeholder="e.g., 25.50"
                      min="0.01"
                      className={errors.price ? 'border-red-500' : ''}
                      disabled={loading}
                    />
                    {errors.price && (
                      <p className="text-sm text-red-600">{errors.price}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="condition">Condition</Label>
                    <Select
                      value={formData.condition}
                      onValueChange={(value: 'new' | 'good' | 'fair' | 'damaged') => handleInputChange('condition', value)}
                      disabled={loading}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select condition" />
                      </SelectTrigger>
                      <SelectContent>
                        {conditions.map((condition) => (
                          <SelectItem key={condition.value} value={condition.value}>
                            {condition.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    placeholder="Brief description of the textbook (optional)"
                    rows={3}
                    disabled={loading}
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex justify-end space-x-4 pt-6">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.push(`/textbooks/${textbookId}`)}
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
                        Updating...
                      </div>
                    ) : (
                      <div className="flex items-center">
                        <Save className="h-4 w-4 mr-2" />
                        Update Textbook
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