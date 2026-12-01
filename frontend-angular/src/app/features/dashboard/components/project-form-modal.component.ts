import { Component, OnInit, input, output, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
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
  imports: [FormsModule, ModalShellComponent, ModalActionsComponent, AutofocusDirective],
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal-shell [title]="project() ? 'Edit project' : 'New project'" (closed)="closed.emit()">
      <form (ngSubmit)="submit()" style="display: contents">
        <label class="field"
          ><span>Project name</span>
          <input class="input" name="pname" [(ngModel)]="name" appAutofocus required />
        </label>
        <label class="field"
          ><span>Description (optional)</span>
          <input class="input" name="pdesc" [(ngModel)]="description" />
        </label>
        <app-modal-actions
          [saving]="saving()"
          [disabled]="saving() || !name.trim()"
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

  name = '';
  description = '';

  ngOnInit() {
    const p = this.project();
    if (!p) return;
    this.name = p.name;
    this.description = p.description ?? '';
  }

  submit() {
    const name = this.name.trim();
    if (!name || this.saving()) return;
    this.save.emit({ name, description: this.description.trim() });
  }
}
