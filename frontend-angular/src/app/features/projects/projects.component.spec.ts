import { vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TasksStore } from '../tasks/tasks.store';
import { ProjectsStore } from './projects.store';
import { ProjectsComponent } from './projects.component';

describe('ProjectsComponent create dialog', () => {
  it('sends POST /projects when the form is submitted', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        ProjectsStore,
        TasksStore,
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ProjectsComponent);
    const el: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    http
      .expectOne((r) => r.method === 'GET' && r.url.includes('/projects'))
      .flush({
        items: [],
        page: 1,
        limit: 100,
        totalItems: 0,
        totalPages: 0,
      });
    // TasksStore (injected for the "open tasks" link) loads the task list on creation
    http
      .match((r) => r.method === 'GET' && r.url.includes('/tasks'))
      .forEach((r) => r.flush({ items: [], page: 1, limit: 10, totalItems: 0, totalPages: 1 }));
    fixture.detectChanges();

    el.querySelector<HTMLButtonElement>('.new-btn')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    // The dialog sits in a @defer block: let its chunk load, then render it.
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.querySelector('app-text-field[formControlName=name] input')).not.toBeNull();
    });

    const input = el.querySelector<HTMLInputElement>('app-text-field[formControlName=name] input')!;
    input.value = 'One';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();

    el.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    fixture.detectChanges();

    const post = http.match((r) => r.method === 'POST');
    expect(post.length).toBe(1);
  });
});
