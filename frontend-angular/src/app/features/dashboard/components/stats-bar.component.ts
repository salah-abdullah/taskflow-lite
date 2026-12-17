import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { STATUS_OPTIONS } from './options';

export interface Stats {
  TODO: number;
  IN_PROGRESS: number;
  DONE: number;
  total: number;
  percent: number;
}

@Component({
  selector: 'app-stats-bar',
  standalone: true,
  imports: [],
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="grid grid-cols-3 gap-3 sm:grid-cols-[2fr_1fr_1fr_1fr]">
      <div
        class="relative col-span-full flex flex-col gap-2 overflow-hidden rounded-card bg-brand px-4 py-3.5 text-white shadow-lift after:absolute after:-end-[50px] after:-top-[70px] after:size-[180px] after:rounded-full after:bg-white/14 after:content-[''] sm:col-auto"
      >
        <div class="flex items-baseline justify-between">
          <small class="font-semibold text-white/80">Progress</small
          ><b class="text-[2.2rem] leading-none font-extrabold tracking-[-0.03em]"
            >{{ stats().percent }}%</b
          >
        </div>
        <div class="h-2 overflow-hidden rounded-full bg-white/22">
          <i
            class="block h-full rounded-full bg-white transition-[width] duration-500 ease-[ease]"
            [style.width.%]="stats().percent"
          ></i>
        </div>
        <small class="text-white/80">{{ stats().DONE }} of {{ stats().total }} tasks done</small>
      </div>
      @for (s of statuses; track s.value) {
        <div
          class="relative flex flex-col gap-1.5 rounded-card border border-[color-mix(in_srgb,var(--border)_75%,transparent)] bg-surface p-4 shadow-card transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-lift"
        >
          <small class="flex items-center gap-2 text-[0.8rem] font-semibold text-muted">
            <span
              class="grid size-[30px] place-items-center rounded-[10px]"
              [class]="iconTone[s.value]"
            >
              @switch (s.value) {
                @case ('DONE') {
                  <svg viewBox="0 0 24 24" class="ico [--ico:16px]" aria-hidden="true">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                }
                @case ('IN_PROGRESS') {
                  <svg viewBox="0 0 24 24" class="ico [--ico:16px]" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </svg>
                }
                @default {
                  <svg viewBox="0 0 24 24" class="ico [--ico:16px]" aria-hidden="true">
                    <rect x="4" y="4" width="16" height="16" rx="3" />
                  </svg>
                }
              }</span
            >{{ s.label }}
          </small>
          <b class="text-[2rem] leading-[1.2] font-extrabold tracking-[-0.03em]">{{
            stats()[s.value]
          }}</b>
        </div>
      }
    </section>
  `,
})
export class StatsBarComponent {
  readonly stats = input.required<Stats>();
  readonly statuses = STATUS_OPTIONS;
  protected readonly iconTone = {
    TODO: 'bg-primary-soft text-primary',
    IN_PROGRESS: 'bg-warning-soft text-warning',
    DONE: 'bg-success-soft text-success',
  };
}
