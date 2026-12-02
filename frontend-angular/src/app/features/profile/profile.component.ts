import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ApiService } from '../../core/services/api.service';
import { Profile } from '../../core/models/taskflow.models';

const RING_RADIUS = 38;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

@Component({
  selector: 'app-profile',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .profile {
      display: flex;
      flex-direction: column;
      gap: 18px;
    }
    .hero {
      position: relative;
      overflow: hidden;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 20px;
      padding: 24px;
      color: #fff;
      border-radius: var(--radius);
      background: var(--grad, var(--primary));
      box-shadow: var(--shadow-lg, var(--shadow));
    }
    .hero::after {
      content: '';
      position: absolute;
      width: 240px;
      height: 240px;
      border-radius: 50%;
      inset-inline-end: -70px;
      top: -110px;
      background: rgba(255, 255, 255, 0.14);
      pointer-events: none;
    }
    .avatar {
      width: 84px;
      height: 84px;
      flex: none;
      border-radius: 50%;
      display: grid;
      place-items: center;
      font-size: 2.2rem;
      font-weight: 800;
      background: rgba(255, 255, 255, 0.22);
      border: 3px solid rgba(255, 255, 255, 0.55);
    }
    .who {
      flex: 1 1 200px;
      min-width: 0;
    }
    .who h1 {
      margin: 0;
      font-size: 1.6rem;
      letter-spacing: -0.02em;
      overflow-wrap: anywhere;
    }
    .who p {
      margin: 2px 0 10px;
      opacity: 0.85;
      overflow-wrap: anywhere;
    }
    .role {
      display: inline-block;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      padding: 3px 10px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.22);
    }
    .ring {
      position: relative;
      width: 96px;
      height: 96px;
      flex: none;
      z-index: 1;
    }
    .ring svg {
      width: 100%;
      height: 100%;
      transform: rotate(-90deg);
    }
    .ring circle {
      fill: none;
      stroke-width: 9;
    }
    .ring .track {
      stroke: rgba(255, 255, 255, 0.25);
    }
    .ring .value {
      stroke: #fff;
      stroke-linecap: round;
      transition: stroke-dashoffset 0.6s ease;
    }
    .ring b {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      font-size: 1.35rem;
    }
    .ring small {
      position: absolute;
      inset-inline: 0;
      bottom: -20px;
      text-align: center;
      font-size: 0.72rem;
      opacity: 0.85;
    }

    .tiles {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
    }
    @media (min-width: 700px) {
      .tiles {
        grid-template-columns: repeat(4, 1fr);
      }
    }
    .tile {
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .tile small {
      color: var(--muted);
    }
    .tile b {
      font-size: 1.8rem;
      letter-spacing: -0.03em;
    }

    .state {
      padding: 24px;
      text-align: center;
    }
  `,
  template: `
    <div class="profile">
      @if (error()) {
        <div class="card state" role="alert">Could not load your profile. Please try again.</div>
      } @else if (profile(); as p) {
        <section class="hero" aria-label="Profile">
          <div class="avatar" aria-hidden="true">{{ initial() }}</div>
          <div class="who">
            <h1>{{ p.name }}</h1>
            <p>{{ p.email }}</p>
            <span class="role">{{ p.role }}</span>
          </div>
          <div
            class="ring"
            role="img"
            [attr.aria-label]="'Completion ' + percentDone() + ' percent'"
          >
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle class="track" cx="50" cy="50" [attr.r]="radius" />
              <circle
                class="value"
                cx="50"
                cy="50"
                [attr.r]="radius"
                [attr.stroke-dasharray]="ringLength"
                [attr.stroke-dashoffset]="ringOffset()"
              />
            </svg>
            <b>{{ percentDone() }}%</b>
            <small>completed</small>
          </div>
        </section>

        <section class="tiles" aria-label="Statistics">
          <div class="card tile">
            <small>Projects</small><b>{{ p.stats.projects }}</b>
          </div>
          <div class="card tile">
            <small>To do</small><b>{{ p.stats.todo }}</b>
          </div>
          <div class="card tile">
            <small>In progress</small><b>{{ p.stats.inProgress }}</b>
          </div>
          <div class="card tile">
            <small>Done</small><b>{{ p.stats.done }}</b>
          </div>
        </section>
      } @else {
        <div class="card state" role="status">Loading…</div>
      }
    </div>
  `,
})
export class ProfileComponent {
  private readonly api = inject(ApiService);

  readonly radius = RING_RADIUS;
  readonly ringLength = RING_LENGTH;

  readonly profile = signal<Profile | null>(null);
  readonly error = signal(false);
  readonly initial = computed(() => (this.profile()?.name.trim()[0] ?? '?').toUpperCase());
  readonly percentDone = computed(() => {
    const s = this.profile()?.stats;
    return s && s.totalTasks > 0 ? Math.round((s.done / s.totalTasks) * 100) : 0;
  });
  readonly ringOffset = computed(() => RING_LENGTH * (1 - this.percentDone() / 100));

  constructor() {
    this.api.getProfile().subscribe({
      next: (p) => this.profile.set(p),
      error: () => this.error.set(true),
    });
  }
}
