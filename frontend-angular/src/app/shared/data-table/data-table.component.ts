import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  TemplateRef,
  computed,
  contentChildren,
  inject,
  input,
  output,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ButtonComponent, CardComponent } from '../../ui';

/**
 * - `primary`: the main cell of the row (full width on mobile, bold).
 * - `actions`: row buttons, right-aligned, header is visually hidden.
 * - `default`: everything else.
 */
export type DataColumnKind = 'default' | 'primary' | 'actions';

export interface DataColumn<T> {
  /** Unique id; also the `appCell` name and the property read when there is no `value`. */
  key: string;
  header: string;
  kind?: DataColumnKind;
  /** Plain-text accessor. Ignored when a matching `<ng-template appCell="key">` exists. */
  value?: (row: T) => string | number | null | undefined;
}

/** Paging info; `ListState` from the dashboard store already satisfies it. */
export interface DataTablePaging {
  page: number;
  totalPages: number;
  totalItems: number;
}

/**
 * Custom cell for one column:
 * `<ng-template appCell="status" let-row>{{ row.status }}</ng-template>`
 */
@Directive({ selector: 'ng-template[appCell]', standalone: true })
export class DataCellDirective {
  readonly name = input.required<string>({ alias: 'appCell' });
  readonly template = inject<TemplateRef<{ $implicit: unknown }>>(TemplateRef);
}

/**
 * Generic, presentational table: it knows nothing about tasks or projects.
 * Columns are described as data, cells can be customised with templates,
 * paging/loading/empty states are built in. Parents own the data and react to events.
 */
@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [NgTemplateOutlet, ButtonComponent, CardComponent],
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-card variant="outlined" pad="p-0">
      @if (loading() && rows().length === 0) {
        <div
          class="mx-3.5 my-2.5 h-16 animate-shimmer rounded-ctl bg-[linear-gradient(90deg,var(--surface-2)_25%,var(--border)_50%,var(--surface-2)_75%)] bg-[length:200%_100%]"
        ></div>
        <div
          class="mx-3.5 my-2.5 h-16 animate-shimmer rounded-ctl bg-[linear-gradient(90deg,var(--surface-2)_25%,var(--border)_50%,var(--surface-2)_75%)] bg-[length:200%_100%]"
        ></div>
        <div
          class="mx-3.5 my-2.5 h-16 animate-shimmer rounded-ctl bg-[linear-gradient(90deg,var(--surface-2)_25%,var(--border)_50%,var(--surface-2)_75%)] bg-[length:200%_100%]"
        ></div>
      } @else if (rows().length === 0) {
        <div class="flex flex-col items-center gap-1.5 px-4 py-14 text-center text-muted">
          <span
            class="mb-2 grid size-[72px] place-items-center rounded-[22px] bg-primary-soft text-[2rem]"
            >{{ emptyIcon() }}</span><b class="text-fg">{{ emptyTitle() }}</b
          ><span>{{ emptyHint() }}</span>
        </div>
      } @else {
        <table
          class="block w-full lg:table lg:border-collapse"
          [class.pointer-events-none]="loading()"
          [class.opacity-55]="loading()"
        >
          <thead class="hidden lg:table-header-group">
            <tr>
              @for (col of columns(); track col.key) {
                <th
                  class="border-b border-line bg-surface-2 px-4 py-3 text-start align-middle text-[0.78rem] font-bold tracking-[0.04em] text-muted uppercase"
                  scope="col"
                >
                  @if (col.kind === 'actions') {
                    <span class="sr-only">{{ col.header }}</span>
                  } @else {
                    {{ col.header }}
                  }
                </th>
              }
            </tr>
          </thead>
          <tbody class="block lg:table-row-group">
            @for (row of rows(); track trackBy()(row)) {
              <tr
                class="grid grid-cols-[1fr_auto] items-center gap-x-2.5 gap-y-2 border-b border-line p-3.5 transition-colors duration-[120ms] last:border-b-0 hover:bg-surface-2 lg:table-row lg:border-0 lg:p-0 lg:last:*:border-b-0"
              >
                @for (col of columns(); track col.key) {
                  <td
                    class="col-start-1 block p-0 lg:table-cell lg:border-b lg:border-line lg:px-4 lg:py-3 lg:text-start lg:align-middle"
                    [class]="cellClass(col.kind)"
                  >
                    @if (cellMap().get(col.key); as tpl) {
                      <ng-container *ngTemplateOutlet="tpl; context: { $implicit: row }" />
                    } @else {
                      {{ read(col, row) }}
                    }
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
        @if (paging(); as p) {
          <div
            class="flex items-center justify-between gap-2 rounded-b-card border-t border-line bg-surface-2 px-3.5 py-3"
          >
            <button
              appButton="outlined"
              size="sm"
              type="button"
              [disabled]="p.page <= 1"
              (click)="pageChange.emit(p.page - 1)"
            >
              ← Previous
            </button>
            <span class="text-center text-[0.88rem] text-muted"
              >{{ p.page }} / {{ p.totalPages }} · {{ p.totalItems }} {{ itemLabel() }}</span
            >
            <button
              appButton="outlined"
              size="sm"
              type="button"
              [disabled]="p.page >= p.totalPages"
              (click)="pageChange.emit(p.page + 1)"
            >
              Next →
            </button>
          </div>
        }
      }
    </app-card>
  `,
})
export class DataTableComponent<T extends object> {
  readonly columns = input.required<DataColumn<T>[]>();
  readonly rows = input.required<readonly T[]>();
  /** Dims existing rows while reloading; shows skeletons when there are none yet. */
  readonly loading = input(false);
  /** Omit for unpaged tables. */
  readonly paging = input<DataTablePaging | null>(null);
  /** Plural noun in the pager, e.g. "tasks". */
  readonly itemLabel = input('items');
  readonly emptyIcon = input('📋');
  readonly emptyTitle = input('Nothing here yet');
  readonly emptyHint = input('');
  readonly trackBy = input<(row: T) => unknown>((row) => (row as { id?: unknown }).id ?? row);

  readonly pageChange = output<number>();

  private readonly cells = contentChildren(DataCellDirective);
  protected readonly cellMap = computed(
    () => new Map(this.cells().map((c) => [c.name(), c.template] as const)),
  );

  /** Primary cell spans the card on mobile; the actions cell sits at the right, centred over two rows. */
  protected cellClass(kind: DataColumnKind | undefined): string {
    if (kind === 'primary')
      return 'col-[1/-1] font-semibold [word-break:break-word] [&>span:first-child]:font-semibold';
    if (kind === 'actions') return 'col-start-2 row-[2/span_2] self-center lg:text-end';
    return '';
  }

  protected read(col: DataColumn<T>, row: T) {
    return col.value ? col.value(row) : (row as Record<string, unknown>)[col.key];
  }
}
