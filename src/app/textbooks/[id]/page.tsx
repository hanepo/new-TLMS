"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/Layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, BookOpen, Edit, Package, DollarSign } from 'lucide-react';
import Link from 'next/link';
import { Textbook } from '@/lib/types';
import { toast } from 'sonner';
import { TextbookService } from '@/lib/firestore';

// Force dynamic rendering for Firebase
export const dynamic = 'force-dynamic';

export default function TextbookDetailsPage() {
  const params = useParams();
  const textbookId = params?.id as string;
  
  const [textbook, setTextbook] = useState<Textbook | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (textbookId) {
      loadTextbookDetails();
    }
  }, [textbookId]);

  const loadTextbookDetails = async () => {
    try {
      setLoading(true);
      
      // Get textbook from Firestore
      const textbookData = await TextbookService.getTextbookById(textbookId);
      
      if (!textbookData) {
        setNotFound(true);
        return;
      }

      setTextbook(textbookData);
      
    } catch (error) {
      console.error('Error loading textbook details:', error);
      toast.error('Failed to load textbook details');
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  const getStockStatus = (book: Textbook) => {
    if (book.availableQuantity === 0) {
      return { status: 'Out of Stock', variant: 'destructive' as const, color: 'bg-red-100 text-red-800' };
    } else if (book.availableQuantity <= 5) {
      return { status: 'Low Stock', variant: 'outline' as const, color: 'bg-yellow-100 text-yellow-800' };
    }
    return { status: 'In Stock', variant: 'default' as const, color: 'bg-green-100 text-green-800' };
  };

  const getConditionColor = (condition: string) => {
    switch (condition) {
      case 'new':
        return 'bg-green-100 text-green-800';
      case 'good':
        return 'bg-blue-100 text-blue-800';
      case 'fair':
        return 'bg-yellow-100 text-yellow-800';
      case 'damaged':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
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

  const stockStatus = getStockStatus(textbook);
  const totalValue = textbook.totalQuantity * textbook.price;

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button variant="outline" size="sm" asChild>
                <Link href="/textbooks">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Textbooks
                </Link>
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                  <BookOpen className="h-8 w-8 mr-3 text-indigo-600" />
                  {textbook.title}
                </h1>
                <p className="text-gray-600 mt-1">
                  Textbook details and inventory information
                </p>
              </div>
            </div>
            <Button asChild>
              <Link href={`/textbooks/${textbook.id}/edit`}>
                <Edit className="h-4 w-4 mr-2" />
                Edit Textbook
              </Link>
            </Button>
          </div>

          {/* Textbook Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Book Image and Basic Info */}
            <Card>
              <CardHeader>
                <CardTitle>Book Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {textbook.imageUrl && (
                  <div className="flex justify-center">
                    <img 
                      src={textbook.imageUrl} 
                      alt={textbook.title}
                      className="h-48 w-32 object-cover rounded border shadow-lg"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjMwMCIgdmlld0JveD0iMCAwIDIwMCAzMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iMzAwIiBmaWxsPSIjRjNGNEY2Ii8+Cjx0ZXh0IHg9IjEwMCIgeT0iMTUwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOUI5QkE0IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxNiI+Tm8gSW1hZ2U8L3RleHQ+Cjwvc3ZnPgo=';
                      }}
                    />
                  </div>
                )}
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-500">Subject & Level</p>
                    <div className="flex space-x-2">
                      <Badge variant="outline">{textbook.subject}</Badge>
                      <Badge variant="secondary">{textbook.level}</Badge>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Publisher</p>
                    <p className="font-medium">{textbook.publisher}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Edition</p>
                    <p>{textbook.edition}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">ISBN</p>
                    <p className="font-mono">{textbook.isbn}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Stock Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Package className="h-5 w-5 mr-2" />
                  Stock Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500">Availability Status</p>
                  <Badge variant={stockStatus.variant} className={stockStatus.color}>
                    {stockStatus.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Available Copies</p>
                  <p className="text-2xl font-bold">{textbook.availableQuantity}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total Copies</p>
                  <p className="text-xl font-semibold">{textbook.totalQuantity}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Currently Borrowed</p>
                  <p className="text-lg font-medium">
                    {textbook.totalQuantity - textbook.availableQuantity}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Condition</p>
                  <Badge className={`${getConditionColor(textbook.condition)}`}>
                    {textbook.condition.charAt(0).toUpperCase() + textbook.condition.slice(1)}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            {/* Financial Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <DollarSign className="h-5 w-5 mr-2" />
                  Financial Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500">Unit Price</p>
                  <p className="text-2xl font-bold">RM {textbook.price.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total Inventory Value</p>
                  <p className="text-xl font-semibold">RM {totalValue.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Available Value</p>
                  <p className="text-lg font-medium">
                    RM {(textbook.availableQuantity * textbook.price).toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Status</p>
                  <Badge variant={textbook.isActive ? "default" : "secondary"}>
                    {textbook.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Description */}
          {textbook.description && (
            <Card>
              <CardHeader>
                <CardTitle>Description</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-900">{textbook.description}</p>
              </CardContent>
            </Card>
          )}

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>
                Common actions you can perform with this textbook
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                <Button asChild className="bg-indigo-600 hover:bg-indigo-700">
                  <Link href={`/loans/borrow?textbookId=${textbook.id}`}>
                    <BookOpen className="h-4 w-4 mr-2" />
                    Borrow This Book
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href={`/textbooks/${textbook.id}/edit`}>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Details
                  </Link>
                </Button>
                {textbook.availableQuantity <= 5 && textbook.availableQuantity > 0 && (
                  <Button variant="outline" className="border-yellow-500 text-yellow-700">
                    <Package className="h-4 w-4 mr-2" />
                    Low Stock Alert
                  </Button>
                )}
                {textbook.availableQuantity === 0 && (
                  <Button variant="outline" className="border-red-500 text-red-700">
                    <Package className="h-4 w-4 mr-2" />
                    Out of Stock
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}