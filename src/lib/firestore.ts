import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  startAfter,
  QueryDocumentSnapshot,
  DocumentData,
  Timestamp,
  serverTimestamp
} from 'firebase/firestore';
import { db } from './firebase';
import { User, Student, Textbook, Loan, Issue } from './types';
import { QueryConstraint } from 'firebase/firestore';

// Collection names
export const COLLECTIONS = {
  USERS: 'users',
  STUDENTS: 'students',
  TEXTBOOKS: 'textbooks',
  LOANS: 'loans',
  ISSUES: 'issues',
  CLASSES: 'classes'
} as const;

// Convert Firestore timestamp to Date
export const timestampToDate = (timestamp?: Timestamp | Date | null): Date => {
  if (!timestamp) return new Date();
  if (timestamp instanceof Timestamp) return timestamp.toDate();
  if (timestamp instanceof Date) return timestamp;
  return new Date();
};


// Convert Date to Firestore timestamp
export const dateToTimestamp = (date: Date) => {
  return Timestamp.fromDate(date);
};

// Simple cache for frequently accessed data
// Generic cache
const cache = new Map<string, { data: unknown; timestamp: number; ttl: number }>();

const getCached = <T>(key: string): T | null => {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < cached.ttl) {
    return cached.data as T;  // 👈 cast back to T
  }
  cache.delete(key);
  return null;
};

const setCache = <T>(key: string, data: T, ttl: number = 5 * 60 * 1000) => {
  cache.set(key, { data, timestamp: Date.now(), ttl });
};


// Generic CRUD operations
export class FirestoreService {
  // Create document
  static async create<T>(collectionName: string, data: Omit<T, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const docRef = await addDoc(collection(db, collectionName), {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    
    // Clear relevant caches when creating new documents
    cache.forEach((_, key) => {
      if (key.startsWith(collectionName)) {
        cache.delete(key);
      }
    });
    
    return docRef.id;
  }

  // Get document by ID with caching
  static async getById<T>(collectionName: string, id: string): Promise<T | null> {
    const cacheKey = `${collectionName}:${id}`;
    const cached = getCached<T>(cacheKey);
    if (cached) return cached;
    
    const docRef = doc(db, collectionName, id);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data();
      const result = {
        id: docSnap.id,
        ...data,
        createdAt: timestampToDate(data.createdAt),
        updatedAt: timestampToDate(data.updatedAt)
      } as T;
      
      setCache(cacheKey, result);
      return result;
    }
    return null;
  }

  // Get all documents with caching
  static async getAll<T>(collectionName: string, constraints: QueryConstraint[] = []): Promise<T[]> {
    const cacheKey = `${collectionName}:all:${JSON.stringify(constraints)}`;
    const cached = getCached<T[]>(cacheKey);
    if (cached) return cached;
    
    const q = query(collection(db, collectionName), ...constraints);
    const querySnapshot = await getDocs(q);
    
    const result = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: timestampToDate(doc.data().createdAt),
      updatedAt: timestampToDate(doc.data().updatedAt)
    })) as T[];
    
    setCache(cacheKey, result, 2 * 60 * 1000); // 2 minute cache for lists
    return result;
  }

  // Update document
  static async update<T>(collectionName: string, id: string, data: Partial<T>): Promise<void> {
    const docRef = doc(db, collectionName, id);
    await updateDoc(docRef, {
      ...data,
      updatedAt: serverTimestamp()
    });
    
    // Clear related caches when updating
    cache.forEach((_, key) => {
      if (key.includes(collectionName)) {
        cache.delete(key);
      }
    });
  }

  // Delete document
  static async delete(collectionName: string, id: string): Promise<void> {
    const docRef = doc(db, collectionName, id);
    await deleteDoc(docRef);
  }

  // Get documents with pagination
  static async getPaginated<T>(
    collectionName: string, 
    pageSize: number = 20,
    lastDoc?: QueryDocumentSnapshot<DocumentData>,
    constraints: QueryConstraint[] = []
  ): Promise<{ documents: T[], lastDoc: QueryDocumentSnapshot<DocumentData> | null }> {
    let q = query(
      collection(db, collectionName),
      ...constraints,
      orderBy('createdAt', 'desc'),
      limit(pageSize)
    );

    if (lastDoc) {
      q = query(q, startAfter(lastDoc));
    }

    const querySnapshot = await getDocs(q);
    const documents = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: timestampToDate(doc.data().createdAt),
      updatedAt: timestampToDate(doc.data().updatedAt)
    })) as T[];

    const lastDocument = querySnapshot.docs[querySnapshot.docs.length - 1] || null;

    return { documents, lastDoc: lastDocument };
  }
}

// User-specific operations
export class UserService extends FirestoreService {
  static async createUser(userData: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    return this.create<User>(COLLECTIONS.USERS, userData);
  }

  static async getUserById(id: string): Promise<User | null> {
    return this.getById<User>(COLLECTIONS.USERS, id);
  }

  static async getAllUsers(): Promise<User[]> {
    return this.getAll<User>(COLLECTIONS.USERS, [
      where('isActive', '==', true),
      orderBy('name')
    ]);
  }

  static async getTeachers(): Promise<User[]> {
    return this.getAll<User>(COLLECTIONS.USERS, [
      where('role', '==', 'teacher'),
      where('isActive', '==', true),
      orderBy('name')
    ]);
  }

  static async updateUser(id: string, userData: Partial<User>): Promise<void> {
    return this.update<User>(COLLECTIONS.USERS, id, userData);
  }
}

// Student-specific operations
export class StudentService extends FirestoreService {
  static async createStudent(studentData: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    return this.create<Student>(COLLECTIONS.STUDENTS, studentData);
  }

  static async getStudentById(id: string): Promise<Student | null> {
    return this.getById<Student>(COLLECTIONS.STUDENTS, id);
  }

  static async getAllStudents(): Promise<Student[]> {
    return this.getAll<Student>(COLLECTIONS.STUDENTS, [
      where('isActive', '==', true),
      orderBy('name')
    ]);
  }

  static async getStudentsByClass(className: string): Promise<Student[]> {
    return this.getAll<Student>(COLLECTIONS.STUDENTS, [
      where('class', '==', className),
      where('isActive', '==', true),
      orderBy('name')
    ]);
  }

  static async updateStudent(id: string, studentData: Partial<Student>): Promise<void> {
    return this.update<Student>(COLLECTIONS.STUDENTS, id, studentData);
  }

  static async searchStudents(searchTerm: string): Promise<Student[]> {
    // In a real implementation, you might want to use Algolia or similar for better search
    const students = await this.getAllStudents();
    return students.filter(student => 
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.studentId.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }
}

// Textbook-specific operations
export class TextbookService extends FirestoreService {
  static async createTextbook(textbookData: Omit<Textbook, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    return this.create<Textbook>(COLLECTIONS.TEXTBOOKS, {
      ...textbookData,
      availableQuantity: textbookData.totalQuantity
    });
  }

  static async getTextbookById(id: string): Promise<Textbook | null> {
    return this.getById<Textbook>(COLLECTIONS.TEXTBOOKS, id);
  }

  static async getAllTextbooks(): Promise<Textbook[]> {
    return this.getAll<Textbook>(COLLECTIONS.TEXTBOOKS, [
      where('isActive', '==', true),
      orderBy('title')
    ]);
  }

  static async getAvailableTextbooks(): Promise<Textbook[]> {
    return this.getAll<Textbook>(COLLECTIONS.TEXTBOOKS, [
      where('isActive', '==', true),
      where('availableQuantity', '>', 0),
      orderBy('title')
    ]);
  }

  static async getLowStockTextbooks(threshold: number = 5): Promise<Textbook[]> {
    return this.getAll<Textbook>(COLLECTIONS.TEXTBOOKS, [
      where('isActive', '==', true),
      where('availableQuantity', '<=', threshold),
      where('availableQuantity', '>', 0)
    ]);
  }

  static async updateTextbook(id: string, textbookData: Partial<Textbook>): Promise<void> {
    return this.update<Textbook>(COLLECTIONS.TEXTBOOKS, id, textbookData);
  }

  static async updateInventory(id: string, quantityChange: number): Promise<void> {
    const textbook = await this.getTextbookById(id);
    if (textbook) {
      const newQuantity = textbook.availableQuantity + quantityChange;
      await this.updateTextbook(id, { 
        availableQuantity: Math.max(0, newQuantity) 
      });
    }
  }
}

// Loan-specific operations
export class LoanService extends FirestoreService {
  static async createLoan(loanData: Omit<Loan, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    // Update textbook inventory
    await TextbookService.updateInventory(loanData.textbookId, -1);
    
    return this.create<Loan>(COLLECTIONS.LOANS, loanData);
  }

  static async getLoanById(id: string): Promise<Loan | null> {
    return this.getById<Loan>(COLLECTIONS.LOANS, id);
  }

  static async getActiveLoans(): Promise<Loan[]> {
    return this.getAll<Loan>(COLLECTIONS.LOANS, [
      where('status', '==', 'borrowed'),
      orderBy('borrowDate', 'desc')
    ]);
  }

  static async getAllLoans(): Promise<Loan[]> {
    return this.getAll<Loan>(COLLECTIONS.LOANS, [
      orderBy('borrowDate', 'desc')
    ]);
  }

  static async getOverdueLoans(): Promise<Loan[]> {
    const today = new Date();
    return this.getAll<Loan>(COLLECTIONS.LOANS, [
      where('status', '==', 'borrowed'),
      where('expectedReturnDate', '<', dateToTimestamp(today))
    ]);
  }

  static async getStudentLoans(studentId: string): Promise<Loan[]> {
    return this.getAll<Loan>(COLLECTIONS.LOANS, [
      where('studentId', '==', studentId),
      orderBy('borrowDate', 'desc')
    ]);
  }

  static async returnLoan(
    loanId: string, 
    returnData: {
      actualReturnDate: Date;
      conditionWhenReturned: 'new' | 'good' | 'fair' | 'damaged';
      returnedBy: string;
      notes?: string;
    }
  ): Promise<void> {
    const loan = await this.getLoanById(loanId);
    if (loan && loan.status === 'borrowed') {
      // Update loan record
      await this.update<Loan>(COLLECTIONS.LOANS, loanId, {
        ...returnData,
        status: 'returned'
      });

      // Update textbook inventory
      await TextbookService.updateInventory(loan.textbookId, 1);
    }
  }

  static async updateLoan(id: string, loanData: Partial<Loan>): Promise<void> {
    return this.update<Loan>(COLLECTIONS.LOANS, id, loanData);
  }
}

// Issue-specific operations
export class IssueService extends FirestoreService {
  static async createIssue(issueData: Omit<Issue, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    return this.create<Issue>(COLLECTIONS.ISSUES, issueData);
  }

  static async getIssueById(id: string): Promise<Issue | null> {
    return this.getById<Issue>(COLLECTIONS.ISSUES, id);
  }

  static async getAllIssues(): Promise<Issue[]> {
    return this.getAll<Issue>(COLLECTIONS.ISSUES, [
      orderBy('reportedDate', 'desc')
    ]);
  }

  static async getUnresolvedIssues(): Promise<Issue[]> {
    return this.getAll<Issue>(COLLECTIONS.ISSUES, [
      where('status', 'in', ['reported', 'investigating']),
      orderBy('reportedDate', 'desc')
    ]);
  }

  static async updateIssue(id: string, issueData: Partial<Issue>): Promise<void> {
    return this.update<Issue>(COLLECTIONS.ISSUES, id, issueData);
  }

  static async resolveIssue(
    issueId: string, 
    resolutionData: {
      status: 'resolved' | 'closed';
      resolutionNotes: string;
      resolvedBy: string;
      resolvedDate: Date;
      replacementCost?: number;
    }
  ): Promise<void> {
    return this.updateIssue(issueId, resolutionData);
  }
}
