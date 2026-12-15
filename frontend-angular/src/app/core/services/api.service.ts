import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { forkJoin, map, Observable, of, switchMap } from 'rxjs';
import {
  CreateProjectRequest,
  CreateTaskRequest,
  PagedResponse,
  Profile,
  Project,
  Task,
  TaskPriority,
  TaskStatus,
  UpdateProfileRequest,
  UpdateProjectRequest,
  UpdateTaskRequest,
  User,
  UserRole,
} from '../models/taskflow.models';
import { RuntimeConfigService } from './runtime-config.service';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(RuntimeConfigService);

  getProfile() {
    return this.http.get<Profile>(`${this.config.baseUrl()}/users/me`);
  }

  updateProfile(payload: UpdateProfileRequest) {
    return this.http.patch<Profile>(`${this.config.baseUrl()}/users/me`, payload);
  }

  /** Admin only. */
  getUsers(options: { search?: string; role?: UserRole | ''; page?: number; limit?: number } = {}) {
    let params = new HttpParams().set('page', options.page ?? 1).set('limit', options.limit ?? 10);
    if (options.role) params = params.set('role', options.role);
    if (options.search) params = params.set('search', options.search);
    return this.http.get<PagedResponse<User>>(`${this.config.baseUrl()}/users`, { params });
  }

  /** Admin only. */
  updateUserRole(userId: number, role: UserRole) {
    return this.http.patch<User>(`${this.config.baseUrl()}/users/${userId}/role`, { role });
  }

  getProjects(page = 1, limit = 10) {
    const params = new HttpParams().set('page', page).set('limit', limit);
    return this.http.get<PagedResponse<Project>>(`${this.config.baseUrl()}/projects`, { params });
  }

  /** Every project of the caller: follows the paging so nothing is silently cut off. */
  getAllProjects(): Observable<Project[]> {
    const limit = 100;
    return this.getProjects(1, limit).pipe(
      switchMap((first) => {
        if (first.totalPages <= 1) return of(first.items);
        const rest = Array.from({ length: first.totalPages - 1 }, (_, i) =>
          this.getProjects(i + 2, limit),
        );
        return forkJoin(rest).pipe(map((pages) => [first, ...pages].flatMap((p) => p.items)));
      }),
    );
  }

  createProject(payload: CreateProjectRequest) {
    return this.http.post<Project>(`${this.config.baseUrl()}/projects`, payload);
  }

  updateProject(projectId: number, payload: UpdateProjectRequest) {
    return this.http.patch<Project>(`${this.config.baseUrl()}/projects/${projectId}`, payload);
  }

  /** Tasks of every project the caller can see; projectId narrows it to one project. */
  getTasks(
    options: {
      projectId?: number | null;
      status?: TaskStatus | '';
      priority?: TaskPriority | '';
      search?: string;
      page?: number;
      limit?: number;
    } = {},
  ) {
    let params = new HttpParams().set('page', options.page ?? 1).set('limit', options.limit ?? 10);
    if (options.projectId) params = params.set('projectId', options.projectId);
    if (options.status) params = params.set('status', options.status);
    if (options.priority) params = params.set('priority', options.priority);
    if (options.search) params = params.set('search', options.search);
    return this.http.get<PagedResponse<Task>>(this.config.baseUrl() + '/tasks', { params });
  }

  createTask(projectId: number, payload: CreateTaskRequest) {
    return this.http.post<Task>(`${this.config.baseUrl()}/projects/${projectId}/tasks`, payload);
  }

  updateTask(taskId: number, payload: UpdateTaskRequest) {
    return this.http.patch<Task>(`${this.config.baseUrl()}/tasks/${taskId}`, payload);
  }

  deleteTask(taskId: number) {
    return this.http.delete<void>(`${this.config.baseUrl()}/tasks/${taskId}`);
  }
}
