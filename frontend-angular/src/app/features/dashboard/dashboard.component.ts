import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { AlertComponent, ButtonComponent } from '../../ui';
import { AsyncPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Profile, Project } from '../../core/models/taskflow.models';
import { ApiService } from '../../core/services/api.service';
import { DataPageComponent } from '../../shared/data-page/data-page.component';
import { ProjectCardComponent } from '../projects/project-card.component';
import { StatsBarComponent } from './components/stats-bar.component';
import { DashboardStore, Stats } from './dashboard.store';

const RECENT_PROJECTS = 6;

/** Overview: totals across all of the user's projects (from GET /users/me) and recent projects. */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    AlertComponent,
    ButtonComponent,
    AsyncPipe,
    RouterLink,
    DataPageComponent,
    StatsBarComponent,
    ProjectCardComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .grid {
      display: grid;
      gap: 12px;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    }
    .section-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
    }
    h2 {
      margin: 0;
      font-size: 1.05rem;
    }
  `,
  template: `
    <app-data-page [title]="greeting()" [subtitle]="summary()">
      @if (error()) {
        <app-alert tone="error">Could not load your overview.</app-alert>
      } @else if (stats(); as s) {
        <app-stats-bar pageSummary [stats]="s" />
      }

      <section aria-labelledby="recent-title">
        <div class="section-head">
          <h2 id="recent-title">Your projects</h2>
          <a appButton="outlined" size="sm" routerLink="/projects">View all</a>
        </div>
        @if (projects$ | async; as projects) {
          @if (projects.length) {
            <div class="grid" style="margin-top: 12px">
              @for (p of recent(projects); track p.id) {
                <app-project-card [project]="p" (open)="openTasks(p)" />
              }
            </div>
          } @else {
            <p class="muted" style="margin-top: 12px">
              No projects yet. <a routerLink="/projects">Create your first project.</a>
            </p>
          }
        }
      </section>
    </app-data-page>
  `,
})
export class DashboardComponent {
  private readonly api = inject(ApiService);
  private readonly store = inject(DashboardStore);
  private readonly router = inject(Router);

  readonly projects$ = this.store.projects$;
  readonly profile = signal<Profile | null>(null);
  readonly error = signal(false);

  readonly greeting = computed(() => {
    const name = this.profile()?.name;
    return name ? `Welcome back, ${name}` : 'Dashboard';
  });
  readonly summary = computed(() => {
    const p = this.profile();
    return p
      ? `${p.stats.projects} project${p.stats.projects === 1 ? '' : 's'} · ${p.stats.totalTasks} task${p.stats.totalTasks === 1 ? '' : 's'}`
      : 'Loading your overview…';
  });
  /** Same shape the task page's stats bar uses, so the component is shared. */
  readonly stats = computed<Stats | null>(() => {
    const s = this.profile()?.stats;
    if (!s) return null;
    return {
      TODO: s.todo,
      IN_PROGRESS: s.inProgress,
      DONE: s.done,
      total: s.totalTasks,
      percent: s.totalTasks ? Math.round((s.done / s.totalTasks) * 100) : 0,
    };
  });

  constructor() {
    this.api.getProfile().subscribe({
      next: (p) => this.profile.set(p),
      error: () => this.error.set(true),
    });
  }

  recent(projects: Project[]) {
    return projects.slice(0, RECENT_PROJECTS);
  }

  openTasks(project: Project) {
    this.store.selectProject(project.id);
    this.router.navigate(['/tasks']);
  }
}
