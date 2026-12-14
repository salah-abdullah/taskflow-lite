import type { Tone } from '../../../ui';
import { TaskPriority, TaskStatus } from '../../../core/models/taskflow.models';

export interface Option<T extends string> {
  value: T;
  label: string;
}

export const STATUS_OPTIONS: Option<TaskStatus>[] = [
  { value: 'TODO', label: 'To do' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'DONE', label: 'Done' },
];

export const PRIORITY_OPTIONS: Option<TaskPriority>[] = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
];

export function labelOf(list: Option<string>[], value: string): string {
  return list.find((o) => o.value === value)?.label ?? value;
}

export const PRIORITY_TONE: Record<string, Tone> = {
  LOW: 'neutral',
  MEDIUM: 'warning',
  HIGH: 'error',
};

/** Narrows a raw `<select>` value to a known task status (no cast needed in templates). */
export function asTaskStatus(value: string): TaskStatus | null {
  return STATUS_OPTIONS.find((o) => o.value === value)?.value ?? null;
}
