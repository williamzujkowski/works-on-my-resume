/**
 * MobileMenuHint — one-time, mobile-only first-run coachmark (#256).
 *
 * On mobile every primary action (export, themes, settings) lives behind the
 * hamburger; the theme picker is the only inline control. A bare hamburger
 * doesn't signal that the high-value verb of a resume builder — export/PDF —
 * is inside it. This coachmark closes that gap with VISIBLE text the first
 * time a resume is loaded on a phone, then never shows again.
 *
 * Why a scripted coachmark and NOT a `:hover` tooltip: touch devices have no
 * hover, so a CSS tooltip would never appear. This is an always-rendered (when
 * eligible) overlay with real text and an explicit dismiss control.
 *
 * Positioning (NO layout reflow):
 *  - The element is `position: absolute` and is rendered INSIDE the mobile
 *    top bar (a positioned ancestor), anchored to the bottom-right under the
 *    hamburger. Being absolutely positioned it is out of flow: it adds nothing
 *    to the toolbar's height and pushes no sibling, so the iPhone-13
 *    toolbar-height invariant (< 100px, mobile-toolbar.spec.ts) is unaffected.
 *  - It sits on the RIGHT, under the hamburger; the inline ThemePicker is on
 *    the LEFT, so the two never overlap.
 *
 * Accessibility:
 *  - `role="status"` + `aria-live="polite"` so AT announces it once.
 *  - It does NOT trap focus — it's a non-modal hint, not a dialog.
 *  - The dismiss button is a real <button> with a clear accessible name.
 *
 * Motion:
 *  - The entrance/pulse animation is gated entirely behind
 *    `@media (prefers-reduced-motion: no-preference)` in global.css, so users
 *    who opt out of motion get a static hint.
 *
 * Lifecycle is owned by the parent (ResumeStudio): the parent decides when the
 * hint is eligible (mobile + resume loaded + not yet seen, all SSR-safe) and
 * persists the seen-flag both on first hamburger open and on explicit dismiss.
 * This component is a pure presentational overlay.
 */
import Icon from './Icon';

interface MobileMenuHintProps {
  /** Called when the user taps the explicit dismiss ("Got it") control. */
  onDismiss: () => void;
}

export default function MobileMenuHint({ onDismiss }: MobileMenuHintProps) {
  return (
    <div className="menu-hint" role="status" aria-live="polite" data-print-hide>
      <span className="menu-hint__arrow" aria-hidden="true" />
      <span className="menu-hint__text">Tap for export, themes &amp; settings</span>
      <button
        type="button"
        className="menu-hint__dismiss"
        aria-label="Dismiss menu hint"
        onClick={onDismiss}
      >
        <Icon name="close" size={14} />
      </button>
    </div>
  );
}
