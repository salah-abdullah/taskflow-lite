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
  host: { style: 'display: block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-card variant="outlined" style="padding: 0">
      @if (loading() && rows().length === 0) {
        <div class="skeleton"></div>
        <div class="skeleton"></div>
        <div class="skeleton"></div>
      } @else if (rows().length === 0) {
        <div class="empty">
          <span class="emoji">{{ emptyIcon() }}</span><b>{{ emptyTitle() }}</b
          ><span>{{ emptyHint() }}</span>
        </div>
      } @else {
        <table class="data-table" [class.dim]="loading()">
          <thead>
            <tr>
              @for (col of columns(); track col.key) {
                <th scope="col">
                  @if (col.kind === 'actions') {
                    <span class="sr-only">{{ col.header }}</span>
                  } @else {
                    {{ col.header }}
                  }
                </th>
              }
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track trackBy()(row)) {
              <tr>
                @for (col of columns(); track col.key) {
                  <td
                    [class.c-primary]="col.kind === 'primary'"
                    [class.c-actions]="col.kind === 'actions'"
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
          <div class="pagination">
            <button
              appButton="outlined"
              size="sm"
              type="button"
              [disabled]="p.page <= 1"
              (click)="pageChange.emit(p.page - 1)"
            >
              ← Previous
            </button>
            <span>{{ p.page }} / {{ p.totalPages }} · {{ p.totalItems }} {{ itemLabel() }}</span>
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

  protected read(col: DataColumn<T>, row: T) {
    return col.value ? col.value(row) : (row as Record<string, unknown>)[col.key];
  }
}
