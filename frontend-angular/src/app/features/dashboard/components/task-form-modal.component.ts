import { Component, OnInit, input, output, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Task, TaskPriority } from '../../../core/models/taskflow.models';
import { AutofocusDirective } from './autofocus.directive';
import { ModalActionsComponent } from './modal-actions.component';
import { ModalShellComponent } from './modal-shell.component';
import { PRIORITY_OPTIONS } from './options';

export interface NewTask {
  title: string;
  description: string;
  priority: TaskPriority;
}

@Component({
  selector: 'app-task-form-modal',
  standalone: true,
  imports: [FormsModule, ModalShellComponent, ModalActionsComponent, AutofocusDirective],
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal-shell [title]="task() ? 'Edit task' : 'New task'" (closed)="closed.emit()">
      <form (ngSubmit)="submit()" style="display: contents">
        <label class="field"
          ><span>Title</span>
          <input
            class="input"
            name="title"
            [(ngModel)]="title"
            placeholder="What needs to be done?"
            appAutofocus
            required
          />
        </label>
        <label class="field"
          ><span>Description (optional)</span>
          <textarea class="input" rows="3" name="desc" [(ngModel)]="description"></textarea>
        </label>
        <div class="field">
          <span>Priority</span>
          <div class="chip-group">
            @for (o of priorities; track o.value) {
              <button
                type="button"
                class="chip"
                [class.on]="priority === o.value"
                (click)="priority = o.value"
              >
                {{ o.label }}
              </button>
            }
          </div>
        </div>
        <app-modal-actions
          [saving]="saving()"
          [disabled]="saving() || !title.trim()"
          (cancelled)="closed.emit()"
        />
      </form>
    </app-modal-shell>
  `,
})
export class TaskFormModalComponent implements OnInit {
  /** When set, the modal edits this task instead of creating a new one. */
  readonly task = input<Task | null>(null);
  readonly saving = input(false);
  readonly save = output<NewTask>();
  readonly closed = output<void>();
  readonly priorities = PRIORITY_OPTIONS;

  title = '';
  description = '';
  priority: TaskPriority = 'MEDIUM';

  ngOnInit() {
    const t = this.task();
    if (!t) return;
    this.title = t.title;
    this.description = t.description ?? '';
    this.priority = t.priority;
  }

  submit() {
    const title = this.title.trim();
    if (!title || this.saving()) return;
    this.save.emit({ title, description: this.description.trim(), priority: this.priority });
  }
}
