import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { TaskPriority, TaskStatus } from '../../../core/models/taskflow.models';
import { ViewMode } from '../dashboard.store';
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from './options';

@Component({
  selector: 'app-task-filters',
  standalone: true,
  host: { style: 'display: block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="chips" aria-label="Filters">
      @if (view() === 'list') {
        <div class="chip-group">
          <button
            type="button"
            class="chip"
            [class.on]="status() === ''"
            (click)="statusChange.emit('')"
          >
            All statuses
          </button>
          @for (s of statuses; track s.value) {
            <button
              type="button"
              class="chip"
              [class.on]="status() === s.value"
              (click)="statusChange.emit(s.value)"
            >
              {{ s.label }}
            </button>
          }
        </div>
      }
      <div class="chip-group">
        <button
          type="button"
          class="chip"
          [class.on]="priority() === ''"
          (click)="priorityChange.emit('')"
        >
          All priorities
        </button>
        @for (o of priorities; track o.value) {
          <button
            type="button"
            class="chip"
            [class.on]="priority() === o.value"
            (click)="priorityChange.emit(o.value)"
          >
            {{ o.label }}
          </button>
        }
      </div>
    </section>
  `,
})
export class TaskFiltersComponent {
  readonly view = input.required<ViewMode>();
  readonly status = input<TaskStatus | ''>('');
  readonly priority = input<TaskPriority | ''>('');
  readonly statusChange = output<TaskStatus | ''>();
  readonly priorityChange = output<TaskPriority | ''>();
  readonly statuses = STATUS_OPTIONS;
  readonly priorities = PRIORITY_OPTIONS;
}
