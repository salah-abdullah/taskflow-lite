import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { ViewMode } from '../dashboard.store';

@Component({
  selector: 'app-task-toolbar',
  standalone: true,
  host: { style: 'display: block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="toolbar">
      <label class="search">
        <svg viewBox="0 0 24 24" class="ico">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          type="search"
          placeholder="Search tasks…"
          [value]="search()"
          (input)="searchChange.emit($any($event.target).value)"
          aria-label="Search"
        />
      </label>
      <div class="seg-view" role="group" aria-label="View mode">
        <button type="button" [class.active]="view() === 'list'" (click)="viewChange.emit('list')">
          <svg viewBox="0 0 24 24" class="ico">
            <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
          </svg>
          List
        </button>
        <button
          type="button"
          [class.active]="view() === 'board'"
          (click)="viewChange.emit('board')"
        >
          <svg viewBox="0 0 24 24" class="ico">
            <rect x="3" y="3" width="5" height="18" rx="1" />
            <rect x="10" y="3" width="5" height="12" rx="1" />
            <rect x="17" y="3" width="4" height="8" rx="1" />
          </svg>
          Board
        </button>
      </div>
    </section>
  `,
})
export class TaskToolbarComponent {
  readonly search = input('');
  readonly view = input.required<ViewMode>();
  readonly searchChange = output<string>();
  readonly viewChange = output<ViewMode>();
}
