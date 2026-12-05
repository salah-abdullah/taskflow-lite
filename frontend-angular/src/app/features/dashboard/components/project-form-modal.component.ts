import { Component, OnInit, input, output, ChangeDetectionStrategy, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Project } from '../../../core/models/taskflow.models';
import { AutofocusDirective } from './autofocus.directive';
import { ModalActionsComponent } from './modal-actions.component';
import { ModalShellComponent } from './modal-shell.component';

export interface NewProject {
  name: string;
  description: string;
}

@Component({
  selector: 'app-project-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, ModalShellComponent, ModalActionsComponent, AutofocusDirective],
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal-shell [title]="project() ? 'Edit project' : 'New project'" (closed)="closed.emit()">
      <form [formGroup]="form" (ngSubmit)="submit()" style="display: contents">
        <label class="field"
          ><span>Project name</span>
          <input class="input" formControlName="name" appAutofocus required />
        </label>
        <label class="field"
          ><span>Description (optional)</span>
          <input class="input" formControlName="description" />
        </label>
        <app-modal-actions
          [saving]="saving()"
          [disabled]="saving() || !form.controls.name.value.trim()"
          (cancelled)="closed.emit()"
        />
      </form>
    </app-modal-shell>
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
