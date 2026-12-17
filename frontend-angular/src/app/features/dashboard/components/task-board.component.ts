import { Component, input, output, signal, ChangeDetectionStrategy } from '@angular/core';
import { Task, TaskStatus } from '../../../core/models/taskflow.models';
import { Board } from '../../tasks/tasks.store';
import { BadgeComponent, IconButtonComponent } from '../../../ui';
import { PRIORITY_OPTIONS, PRIORITY_TONE, STATUS_OPTIONS, asTaskStatus, labelOf } from './options';

@Component({
  selector: 'app-task-board',
  standalone: true,
  imports: [BadgeComponent, IconButtonComponent],
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="-mx-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 pb-2 transition-opacity duration-150 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-3 lg:overflow-visible"
      [class.opacity-60]="loading()"
      [attr.aria-busy]="loading()"
    >
      @for (s of statuses; track s.value) {
        <div
          class="flex min-h-[220px] w-full flex-[0_0_86%] snap-center flex-col gap-2 self-start rounded-[18px] border border-transparent p-3 outline-2 outline-dashed transition-[outline-color,background-color] duration-150 sm:basis-[45%] lg:flex-none"
          role="group"
          [attr.aria-label]="s.label"
          [class]="
            overCol() === s.value
              ? 'bg-primary-soft outline-primary'
              : 'bg-[color-mix(in_srgb,var(--surface-2)_70%,transparent)] outline-transparent'
          "
          (dragover)="onDragOver($event, s.value)"
          (dragleave)="overCol.set(null)"
          (drop)="onDrop($event, s.value)"
        >
          <div class="flex items-center justify-between px-1 pt-0.5 pb-2 text-[0.9rem] font-bold">
            <span
              ><span
                class="me-1.5 inline-block size-2 rounded-full"
                [class]="dotTone[s.value]"
              ></span
              >{{ s.label }}</span
            >
            <span
              class="min-w-6 rounded-full bg-surface px-2 py-px text-center text-[0.78rem] font-bold text-muted shadow-card"
              [attr.title]="countTitle(s.value)"
              >{{ countLabel(s.value) }}</span
            >
          </div>
          @for (t of board().columns[s.value]; track t.id) {
            <article
              class="relative flex cursor-grab flex-col gap-2 overflow-hidden rounded-[14px] border border-[color-mix(in_srgb,var(--border)_70%,transparent)] bg-surface px-3.5 py-3 shadow-card transition-[transform,box-shadow] duration-[120ms] before:absolute before:inset-y-0 before:start-0 before:w-1 before:content-[''] hover:-translate-y-0.5 hover:shadow-lift"
              [class]="priorityBar[t.priority]"
              draggable="true"
              (dragstart)="onDragStart($event, t)"
              (dragend)="dragging.set(null); overCol.set(null)"
              [class.opacity-40]="dragging()?.id === t.id"
            >
              <div
                class="font-semibold [overflow-wrap:anywhere]"
                [class]="t.status === 'DONE' ? 'text-muted line-through' : ''"
              >
                {{ t.title }}
              </div>
              @if (t.description) {
                <div class="line-clamp-2 text-[0.85rem] text-muted">{{ t.description }}</div>
              }
              <div class="flex items-center justify-between gap-2">
                <app-badge [tone]="tone(t.priority)">{{ label(t.priority) }}</app-badge>
                <span class="inline-flex items-center gap-1">
                  <select
                    #statusSelect
                    class="min-h-[30px] cursor-pointer rounded-md border border-line bg-surface px-1.5 py-0.5 text-[0.8rem]"
                    [value]="t.status"
                    (change)="changeStatus(t, statusSelect.value)"
                    aria-label="Move to"
                  >
                    @for (o of statuses; track o.value) {
                      <option [value]="o.value">{{ o.label }}</option>
                    }
                  </select>
                  <button appIconButton type="button" (click)="edit.emit(t)" aria-label="Edit">
                    <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
                      <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                    </svg>
                  </button>
                  <button
                    appIconButton="danger"
                    type="button"
                    (click)="remove.emit(t)"
                    aria-label="Delete"
                  >
                    <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
                      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
                    </svg>
                  </button>
                </span>
              </div>
            </article>
          } @empty {
            <div
              class="rounded-[14px] border border-dashed border-line px-2 py-6 text-center text-[0.85rem] text-muted"
            >
              {{ loading() ? '…' : 'Drag a task here' }}
            </div>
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
  protected readonly dotTone: Record<TaskStatus, string> = {
    TODO: 'bg-muted',
    IN_PROGRESS: 'bg-warning',
    DONE: 'bg-success',
  };
  protected readonly priorityBar: Record<string, string> = {
    HIGH: 'before:bg-danger',
    MEDIUM: 'before:bg-warning',
    LOW: 'before:bg-[#94a3b8]',
  };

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
