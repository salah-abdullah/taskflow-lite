import { Component, OnInit, input, output, ChangeDetectionStrategy, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Project } from '../../../core/models/taskflow.models';
import { ModalActionsComponent } from './modal-actions.component';
import { DialogComponent, TextFieldComponent } from '../../../ui';

export interface NewProject {
  name: string;
  description: string;
}

@Component({
  selector: 'app-project-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, DialogComponent, TextFieldComponent, ModalActionsComponent],
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding-top: 8px;
    }
  `,
  template: `
    <app-dialog [title]="project() ? 'Edit project' : 'New project'" (closed)="closed.emit()">
      <form [formGroup]="form" (ngSubmit)="submit()" class="form">
        <app-text-field
          label="Project name"
          formControlName="name"
          [autofocus]="true"
          [required]="true"
        />
        <app-text-field label="Description (optional)" formControlName="description" />
        <app-modal-actions
          [saving]="saving()"
          [disabled]="saving() || !form.controls.name.value.trim()"
          (cancelled)="closed.emit()"
        />
      </form>
    </app-dialog>
  `,
})
export class ProjectFormModalComponent implements OnInit {
  /** When set, the modal edits this project instead of creating a new one. */
  readonly project = input<Project | null>(null);
  readonly saving = input(false);
  readonly save = output<NewProject>();
  readonly closed = output<void>();

  private readonly fb = inject(NonNullableFormBuilder);
  readonly form = this.fb.group({ name: '', description: '' });

  ngOnInit() {
    const p = this.project();
    if (!p) return;
    this.form.setValue({ name: p.name, description: p.description ?? '' });
  }

  submit() {
    const { name, description } = this.form.getRawValue();
    if (!name.trim() || this.saving()) return;
    this.save.emit({ name: name.trim(), description: description.trim() });
  }
}
