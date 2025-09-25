// Type definitions for TLMS application

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'coordinator' | 'teacher';
  assignedClasses?: string[]; // For teachers
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
}

export interface Student {
  id: string;
  name: string;
  studentId: string; // School student ID
  class: string;
  level: string; // Form 1, Form 2, etc.
  contactNumber?: string;
  parentContact?: string;
  address?: string;
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
}

export interface Textbook {
  id: string;
  title: string;
  isbn: string;
  subject: string;
  level: string; // Form 1, Form 2, etc.
  publisher: string;
  edition?: string;
  totalQuantity: number;
  availableQuantity: number;
  price: number;
  condition: 'new' | 'good' | 'fair' | 'damaged';
  description?: string;
  imageUrl?: string;
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
}

export interface Loan {
  id: string;
  studentId: string;
  textbookId: string;
  borrowDate: Date;
  expectedReturnDate: Date;
  actualReturnDate?: Date;
  status: 'borrowed' | 'returned' | 'overdue' | 'lost';
  conditionWhenBorrowed: 'new' | 'good' | 'fair' | 'damaged';
  conditionWhenReturned?: 'new' | 'good' | 'fair' | 'damaged';
  notes?: string;
  issuedBy: string; // User ID who issued the loan
  returnedBy?: string; // User ID who processed the return
  createdAt: Date;
  updatedAt: Date;
}

export interface Issue {
  id: string;
  loanId: string;
  studentId: string;
  textbookId: string;
  issueType: 'lost' | 'damaged' | 'stolen';
  description: string;
  reportedDate: Date;
  reportedBy: string; // User ID
  status: 'reported' | 'investigating' | 'resolved' | 'closed';
  resolutionNotes?: string;
  replacementCost?: number;
  resolvedDate?: Date;
  resolvedBy?: string; // User ID
  createdAt: Date;
  updatedAt: Date;
}

export interface Class {
  id: string;
  name: string; // e.g., "1A", "2B", "3C"
  level: string; // Form 1, Form 2, etc.
  assignedTeacher?: string; // User ID
  totalStudents: number;
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
}

export interface DashboardStats {
  totalStudents: number;
  totalTextbooks: number;
  totalLoans: number;
  activeLoans: number;
  overdueLoans: number;
  totalIssues: number;
  unresolvedIssues: number;
  lowStockBooks: number;
}

export interface ReportFilter {
  startDate?: Date;
  endDate?: Date;
  studentClass?: string;
  subject?: string;
  status?: string;
  level?: string;
}

export interface LoanWithDetails extends Loan {
  student: Student;
  textbook: Textbook;
  issuedByUser: User;
  returnedByUser?: User;
}

export interface IssueWithDetails extends Issue {
  loan: Loan;
  student: Student;
  textbook: Textbook;
  reportedByUser: User;
  resolvedByUser?: User;
}

export interface NotificationItem {
  id: string;
  type: 'overdue' | 'issue' | 'low-stock' | 'return-reminder';
  title: string;
  message: string;
  data: any;
  isRead: boolean;
  createdAt: Date;
}
