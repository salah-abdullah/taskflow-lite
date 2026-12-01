import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { Project } from '../../../core/models/taskflow.models';

@Component({
  selector: 'app-project-sidebar',
  standalone: true,
  host: { style: 'display: contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div class="backdrop" role="presentation" (click)="dismiss.emit()"></div>
    }
    <aside class="sidebar" [class.open]="open()">
      <div class="side-head">
        <span class="side-title">Projects</span>
        <button
          class="btn btn-ghost btn-sm btn-icon"
          type="button"
          (click)="add.emit()"
          aria-label="New project"
        >
          <svg viewBox="0 0 24 24" class="ico"><path d="M12 5v14M5 12h14" /></svg>
        </button>
      </div>
      <ul class="project-list">
        @if (projects() === null) {
          <li class="skeleton sk-sm"></li>
          <li class="skeleton sk-sm"></li>
          <li class="skeleton sk-sm"></li>
        } @else {
          @for (p of projects(); track p.id) {
            <li>
              <button
                type="button"
                class="project-item"
                [class.active]="selectedId() === p.id"
                (click)="pick.emit(p)"
              >
                <span class="project-dot" [style.background]="color(p.id)">{{
                  p.name.charAt(0)
                }}</span>
                <span class="project-text">
                  <b>{{ p.name }}</b>
                  @if (p.description) {
                    <small>{{ p.description }}</small>
                  }
                </span>
              </button>
            </li>
          } @empty {
            <li class="empty-sm">No projects yet</li>
          }
        }
      </ul>
    </aside>
  `,
})
export class ProjectSidebarComponent {
  readonly projects = input.required<Project[] | null>();
  readonly selectedId = input<number | null>(null);
  readonly open = input(false);
  readonly pick = output<Project>();
  readonly add = output<void>();
  readonly dismiss = output<void>();

  color(id: number) {
    return `hsl(${(id * 67) % 360} 65% 48%)`;
  }
}
