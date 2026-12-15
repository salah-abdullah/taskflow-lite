import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { NgClass } from '@angular/common';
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
  imports: [NgClass],
  host: { style: 'display: block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="stats">
      <div class="card progress-card">
        <div class="progress-top">
          <small>Progress</small><b>{{ stats().percent }}%</b>
        </div>
        <div class="bar"><i [style.width.%]="stats().percent"></i></div>
        <small class="muted">{{ stats().DONE }} of {{ stats().total }} tasks done</small>
      </div>
      @for (s of statuses; track s.value) {
        <div class="card stat">
          <small>
            <span class="s-ico" [ngClass]="'s-' + s.value">
              @switch (s.value) {
                @case ('DONE') {
                  <svg viewBox="0 0 24 24" class="ico"><path d="M20 6 9 17l-5-5" /></svg>
                }
                @case ('IN_PROGRESS') {
                  <svg viewBox="0 0 24 24" class="ico">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </svg>
                }
                @default {
                  <svg viewBox="0 0 24 24" class="ico">
                    <rect x="4" y="4" width="16" height="16" rx="3" />
                  </svg>
                }
              }</span
            >{{ s.label }}
          </small>
          <b>{{ stats()[s.value] }}</b>
        </div>
      }
    </section>
  `,
})
export class StatsBarComponent {
  readonly stats = input.required<Stats>();
  readonly statuses = STATUS_OPTIONS;
}
