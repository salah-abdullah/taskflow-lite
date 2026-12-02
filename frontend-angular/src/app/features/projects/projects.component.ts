import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { Router } from '@angular/router';
import { Project } from '../../core/models/taskflow.models';
import { DashboardStore } from '../dashboard/dashboard.store';
import { EmptyProjectsComponent } from '../dashboard/components/empty-projects.component';
import {
  NewProject,
  ProjectFormModalComponent,
} from '../dashboard/components/project-form-modal.component';
import { ProjectCardComponent } from './project-card.component';

/** All projects: create, edit, and jump to a project's tasks. */
@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [AsyncPipe, ProjectCardComponent, EmptyProjectsComponent, ProjectFormModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .grid {
      display: grid;
      gap: 12px;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    }
  `,
  template: `
    <div class="page-head">
      <div class="titles">
        <h1>Projects</h1>
        <p>Create projects and open their tasks.</p>
      </div>
      <button class="btn btn-primary new-btn" type="button" (click)="openModal(null)">
        <svg viewBox="0 0 24 24" class="ico"><path d="M12 5v14M5 12h14" /></svg> New project
      </button>
    </div>

    @if (projects$ | async; as projects) {
      @if (projects.length) {
        <div class="grid">
          @for (p of projects; track p.id) {
            <app-project-card
              [project]="p"
              [editable]="true"
              (edit)="openModal(p)"
              (open)="openTasks(p)"
            />
          }
        </div>
      } @else {
        <app-empty-projects (create)="openModal(null)" />
      }
    } @else {
      <div class="skeleton sk-sm"></div>
    }

    @if (modalOpen()) {
      <app-project-form-modal
        [project]="editing()"
        [saving]="saving()"
        (save)="save($event)"
        (closed)="closeModal()"
      />
    }
  `,
})
export class ProjectsComponent {
  private readonly store = inject(DashboardStore);
  private readonly router = inject(Router);

  readonly projects$ = this.store.projects$;
  readonly modalOpen = signal(false);
  readonly saving = signal(false);
  /** The project being edited (null = creating a new one). */
  readonly editing = signal<Project | null>(null);

  openModal(project: Project | null) {
    this.editing.set(project);
    this.modalOpen.set(true);
  }

  closeModal() {
    this.modalOpen.set(false);
    this.editing.set(null);
    this.saving.set(false);
  }

  openTasks(project: Project) {
    this.store.selectProject(project.id);
    this.router.navigate(['/tasks']);
  }

  save(project: NewProject) {
    if (this.saving()) return;
    this.saving.set(true);
    const editing = this.editing();
    const request$ = editing
      ? this.store.updateProject(editing.id, project.name, project.description)
      : this.store.createProject(project.name, project.description);
    request$.subscribe((ok) => {
      this.saving.set(false);
      if (ok) this.closeModal();
    });
  }
}
