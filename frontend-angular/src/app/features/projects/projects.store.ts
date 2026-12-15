import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, map, Observable, of, tap } from 'rxjs';
import { errorMessage } from '../../core/http/error-message';
import { Project } from '../../core/models/taskflow.models';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';

/** The caller's projects, shared by every page of the signed-in shell. */
@Injectable()
export class ProjectsStore {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  /** null until the first load finished. */
  readonly projects = signal<Project[] | null>(null);

  constructor() {
    this.reload();
  }

  reload(): void {
    this.api
      .getAllProjects()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => this.projects.set(items),
        error: (e: unknown) => {
          this.projects.update((p) => p ?? []);
          this.toast.error(errorMessage(e, 'Could not load projects'));
        },
      });
  }

  create(name: string, description: string): Observable<boolean> {
    return this.api.createProject({ name, description: description || undefined }).pipe(
      tap(() => {
        this.reload();
        this.toast.success('Project created');
      }),
      map(() => true),
      catchError((e: unknown) => this.fail(e, 'Could not create the project')),
    );
  }

  update(id: number, name: string, description: string): Observable<boolean> {
    return this.api.updateProject(id, { name, description }).pipe(
      tap(() => {
        this.reload();
        this.toast.success('Project updated');
      }),
      map(() => true),
      catchError((e: unknown) => this.fail(e, 'Could not update the project')),
    );
  }

  private fail(e: unknown, fallback: string): Observable<boolean> {
    this.toast.error(errorMessage(e, fallback));
    return of(false);
  }
}
