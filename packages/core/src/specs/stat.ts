import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Stat",
  category: "data-display",
  status: "beta",
  since: "0.3",
  summary:
    "One key figure with its label and how it changed, such as revenue for the month and the change since the month before.",
  behavior: [
    "Stat draws the whole figure from props. Its parts take other content, such as a Sparkline beside the value.",
    "The change can lead with a decorative trending-up or trending-down icon that shows its direction, apart from the tone that says whether it is good.",
    "With href, the label is a link that stretches over the whole stat. Its name is the label alone.",
  ],
  parts: {
    root: { element: "div" },
    label: { element: "div" },
    value: { element: "div" },
    change: { element: "div" },
    link: { element: "a" },
    icon: { element: "svg" },
  },
  props: {
    tone: { type: ["neutral", "positive", "negative"], default: "neutral" },
  },
  data: {
    label: { type: "content", required: true, holds: "What the figure is" },
    value: { type: "content", required: true, holds: "The figure, as the person should read it" },
    change: { type: "content", holds: "How it changed, with the direction in words" },
    trend: {
      type: "option",
      options: ["up", "down"],
      holds: "The direction of the change, shown as an icon",
    },
    href: { type: "url", holds: "The report behind the figure" },
  },
  markup: {
    html: '<div class="culmen-stat"><div class="culmen-stat__label">Revenue</div><div class="culmen-stat__value">$48,250</div><div class="culmen-stat__change">Up 12.4% from last month</div></div>',
    slots: {},
    attributes: { tone: "data-tone" },
  },
  dataAttributes: ["data-tone"],
  cssVars: ["--culmen-stat-gap", "--culmen-stat-value-size", "--culmen-stat-change-fg"],
  keyboard: {
    Tab: "focus the label of a stat that has href",
    Enter: "follow the focused label",
  },
  a11y: { role: "none", wcag: ["1.3.1", "1.4.1", "1.4.3"] },
  searchWords: ["kpi", "kpi card", "metric", "big number"],
  useWhen: [
    "The key figures at the top of a dashboard or a report, each inside a Card or a Grid cell",
    "A figure whose change matters: set tone to say whether the change is good or bad, and say the direction in the text",
    "A figure that opens the report behind it: pass href, and put no other link or button in that stat",
    "A figure that went up or down: pass trend, which is the direction and not the tone, so a rise in refunds is trend up with tone negative",
  ],
  doNotUseWhen: [
    "A value against a known range: use Meter",
    "Progress of a task: use Progress",
    "Many figures the person compares: use Table",
    "Showing the direction of a change by color alone",
  ],
});
