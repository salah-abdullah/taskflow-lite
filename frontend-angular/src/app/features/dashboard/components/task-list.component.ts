import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { NgClass } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Task, TaskStatus } from '../../../core/models/taskflow.models';
import { ListState } from '../dashboard.store';
import { PRIORITY_OPTIONS, STATUS_OPTIONS, labelOf } from './options';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [NgClass, FormsModule],
  host: { style: 'display: block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card">
      @if (list().loading && list().items.length === 0) {
        <div class="skeleton"></div>
        <div class="skeleton"></div>
        <div class="skeleton"></div>
      } @else if (list().items.length === 0) {
        <div class="empty">
          <span class="emoji">📋</span><b>No tasks</b
          ><span>Try changing the filter or add a new task</span>
        </div>
      } @else {
        <table class="task-table" [class.dim]="list().loading">
          <thead>
            <tr>
              <th>Title</th>
              <th>Priority</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (t of list().items; track t.id) {
              <tr>
                <td class="t-title">
                  <span [class.done]="t.status === 'DONE'">{{ t.title }}</span>
                  @if (t.description) {
                    <small class="desc">{{ t.description }}</small>
                  }
                </td>
                <td class="t-priority">
                  <span class="badge" [ngClass]="'badge-' + t.priority">{{
                    label(t.priority)
                  }}</span>
                </td>
                <td class="t-status">
                  <select
                    class="select"
                    [ngModel]="t.status"
                    (ngModelChange)="move.emit({ task: t, status: $event })"
                    aria-label="Status"
                  >
                    @for (o of statuses; track o.value) {
                      <option [value]="o.value">{{ o.label }}</option>
                    }
                  </select>
                </td>
                <td class="t-actions">
                  <button
                    class="btn btn-ghost btn-sm"
                    type="button"
                    (click)="edit.emit(t)"
                    aria-label="Edit task"
                  >
                    <svg viewBox="0 0 24 24" class="ico">
                      <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                    </svg>
                  </button>
                  <button
                    class="btn btn-danger btn-sm"
                    type="button"
                    (click)="remove.emit(t)"
                    aria-label="Delete task"
                  >
                    <svg viewBox="0 0 24 24" class="ico">
                      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
                    </svg>
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>
        <div class="pagination">
          <button
            class="btn btn-ghost btn-sm"
            type="button"
            [disabled]="list().page <= 1"
            (click)="pageChange.emit(list().page - 1)"
          >
            ← Previous
          </button>
          <span>{{ list().page }} / {{ list().totalPages }} · {{ list().totalItems }} tasks</span>
          <button
            class="btn btn-ghost btn-sm"
            type="button"
            [disabled]="list().page >= list().totalPages"
            (click)="pageChange.emit(list().page + 1)"
          >
            Next →
          </button>
        </div>
      }
    </section>
  `,
})
export class TaskListComponent {
  readonly list = input.required<ListState>();
  readonly move = output<{ task: Task; status: TaskStatus }>();
  readonly remove = output<Task>();
  readonly edit = output<Task>();
  readonly pageChange = output<number>();
  readonly statuses = STATUS_OPTIONS;

  label(priority: string) {
    return labelOf(PRIORITY_OPTIONS, priority);
  }
}
