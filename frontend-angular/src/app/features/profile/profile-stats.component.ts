import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Profile } from '../../core/models/taskflow.models';

/** The four counters under the hero. */
@Component({
  selector: 'app-profile-stats',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section class="grid grid-cols-2 gap-3 min-[700px]:grid-cols-4" aria-label="Statistics">
      @for (item of items(); track item.label) {
        <div
          class="flex flex-col gap-0.5 rounded-card border border-s-4 border-[color-mix(in_srgb,var(--border)_75%,transparent)] bg-surface px-4 py-3.5 shadow-card"
          [class]="item.accent"
        >
          <small class="text-muted">{{ item.label }}</small><b
            class="text-[1.8rem] font-bold tracking-[-0.03em]"
            >{{ item.value }}</b
          >
        </div>
      }
    </section>
  `,
})
export class ProfileStatsComponent {
  readonly stats = input.required<Profile['stats']>();
  protected readonly items = computed(() => {
    const s = this.stats();
    return [
      { label: 'Projects', value: s.projects, accent: 'border-s-primary' },
      { label: 'To do', value: s.todo, accent: 'border-s-muted' },
      { label: 'In progress', value: s.inProgress, accent: 'border-s-warning' },
      { label: 'Done', value: s.done, accent: 'border-s-success' },
    ];
  });
}
