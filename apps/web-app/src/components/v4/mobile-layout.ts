import { css } from 'lit';

// A landscape phone can be wider than the desktop breakpoint. Limit the
// exception to short, touch-first screens so a narrow desktop stays docked.
export const mobileLayout = css`(max-width: 768px),
  (pointer: coarse) and (max-width: 1024px) and (max-height: 500px)`;
