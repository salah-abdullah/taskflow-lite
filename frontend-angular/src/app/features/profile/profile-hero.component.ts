import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Profile } from '../../core/models/taskflow.models';

const RING_RADIUS = 38;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/** Gradient banner: avatar, name/email/role and the completion ring. */
@Component({
  selector: 'app-profile-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @let p = profile();
    <section
      class="relative flex flex-wrap items-center gap-5 overflow-hidden rounded-[calc(var(--r-card)+6px)] bg-brand p-7 text-white shadow-lift before:pointer-events-none before:absolute before:-end-[70px] before:-top-[110px] before:size-60 before:rounded-full before:bg-white/14 before:content-[''] after:pointer-events-none after:absolute after:-start-[50px] after:-bottom-[90px] after:size-40 after:rounded-full after:bg-white/9 after:content-['']"
      aria-label="Profile"
    >
      <div
        class="relative z-1 grid size-[92px] flex-none place-items-center rounded-full border-[3px] border-white/60 bg-white/22 text-[2.4rem] font-extrabold backdrop-blur-[6px]"
        aria-hidden="true"
      >
        {{ initial() }}
      </div>
      <div class="relative z-1 min-w-0 flex-[1_1_200px]">
        <h1 class="m-0 text-[1.7rem] font-bold tracking-[-0.02em] [overflow-wrap:anywhere]">
          {{ p.name }}
        </h1>
        <p class="mt-0.5 mb-2.5 opacity-88 [overflow-wrap:anywhere]">{{ p.email }}</p>
        <span
          class="inline-block rounded-full bg-white/22 px-3 py-[3px] text-xs font-bold tracking-[0.06em]"
          >{{ p.role }}</span
        >
      </div>
      <div
        class="relative z-1 mb-3.5 size-24 flex-none"
        role="img"
        [attr.aria-label]="'Completion ' + percentDone() + ' percent'"
      >
        <svg class="size-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
          <circle
            class="fill-none stroke-white/25 [stroke-width:9]"
            cx="50"
            cy="50"
            [attr.r]="radius"
          />
          <circle
            class="fill-none stroke-white [stroke-linecap:round] [stroke-width:9] transition-[stroke-dashoffset] duration-[600ms] ease-[ease]"
            cx="50"
            cy="50"
            [attr.r]="radius"
            [attr.stroke-dasharray]="ringLength"
            [attr.stroke-dashoffset]="ringOffset()"
          />
        </svg>
        <b class="absolute inset-0 grid place-items-center text-[1.35rem]">{{ percentDone() }}%</b>
        <small class="absolute inset-x-0 -bottom-5 text-center text-[0.72rem] opacity-85"
          >completed</small
        >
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
