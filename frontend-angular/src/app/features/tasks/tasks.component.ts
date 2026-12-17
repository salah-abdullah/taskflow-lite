import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Project, Task, TaskPriority, TaskStatus } from '../../core/models/taskflow.models';
import { ConfirmService } from '../../core/services/confirm.service';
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
import { ProjectsStore } from '../projects/projects.store';
import { TasksStore } from './tasks.store';

/** Tasks of all projects: search, filters (project, status, priority), list/board, task form. */
@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [
    DataPageComponent,
    TaskListComponent,
    TaskBoardComponent,
    EmptyProjectsComponent,
    TaskFormModalComponent,
    ProjectFormModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (projects(); as projects) {
      @if (projects.length === 0) {
        <app-empty-projects (create)="projectDialog.show()" />
      } @else {
        <app-data-page
          title="Tasks"
          subtitle="Tasks of all your projects. Filter by project, status or priority."
          createLabel="New task"
          searchPlaceholder="Search tasks…"
          [search]="store.search()"
          [filters]="filters()"
          (create)="taskDialog.show()"
          (searchChange)="store.search.set($event)"
          (filterChange)="onFilter($event)"
        >
          <div
            pageToolbar
            class="flex gap-0.5 rounded-full border border-transparent bg-surface-2 p-1"
            role="group"
            aria-label="View mode"
          >
            <button
              type="button"
              [class]="viewTab(store.view() === 'list')"
              [attr.aria-pressed]="store.view() === 'list'"
              (click)="store.setView('list')"
            >
              <svg viewBox="0 0 24 24" class="ico [--ico:16px]" aria-hidden="true">
                <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
              </svg>
              List
            </button>
            <button
              type="button"
              [class]="viewTab(store.view() === 'board')"
              [attr.aria-pressed]="store.view() === 'board'"
              (click)="store.setView('board')"
            >
              <svg viewBox="0 0 24 24" class="ico [--ico:16px]" aria-hidden="true">
                <rect x="3" y="3" width="5" height="18" rx="1" />
                <rect x="10" y="3" width="5" height="12" rx="1" />
                <rect x="17" y="3" width="4" height="8" rx="1" />
              </svg>
              Board
            </button>
          </div>

          @if (store.view() === 'list') {
            <app-task-list
              [list]="store.list()"
              [loading]="store.listLoading()"
              [projectNames]="projectNames()"
              (move)="store.moveTask($event.task, $event.status)"
              (edit)="taskDialog.show($event)"
              (remove)="remove($event)"
              (pageChange)="store.page.set($event)"
            />
          } @else {
            <app-task-board
              [board]="store.board()"
              [loading]="store.boardLoading()"
              (move)="store.moveTask($event.task, $event.status)"
              (edit)="taskDialog.show($event)"
              (remove)="remove($event)"
            />
          }
        </app-data-page>
      }

      @if (taskDialog.open()) {
        @defer {
          <app-task-form-modal
            [task]="taskDialog.editing()"
            [projects]="projects"
            [defaultProjectId]="store.projectId()"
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
  readonly store = inject(TasksStore);
  private readonly projectsStore = inject(ProjectsStore);
  private readonly confirm = inject(ConfirmService);

  readonly projects = this.projectsStore.projects;
  readonly taskDialog = new FormDialog<Task>();
  readonly projectDialog = new FormDialog<Project>();

  readonly projectNames = computed(() =>
    Object.fromEntries((this.projects() ?? []).map((p) => [p.id, p.name])),
  );

  readonly filters = computed<FilterGroup[]>(() => {
    const projects = this.projects() ?? [];
    const groups: FilterGroup[] = [];
    if (projects.length > 1) {
      const id = this.store.projectId();
      groups.push({
        key: 'project',
        allLabel: 'All projects',
        value: id === null ? '' : String(id),
        options: projects.map((p) => ({ value: String(p.id), label: p.name })),
      });
    }
    // The board always shows every status, so only the list gets a status filter.
    if (this.store.view() === 'list') {
      groups.push({
        key: 'status',
        allLabel: 'All statuses',
        value: this.store.status(),
        options: STATUS_OPTIONS,
      });
    }
    groups.push({
      key: 'priority',
      allLabel: 'All priorities',
      value: this.store.priority(),
      options: PRIORITY_OPTIONS,
    });
    return groups;
  });

  /** One tab of the list/board switch; the active tab gets the brand gradient. */
  protected viewTab(active: boolean): string {
    const base =
      'inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border-0 px-[18px] font-semibold transition-all duration-150';
    return active
      ? `${base} bg-brand text-white shadow-[0_6px_14px_-6px_rgba(99,102,241,0.8)]`
      : `${base} bg-transparent text-muted hover:text-fg`;
  }

  onFilter(e: { key: string; value: string }) {
    if (e.key === 'project') this.store.selectProject(e.value ? Number(e.value) : null);
    else if (e.key === 'status') this.store.status.set(e.value as TaskStatus | '');
    else this.store.priority.set(e.value as TaskPriority | '');
  }

  async remove(task: Task) {
    const ok = await this.confirm.ask({
      title: 'Delete task?',
      message: `"${task.title}" will be deleted permanently.`,
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (ok) this.store.deleteTask(task);
  }

  saveTask(task: NewTask) {
    const editing = this.taskDialog.editing();
    this.taskDialog.submit(
      editing
        ? this.store.update(editing.id, task.title, task.description, task.priority)
        : this.store.create(task.projectId, task.title, task.description, task.priority),
    );
  }

  saveProject(project: NewProject) {
    this.projectDialog.submit(this.projectsStore.create(project.name, project.description));
  }
}
