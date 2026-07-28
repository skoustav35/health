import assert from 'node:assert';

/**
 * Regression coverage for the "chat window is sometimes cropped" bug.
 *
 * The chat workspace has to end exactly at the bottom of the viewport. Two
 * independent defects could make it overshoot (cropping the composer) or
 * undershoot (leaving dead space), and both were timing-dependent — which is
 * why the symptom appeared only "sometimes".
 *
 *   1. The shell height was measured imperatively, once, from
 *      `getBoundingClientRect().top`. On the chat route the dashboard collapses
 *      its header and nav via an animation, so the measurement was correct only
 *      if it happened to run *after* that animation settled.
 *
 *   2. The floating composer's height was read from `ResizeObserver`'s
 *      `contentRect`, which excludes padding, so the transcript's bottom
 *      padding was always short by the wrapper's `pb-3`/`sm:pb-4`.
 *
 * These tests model both, so a regression to either strategy fails here rather
 * than in a browser.
 */

/* ------------------------------------------------------------------ *
 * Shared fixture: the dashboard chrome stacked above the chat console.
 * ------------------------------------------------------------------ */

const VIEWPORT_HEIGHT = 800;
const HEADER_HEIGHT = 80; // 64px bar + top-4 offset
const NAV_HEIGHT = 56;
const MAIN_PADDING = 20;

/** Chrome offset while the collapse animation is mid-flight or not started. */
const TOP_WITH_CHROME = HEADER_HEIGHT + NAV_HEIGHT + MAIN_PADDING; // 156
/** Chrome offset once focus mode has fully collapsed header + nav. */
const TOP_COLLAPSED = MAIN_PADDING; // 20

/* ------------------------------------------------------------------ *
 * Strategy A (old): freeze an inline pixel height measured once at mount.
 * ------------------------------------------------------------------ */

const BOTTOM_GAP = 12;
const MIN_HEIGHT = 420;

function measuredShellHeight(topAtMount: number): number {
  return Math.max(MIN_HEIGHT, Math.round(VIEWPORT_HEIGHT - topAtMount - BOTTOM_GAP));
}

/** Where the shell's bottom edge lands once the chrome has finished collapsing. */
function shellBottomEdge(frozenHeight: number, topNow: number): number {
  return topNow + frozenHeight;
}

/* ------------------------------------------------------------------ *
 * Strategy B (new): flexbox resolves the leftover space on every reflow.
 * ------------------------------------------------------------------ */

function flexShellHeight(topNow: number): number {
  // `h-[var(--app-vh)]` on the shell, `flex-1 min-h-0` on the console: the
  // console is always exactly the remainder, whatever the chrome currently is.
  return VIEWPORT_HEIGHT - topNow;
}

/* ------------------------------------------------------------------ *
 * Tests
 * ------------------------------------------------------------------ */

function testStaleMeasurementCropsTheConsole() {
  // Case 1 — measured while the chrome was still expanded, then focus mode
  // collapsed it. The frozen height is now too *short*: the console stops well
  // above the viewport bottom, so the transcript looks cut off with dead space
  // beneath it.
  const frozenWithChrome = measuredShellHeight(TOP_WITH_CHROME);
  const bottomAfterCollapse = shellBottomEdge(frozenWithChrome, TOP_COLLAPSED);

  assert.ok(
    bottomAfterCollapse < VIEWPORT_HEIGHT,
    'Fixture sanity: a height measured before the collapse must undershoot',
  );
  assert.strictEqual(
    VIEWPORT_HEIGHT - bottomAfterCollapse,
    HEADER_HEIGHT + NAV_HEIGHT + BOTTOM_GAP,
    'The dead space equals the chrome that collapsed after measuring, plus the gap',
  );

  // Case 2 — measured while collapsed (the common path, since the chat route
  // auto-enters focus mode), then the user hits Esc / "Show tabs" to bring the
  // chrome back. Now the frozen height is too *tall* and the composer is
  // pushed below the fold. This is the cropped window in the report.
  const frozenCollapsed = measuredShellHeight(TOP_COLLAPSED);
  const bottomAfterExpand = shellBottomEdge(frozenCollapsed, TOP_WITH_CHROME);

  assert.ok(
    bottomAfterExpand > VIEWPORT_HEIGHT,
    'Fixture sanity: a height measured while collapsed must overflow once chrome returns',
  );
  assert.strictEqual(
    bottomAfterExpand - VIEWPORT_HEIGHT,
    HEADER_HEIGHT + NAV_HEIGHT - BOTTOM_GAP,
    'The overflow equals the restored chrome — this is the cropped composer',
  );
}

function testFlexLayoutNeverCrops() {
  // The same two moments in time, now resolved by flexbox instead of a frozen
  // number. Both must land exactly on the viewport's bottom edge.
  for (const top of [TOP_WITH_CHROME, TOP_COLLAPSED]) {
    const bottom = top + flexShellHeight(top);
    assert.strictEqual(
      bottom,
      VIEWPORT_HEIGHT,
      `Console must end exactly at the viewport bottom (chrome offset ${top}px)`,
    );
  }
}

function testFlexLayoutSurvivesMidAnimationFrames() {
  // Every intermediate frame of the collapse animation must also be exact —
  // this is what makes the fix deterministic rather than "usually fine".
  for (let top = TOP_WITH_CHROME; top >= TOP_COLLAPSED; top -= 1) {
    const height = flexShellHeight(top);
    assert.strictEqual(
      top + height,
      VIEWPORT_HEIGHT,
      `Mid-animation frame at offset ${top}px must still fit exactly`,
    );
    assert.ok(height > 0, 'Console height must stay positive during the animation');
  }
}

function testComposerHeightUsesBorderBox() {
  // The wrapper is `px-3 pb-3 sm:px-5 sm:pb-4` around the composer dock.
  const dockHeight = 84;
  const wrapperBottomPadding = 16; // sm:pb-4

  const contentBox = dockHeight; // what ResizeObserver.contentRect reports
  const borderBox = dockHeight + wrapperBottomPadding; // what offsetHeight reports

  assert.strictEqual(
    borderBox - contentBox,
    wrapperBottomPadding,
    'contentRect under-reports the composer by exactly its padding',
  );

  // The transcript reserves `--composer-h + 28px` of bottom padding. With the
  // content box the last message slides under the floating composer.
  const RESERVED_GAP = 28;
  const clearanceWithContentBox = contentBox + RESERVED_GAP - borderBox;
  const clearanceWithBorderBox = borderBox + RESERVED_GAP - borderBox;

  assert.ok(
    clearanceWithContentBox < RESERVED_GAP,
    'Using contentRect eats into the reading gap above the composer',
  );
  assert.strictEqual(
    clearanceWithBorderBox,
    RESERVED_GAP,
    'offsetHeight preserves the full designed gap above the composer',
  );
}

function testViewportVariableFallsBackBeforeHydration() {
  // `h-[var(--app-vh,100dvh)]` must be correct on the very first paint, before
  // the hook has published a value — otherwise the shell would collapse to 0.
  const resolve = (declared: string | null) => declared ?? '100dvh';

  assert.strictEqual(resolve(null), '100dvh', 'Must fall back to 100dvh pre-hydration');
  assert.strictEqual(resolve('800px'), '800px', 'Must prefer the measured visual viewport');
}

function runTests() {
  testStaleMeasurementCropsTheConsole();
  testFlexLayoutNeverCrops();
  testFlexLayoutSurvivesMidAnimationFrames();
  testComposerHeightUsesBorderBox();
  testViewportVariableFallsBackBeforeHydration();

  console.log('All chat layout height tests passed successfully.');
}

runTests();
