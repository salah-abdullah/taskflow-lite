import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Decorative marketing panel next to the auth form. */
@Component({
  selector: 'app-login-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'relative hidden flex-col justify-center gap-11 overflow-hidden bg-[linear-gradient(135deg,#3730a3_0%,#5b21b6_55%,#7e22ce_100%)] p-14 text-white lg:flex',
    'aria-hidden': 'true',
  },
  template: `
    <div class="relative max-w-[480px]">
      <h2 class="text-[2.5rem] leading-[1.2] font-bold tracking-[-0.02em]">
        All your tasks, in one organized place.
      </h2>
      <p class="mt-3.5 text-[1.08rem] opacity-82">
        Simple project and task tracking for you and your team.
      </p>
    </div>
    <ul class="relative my-4 grid list-none gap-3.5 ps-10 text-[1.02rem]">
      @for (item of items; track item) {
        <li
          class="flex items-center gap-3 before:grid before:size-6 before:flex-none before:place-items-center before:rounded-full before:bg-white/20 before:text-[0.8rem] before:font-extrabold before:content-['✓']"
        >
          {{ item }}
        </li>
      }
    </ul>
  `,
})
export class LoginHeroComponent {
  protected readonly items = [
    'Organize work into projects',
    'Track status and priority',
    'Pick up where you left off',
  ];
}
