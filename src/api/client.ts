// =====================================================
//  API client — typed fetch wrapper for EduBackend.
//  Handles JWT, JSON, and error normalization.
// =====================================================

import type {
  LoginRequest,
  LoginResponse,
  MeResponse,
  UserResponse,
  CreateUserRequest,
  UpdateUserRequest,
  ClassResponse,
  ClassRequest,
  SubjectResponse,
  SubjectRequest,
  TeacherAssignmentResponse,
  CreateTeacherAssignmentRequest,
  AssignmentResponse,
  AssignmentRequest,
  SubmissionResponse,
  CreateSubmissionRequest,
  UpdateSubmissionRequest,
  ReviewSubmissionRequest,
} from './types';

// API base URL — change if backend lives on a different host/port.
export const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
  'http://localhost:5050';

const TOKEN_KEY = 'edu_jwt_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export class ApiClientError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.errors = errors;
  }
}

interface ApiOptions extends Omit<RequestInit, 'body'> {
  token?: string | null;
  body?: unknown;
}

async function api<T>(
  path: string,
  { token, body, headers, ...rest }: ApiOptions = {}
): Promise<T> {
  const finalToken = token ?? getToken();

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(finalToken ? { Authorization: `Bearer ${finalToken}` } : {}),
      ...(headers as Record<string, string> | undefined),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) {
    return undefined as T;
  }

  // Try to parse JSON (may fail on empty bodies)
  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    // Normalize error
    const d = (data ?? {}) as {
      message?: string;
      Message?: string;
      errors?: Record<string, string[]>;
    };
    const message = d.message || d.Message || res.statusText || 'Request failed';
    throw new ApiClientError(message, res.status, d.errors);
  }

  return data as T;
}

// -----------------------------------------------------
//  AUTH
// -----------------------------------------------------
export const AuthApi = {
  login: (body: LoginRequest) => api<LoginResponse>('/api/Auth/login', { method: 'POST', body }),
  me: (token?: string | null) => api<MeResponse>('/api/Auth/me', { method: 'GET', token }),
  adminPing: (token?: string | null) =>
    api<{ message: string; role: string }>('/api/Auth/admin', { method: 'GET', token }),
  teacherPing: (token?: string | null) =>
    api<{ message: string; role: string }>('/api/Auth/teacher', { method: 'GET', token }),
  studentPing: (token?: string | null) =>
    api<{ message: string; role: string }>('/api/Auth/student', { method: 'GET', token }),
};

// -----------------------------------------------------
//  USERS (Admin only)
// -----------------------------------------------------
export const UsersApi = {
  list: (token?: string | null) =>
    api<UserResponse[]>('/api/Users', { method: 'GET', token }),
  get: (id: number, token?: string | null) =>
    api<UserResponse>(`/api/Users/${id}`, { method: 'GET', token }),
  create: (body: CreateUserRequest, token?: string | null) =>
    api<UserResponse>('/api/Users', { method: 'POST', body, token }),
  update: (id: number, body: UpdateUserRequest, token?: string | null) =>
    api<UserResponse>(`/api/Users/${id}`, { method: 'PUT', body, token }),
  setStatus: (id: number, active: boolean, token?: string | null) =>
    api<{ message: string }>(`/api/Users/${id}/status`, {
      method: 'PATCH',
      body: active,
      token,
    }),
  remove: (id: number, token?: string | null) =>
    api<void>(`/api/Users/${id}`, { method: 'DELETE', token }),
};

// -----------------------------------------------------
//  CLASSES (Admin only)
// -----------------------------------------------------
export const ClassesApi = {
  list: (token?: string | null) =>
    api<ClassResponse[]>('/api/Classes', { method: 'GET', token }),
  get: (id: number, token?: string | null) =>
    api<ClassResponse>(`/api/Classes/${id}`, { method: 'GET', token }),
  create: (body: ClassRequest, token?: string | null) =>
    api<ClassResponse>('/api/Classes', { method: 'POST', body, token }),
  update: (id: number, body: ClassRequest, token?: string | null) =>
    api<ClassResponse>(`/api/Classes/${id}`, { method: 'PUT', body, token }),
  remove: (id: number, token?: string | null) =>
    api<void>(`/api/Classes/${id}`, { method: 'DELETE', token }),
};

// -----------------------------------------------------
//  SUBJECTS (Admin only)
// -----------------------------------------------------
export const SubjectsApi = {
  list: (token?: string | null) =>
    api<SubjectResponse[]>('/api/Subjects', { method: 'GET', token }),
  get: (id: number, token?: string | null) =>
    api<SubjectResponse>(`/api/Subjects/${id}`, { method: 'GET', token }),
  create: (body: SubjectRequest, token?: string | null) =>
    api<SubjectResponse>('/api/Subjects', { method: 'POST', body, token }),
  update: (id: number, body: SubjectRequest, token?: string | null) =>
    api<SubjectResponse>(`/api/Subjects/${id}`, { method: 'PUT', body, token }),
  remove: (id: number, token?: string | null) =>
    api<void>(`/api/Subjects/${id}`, { method: 'DELETE', token }),
};

// -----------------------------------------------------
//  TEACHER ASSIGNMENTS (Admin only)
// -----------------------------------------------------
export interface TeacherWithAssignmentsResponse {
  teacher: UserResponse;
  assignmentCount: number;
  assignments: TeacherAssignmentResponse[];
}

export const TeacherAssignmentsApi = {
  list: (token?: string | null) =>
    api<TeacherAssignmentResponse[]>('/api/TeacherAssignments', { method: 'GET', token }),
  mine: (token?: string | null) =>
    api<TeacherAssignmentResponse[]>('/api/TeacherAssignments/mine', {
      method: 'GET',
      token,
    }),
  byTeacher: (teacherId: number, token?: string | null) =>
    api<TeacherWithAssignmentsResponse>(
      `/api/TeacherAssignments/by-teacher/${teacherId}`,
      { method: 'GET', token }
    ),
  get: (id: number, token?: string | null) =>
    api<TeacherAssignmentResponse>(`/api/TeacherAssignments/${id}`, { method: 'GET', token }),
  create: (body: CreateTeacherAssignmentRequest, token?: string | null) =>
    api<TeacherAssignmentResponse>('/api/TeacherAssignments', {
      method: 'POST',
      body,
      token,
    }),
  remove: (id: number, token?: string | null) =>
    api<void>(`/api/TeacherAssignments/${id}`, { method: 'DELETE', token }),
};

// -----------------------------------------------------
//  ASSIGNMENTS
// -----------------------------------------------------
export const AssignmentsApi = {
  list: (token?: string | null) =>
    api<AssignmentResponse[]>('/api/Assignments', { method: 'GET', token }),
  get: (id: number, token?: string | null) =>
    api<AssignmentResponse>(`/api/Assignments/${id}`, { method: 'GET', token }),
  listForStudent: (token?: string | null) =>
    api<AssignmentResponse[]>('/api/Assignments/student', { method: 'GET', token }),
  create: (body: AssignmentRequest, token?: string | null) =>
    api<AssignmentResponse>('/api/Assignments', { method: 'POST', body, token }),
  update: (id: number, body: AssignmentRequest, token?: string | null) =>
    api<AssignmentResponse>(`/api/Assignments/${id}`, { method: 'PUT', body, token }),
  publish: (id: number, token?: string | null) =>
    api<{ message: string }>(`/api/Assignments/${id}/publish`, { method: 'POST', token }),
  remove: (id: number, token?: string | null) =>
    api<void>(`/api/Assignments/${id}`, { method: 'DELETE', token }),
};

// -----------------------------------------------------
//  SUBMISSIONS
// -----------------------------------------------------
export const SubmissionsApi = {
  list: (token?: string | null) =>
    api<SubmissionResponse[]>('/api/Submissions', { method: 'GET', token }),
  get: (id: number, token?: string | null) =>
    api<SubmissionResponse>(`/api/Submissions/${id}`, { method: 'GET', token }),
  my: (token?: string | null) =>
    api<SubmissionResponse[]>('/api/Submissions/my', { method: 'GET', token }),
  forAssignment: (assignmentId: number, token?: string | null) =>
    api<SubmissionResponse[]>(`/api/Submissions/assignment/${assignmentId}`, {
      method: 'GET',
      token,
    }),
  create: (body: CreateSubmissionRequest, token?: string | null) =>
    api<SubmissionResponse>('/api/Submissions', { method: 'POST', body, token }),
  update: (id: number, body: UpdateSubmissionRequest, token?: string | null) =>
    api<SubmissionResponse>(`/api/Submissions/${id}`, { method: 'PUT', body, token }),
  review: (id: number, body: ReviewSubmissionRequest, token?: string | null) =>
    api<SubmissionResponse>(`/api/Submissions/${id}/review`, {
      method: 'POST',
      body,
      token,
    }),
};