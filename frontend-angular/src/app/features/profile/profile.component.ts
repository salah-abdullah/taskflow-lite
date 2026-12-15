import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AlertComponent, ProgressComponent } from '../../ui';
import { Profile } from '../../core/models/taskflow.models';
import { ApiService } from '../../core/services/api.service';
import { ProfileFormComponent } from './profile-form.component';
import { ProfileHeroComponent } from './profile-hero.component';
import { ProfileStatsComponent } from './profile-stats.component';

/** Profile page: loads the caller's profile and composes hero, stats and edit form. */
@Component({
  selector: 'app-profile',
  imports: [
    AlertComponent,
    ProgressComponent,
    ProfileHeroComponent,
    ProfileStatsComponent,
    ProfileFormComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .profile {
      display: flex;
      flex-direction: column;
      gap: 18px;
    }
    .state {
      padding: 24px;
      text-align: center;
    }
  `,
  template: `
    <div class="profile">
      @if (error()) {
        <app-alert tone="error">Could not load your profile. Please try again.</app-alert>
      } @else if (profile(); as p) {
        <app-profile-hero [profile]="p" />
        <app-profile-stats [stats]="p.stats" />
        <app-profile-form [profile]="p" (updated)="profile.set($event)" />
      } @else {
        <app-progress label="Loading profile" />
      }
    </div>
  `,
})
export class ProfileComponent {
  private readonly api = inject(ApiService);

  readonly profile = signal<Profile | null>(null);
  readonly error = signal(false);

  constructor() {
    this.api
      .getProfile()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (p) => this.profile.set(p),
        error: () => this.error.set(true),
      });
  }
}
