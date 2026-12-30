import { alertIcons } from "../alert.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "LoadState",
  category: "feedback",
  status: "beta",
  since: "0.7",
  summary:
    "A named region that shows the right thing for data that loads: a placeholder, a failure with Try again, nothing yet, no matches, or the content, kept in place while it updates or is out of date.",
  behavior: [
    "status and empty decide what shows. While running with nothing yet, the placeholder shows and the region is busy. It is a Spinner unless placeholder gives another, and both wait 300 ms before they show.",
    "Content stays in place while it updates, with a line that says Updating after 300 ms, and after a failed update, with a warning that it may be out of date. loadedAt adds when it was last loaded.",
    "Failed with nothing to show says that it did not load. Done with nothing shows emptyState, or with filtered says that nothing matches. onRetry adds Try again, and onClear adds Clear.",
    "Try again and Clear move focus to the region, because the button leaves. A failure is announced at once, and out of date and nothing matches when there is time.",
  ],
  parts: {
    root: { element: "div" },
    stale: { element: "div" },
    placeholder: { element: "span" },
    failed: { element: "div" },
    noMatch: { element: "div" },
    content: { element: "div" },
    updating: { element: "p" },
  },
  props: {},
  other: {
    status: "Where the load stands: running, failed or done",
    empty:
      "Whether there is nothing to show yet; content already there stays during a reload or after a failure",
    filtered:
      'Whether a search or filter is on, so an empty result says "Nothing matches" instead of showing emptyState',
    label: "The name of what loads, used in messages such as what did not load",
    emptyState: "Shown when the load is done with nothing and filtered is not set",
    placeholder: "Shown during a load while there is nothing yet; default a spinner",
    onRetry: "Runs when Try again is pressed; adds that button after a failure",
    onClear: "Runs when Clear is pressed; adds that button when filtered results are empty",
    loadedAt: "When the content was last loaded, shown when a failed reload leaves it out of date",
    headingLevel: "The heading level of the failed and no match messages; default 3",
  },
  spoken: {
    "The load fails with nothing to show": {
      says: "loadState.failed",
      priority: "now",
      level: "brief",
    },
    "An update fails and the content stays": {
      says: "loadState.stale",
      priority: "whenever",
      level: "brief",
    },
    "Nothing matches the filters": {
      says: "loadState.noMatch",
      priority: "whenever",
      level: "brief",
    },
  },
  markup: {
    html: `<div class="culmen-load-state" role="region" tabindex="-1" data-view="content"><div class="culmen-alert culmen-load-state__stale" data-variant="warning"><svg class="culmen-icon culmen-alert__icon" data-size="md" aria-hidden="true"><use href="#${alertIcons.warning.name}"></use></svg><div class="culmen-alert__title"></div><div class="culmen-alert__description"></div><div class="culmen-alert__actions"><button class="culmen-button" type="button" data-variant="outline" data-size="sm"><span class="culmen-button__label">Try again</span></button></div></div><span class="culmen-spinner culmen-load-state__placeholder" role="status" data-size="md"><span class="culmen-spinner__label"></span></span><div class="culmen-empty culmen-load-state__failed"><h3 class="culmen-empty__title"></h3><div class="culmen-empty__actions"><button class="culmen-button" type="button" data-variant="solid" data-size="md"><span class="culmen-button__label">Try again</span></button></div></div><div class="culmen-empty culmen-load-state__no-match"><h3 class="culmen-empty__title">Nothing matches</h3><div class="culmen-empty__actions"><button class="culmen-button" type="button" data-variant="outline" data-size="md"><span class="culmen-button__label">Clear</span></button></div></div><div class="culmen-load-state__content"></div><p class="culmen-load-state__updating">Updating</p></div>`,
    slots: { children: ".culmen-load-state__content" },
    attributes: {},
  },
  dataAttributes: ["data-view"],
  cssVars: ["--culmen-load-state-gap"],
  keyboard: { Tab: "reach Try again or Clear, then what is in the content" },
  a11y: { role: "region", wcag: ["1.3.1", "2.4.3", "2.4.6", "4.1.2", "4.1.3"] },
  searchWords: ["error page", "error state", "failed to load"],
  useWhen: [
    "A list, table, board or panel filled by a request, where loading, failure and nothing to show each need their own view",
  ],
  doNotUseWhen: [
    "The component already shows these states itself, such as DataTable or MessageFeed",
    "A button that waits for its own action: use Button with loading",
    "A whole page that did not load: use Empty with a heading of level 1",
  ],
});
