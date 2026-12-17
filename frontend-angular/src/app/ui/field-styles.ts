/**
 * Shared outlined-field look for text field and select (Material 3 "outlined" text field).
 * Class strings (not a stylesheet) so Tailwind sees them; the label is a `peer` sibling of the control.
 */
export const FIELD_BOX = 'relative';

const CONTROL =
  'peer min-h-14 w-full rounded-sm border bg-transparent p-4 [font:inherit] text-fg transition-colors duration-200 ease-m3 focus:outline-none disabled:cursor-not-allowed disabled:opacity-38';
const CONTROL_OK =
  'border-muted enabled:hover:border-fg focus:border-primary focus:shadow-[inset_0_0_0_1px_var(--primary)]';
const CONTROL_INVALID =
  'border-danger enabled:hover:border-danger focus:border-danger focus:shadow-[inset_0_0_0_1px_var(--danger)]';

export function fieldControl(invalid: boolean, extra = ''): string {
  return `${CONTROL} ${invalid ? CONTROL_INVALID : CONTROL_OK} ${extra}`;
}

const LABEL =
  'pointer-events-none absolute start-3 top-7 origin-left bg-surface px-1 transition-[transform,color] duration-200 ease-m3 [transform:translateY(-50%)] rtl:origin-right';
const LABEL_FLOATED = 'top-0 [transform:translateY(-50%)_scale(0.75)]';
const LABEL_FLOAT_ON_STATE =
  'peer-focus:top-0 peer-focus:[transform:translateY(-50%)_scale(0.75)] peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:[transform:translateY(-50%)_scale(0.75)]';

/** `always` floats the label permanently (select); otherwise it floats on focus or when filled. */
export function fieldLabel(invalid: boolean, always = false): string {
  const colour = invalid
    ? 'text-danger peer-focus:text-danger'
    : 'text-muted peer-focus:text-primary';
  return `${LABEL} ${colour} ${always ? LABEL_FLOATED : LABEL_FLOAT_ON_STATE}`;
}

export function fieldSupport(error: boolean): string {
  return `mx-4 mt-1 min-h-[1.2em] text-xs ${error ? 'font-semibold text-danger' : 'text-muted'}`;
}
