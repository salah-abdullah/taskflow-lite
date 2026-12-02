import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { combineLatest, startWith } from 'rxjs';
import { Project, Task, TaskStatus } from '../../core/models/taskflow.models';
import { DashboardStore } from '../dashboard/dashboard.store';
import { EmptyProjectsComponent } from '../dashboard/components/empty-projects.component';
import {
  NewProject,
  ProjectFormModalComponent,
} from '../dashboard/components/project-form-modal.component';
import { ProjectHeaderComponent } from '../dashboard/components/project-header.component';
import { StatsBarComponent } from '../dashboard/components/stats-bar.component';
import { TaskBoardComponent } from '../dashboard/components/task-board.component';
import { TaskFiltersComponent } from '../dashboard/components/task-filters.component';
import { NewTask, TaskFormModalComponent } from '../dashboard/components/task-form-modal.component';
import { TaskListComponent } from '../dashboard/components/task-list.component';
import { TaskToolbarComponent } from '../dashboard/components/task-toolbar.component';

/** Tasks of the selected project: stats, filters, list/board and the task/project forms. */
@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [
    AsyncPipe,
    ProjectHeaderComponent,
    StatsBarComponent,
    TaskToolbarComponent,
    TaskFiltersComponent,
    TaskListComponent,
    TaskBoardComponent,
    EmptyProjectsComponent,
    TaskFormModalComponent,
    ProjectFormModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .picker {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .picker select {
      width: auto;
      min-width: 180px;
      max-width: 100%;
    }
  `,
  template: `
    @if (vm$ | async; as vm) {
      @if (vm.project; as proj) {
        <label class="picker">
          <span class="muted">Project</span>
          <select aria-label="Project" (change)="store.selectProject(+$any($event.target).value)">
            @for (p of vm.projects; track p.id) {
              <option [value]="p.id" [selected]="p.id === proj.id">{{ p.name }}</option>
            }
          </select>
        </label>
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

        <button class="fab" type="button" (click)="openModal('task')" aria-label="New task">
          <svg viewBox="0 0 24 24" class="ico"><path d="M12 5v14M5 12h14" /></svg>
        </button>
      } @else if (vm.projects !== null) {
        <app-empty-projects (create)="openModal('project')" />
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
    }
  `,
})
export class TasksComponent {
  readonly store = inject(DashboardStore);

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
    list: this.store.list$,
    board: this.store.board$,
    view: this.store.view$,
    status: this.store.status$,
    priority: this.store.priority$,
  });

  move(task: Task, status: TaskStatus) {
    this.store.moveTask(task, status);
  }

  remove(task: Task, itemsOnPage: number) {
    if (confirm(`Delete task "${task.title}"?`)) this.store.deleteTask(task, itemsOnPage);
  }

  // ---- modal ----
  openModal(kind: 'task' | 'project') {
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
}
