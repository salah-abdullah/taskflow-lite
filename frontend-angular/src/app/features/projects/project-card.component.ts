import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { ButtonComponent, CardComponent } from '../../ui';
import { Project } from '../../core/models/taskflow.models';

@Component({
  selector: 'app-project-card',
  imports: [ButtonComponent, CardComponent],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: block;
    }
    .proj-card {
      height: 100%;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .top {
      display: flex;
      gap: 12px;
      align-items: center;
    }
    .name {
      font-weight: 700;
      overflow-wrap: anywhere;
    }
    p {
      margin: 0;
      flex: 1;
      font-size: 0.88rem;
      overflow-wrap: anywhere;
    }
    .actions {
      display: flex;
      gap: 8px;
      justify-content: flex-end;
    }
  `,
  template: `
    <app-card variant="outlined" class="proj-card">
      <div class="top">
        <span class="project-dot" aria-hidden="true" [style.background]="color()">{{
          project().name.charAt(0)
        }}</span>
        <span class="name">{{ project().name }}</span>
      </div>
      <p class="muted">{{ project().description || 'No description' }}</p>
      <div class="actions">
        @if (editable()) {
          <button appButton="outlined" size="sm" type="button" (click)="edit.emit()">Edit</button>
        }
        <button appButton size="sm" type="button" (click)="open.emit()">Open tasks</button>
      </div>
    </app-card>
  `,
})
export class ProjectCardComponent {
  readonly project = input.required<Project>();
  readonly editable = input(false);
  readonly edit = output<void>();
  readonly open = output<void>();

  color() {
    return `hsl(${(this.project().id * 67) % 360} 65% 48%)`;
  }
}
