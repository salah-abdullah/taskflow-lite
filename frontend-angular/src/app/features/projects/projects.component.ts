import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { IconButtonComponent } from '../../ui';
import { Router } from '@angular/router';
import { Project } from '../../core/models/taskflow.models';
import { TasksStore } from '../tasks/tasks.store';
import { ProjectsStore } from './projects.store';
import { EmptyProjectsComponent } from '../dashboard/components/empty-projects.component';
import {
  NewProject,
  ProjectFormModalComponent,
} from '../dashboard/components/project-form-modal.component';
import {
  DataCellDirective,
  DataColumn,
  DataTableComponent,
} from '../../shared/data-table/data-table.component';
import { DataPageComponent } from '../../shared/data-page/data-page.component';
import { FormDialog } from '../../shared/data-page/form-dialog';

/** All projects: create, edit, and jump to a project's tasks. */
@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [
    IconButtonComponent,
    DataPageComponent,
    DataTableComponent,
    DataCellDirective,
    EmptyProjectsComponent,
    ProjectFormModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-data-page
      title="Projects"
      subtitle="Create projects and open their tasks."
      createLabel="New project"
      searchPlaceholder="Search projects…"
      [search]="query()"
      (create)="dialog.show()"
      (searchChange)="query.set($event)"
    >
      @if (projects(); as all) {
        @if (all.length) {
          <app-data-table
            [columns]="columns"
            [rows]="visible()"
            emptyTitle="No projects found"
            emptyHint="Try a different search"
          >
            <ng-template appCell="name" let-p>
              <span>{{ p.name }}</span>
            </ng-template>
            <ng-template appCell="description" let-p>
              <span class="text-muted">{{ p.description || 'No description' }}</span>
            </ng-template>
            <ng-template appCell="actions" let-p>
              <button
                appIconButton
                type="button"
                title="Edit project"
                aria-label="Edit project"
                (click)="dialog.show(p)"
              >
                <svg viewBox="0 0 24 24" class="ico">
                  <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
              </button>
              <button
                appIconButton="tonal"
                type="button"
                title="Open tasks"
                aria-label="Open tasks"
                (click)="openTasks(p)"
              >
                <svg viewBox="0 0 24 24" class="ico">
                  <path
                    d="M10 6h10M10 12h10M10 18h10M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5L7.5 11M3.5 18l1.5 1.5L7.5 17"
                  />
                </svg>
              </button>
            </ng-template>
          </app-data-table>
        } @else {
          <app-empty-projects (create)="dialog.show()" />
        }
      } @else {
        <div
          class="h-11 animate-shimmer rounded-ctl bg-[linear-gradient(90deg,var(--surface-2)_25%,var(--border)_50%,var(--surface-2)_75%)] bg-[length:200%_100%]"
        ></div>
      }
    </app-data-page>

    @if (dialog.open()) {
      @defer {
        <app-project-form-modal
          [project]="dialog.editing()"
          [saving]="dialog.saving()"
          (save)="save($event)"
          (closed)="dialog.close()"
        />
      }
    }
  `,
})
export class ProjectsComponent {
  private readonly store = inject(ProjectsStore);
  private readonly tasks = inject(TasksStore);
  private readonly router = inject(Router);

  readonly projects = this.store.projects;
  readonly query = signal('');
  /** Client-side search over name and description. */
  readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    const all = this.projects() ?? [];
    return q
      ? all.filter((p) => `${p.name} ${p.description ?? ''}`.toLowerCase().includes(q))
      : all;
  });
  readonly columns: DataColumn<Project>[] = [
    { key: 'name', header: 'Name', kind: 'primary' },
    { key: 'description', header: 'Description' },
    { key: 'actions', header: 'Actions', kind: 'actions' },
  ];
  readonly dialog = new FormDialog<Project>();

  openTasks(project: Project) {
    this.tasks.selectProject(project.id);
    this.router.navigate(['/tasks']);
  }

  save(project: NewProject) {
    const editing = this.dialog.editing();
    this.dialog.submit(
      editing
        ? this.store.update(editing.id, project.name, project.description)
        : this.store.create(project.name, project.description),
    );
  }
}
