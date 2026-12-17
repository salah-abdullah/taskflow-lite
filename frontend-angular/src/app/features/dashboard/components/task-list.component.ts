import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { PagedResponse, Task, TaskStatus } from '../../../core/models/taskflow.models';
import {
  DataCellDirective,
  DataColumn,
  DataTableComponent,
} from '../../../shared/data-table/data-table.component';
import { BadgeComponent, IconButtonComponent } from '../../../ui';
import { PRIORITY_OPTIONS, PRIORITY_TONE, STATUS_OPTIONS, asTaskStatus, labelOf } from './options';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [DataTableComponent, DataCellDirective, BadgeComponent, IconButtonComponent],
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-data-table
      [columns]="columns"
      [rows]="list().items"
      [loading]="loading()"
      [paging]="list()"
      itemLabel="tasks"
      emptyTitle="No tasks"
      emptyHint="Try changing the filter or add a new task"
      (pageChange)="pageChange.emit($event)"
    >
      <ng-template appCell="title" let-t>
        <span [class]="t.status === 'DONE' ? 'text-muted line-through' : ''">{{ t.title }}</span>
        @if (t.description) {
          <small class="mt-0.5 line-clamp-2 max-w-[520px] font-normal text-muted">{{
            t.description
          }}</small>
        }
      </ng-template>
      <ng-template appCell="project" let-t>
        <span class="text-muted">{{ projectNames()[t.projectId] ?? '—' }}</span>
      </ng-template>
      <ng-template appCell="priority" let-t>
        <app-badge [tone]="tone(t.priority)">{{ label(t.priority) }}</app-badge>
      </ng-template>
      <ng-template appCell="status" let-t>
        <select
          #statusSelect
          class="min-h-9 w-full cursor-pointer rounded-xl border border-line bg-surface px-2.5 py-1 text-[0.88rem] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--primary)_22%,transparent)] focus:outline-none lg:w-[150px]"
          [value]="t.status"
          (change)="changeStatus(t, statusSelect.value)"
          aria-label="Status"
        >
          @for (o of statuses; track o.value) {
            <option [value]="o.value">{{ o.label }}</option>
          }
        </select>
      </ng-template>
      <ng-template appCell="actions" let-t>
        <button appIconButton type="button" (click)="edit.emit(t)" aria-label="Edit task">
          <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
            <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
        </button>
        <button
          appIconButton="danger"
          type="button"
          (click)="remove.emit(t)"
          aria-label="Delete task"
        >
          <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
            <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
          </svg>
        </button>
      </ng-template>
    </app-data-table>
  `,
})
export class TaskListComponent {
  readonly list = input.required<PagedResponse<Task>>();
  readonly loading = input(false);
  /** Project names by id, for the Project column. */
  readonly projectNames = input<Record<number, string>>({});
  readonly move = output<{ task: Task; status: TaskStatus }>();
  readonly remove = output<Task>();
  readonly edit = output<Task>();
  readonly pageChange = output<number>();
  readonly statuses = STATUS_OPTIONS;

  readonly columns: DataColumn<Task>[] = [
    { key: 'title', header: 'Title', kind: 'primary' },
    { key: 'project', header: 'Project' },
    { key: 'priority', header: 'Priority' },
    { key: 'status', header: 'Status' },
    { key: 'actions', header: 'Actions', kind: 'actions' },
  ];

  changeStatus(task: Task, value: string) {
    const status = asTaskStatus(value);
    if (status) this.move.emit({ task, status });
  }

  tone(priority: string) {
    return PRIORITY_TONE[priority] ?? 'neutral';
  }

  label(priority: string) {
    return labelOf(PRIORITY_OPTIONS, priority);
  }
}
