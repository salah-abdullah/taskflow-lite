import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { Profile } from '../../core/models/taskflow.models';
import { computeBadges } from './badges';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .wrap {
      max-width: 760px;
      margin: 0 auto;
      padding: 24px 16px;
      display: grid;
      gap: 16px;
    }
    .head {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .avatar {
      width: 64px;
      height: 64px;
      border-radius: 50%;
      background: var(--primary-soft);
      color: var(--primary);
      display: grid;
      place-items: center;
      font-size: 26px;
      font-weight: 700;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 12px;
    }
    .badges {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
      gap: 12px;
      margin-top: 12px;
    }
    .badge {
      display: flex;
      gap: 12px;
      align-items: center;
      padding: 12px;
      border: 1px solid var(--border);
      border-radius: var(--radius);
      background: var(--surface);
    }
    .badge.locked {
      opacity: 0.6;
    }
    .badge-ico {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      background: var(--success-soft);
      color: var(--success);
      font-weight: 700;
      flex: none;
    }
    .locked .badge-ico {
      background: var(--surface-2);
      color: var(--muted);
    }
    .role {
      font-size: 12px;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--primary-soft);
      color: var(--primary);
    }
    h1,
    h2,
    p {
      margin: 0;
    }
  `,
  template: `
    <main class="wrap">
      <a routerLink="/dashboard" class="btn btn-ghost">← Back to dashboard</a>

      @if (error()) {
        <div class="card" role="alert">Could not load your profile. Please try again.</div>
      } @else if (profile(); as p) {
        <section class="card head">
          <div class="avatar" aria-hidden="true">{{ initial() }}</div>
          <div>
            <h1>{{ p.name }}</h1>
            <p class="muted">{{ p.email }}</p>
            <span class="role">{{ p.role }}</span>
          </div>
        </section>

        <section class="grid" aria-label="Statistics">
          <div class="card stat">
            <small>Projects</small><b>{{ p.stats.projects }}</b>
          </div>
          <div class="card stat">
            <small>Tasks</small><b>{{ p.stats.totalTasks }}</b>
          </div>
          <div class="card stat">
            <small>In progress</small><b>{{ p.stats.inProgress }}</b>
          </div>
          <div class="card stat">
            <small>Done</small><b>{{ p.stats.done }}</b>
          </div>
        </section>

        <section class="card">
          <h2>Badges ({{ earnedCount() }}/{{ badges().length }})</h2>
          <ul class="badges" style="list-style: none; padding: 0">
            @for (b of badges(); track b.id) {
              <li class="badge" [class.locked]="!b.earned">
                <span class="badge-ico" aria-hidden="true">{{ b.earned ? '✓' : '•' }}</span>
                <div>
                  <b>{{ b.label }}</b>
                  <p class="muted">{{ b.description }} · {{ b.earned ? 'Earned' : 'Locked' }}</p>
                </div>
              </li>
            }
          </ul>
        </section>
      } @else {
        <div class="card" role="status">Loading…</div>
      }
    </main>
  `,
})
export class ProfileComponent {
  private readonly api = inject(ApiService);

  readonly profile = signal<Profile | null>(null);
  readonly error = signal(false);
  readonly badges = computed(() => {
    const p = this.profile();
    return p ? computeBadges(p) : [];
  });
  readonly earnedCount = computed(() => this.badges().filter((b) => b.earned).length);
  readonly initial = computed(() => (this.profile()?.name.trim()[0] ?? '?').toUpperCase());

  constructor() {
    this.api.getProfile().subscribe({
      next: (p) => this.profile.set(p),
      error: () => this.error.set(true),
    });
  }
}
