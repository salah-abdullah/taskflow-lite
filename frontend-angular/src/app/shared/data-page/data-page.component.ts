import { ButtonComponent, ChipComponent } from '../../ui';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export interface FilterOption {
  value: string;
  label: string;
}

/** One group of filter chips: an "all" chip plus one chip per option. `value` '' = all. */
export interface FilterGroup {
  key: string;
  allLabel: string;
  value: string;
  options: FilterOption[];
}

/**
 * Generic page shell for any resource (tasks, projects, users, ...), so every page
 * looks and behaves the same: header, optional summary, search + filter bar, content.
 *
 * - `[pageActions]`  extra header controls (project picker, edit button, ...)
 * - `[pageSummary]`  stats / KPIs under the header
 * - `[pageToolbar]`  extra controls next to the search box (view switch, ...)
 * - default slot     the data itself (`app-data-table`, board, cards, ...)
 *
 * The search/filter bar appears when `searchPlaceholder` is set or `filters` is non-empty.
 * Presentational only: the page owns the data and reacts to the outputs.
 */
@Component({
  selector: 'app-data-page',
  imports: [ButtonComponent, ChipComponent],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-5' },
  template: `
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <h1 class="text-[1.75rem] font-extrabold tracking-[-0.025em] [overflow-wrap:anywhere]">
          {{ title() }}
        </h1>
        @if (subtitle()) {
          <p class="mt-0.5 text-[0.92rem] text-muted">{{ subtitle() }}</p>
        }
      </div>
      <div class="flex flex-wrap items-center justify-end gap-2">
        <ng-content select="[pageActions]" />
        @if (createLabel()) {
          <button appButton class="new-btn max-sm:hidden" type="button" (click)="create.emit()">
            <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            {{ createLabel() }}
          </button>
        }
      </div>
    </div>

    <ng-content select="[pageSummary]" />

    @if (searchPlaceholder() || filters().length) {
      <section
        class="flex flex-col gap-3 rounded-card border border-[color-mix(in_srgb,var(--border)_75%,transparent)] bg-surface p-3 shadow-card"
        aria-label="Search and filters"
      >
        <div class="flex flex-wrap items-center gap-3">
          @if (searchPlaceholder()) {
            <label
              class="flex min-h-[46px] flex-[1_1_220px] items-center gap-2 rounded-full border border-transparent bg-surface-2 px-4 text-muted transition-[border-color,background-color] duration-150 focus-within:border-primary focus-within:bg-surface focus-within:text-primary hover:border-line sm:flex-[1_1_280px]"
            >
              <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                class="min-h-10 min-w-0 flex-1 border-0 bg-transparent text-[0.95rem] text-fg outline-none"
                type="search"
                [placeholder]="searchPlaceholder()"
                #searchInput
                [value]="search()"
                (input)="searchChange.emit(searchInput.value)"
                aria-label="Search"
              />
            </label>
          }
          <ng-content select="[pageToolbar]" />
        </div>
        @if (filters().length) {
          <div
            class="flex flex-col gap-2 border-t border-line pt-3 sm:flex-row sm:flex-wrap sm:gap-x-6 sm:gap-y-2"
          >
            @for (g of filters(); track g.key) {
              <div
                class="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                role="group"
                [attr.aria-label]="g.allLabel"
              >
                <button
                  appChip
                  [selected]="g.value === ''"
                  (click)="filterChange.emit({ key: g.key, value: '' })"
                >
                  {{ g.allLabel }}
                </button>
                @for (o of g.options; track o.value) {
                  <button
                    appChip
                    [selected]="g.value === o.value"
                    (click)="filterChange.emit({ key: g.key, value: o.value })"
                  >
                    {{ o.label }}
                  </button>
                }
              </div>
            }
          </div>
        }
      </section>
    }

    <ng-content />

    @if (createLabel()) {
      <button
        class="fixed end-5 bottom-[calc(20px+env(safe-area-inset-bottom))] z-30 grid size-14 place-items-center rounded-[18px] border-0 bg-brand text-white shadow-[0_8px_24px_rgba(79,70,229,0.45)] active:scale-95 sm:hidden"
        type="button"
        (click)="create.emit()"
        [attr.aria-label]="createLabel()"
      >
        <svg viewBox="0 0 24 24" class="ico [--ico:24px]" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
    }
  `,
})
export class DataPageComponent {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  /** Text of the create button, e.g. "New task". Empty = no create button / FAB. */
  readonly createLabel = input('');
  /** Shows the search box when set, e.g. "Search tasks…". */
  readonly searchPlaceholder = input('');
  readonly search = input('');
  readonly filters = input<FilterGroup[]>([]);

  readonly create = output<void>();
  readonly searchChange = output<string>();
  readonly filterChange = output<{ key: string; value: string }>();
}
