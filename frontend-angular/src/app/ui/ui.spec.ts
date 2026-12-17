import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { vi } from 'vitest';
import {
  ButtonComponent,
  ConfirmDialogComponent,
  DialogComponent,
  SelectComponent,
  TextFieldComponent,
} from './index';

@Component({
  imports: [ReactiveFormsModule, TextFieldComponent, SelectComponent, ButtonComponent],
  template: `
    <app-text-field label="Email" [error]="err()" [formControl]="email" />
    <app-select label="Status" [options]="opts" [formControl]="status" />
    <button appButton="outlined" type="button">Cancel</button>
    <button appButton type="button">Save</button>
  `,
})
class HostComponent {
  email = new FormControl('a@b.c', { nonNullable: true });
  status = new FormControl('DONE', { nonNullable: true });
  err = signal('');
  opts = [
    { value: 'TODO', label: 'To do' },
    { value: 'DONE', label: 'Done' },
  ];
}

describe('ui library', () => {
  function setup() {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('text field reads and writes the form control and links label to input', () => {
    const { fixture, el } = setup();
    const input = el.querySelector('input')!;
    const label = el.querySelector('app-text-field label')!;

    expect(input.value).toBe('a@b.c');
    expect(label.getAttribute('for')).toBe(input.id);

    input.value = 'new@x.y';
    input.dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.email.value).toBe('new@x.y');
  });

  it('text field exposes the error to assistive tech', () => {
    const { fixture, el } = setup();
    fixture.componentInstance.err.set('Required');
    fixture.detectChanges();

    const input = el.querySelector('input')!;
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(el.querySelector('[role=alert]')?.textContent).toContain('Required');
    expect(input.getAttribute('aria-describedby')).toBe(el.querySelector('[role=alert]')!.id);
  });

  it('select shows the control value and writes changes back', () => {
    const { fixture, el } = setup();
    const select = el.querySelector('select')!;
    expect(select.options[select.selectedIndex]?.text).toBe('Done');

    select.value = '0'; // values are option indices; the control gets the option's value
    select.dispatchEvent(new Event('change'));
    expect(fixture.componentInstance.status.value).toBe('TODO');
  });

  it('button defaults to filled and takes the variant from the attribute', () => {
    const { el } = setup();
    const [outlined, filled] = Array.from(el.querySelectorAll('button'));
    expect(outlined!.getAttribute('data-variant')).toBe('outlined');
    expect(filled!.getAttribute('data-variant')).toBe('filled');
  });

  it('dialog emits closed on Escape and on scrim click, not on dialog click', () => {
    const fixture = TestBed.createComponent(DialogComponent);
    fixture.componentRef.setInput('title', 'Edit');
    fixture.detectChanges();
    let closed = 0;
    fixture.componentInstance.closed.subscribe(() => closed++);
    const el = fixture.nativeElement as HTMLElement;

    el.querySelector<HTMLElement>('[role=dialog]')!.click();
    expect(closed).toBe(0);
    el.querySelector<HTMLElement>('[role=presentation]')!.click();
    expect(closed).toBe(1);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(closed).toBe(2);
    expect(el.querySelector('[role=dialog]')!.getAttribute('aria-labelledby')).toBe(
      el.querySelector('h2')!.id,
    );
  });
});

describe('app-confirm-dialog', () => {
  it('emits confirmed / cancelled from its two buttons', () => {
    const fixture = TestBed.createComponent(ConfirmDialogComponent);
    fixture.componentRef.setInput('title', 'Delete?');
    fixture.componentRef.setInput('message', 'Gone for good.');
    fixture.componentRef.setInput('confirmLabel', 'Delete');
    fixture.componentRef.setInput('tone', 'danger');
    const confirmed = vi.fn();
    const cancelled = vi.fn();
    fixture.componentInstance.confirmed.subscribe(confirmed);
    fixture.componentInstance.cancelled.subscribe(cancelled);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('h2')?.textContent).toBe('Delete?');
    const buttons = el.querySelectorAll<HTMLButtonElement>('button');
    expect(buttons[1]?.textContent?.trim()).toBe('Delete');
    expect(buttons[1]?.getAttribute('data-variant')).toBe('danger');

    buttons[0]?.click();
    buttons[1]?.click();
    expect(cancelled).toHaveBeenCalledOnce();
    expect(confirmed).toHaveBeenCalledOnce();
  });
});
