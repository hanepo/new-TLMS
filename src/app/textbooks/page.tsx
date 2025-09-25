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
  BookOpen, 
  Search, 
  Plus, 
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  AlertTriangle,
  Package,
  DollarSign
} from 'lucide-react';
import Link from 'next/link';
import { Textbook } from '@/lib/types';
import { toast } from 'sonner';

import { TextbookService } from '@/lib/firestore';

export default function TextbooksPage() {
  const [textbooks, setTextbooks] = useState<Textbook[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSubject, setFilterSubject] = useState('all');
  const [filterLevel, setFilterLevel] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    loadTextbooks();
  }, []);

  const loadTextbooks = async () => {
    try {
      setLoading(true);
      const textbooksList = await TextbookService.getAllTextbooks();
      setTextbooks(textbooksList);
    } catch (error) {
      console.error('Error loading textbooks:', error);
      toast.error('Failed to load textbooks');
    } finally {
      setLoading(false);
    }
  };

  const filteredTextbooks = textbooks.filter(book => {
    const matchesSearch = book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         book.isbn.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         book.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         book.publisher.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesSubject = filterSubject === 'all' || book.subject === filterSubject;
    const matchesLevel = filterLevel === 'all' || book.level === filterLevel;
    
    let matchesStatus = true;
    if (filterStatus === 'available') {
      matchesStatus = book.availableQuantity > 0;
    } else if (filterStatus === 'out-of-stock') {
      matchesStatus = book.availableQuantity === 0;
    } else if (filterStatus === 'low-stock') {
      matchesStatus = book.availableQuantity > 0 && book.availableQuantity <= 5;
    }
    
    return matchesSearch && matchesSubject && matchesLevel && matchesStatus && book.isActive;
  });

  const uniqueSubjects = ['all', ...Array.from(new Set(textbooks.map(b => b.subject)))];
  const uniqueLevels = ['all', ...Array.from(new Set(textbooks.map(b => b.level)))];

  const getStockStatus = (book: Textbook) => {
    if (book.availableQuantity === 0) {
      return { status: 'Out of Stock', variant: 'destructive' as const };
    } else if (book.availableQuantity <= 5) {
      return { status: 'Low Stock', variant: 'outline' as const };
    }
    return { status: 'In Stock', variant: 'default' as const };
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

  const handleDeleteTextbook = async (bookId: string, bookTitle: string) => {
    if (confirm(`Are you sure you want to delete "${bookTitle}"? This action cannot be undone.`)) {
      try {
        await TextbookService.update('textbooks', bookId, { isActive: false });
        await loadTextbooks(); // Refresh the list
        toast.success('Textbook deactivated successfully');
      } catch (error) {
        toast.error('Failed to delete textbook');
      }
    }
  };

  const totalValue = textbooks.reduce((sum, book) => sum + (book.totalQuantity * book.price), 0);
  const lowStockCount = textbooks.filter(book => book.availableQuantity > 0 && book.availableQuantity <= 5).length;
  const outOfStockCount = textbooks.filter(book => book.availableQuantity === 0).length;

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
                <BookOpen className="h-8 w-8 mr-3 text-indigo-600" />
                Textbook Inventory
              </h1>
              <p className="text-gray-600 mt-1">
                Manage textbook inventory, stock levels, and availability
              </p>
            </div>
            <Button asChild className="bg-indigo-600 hover:bg-indigo-700">
              <Link href="/textbooks/add">
                <Plus className="h-4 w-4 mr-2" />
                Add New Textbook
              </Link>
            </Button>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Books</CardTitle>
                <BookOpen className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{textbooks.filter(b => b.isActive).length}</div>
                <p className="text-xs text-muted-foreground">Different titles</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Inventory</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {textbooks.reduce((sum, book) => sum + book.totalQuantity, 0)}
                </div>
                <p className="text-xs text-muted-foreground">Total units</p>
              </CardContent>
            </Card>
            
            <Card className={lowStockCount > 0 ? "border-yellow-200 bg-yellow-50" : ""}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Low Stock</CardTitle>
                <AlertTriangle className={`h-4 w-4 ${lowStockCount > 0 ? 'text-yellow-600' : 'text-muted-foreground'}`} />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${lowStockCount > 0 ? 'text-yellow-900' : ''}`}>
                  {lowStockCount}
                </div>
                <p className={`text-xs ${lowStockCount > 0 ? 'text-yellow-700' : 'text-muted-foreground'}`}>
                  Books ≤ 5 units
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Value</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">RM {totalValue.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground">Inventory value</p>
              </CardContent>
            </Card>
          </div>

          {/* Alerts */}
          {outOfStockCount > 0 && (
            <Card className="border-red-200 bg-red-50">
              <CardHeader>
                <CardTitle className="flex items-center text-red-800">
                  <AlertTriangle className="h-5 w-5 mr-2" />
                  Out of Stock Alert
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-red-700">
                  {outOfStockCount} textbook{outOfStockCount > 1 ? 's are' : ' is'} currently out of stock and need immediate restocking.
                </p>
                <Button size="sm" className="mt-3 bg-red-600 hover:bg-red-700" onClick={() => setFilterStatus('out-of-stock')}>
                  View Out of Stock Books
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Filters and Search */}
          <Card>
            <CardHeader>
              <CardTitle>Search and Filter Textbooks</CardTitle>
              <CardDescription>
                Find textbooks by title, ISBN, subject, or publisher
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <Label htmlFor="search">Search Textbooks</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      id="search"
                      placeholder="Search by title, ISBN, subject..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="subject-filter">Filter by Subject</Label>
                  <select
                    id="subject-filter"
                    value={filterSubject}
                    onChange={(e) => setFilterSubject(e.target.value)}
                    className="w-full mt-1 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                  >
                    {uniqueSubjects.map(subject => (
                      <option key={subject} value={subject}>
                        {subject === 'all' ? 'All Subjects' : subject}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <Label htmlFor="level-filter">Filter by Level</Label>
                  <select
                    id="level-filter"
                    value={filterLevel}
                    onChange={(e) => setFilterLevel(e.target.value)}
                    className="w-full mt-1 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                  >
                    {uniqueLevels.map(level => (
                      <option key={level} value={level}>
                        {level === 'all' ? 'All Levels' : level}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <Label htmlFor="status-filter">Filter by Status</Label>
                  <select
                    id="status-filter"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="w-full mt-1 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                  >
                    <option value="all">All Status</option>
                    <option value="available">In Stock</option>
                    <option value="low-stock">Low Stock</option>
                    <option value="out-of-stock">Out of Stock</option>
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Textbooks Table */}
          <Card>
            <CardHeader>
              <CardTitle>Textbook Inventory ({filteredTextbooks.length})</CardTitle>
              <CardDescription>
                Complete list of textbooks in the system
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Book Details</TableHead>
                      <TableHead>ISBN</TableHead>
                      <TableHead>Subject & Level</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead>Condition</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTextbooks.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">
                          <div className="text-gray-500">
                            <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
                            <p>No textbooks found matching your criteria</p>
                            <p className="text-sm">Try adjusting your search or filters</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredTextbooks.map((book) => {
                        const stockStatus = getStockStatus(book);
                        return (
                          <TableRow key={book.id}>
                            <TableCell>
                              <div className="flex items-center space-x-3">
                                <div className="flex-shrink-0">
                                  <img 
                                    src={book.imageUrl} 
                                    alt={book.title}
                                    className="h-12 w-8 object-cover rounded border"
                                    onError={(e) => {
                                      const target = e.target as HTMLImageElement;
                                      target.src = 'https://storage.googleapis.com/workspace-0f70711f-8b4e-4d94-86f1-2a93ccde5887/image/6a9e50c3-42b2-460e-bb9c-b16b0bd3eb78.png';
                                    }}
                                  />
                                </div>
                                <div>
                                  <div className="font-medium">{book.title}</div>
                                  <div className="text-sm text-gray-500">{book.publisher}</div>
                                  <div className="text-xs text-gray-500">Edition: {book.edition}</div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="font-mono text-sm">{book.isbn}</TableCell>
                            <TableCell>
                              <div>
                                <Badge variant="outline">{book.subject}</Badge>
                                <div className="text-sm text-gray-500 mt-1">{book.level}</div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="space-y-1">
                                <div className="font-medium">
                                  {book.availableQuantity} / {book.totalQuantity}
                                </div>
                                <Badge variant={stockStatus.variant} className="text-xs">
                                  {stockStatus.status}
                                </Badge>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge className={`text-xs ${getConditionColor(book.condition)}`}>
                                {book.condition.charAt(0).toUpperCase() + book.condition.slice(1)}
                              </Badge>
                            </TableCell>
                            <TableCell>RM {book.price.toFixed(2)}</TableCell>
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
                                    <Link href={`/textbooks/${book.id}`}>
                                      <Eye className="mr-2 h-4 w-4" />
                                      View Details
                                    </Link>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem asChild>
                                    <Link href={`/textbooks/${book.id}/edit`}>
                                      <Edit className="mr-2 h-4 w-4" />
                                      Edit Textbook
                                    </Link>
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem 
                                    className="text-red-600"
                                    onClick={() => handleDeleteTextbook(book.id, book.title)}
                                  >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete Textbook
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