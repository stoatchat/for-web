/*
 * Tells when custom CSS has broken the app.
 *
 * Valid CSS can still hide everything, so this can't be read from the source.
 * Both checks look at the outcome instead, and only use what browsers, PWAs and
 * the desktop app have in common.
 */

/**
 * Panes that make up each full-screen view, these normally fill the window
 */
const VIEWS = [".main_bar, .app_body", ".settings_overlay"];

/**
 * Points to sample along each side of the window
 */
const GRID = 5;

/**
 * Share of the sampled points that has to show the app. Kept low as themes are
 * free to leave parts of the window empty.
 */
const MIN_COVERAGE = 0.2;

/**
 * Whether the open views can be seen and clicked
 */
export function isAppUsable() {
  return VIEWS.every((panes) => {
    const view = document.querySelector(panes)?.parentElement;
    if (!view) return true; // not open

    let covered = 0;
    for (let x = 1; x <= GRID; x++) {
      for (let y = 1; y <= GRID; y++) {
        const element = document
          .elementsFromPoint(
            (window.innerWidth * x) / (GRID + 1),
            (window.innerHeight * y) / (GRID + 1),
          )
          // look past other layers such as dialogs, but not past an overlay
          // that was added to the view or anything around it
          .find((el) => view.contains(el) || el.contains(view));

        if (element?.parentElement?.closest(panes) && isOpaque(element))
          covered++;
      }
    }

    return covered >= GRID * GRID * MIN_COVERAGE;
  });
}

/**
 * Whether an element isn't faded out, by itself or by anything around it
 */
function isOpaque(element: Element) {
  let opacity = 1;
  for (let el: Element | null = element; el; el = el.parentElement)
    opacity *= Number(getComputedStyle(el).opacity);
  return opacity > 0.1;
}

/**
 * localStorage key for when custom CSS was recently applied on startup
 */
const STARTS_KEY = "custom-css-starts";

/**
 * Starting this often within the window means the app is broken in a way that
 * {@link isAppUsable} can't see, such as black text on black
 */
const MAX_STARTS = 3;
const START_WINDOW_MS = 60_000;

/**
 * Starts shorter than this are ignored as nobody got to see them, the desktop
 * app always reloads itself right after it first loads
 */
const MIN_START_MS = 1000;

const [navigation] = performance.getEntriesByType(
  "navigation",
) as PerformanceNavigationTiming[];

/**
 * Whether the app was launched or reloaded. Opening a channel, an invite or a
 * notification loads the page too, but doesn't mean that anything is wrong.
 * Read once at startup since navigation changes the path.
 */
const isRestart =
  navigation?.type === "reload" ||
  !/\/(server|channel|invite|bot)\//.test(window.location.pathname);

/**
 * Shared lock that every open window of the app holds until it closes
 */
const OPEN_LOCK = "stoat-open";

/**
 * Whether another window of the app was already open when this one loaded.
 * Locks are let go even if a window crashes or is killed.
 */
const isOtherWindowOpen = (async () => {
  if (!("locks" in navigator)) return false;

  const { held = [] } = await navigator.locks.query();
  void navigator.locks.request(
    OPEN_LOCK,
    { mode: "shared" },
    () => new Promise(() => {}),
  );

  return held.some((lock) => lock.name === OPEN_LOCK);
})().catch(() => false);

let started = false;

/**
 * Record that custom CSS is about to be applied. Only the first call after the
 * page loads counts.
 *
 * Wait for this before applying the CSS, so that a start still counts if the
 * CSS freezes the page.
 * @returns Whether the app is being restarted over and over
 */
export async function recordStart() {
  if (started || !isRestart) return false;
  started = true;

  // opening more tabs or windows isn't a restart, but a reload always is, and
  // the page it replaces may not have let go of its lock yet
  if (navigation?.type !== "reload" && (await isOtherWindowOpen)) return false;

  const now = Date.now();
  let earlier: string[];
  try {
    earlier = (localStorage.getItem(STARTS_KEY) ?? "")
      .split(",")
      .filter((start) => now - Number(start) < START_WINDOW_MS);

    localStorage.setItem(STARTS_KEY, [...earlier, now].join());
  } catch {
    // storage is full or blocked, so restarts can't be counted
    return false;
  }

  if (earlier.length + 1 >= MAX_STARTS) return true;

  window.addEventListener(
    "pagehide",
    () => {
      if (Date.now() - now < MIN_START_MS)
        try {
          localStorage.setItem(STARTS_KEY, earlier.join());
        } catch {
          // the start stays counted
        }
    },
    { once: true },
  );
  return false;
}

/**
 * Forget about earlier starts
 */
export function clearStarts() {
  try {
    localStorage.removeItem(STARTS_KEY);
  } catch {
    // nothing could have been counted
  }
}
