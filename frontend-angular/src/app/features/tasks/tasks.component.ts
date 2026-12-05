import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { combineLatest, map, startWith } from 'rxjs';
import { Project, Task, TaskPriority, TaskStatus } from '../../core/models/taskflow.models';
import { DashboardStore, ViewMode } from '../dashboard/dashboard.store';
import { EmptyProjectsComponent } from '../dashboard/components/empty-projects.component';
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from '../dashboard/components/options';
import {
  NewProject,
  ProjectFormModalComponent,
} from '../dashboard/components/project-form-modal.component';
import { TaskBoardComponent } from '../dashboard/components/task-board.component';
import { NewTask, TaskFormModalComponent } from '../dashboard/components/task-form-modal.component';
import { TaskListComponent } from '../dashboard/components/task-list.component';
import { DataPageComponent, FilterGroup } from '../../shared/data-page/data-page.component';
import { FormDialog } from '../../shared/data-page/form-dialog';

/** Tasks of all projects: search, filters (project, status, priority), list/board, task form. */
@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [
    AsyncPipe,
    DataPageComponent,
    TaskListComponent,
    TaskBoardComponent,
    EmptyProjectsComponent,
    TaskFormModalComponent,
    ProjectFormModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (vm$ | async; as vm) {
      @if (vm.projects?.length === 0) {
        <app-empty-projects (create)="projectDialog.show()" />
      } @else if (vm.projects) {
        <app-data-page
          title="Tasks"
          subtitle="Tasks of all your projects. Filter by project, status or priority."
          createLabel="New task"
          searchPlaceholder="Search tasks…"
          [search]="store.search$.value"
          [filters]="vm.filters"
          (create)="taskDialog.show()"
          (searchChange)="store.search$.next($event)"
          (filterChange)="onFilter($event)"
        >
          <div pageToolbar class="seg-view" role="group" aria-label="View mode">
            <button
              type="button"
              [class.active]="vm.view === 'list'"
              (click)="store.setView('list')"
            >
              <svg viewBox="0 0 24 24" class="ico">
                <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
              </svg>
              List
            </button>
            <button
              type="button"
              [class.active]="vm.view === 'board'"
              (click)="store.setView('board')"
            >
              <svg viewBox="0 0 24 24" class="ico">
                <rect x="3" y="3" width="5" height="18" rx="1" />
                <rect x="10" y="3" width="5" height="12" rx="1" />
                <rect x="17" y="3" width="4" height="8" rx="1" />
              </svg>
              Board
            </button>
          </div>

          @if (vm.view === 'list') {
            <app-task-list
              [list]="vm.list"
              [projectNames]="vm.projectNames"
              (move)="move($event.task, $event.status)"
              (edit)="taskDialog.show($event)"
              (remove)="remove($event, vm.list.items.length)"
              (pageChange)="store.setPage($event)"
            />
          } @else {
            <app-task-board
              [board]="vm.board"
              (move)="move($event.task, $event.status)"
              (edit)="taskDialog.show($event)"
              (remove)="remove($event, 0)"
            />
          }
        </app-data-page>
      }

      @if (taskDialog.open() && vm.projects) {
        @defer {
          <app-task-form-modal
            [task]="taskDialog.editing()"
            [projects]="vm.projects"
            [defaultProjectId]="vm.projectId"
            [saving]="taskDialog.saving()"
            (save)="saveTask($event)"
            (closed)="taskDialog.close()"
          />
        }
      }
      @if (projectDialog.open()) {
        @defer {
          <app-project-form-modal
            [project]="projectDialog.editing()"
            [saving]="projectDialog.saving()"
            (save)="saveProject($event)"
            (closed)="projectDialog.close()"
          />
        }
      }
    }
  `,
})
export class TasksComponent {
  readonly store = inject(DashboardStore);

  readonly taskDialog = new FormDialog<Task>();
  readonly projectDialog = new FormDialog<Project>();

  /** One view-model stream for the whole template (a single async subscription). */
  readonly vm$ = combineLatest({
    projects: this.store.projects$.pipe(startWith(null as Project[] | null)),
    projectId: this.store.selectedId$,
    list: this.store.list$,
    board: this.store.board$,
    view: this.store.view$,
    status: this.store.status$,
    priority: this.store.priority$,
  }).pipe(
    map((vm) => ({
      ...vm,
      projectNames: Object.fromEntries((vm.projects ?? []).map((p) => [p.id, p.name])),
      filters: this.filtersFor(vm.projects ?? [], vm.projectId, vm.view, vm.status, vm.priority),
    })),
  );

  private filtersFor(
    projects: Project[],
    projectId: number | null,
    view: ViewMode,
    status: TaskStatus | '',
    priority: TaskPriority | '',
  ): FilterGroup[] {
    const groups: FilterGroup[] = [];
    if (projects.length > 1) {
      groups.push({
        key: 'project',
        allLabel: 'All projects',
        value: projectId === null ? '' : String(projectId),
        options: projects.map((p) => ({ value: String(p.id), label: p.name })),
      });
    }
    // The board always shows every status, so only the list gets a status filter.
    if (view === 'list') {
      groups.push({
        key: 'status',
        allLabel: 'All statuses',
        value: status,
        options: STATUS_OPTIONS,
      });
    }
    groups.push({
      key: 'priority',
      allLabel: 'All priorities',
      value: priority,
      options: PRIORITY_OPTIONS,
    });
    return groups;
  }

  onFilter(e: { key: string; value: string }) {
    if (e.key === 'project') this.store.selectProject(e.value ? Number(e.value) : null);
    else if (e.key === 'status') this.store.setStatus(e.value as TaskStatus | '');
    else this.store.setPriority(e.value as TaskPriority | '');
  }

  move(task: Task, status: TaskStatus) {
    this.store.moveTask(task, status);
  }

  remove(task: Task, itemsOnPage: number) {
    if (confirm(`Delete task "${task.title}"?`)) this.store.deleteTask(task, itemsOnPage);
  }

  saveTask(task: NewTask) {
    const editing = this.taskDialog.editing();
    this.taskDialog.submit(
      editing
        ? this.store.updateTask(editing.id, task.title, task.description, task.priority)
        : this.store.createTask(task.projectId, task.title, task.description, task.priority),
    );
  }

  saveProject(project: NewProject) {
    this.projectDialog.submit(this.store.createProject(project.name, project.description));
  }
}
