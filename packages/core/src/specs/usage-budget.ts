import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "UsageBudget",
  category: "agents",
  status: "beta",
  since: "0.4",
  summary:
    "Shows how much of a budget agents have used, and says in words how much is left or how far over it they are.",
  behavior: [
    "The tone turns to warning when the used amount reaches `warnAt`, and to danger when it reaches the limit. A limit of 0 is reached from the start.",
    "Amounts follow the current locale. `format` takes Intl.NumberFormat options, such as a currency or a unit.",
    "An amount that is not known yet, given as NaN, reads as unknown. The bar is then empty, and nothing is said about what is left.",
    "Over the limit the bar stays full, and the text says how far over it is.",
  ],
  parts: {
    root: { element: "div" },
    rest: { element: "span" },
  },
  props: {},
  data: {
    label: { type: "string", required: true, holds: "What the budget is for" },
    used: { type: "number", required: true, holds: "The amount used so far" },
    limit: { type: "number", required: true, holds: "The amount that may be used" },
    warnAt: {
      type: "number",
      holds:
        "The share of the limit from which the tone is warning, from 0 to 1. 0.8 when left out",
    },
  },
  other: {
    format: "How the used, limit and remaining amounts are written, as Intl.NumberFormat options",
  },
  markup: {
    html: '<div class="culmen-meter culmen-usage-budget" role="meter" aria-valuemin="0" aria-valuemax="50" aria-valuenow="42" aria-valuetext="42 of 50, 8 left" aria-labelledby="label" data-tone="warning" data-shape="bar" style="--meter-value: 84%"><span class="culmen-meter__label" id="label">Tool calls</span><span class="culmen-meter__value" aria-hidden="true">42 of 50</span><div class="culmen-meter__track"><div class="culmen-meter__indicator" style="inline-size: 84%"></div></div><span class="culmen-usage-budget__rest" aria-hidden="true">8 left</span></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-tone"],
  cssVars: ["--culmen-meter-height", "--culmen-meter-track", "--culmen-meter-indicator"],
  keyboard: {},
  a11y: { role: "meter", wcag: ["1.3.1", "1.4.1", "1.4.3", "1.4.11", "4.1.2"] },
  searchWords: ["quota", "token usage", "spend limit", "cost", "spending"],
  useWhen: [
    "Agents spend money, tokens or calls against a limit that a person set",
    "A person decides whether to raise a limit or stop a run",
  ],
  doNotUseWhen: [
    "A reading with no limit to stay under, such as storage by type: use Meter or SegmentedBar",
    "A task that moves toward completion: use Progress",
    "One figure with its trend: use Stat",
  ],
});
