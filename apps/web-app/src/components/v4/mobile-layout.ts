import { css } from 'lit';

// A landscape phone can be wider than the desktop breakpoint. Limit the
// exception to short, touch-first screens so a narrow desktop stays docked.
export const mobileLayout = css`(max-width: 768px),
  (pointer: coarse) and (max-width: 1024px) and (max-height: 500px)`;

export const paletteSheet = css`(max-width: 480px) and (orientation: portrait)`;

/** One finger on the title drags the panel towards its edge. Keep every
 * control and the scrollable body entirely outside the gesture surface. */
export function drawerSwipe(side: 'options' | 'palette', close: () => void) {
  let start: Touch | undefined;
  let preview = false;
  const sign = side === 'options' ? -1 : 1;

  return (event: TouchEvent): void => {
    const header = event.currentTarget as HTMLElement;
    const panel = header.parentElement!;
    if (event.type === 'touchstart') {
      start = undefined;
      if (
        event.touches.length === 1 &&
        !(event.target as Element).closest('button') &&
        matchMedia(mobileLayout.cssText).matches
      ) {
        start = event.touches[0];
        preview = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      }
    }
    if (!start || event.type === 'touchcancel' || event.touches.length > 1) {
      start = undefined;
      panel.style.translate = '';
      return;
    }
    const touch = event.changedTouches[0];
    const down = side === 'palette' && matchMedia(paletteSheet.cssText).matches;
    const dx = touch.clientX - start.clientX;
    const dy = touch.clientY - start.clientY;
    const distance = down ? dy : sign * dx;
    const aligned = distance > 1.5 * Math.abs(down ? dx : dy);
    if (event.type === 'touchend') {
      start = undefined;
      panel.style.translate = '';
      if (aligned && distance >= 64 && matchMedia(mobileLayout.cssText).matches) close();
    } else if (preview) {
      panel.style.translate = aligned ? `${down ? 0 : dx}px ${down ? dy : 0}px` : '';
    }
  };
}
