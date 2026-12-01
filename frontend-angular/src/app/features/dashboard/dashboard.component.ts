import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { Router } from '@angular/router';
import { combineLatest, startWith } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { RuntimeConfigService } from '../../core/services/runtime-config.service';
import { Project, Task, TaskStatus } from '../../core/models/taskflow.models';
import { DashboardStore } from './dashboard.store';
import { EmptyProjectsComponent } from './components/empty-projects.component';
import { NewProject, ProjectFormModalComponent } from './components/project-form-modal.component';
import { ProjectHeaderComponent } from './components/project-header.component';
import { ProjectSidebarComponent } from './components/project-sidebar.component';
import { StatsBarComponent } from './components/stats-bar.component';
import { TaskBoardComponent } from './components/task-board.component';
import { TaskFiltersComponent } from './components/task-filters.component';
import { NewTask, TaskFormModalComponent } from './components/task-form-modal.component';
import { TaskListComponent } from './components/task-list.component';
import { TaskToolbarComponent } from './components/task-toolbar.component';
import { ToastComponent } from './components/toast.component';
import { TopbarComponent } from './components/topbar.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    AsyncPipe,
    TopbarComponent,
    ProjectSidebarComponent,
    ProjectHeaderComponent,
    StatsBarComponent,
    TaskToolbarComponent,
    TaskFiltersComponent,
    TaskListComponent,
    TaskBoardComponent,
    EmptyProjectsComponent,
    TaskFormModalComponent,
    ProjectFormModalComponent,
    ToastComponent,
  ],
  providers: [DashboardStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (vm$ | async; as vm) {
      <div class="app-shell">
        <app-topbar
          [backendLabel]="config.target() === 'nest' ? 'Nest.js' : 'Spring Boot'"
          [menuOpen]="sidebarOpen()"
          (menuToggle)="sidebarOpen.set(!sidebarOpen())"
          (logout)="logout()"
        />

        <app-project-sidebar
          [projects]="vm.projects"
          [selectedId]="vm.project?.id ?? null"
          [open]="sidebarOpen()"
          (pick)="pick($event)"
          (add)="openModal('project')"
          (dismiss)="sidebarOpen.set(false)"
        />

        <main class="content">
          @if (vm.project; as proj) {
            <app-task-toolbar
              [search]="store.search$.value"
              [view]="vm.view"
              (searchChange)="store.search$.next($event)"
              (viewChange)="store.setView($event)"
            />
            <app-project-header
              [project]="proj"
              (newTask)="openModal('task')"
              (edit)="editProject(proj)"
            />
            <app-stats-bar [stats]="vm.stats" />
            <app-task-filters
              [view]="vm.view"
              [status]="vm.status"
              [priority]="vm.priority"
              (statusChange)="store.setStatus($event)"
              (priorityChange)="store.setPriority($event)"
            />

            @if (vm.view === 'list') {
              <app-task-list
                [list]="vm.list"
                (move)="move($event.task, $event.status)"
                (edit)="editTask($event)"
                (remove)="remove($event, vm.list.items.length)"
                (pageChange)="store.setPage($event)"
              />
            } @else {
              <app-task-board
                [board]="vm.board"
                (move)="move($event.task, $event.status)"
                (edit)="editTask($event)"
                (remove)="remove($event, 0)"
              />
            }
          } @else if (vm.projects !== null) {
            <app-empty-projects (create)="openModal('project')" />
          }
        </main>

        @if (vm.project) {
          <button class="fab" type="button" (click)="openModal('task')" aria-label="New task">
            <svg viewBox="0 0 24 24" class="ico"><path d="M12 5v14M5 12h14" /></svg>
          </button>
        }

        @switch (modal()) {
          @case ('task') {
            <app-task-form-modal
              [task]="editingTask()"
              [saving]="saving()"
              (save)="saveTask(vm.project, $event)"
              (closed)="closeModal()"
            />
          }
          @case ('project') {
            <app-project-form-modal
              [project]="editingProject()"
              [saving]="saving()"
              (save)="saveProject($event)"
              (closed)="closeModal()"
            />
          }
        }

        <app-toast [message]="vm.toast" />
      </div>
    }
  `,
})
export class DashboardComponent {
  readonly store = inject(DashboardStore);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly config = inject(RuntimeConfigService);

  // UI-only state
  readonly sidebarOpen = signal(false);
  readonly modal = signal<'task' | 'project' | null>(null);
  readonly saving = signal(false);
  /** Set while a form modal is editing an existing record (null = creating). */
  readonly editingTask = signal<Task | null>(null);
  readonly editingProject = signal<Project | null>(null);

  /** One view-model stream for the whole template (a single async subscription). */
  readonly vm$ = combineLatest({
    projects: this.store.projects$.pipe(startWith(null as Project[] | null)),
    project: this.store.selectedProject$.pipe(startWith(null as Project | null)),
    stats: this.store.stats$,
    list: this.store.visibleList$,
    board: this.store.visibleBoard$,
    view: this.store.view$,
    status: this.store.status$,
    priority: this.store.priority$,
    toast: this.store.toast$,
  });

  pick(p: Project) {
    this.store.selectProject(p.id);
    this.sidebarOpen.set(false);
  }

  move(task: Task, status: TaskStatus) {
    this.store.moveTask(task, status);
  }

  remove(task: Task, itemsOnPage: number) {
    if (confirm(`Delete task "${task.title}"?`)) this.store.deleteTask(task, itemsOnPage);
  }

  // ---- modal ----
  openModal(kind: 'task' | 'project') {
    this.sidebarOpen.set(false);
    this.modal.set(kind);
  }

  editTask(task: Task) {
    this.editingTask.set(task);
    this.openModal('task');
  }

  editProject(project: Project) {
    this.editingProject.set(project);
    this.openModal('project');
  }

  closeModal() {
    this.modal.set(null);
    this.editingTask.set(null);
    this.editingProject.set(null);
    this.saving.set(false);
  }

  saveTask(project: Project | null, task: NewTask) {
    const editing = this.editingTask();
    if ((!editing && !project) || this.saving()) return;
    this.saving.set(true);
    const request$ = editing
      ? this.store.updateTask(editing.id, task.title, task.description, task.priority)
      : this.store.createTask(project!.id, task.title, task.description, task.priority);
    request$.subscribe((ok) => {
      this.saving.set(false);
      if (ok) this.closeModal();
    });
  }

  saveProject(project: NewProject) {
    if (this.saving()) return;
    this.saving.set(true);
    const editing = this.editingProject();
    const request$ = editing
      ? this.store.updateProject(editing.id, project.name, project.description)
      : this.store.createProject(project.name, project.description);
    request$.subscribe((ok) => {
      this.saving.set(false);
      if (ok) this.closeModal();
    });
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
