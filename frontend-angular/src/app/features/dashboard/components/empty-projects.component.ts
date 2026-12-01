import { Component, output, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-empty-projects',
  standalone: true,
  host: { style: 'display: block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card empty">
      <span class="emoji">🚀</span><b>Start by creating a project</b>
      <span>Projects keep your tasks in one place</span>
      <button class="btn btn-primary" type="button" (click)="create.emit()">+ New project</button>
    </div>
  `,
})
export class EmptyProjectsComponent {
  readonly create = output<void>();
}
