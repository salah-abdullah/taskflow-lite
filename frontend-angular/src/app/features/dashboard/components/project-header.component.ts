import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { Project } from '../../../core/models/taskflow.models';

@Component({
  selector: 'app-project-header',
  standalone: true,
  host: { style: 'display: block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-head">
      <div class="titles">
        <h1>
          {{ project().name }}
          <button
            class="btn btn-ghost btn-sm btn-icon"
            type="button"
            (click)="edit.emit()"
            aria-label="Edit project"
            title="Edit project"
          >
            <svg viewBox="0 0 24 24" class="ico">
              <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </button>
        </h1>
        <p>{{ project().description || "Manage this project's tasks" }}</p>
      </div>
      <button class="btn btn-primary new-btn" type="button" (click)="newTask.emit()">
        <svg viewBox="0 0 24 24" class="ico"><path d="M12 5v14M5 12h14" /></svg> New task
      </button>
    </div>
  `,
})
export class ProjectHeaderComponent {
  readonly project = input.required<Project>();
  readonly newTask = output<void>();
  readonly edit = output<void>();
}
