// =====================================================
//  API types — mirror the EduBackend API contract.
//  See API_DOCUMENTATION.md for the full schema.
// =====================================================

export type UserRole = 0 | 1 | 2; // Admin | Teacher | Student
export type AssignmentStatusCode = 0 | 1; // Draft | Published
export type SubmissionStatusCode = 0 | 1 | 2 | 3; // Submitted | Graded | Returned | Late

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  userId: number;
  fullName: string;
  email: string;
  role: 'Admin' | 'Teacher' | 'Student';
}

export interface MeResponse {
  userId: number;
  fullName: string;
  email: string;
  role: 'Admin' | 'Teacher' | 'Student';
  classId: number | null;
  className: string | null;
  classCode: string | null;
}

export interface UserResponse {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  classId: number | null;
  className: string | null;
  classCode: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface CreateUserRequest {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  classId?: number | null;
}

export interface UpdateUserRequest {
  fullName: string;
  email: string;
  role: UserRole;
  classId?: number | null;
}

export interface ClassResponse {
  id: number;
  name: string;
  code: string;
  description: string | null;
}

export interface ClassRequest {
  name: string;
  code: string;
  description?: string;
}

export interface SubjectResponse {
  id: number;
  name: string;
  code: string;
  description: string | null;
  createdAt: string;
}

export interface SubjectRequest {
  name: string;
  code: string;
  description?: string;
}

export interface TeacherAssignmentResponse {
  id: number;
  teacherId: number;
  teacherName: string;
  classId: number;
  className: string;
  classCode: string;
  subjectId: number;
  subjectName: string;
  subjectCode: string;
  assignedAt: string;
}

export interface CreateTeacherAssignmentRequest {
  teacherId: number;
  classId: number;
  subjectId: number;
}

export interface AssignmentResponse {
  id: number;
  title: string;
  description: string;
  deadline: string;
  maximumMarks: number;
  status: AssignmentStatusCode;
  teacherId: number;
  teacherName: string;
  classId: number;
  className: string;
  classCode: string;
  subjectId: number;
  subjectName: string;
  subjectCode: string;
  createdAt: string;
  updatedAt: string | null;
}

export interface AssignmentRequest {
  title: string;
  description: string;
  deadline: string; // ISO 8601 UTC
  maximumMarks: number;
  classId: number;
  subjectId: number;
}

export interface SubmissionResponse {
  id: number;
  assignmentId: number;
  assignmentTitle: string;
  subjectName: string | null;
  subjectCode: string | null;
  className: string | null;
  classCode: string | null;
  deadline: string | null;
  studentId: number;
  studentName: string;
  answer: string;
  submittedAt: string;
  updatedAt: string | null;
  marks: number | null;
  feedback: string | null;
  status: SubmissionStatusCode;
  gradedAt: string | null;
}

export interface CreateSubmissionRequest {
  assignmentId: number;
  answer: string;
}

export interface UpdateSubmissionRequest {
  answer: string;
}

export interface ReviewSubmissionRequest {
  marks: number;
  feedback?: string;
}

export interface ApiValidationError {
  success: false;
  message: 'Validation failed.';
  errors: Record<string, string[]>;
}

export interface ApiError {
  message?: string;
  Message?: string;
  errors?: Record<string, string[]>;
}
