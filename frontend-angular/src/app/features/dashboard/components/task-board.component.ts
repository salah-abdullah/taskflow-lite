import { Component, input, output, signal, ChangeDetectionStrategy } from '@angular/core';
import { NgClass } from '@angular/common';
import { Task, TaskStatus } from '../../../core/models/taskflow.models';
import { Board } from '../../tasks/tasks.store';
import { BadgeComponent, IconButtonComponent } from '../../../ui';
import { PRIORITY_OPTIONS, PRIORITY_TONE, STATUS_OPTIONS, asTaskStatus, labelOf } from './options';

@Component({
  selector: 'app-task-board',
  standalone: true,
  imports: [NgClass, BadgeComponent, IconButtonComponent],
  host: { style: 'display: block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="board" [class.dim]="loading()" [attr.aria-busy]="loading()">
      @for (s of statuses; track s.value) {
        <div
          class="column"
          role="group"
          [attr.aria-label]="s.label"
          [class.over]="overCol() === s.value"
          (dragover)="onDragOver($event, s.value)"
          (dragleave)="overCol.set(null)"
          (drop)="onDrop($event, s.value)"
        >
          <div class="col-head">
            <span><span class="dot" [ngClass]="'dot-' + s.value"></span>{{ s.label }}</span>
            <span class="count" [attr.title]="countTitle(s.value)">{{ countLabel(s.value) }}</span>
          </div>
          @for (t of board().columns[s.value]; track t.id) {
            <article
              class="kcard"
              [ngClass]="'p-' + t.priority"
              draggable="true"
              (dragstart)="onDragStart($event, t)"
              (dragend)="dragging.set(null); overCol.set(null)"
              [class.dragging]="dragging()?.id === t.id"
            >
              <div class="k-title" [class.done]="t.status === 'DONE'">{{ t.title }}</div>
              @if (t.description) {
                <div class="k-desc">{{ t.description }}</div>
              }
              <div class="k-foot">
                <app-badge [tone]="tone(t.priority)">{{ label(t.priority) }}</app-badge>
                <span class="k-actions">
                  <select
                    #statusSelect
                    class="mini-select"
                    [value]="t.status"
                    (change)="changeStatus(t, statusSelect.value)"
                    aria-label="Move to"
                  >
                    @for (o of statuses; track o.value) {
                      <option [value]="o.value">{{ o.label }}</option>
                    }
                  </select>
                  <button appIconButton type="button" (click)="edit.emit(t)" aria-label="Edit">
                    <svg viewBox="0 0 24 24" class="ico">
                      <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                    </svg>
                  </button>
                  <button
                    appIconButton="danger"
                    type="button"
                    (click)="remove.emit(t)"
                    aria-label="Delete"
                  >
                    <svg viewBox="0 0 24 24" class="ico">
                      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
                    </svg>
                  </button>
                </span>
              </div>
            </article>
          } @empty {
            <div class="col-empty">{{ loading() ? '…' : 'Drag a task here' }}</div>
          }
        </div>
      }
    </section>
  `,
})
export class TaskBoardComponent {
  readonly board = input.required<Board>();
  readonly loading = input(false);
  readonly move = output<{ task: Task; status: TaskStatus }>();
  readonly remove = output<Task>();
  readonly edit = output<Task>();
  readonly statuses = STATUS_OPTIONS;

  readonly dragging = signal<Task | null>(null);
  readonly overCol = signal<TaskStatus | null>(null);

  changeStatus(task: Task, value: string) {
    const status = asTaskStatus(value);
    if (status) this.move.emit({ task, status });
  }

  /** "100 / 230" when the server holds more cards than the column loaded. */
  countLabel(status: TaskStatus) {
    const shown = this.board().columns[status].length;
    const total = this.board().totals[status];
    return total > shown ? `${shown} / ${total}` : String(shown);
  }

  countTitle(status: TaskStatus) {
    const shown = this.board().columns[status].length;
    const total = this.board().totals[status];
    return total > shown
      ? `Showing the first ${shown} of ${total} tasks. Narrow the filters to see the rest.`
      : null;
  }

  tone(priority: string) {
    return PRIORITY_TONE[priority] ?? 'neutral';
  }

  label(priority: string) {
    return labelOf(PRIORITY_OPTIONS, priority);
  }

  onDragStart(ev: DragEvent, task: Task) {
    this.dragging.set(task);
    ev.dataTransfer?.setData('text/plain', String(task.id)); // required by Firefox
    if (ev.dataTransfer) ev.dataTransfer.effectAllowed = 'move';
  }

  onDragOver(ev: DragEvent, status: TaskStatus) {
    ev.preventDefault();
    this.overCol.set(status);
  }

  onDrop(ev: DragEvent, status: TaskStatus) {
    ev.preventDefault();
    const task = this.dragging();
    this.dragging.set(null);
    this.overCol.set(null);
    if (task) this.move.emit({ task, status });
  }
}
