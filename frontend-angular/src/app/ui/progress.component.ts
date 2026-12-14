import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Material 3 linear progress. Omit `value` (or pass null) for the indeterminate animation. */
@Component({
  selector: 'app-progress',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'progressbar',
    '[attr.aria-label]': 'label()',
    'aria-valuemin': '0',
    'aria-valuemax': '100',
    '[attr.aria-valuenow]': 'clamped()',
    '[class.indeterminate]': 'clamped() === null',
  },
  styles: `
    :host {
      position: relative;
      display: block;
      height: 4px;
      overflow: hidden;
      border-radius: var(--md-sys-shape-full);
      background: var(--md-sys-color-primary-container);
    }
    .bar {
      height: 100%;
      border-radius: inherit;
      background: var(--md-sys-color-primary);
      transition: width var(--md-sys-motion-standard);
    }
    :host(.indeterminate) .bar {
      width: 40%;
      animation: slide 1.4s ease-in-out infinite;
    }
    @keyframes slide {
      from {
        transform: translateX(-100%);
      }
      to {
        transform: translateX(250%);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      :host(.indeterminate) .bar {
        animation: none;
        width: 100%;
        opacity: 0.5;
      }
    }
  `,
  template: `<div class="bar" [style.width.%]="clamped()"></div>`,
})
export class ProgressComponent {
  readonly value = input<number | null>(null);
  readonly label = input('Progress');
  protected readonly clamped = computed(() => {
    const v = this.value();
    return v === null ? null : Math.min(100, Math.max(0, v));
  });
}
