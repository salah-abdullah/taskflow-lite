import { Component, OnInit, input, output, ChangeDetectionStrategy, inject } from '@angular/core';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Project, Task, TaskPriority } from '../../../core/models/taskflow.models';
import { AutofocusDirective } from './autofocus.directive';
import { ModalActionsComponent } from './modal-actions.component';
import { ModalShellComponent } from './modal-shell.component';
import { PRIORITY_OPTIONS } from './options';

export interface NewTask {
  projectId: number;
  title: string;
  description: string;
  priority: TaskPriority;
}

@Component({
  selector: 'app-task-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, ModalShellComponent, ModalActionsComponent, AutofocusDirective],
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal-shell [title]="task() ? 'Edit task' : 'New task'" (closed)="closed.emit()">
      <form [formGroup]="form" (ngSubmit)="submit()" style="display: contents">
        <label class="field"
          ><span>Project</span>
          <select class="select" formControlName="projectId" required>
            @for (p of projects(); track p.id) {
              <option [ngValue]="p.id">{{ p.name }}</option>
            }
          </select>
        </label>
        <label class="field"
          ><span>Title</span>
          <input
            class="input"
            formControlName="title"
            placeholder="What needs to be done?"
            appAutofocus
            required
          />
        </label>
        <label class="field"
          ><span>Description (optional)</span>
          <textarea class="input" rows="3" formControlName="description"></textarea>
        </label>
        <div class="field">
          <span>Priority</span>
          <div class="chip-group">
            @for (o of priorities; track o.value) {
              <button
                type="button"
                class="chip"
                [class.on]="form.controls.priority.value === o.value"
                (click)="form.controls.priority.setValue(o.value)"
              >
                {{ o.label }}
              </button>
            }
          </div>
        </div>
        <app-modal-actions
          [saving]="saving()"
          [disabled]="
            saving() || !form.controls.title.value.trim() || form.controls.projectId.value === null
          "
          (cancelled)="closed.emit()"
        />
      </form>
    </app-modal-shell>
  `,
})
export class TaskFormModalComponent implements OnInit {
  /** When set, the modal edits this task instead of creating a new one. */
  readonly task = input<Task | null>(null);
  /** Projects the task can be added to. */
  readonly projects = input<Project[]>([]);
  /** Preselected project when creating (e.g. the one the list is filtered to). */
  readonly defaultProjectId = input<number | null>(null);
  readonly saving = input(false);
  readonly save = output<NewTask>();
  readonly closed = output<void>();
  readonly priorities = PRIORITY_OPTIONS;

  private readonly fb = inject(NonNullableFormBuilder);
  readonly form = this.fb.group({
    projectId: new FormControl<number | null>(null),
    title: '',
    description: '',
    priority: this.fb.control<TaskPriority>('MEDIUM'),
  });

  ngOnInit() {
    const t = this.task();
    if (!t) {
      this.form.controls.projectId.setValue(
        this.defaultProjectId() ?? this.projects()[0]?.id ?? null,
      );
      return;
    }
    this.form.setValue({
      projectId: t.projectId,
      title: t.title,
      description: t.description ?? '',
      priority: t.priority,
    });
    // The project cannot change when editing.
    this.form.controls.projectId.disable();
  }

  submit() {
    const { projectId, title, description, priority } = this.form.getRawValue();
    if (!title.trim() || projectId === null || this.saving()) return;
    this.save.emit({
      projectId,
      title: title.trim(),
      description: description.trim(),
      priority,
    });
  }
}
