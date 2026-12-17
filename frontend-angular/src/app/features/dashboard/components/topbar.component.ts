import { Component, inject, input, output, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconButtonComponent } from '../../../ui';
import { ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [RouterLink, IconButtonComponent],
  host: { class: 'contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header
      class="sticky top-0 z-30 flex h-(--header-h) items-center gap-2.5 border-b border-b-[color-mix(in_srgb,var(--border)_70%,transparent)] bg-[color-mix(in_srgb,var(--surface)_82%,transparent)] px-3 backdrop-blur-[12px] backdrop-saturate-180 lg:px-6"
    >
      <button
        appIconButton
        class="lg:hidden"
        type="button"
        aria-label="Menu"
        [attr.aria-expanded]="menuOpen()"
        (click)="menuToggle.emit()"
      >
        <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
      <div class="flex items-center gap-2.5 text-[1.15rem] font-extrabold">
        <span
          class="grid size-9 place-items-center rounded-[10px] bg-[linear-gradient(135deg,var(--primary),#7c3aed)] text-[1.1rem] text-white shadow-[0_6px_16px_-4px_rgba(99,102,241,0.6)]"
          >✓</span
        >
        TaskFlow
      </div>
      <span class="flex-1"></span>
      <span
        class="inline-flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--primary)_25%,transparent)] bg-primary-soft px-2.5 py-1 text-[0.78rem] font-bold text-primary before:size-[7px] before:rounded-full before:bg-success before:shadow-[0_0_0_3px_color-mix(in_srgb,var(--success)_25%,transparent)] before:content-['']"
        >{{ backendLabel() }}</span
      >
      <button
        appIconButton
        type="button"
        (click)="theme.toggle()"
        aria-label="Dark mode"
        [attr.aria-pressed]="theme.theme() === 'dark'"
      >
        @if (theme.theme() === 'dark') {
          <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path
              d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
            />
          </svg>
        } @else {
          <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
            <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
          </svg>
        }
      </button>
      <a appIconButton routerLink="/profile" aria-label="Profile">
        <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      </a>
      <button appIconButton type="button" (click)="logout.emit()" aria-label="Log out">
        <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
        </svg>
      </button>
    </header>
  `,
})
export class TopbarComponent {
  readonly theme = inject(ThemeService);
  readonly backendLabel = input.required<string>();
  readonly menuOpen = input(false);
  readonly menuToggle = output<void>();
  readonly logout = output<void>();
}
