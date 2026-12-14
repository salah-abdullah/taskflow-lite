import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Profile } from '../../core/models/taskflow.models';

const RING_RADIUS = 38;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/** Gradient banner: avatar, name/email/role and the completion ring. */
@Component({
  selector: 'app-profile-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .hero {
      position: relative;
      overflow: hidden;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 20px;
      padding: 28px;
      color: #fff;
      border-radius: calc(var(--radius) + 6px);
      background: var(--grad, var(--primary));
      box-shadow: var(--shadow-lg, var(--shadow));
    }
    .hero::before,
    .hero::after {
      content: '';
      position: absolute;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.14);
      pointer-events: none;
    }
    .hero::before {
      width: 240px;
      height: 240px;
      inset-inline-end: -70px;
      top: -110px;
    }
    .hero::after {
      width: 160px;
      height: 160px;
      inset-inline-start: -50px;
      bottom: -90px;
      background: rgba(255, 255, 255, 0.09);
    }
    .avatar {
      position: relative;
      z-index: 1;
      width: 92px;
      height: 92px;
      flex: none;
      border-radius: 50%;
      display: grid;
      place-items: center;
      font-size: 2.4rem;
      font-weight: 800;
      background: rgba(255, 255, 255, 0.22);
      border: 3px solid rgba(255, 255, 255, 0.6);
      backdrop-filter: blur(6px);
    }
    .who {
      position: relative;
      z-index: 1;
      flex: 1 1 200px;
      min-width: 0;
    }
    .who h1 {
      margin: 0;
      font-size: 1.7rem;
      letter-spacing: -0.02em;
      overflow-wrap: anywhere;
    }
    .who p {
      margin: 2px 0 10px;
      opacity: 0.88;
      overflow-wrap: anywhere;
    }
    .role {
      display: inline-block;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      padding: 3px 12px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.22);
    }
    .ring {
      position: relative;
      width: 96px;
      height: 96px;
      flex: none;
      z-index: 1;
      margin-bottom: 14px;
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
  `,
  template: `
    @let p = profile();
    <section class="hero" aria-label="Profile">
      <div class="avatar" aria-hidden="true">{{ initial() }}</div>
      <div class="who">
        <h1>{{ p.name }}</h1>
        <p>{{ p.email }}</p>
        <span class="role">{{ p.role }}</span>
      </div>
      <div class="ring" role="img" [attr.aria-label]="'Completion ' + percentDone() + ' percent'">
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
  `,
})
export class ProfileHeroComponent {
  readonly profile = input.required<Profile>();

  readonly radius = RING_RADIUS;
  readonly ringLength = RING_LENGTH;

  readonly initial = computed(() => (this.profile().name.trim()[0] ?? '?').toUpperCase());
  readonly percentDone = computed(() => {
    const { done, totalTasks } = this.profile().stats;
    return totalTasks > 0 ? Math.round((done / totalTasks) * 100) : 0;
  });
  readonly ringOffset = computed(() => RING_LENGTH * (1 - this.percentDone() / 100));
}
