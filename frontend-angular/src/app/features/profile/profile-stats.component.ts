import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Profile } from '../../core/models/taskflow.models';

/** The four counters under the hero. */
@Component({
  selector: 'app-profile-stats',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .pf-stats {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
    }
    @media (min-width: 700px) {
      .pf-stats {
        grid-template-columns: repeat(4, 1fr);
      }
    }
    .pf-stat {
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 2px;
      border-inline-start: 4px solid var(--accent, var(--primary));
    }
    .pf-stat small {
      color: var(--muted);
    }
    .pf-stat b {
      font-size: 1.8rem;
      letter-spacing: -0.03em;
    }
    .pf-stat.pf-todo {
      --accent: var(--muted);
    }
    .pf-stat.pf-progress {
      --accent: var(--warning);
    }
    .pf-stat.pf-done {
      --accent: var(--success);
    }
  `,
  template: `
    @let s = stats();
    <section class="pf-stats" aria-label="Statistics">
      <div class="card pf-stat">
        <small>Projects</small><b>{{ s.projects }}</b>
      </div>
      <div class="card pf-stat pf-todo">
        <small>To do</small><b>{{ s.todo }}</b>
      </div>
      <div class="card pf-stat pf-progress">
        <small>In progress</small><b>{{ s.inProgress }}</b>
      </div>
      <div class="card pf-stat pf-done">
        <small>Done</small><b>{{ s.done }}</b>
      </div>
    </section>
  `,
})
export class ProfileStatsComponent {
  readonly stats = input.required<Profile['stats']>();
}
