import { defineSpec } from "../index.ts";

const step = (status: string, label: string, state: string) =>
  `<li class="culmen-plan__step" data-status="${status}"${status === "active" ? ' aria-current="step"' : ""}><span class="culmen-plan__marker" aria-hidden="true"></span><span class="culmen-plan__label">${label}</span><span class="culmen-plan__status">${state}</span></li>`;

export default defineSpec({
  name: "Plan",
  category: "agentic",
  status: "beta",
  summary:
    "Shows the steps an agent plans to take and how far it has got, so the person can follow along and step in early.",
  parts: {
    root: { element: "section" },
    title: { element: "p" },
    steps: { element: "ol" },
    step: { element: "li" },
    marker: { element: "span" },
    label: { element: "span" },
    status: { element: "span" },
  },
  props: {
    streaming: { type: "boolean", default: false },
  },
  markup: {
    html: `<section class="culmen-plan" aria-labelledby="plan-title"><p class="culmen-plan__title" id="plan-title"></p><ol class="culmen-plan__steps">${step("done", "Read the issue", "Done")}${step("active", "Write the fix", "In progress")}${step("pending", "Run the tests", "Not started")}</ol></section>`,
    slots: { title: ".culmen-plan__title" },
    attributes: { streaming: ["data-streaming", "aria-busy"] },
  },
  dataAttributes: ["data-streaming", "data-status"],
  cssVars: ["--culmen-plan-marker-size", "--culmen-plan-active", "--culmen-plan-done"],
  keyboard: {},
  a11y: { role: "region", wcag: ["1.3.1", "1.4.1", "1.4.11", "4.1.2"] },
  useWhen: [
    "An agent works through several steps and the person benefits from seeing them ahead of time",
  ],
  doNotUseWhen: [
    "A form split into pages the person moves through: use Stepper",
    "A record of what already happened: use ActivityLog",
  ],
});
