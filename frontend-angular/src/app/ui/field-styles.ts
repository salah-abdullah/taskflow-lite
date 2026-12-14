/** Shared outlined-field look for text field and select (Material 3 "outlined" text field). */
export const OUTLINED_FIELD_STYLES = `
  :host {
    display: block;
  }
  .box {
    position: relative;
  }
  textarea.control {
    resize: vertical;
    min-height: 96px;
  }
  .control {
    width: 100%;
    min-height: 56px;
    padding: 16px;
    border: 1px solid var(--md-sys-color-outline);
    border-radius: var(--md-sys-shape-xs);
    background: transparent;
    color: var(--md-sys-color-on-surface);
    font: inherit;
    transition: border-color var(--md-sys-motion-standard);
  }
  .control:hover:not(:disabled) {
    border-color: var(--md-sys-color-on-surface);
  }
  .control:focus {
    outline: none;
    border-color: var(--md-sys-color-primary);
    box-shadow: inset 0 0 0 1px var(--md-sys-color-primary);
  }
  .control:disabled {
    opacity: 0.38;
    cursor: not-allowed;
  }
  label {
    position: absolute;
    inset-inline-start: 12px;
    top: 28px;
    padding: 0 4px;
    background: var(--md-sys-color-surface);
    color: var(--md-sys-color-on-surface-variant);
    pointer-events: none;
    transform: translateY(-50%);
    transform-origin: left center;
    transition:
      transform var(--md-sys-motion-standard),
      color var(--md-sys-motion-standard);
  }
  :host-context([dir='rtl']) label {
    transform-origin: right center;
  }
  /* floated label: focused, filled (placeholder hidden) or always (select) */
  .control:focus ~ label,
  .control:not(:placeholder-shown) ~ label,
  .floated ~ label {
    top: 0;
    transform: translateY(-50%) scale(0.75);
  }
  .control:focus ~ label {
    color: var(--md-sys-color-primary);
  }
  .invalid .control,
  .invalid .control:hover:not(:disabled) {
    border-color: var(--md-sys-color-error);
  }
  .invalid .control:focus {
    box-shadow: inset 0 0 0 1px var(--md-sys-color-error);
  }
  .invalid label,
  .invalid .control:focus ~ label {
    color: var(--md-sys-color-error);
  }
  .support {
    min-height: 1.2em;
    margin: 4px 16px 0;
    font-size: 0.75rem;
    color: var(--md-sys-color-on-surface-variant);
  }
  .support.error {
    color: var(--md-sys-color-error);
    font-weight: 600;
  }
`;
