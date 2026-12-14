import {
  Component,
  OnInit,
  computed,
  input,
  output,
  ChangeDetectionStrategy,
  inject,
} from '@angular/core';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Project, Task, TaskPriority } from '../../../core/models/taskflow.models';
import { ModalActionsComponent } from './modal-actions.component';
import { ChipComponent, DialogComponent, SelectComponent, TextFieldComponent } from '../../../ui';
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
  imports: [
    ReactiveFormsModule,
    DialogComponent,
    SelectComponent,
    TextFieldComponent,
    ChipComponent,
    ModalActionsComponent,
  ],
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding-top: 8px;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
  `,
  template: `
    <app-dialog [title]="task() ? 'Edit task' : 'New task'" (closed)="closed.emit()">
      <form [formGroup]="form" (ngSubmit)="submit()" class="form">
        <app-select label="Project" [options]="projectOptions()" formControlName="projectId" />
        <app-text-field
          label="Title"
          hint="What needs to be done?"
          formControlName="title"
          [autofocus]="true"
          [required]="true"
        />
        <app-text-field
          label="Description (optional)"
          [multiline]="true"
          formControlName="description"
        />
        <div class="priority" role="group" aria-label="Priority">
          <div class="chips">
            @for (o of priorities; track o.value) {
              <button
                appChip
                [selected]="form.controls.priority.value === o.value"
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
    </app-dialog>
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
  protected readonly projectOptions = computed(() =>
    this.projects().map((p) => ({ value: p.id, label: p.name })),
  );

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
