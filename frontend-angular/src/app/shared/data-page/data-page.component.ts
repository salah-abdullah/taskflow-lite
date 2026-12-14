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
  host: { style: 'display: flex; flex-direction: column; gap: 20px' },
  styles: `
    .head-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
    }
  `,
  template: `
    <div class="page-head">
      <div class="titles">
        <h1>{{ title() }}</h1>
        @if (subtitle()) {
          <p>{{ subtitle() }}</p>
        }
      </div>
      <div class="head-actions">
        <ng-content select="[pageActions]" />
        @if (createLabel()) {
          <button appButton class="new-btn" type="button" (click)="create.emit()">
            <svg viewBox="0 0 24 24" class="ico"><path d="M12 5v14M5 12h14" /></svg>
            {{ createLabel() }}
          </button>
        }
      </div>
    </div>

    <ng-content select="[pageSummary]" />

    @if (searchPlaceholder() || filters().length) {
      <section class="card controls" aria-label="Search and filters">
        <div class="toolbar">
          @if (searchPlaceholder()) {
            <label class="search">
              <svg viewBox="0 0 24 24" class="ico">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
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
          <div class="chips">
            @for (g of filters(); track g.key) {
              <div class="chip-group" role="group" [attr.aria-label]="g.allLabel">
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
      <button class="fab" type="button" (click)="create.emit()" [attr.aria-label]="createLabel()">
        <svg viewBox="0 0 24 24" class="ico"><path d="M12 5v14M5 12h14" /></svg>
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
