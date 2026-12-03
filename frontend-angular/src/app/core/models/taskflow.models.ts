export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type UserRole = 'USER' | 'ADMIN';

export interface LoginRequest {
  email: string;
  password: string;
}
export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}
export interface AuthTokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  /** Access-token lifetime in seconds. */
  expiresIn: number;
}

export interface Project {
  id: number;
  name: string;
  description?: string;
  ownerId: number;
}
export interface CreateProjectRequest {
  name: string;
  description?: string;
}
export interface UpdateProjectRequest {
  name?: string;
  description?: string;
}

export interface Task {
  id: number;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  projectId: number;
}
export interface CreateTaskRequest {
  title: string;
  description?: string;
  priority?: TaskPriority;
}
export interface UpdateTaskRequest {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
}

export interface ProfileStats {
  projects: number;
  totalTasks: number;
  todo: number;
  inProgress: number;
  done: number;
}
export interface Profile {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  stats: ProfileStats;
}

export interface UpdateProfileRequest {
  name?: string;
  email?: string;
}

export interface PagedResponse<T> {
  items: T[];
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

/** A user as listed for admins (never includes credentials). */
export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}
