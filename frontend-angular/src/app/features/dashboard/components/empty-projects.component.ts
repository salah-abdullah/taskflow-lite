import { Component, output, ChangeDetectionStrategy } from '@angular/core';
import { ButtonComponent, CardComponent, EmptyStateComponent } from '../../../ui';

@Component({
  selector: 'app-empty-projects',
  standalone: true,
  imports: [ButtonComponent, CardComponent, EmptyStateComponent],
  host: { style: 'display: block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-card variant="outlined">
      <app-empty-state
        icon="🚀"
        title="Start by creating a project"
        hint="Projects keep your tasks in one place"
      >
        <button appButton type="button" (click)="create.emit()">+ New project</button>
      </app-empty-state>
    </app-card>
  `,
})
export class EmptyProjectsComponent {
  readonly create = output<void>();
}
