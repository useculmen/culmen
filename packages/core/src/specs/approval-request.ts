import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "ApprovalRequest",
  category: "agentic",
  status: "beta",
  summary:
    "Asks the person to allow or deny an action before the agent takes it, showing what will run, with which arguments and what it affects.",
  parts: {
    root: { element: "section" },
    title: { element: "p" },
    details: { element: "div" },
    actions: { element: "div" },
    approve: { element: "button" },
    deny: { element: "button" },
    always: { element: "button" },
  },
  props: {
    risk: { type: ["low", "high"], default: "low" },
  },
  markup: {
    html: '<section class="culmen-approval-request" aria-labelledby="approval-title"><p class="culmen-approval-request__title" id="approval-title" role="status"></p><div class="culmen-approval-request__details"></div><div class="culmen-approval-request__actions"><button class="culmen-approval-request__approve" type="button"></button><button class="culmen-approval-request__deny" type="button"></button><button class="culmen-approval-request__always" type="button"></button></div></section>',
    slots: {
      title: ".culmen-approval-request__title",
      children: ".culmen-approval-request__details",
      approveLabel: ".culmen-approval-request__approve",
      denyLabel: ".culmen-approval-request__deny",
      alwaysAllowLabel: ".culmen-approval-request__always",
    },
    attributes: { risk: "data-risk" },
  },
  dataAttributes: ["data-risk"],
  cssVars: [
    "--culmen-approval-request-bg",
    "--culmen-approval-request-border",
    "--culmen-approval-request-approve-bg",
    "--culmen-approval-request-approve-fg",
  ],
  keyboard: { Tab: "reach the approve and deny buttons", Enter: "activate the focused button" },
  a11y: { role: "region", wcag: ["1.3.1", "1.4.1", "2.1.1", "2.4.3", "2.5.8", "3.3.4", "4.1.3"] },
  useWhen: [
    "The agent needs the person's consent before it runs a tool or takes an action, especially one that writes, spends or cannot be undone",
  ],
  doNotUseWhen: [
    "Confirming a destructive action the person started themselves: use AlertDialog",
    "Asking the person an open question: use Question",
  ],
});
