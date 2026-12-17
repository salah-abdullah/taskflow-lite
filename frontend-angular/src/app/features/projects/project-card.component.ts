import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { ButtonComponent, CardComponent } from '../../ui';
import { Project } from '../../core/models/taskflow.models';

@Component({
  selector: 'app-project-card',
  imports: [ButtonComponent, CardComponent],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <app-card variant="outlined" class="flex h-full flex-col gap-3">
      <div class="flex items-center gap-3">
        <span
          class="grid size-[30px] flex-none place-items-center rounded-[10px] text-[0.85rem] font-extrabold text-white shadow-[0_4px_10px_-3px_rgba(0,0,0,0.25)]"
          aria-hidden="true"
          [style.background]="color()"
          >{{ project().name.charAt(0) }}</span
        >
        <span class="font-bold [overflow-wrap:anywhere]">{{ project().name }}</span>
      </div>
      <p class="m-0 flex-1 text-[0.88rem] text-muted [overflow-wrap:anywhere]">
        {{ project().description || 'No description' }}
      </p>
      <div class="flex justify-end gap-2">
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
