import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin.guard';
import { authGuard } from './core/guards/auth.guard';
import { LayoutComponent } from './features/layout/layout.component';
import { LoginComponent } from './features/login/login.component';
import { NotFoundComponent } from './features/not-found/not-found.component';
import { ProjectsStore } from './features/projects/projects.store';
import { TasksStore } from './features/tasks/tasks.store';

const TITLE = 'TaskFlow Lite';

export const routes: Routes = [
  { path: 'login', component: LoginComponent, title: `Sign in · ${TITLE}` },
  {
    // Signed-in shell. The store lives here so the selected project survives page changes.
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard],
    providers: [ProjectsStore, TasksStore],
    children: [
      {
        path: 'dashboard',
        title: `Dashboard · ${TITLE}`,
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'projects',
        title: `Projects · ${TITLE}`,
        loadComponent: () =>
          import('./features/projects/projects.component').then((m) => m.ProjectsComponent),
      },
      {
        path: 'tasks',
        title: `Tasks · ${TITLE}`,
        loadComponent: () =>
          import('./features/tasks/tasks.component').then((m) => m.TasksComponent),
      },
      {
        path: 'users',
        title: `Users · ${TITLE}`,
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/users/users.component').then((m) => m.UsersComponent),
      },
      {
        path: 'profile',
        title: `Profile · ${TITLE}`,
        loadComponent: () =>
          import('./features/profile/profile.component').then((m) => m.ProfileComponent),
      },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },
  { path: '**', component: NotFoundComponent, title: `Page not found · ${TITLE}` },
];
