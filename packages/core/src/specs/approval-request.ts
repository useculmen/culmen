import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "ApprovalRequest",
  category: "agents",
  status: "beta",
  summary:
    "Asks the person to allow or deny an action before the agent takes it, showing what will run, with which arguments, what it affects and whether it can be undone.",
  behavior: [
    "The person can also send the agent back to change its approach.",
    "Scripted bindings ask for a second press before they allow a high-risk action, and set data-confirming while they wait for it. The wait ends when focus leaves the button or the request changes.",
    "The icon part shows only on a high-risk request, so its color is never the only sign.",
    "The reserve part holds room for the longer confirm label, so the button stays in place between the two presses.",
  ],
  parts: {
    root: { element: "section" },
    icon: { element: "svg" },
    title: { element: "p" },
    details: { element: "div" },
    undo: { element: "p" },
    actions: { element: "div" },
    prompt: { element: "span" },
    approve: { element: "button" },
    reserve: { element: "span" },
    deny: { element: "button" },
    revise: { element: "button" },
    always: { element: "button" },
  },
  props: {
    risk: { type: ["low", "high"], default: "low" },
    undo: { type: ["unknown", "possible", "impossible"], default: "unknown" },
  },
  spoken: {
    "The request appears or its title changes": {
      says: { holds: "The title" },
      priority: "now",
      level: "quiet",
    },
    "A high-risk action needs its second press": {
      says: "approvalRequest.confirmPrompt",
      priority: "now",
      level: "quiet",
    },
  },
  markup: {
    html: '<section class="culmen-approval-request" aria-labelledby="approval-title"><svg class="culmen-icon culmen-approval-request__icon" data-size="md" aria-hidden="true"><use href="#warning"></use></svg><p class="culmen-approval-request__title" id="approval-title" role="status"></p><div class="culmen-approval-request__details"></div><p class="culmen-approval-request__undo"></p><div class="culmen-approval-request__actions"><button class="culmen-approval-request__approve" type="button"></button><button class="culmen-approval-request__deny" type="button"></button><button class="culmen-approval-request__revise" type="button"></button><button class="culmen-approval-request__always" type="button"></button></div></section>',
    slots: {
      title: ".culmen-approval-request__title",
      children: ".culmen-approval-request__details",
      undoLabel: ".culmen-approval-request__undo",
      approveLabel: ".culmen-approval-request__approve",
      denyLabel: ".culmen-approval-request__deny",
      reviseLabel: ".culmen-approval-request__revise",
      alwaysAllowLabel: ".culmen-approval-request__always",
    },
    attributes: { risk: "data-risk", undo: "data-undo" },
  },
  dataAttributes: ["data-risk", "data-undo", "data-confirming"],
  cssVars: [
    "--culmen-approval-request-bg",
    "--culmen-approval-request-border",
    "--culmen-approval-request-icon",
    "--culmen-approval-request-approve-bg",
    "--culmen-approval-request-approve-fg",
  ],
  keyboard: {
    Tab: "reach the buttons",
    Enter: "activate the focused button; a high-risk action needs a second press to allow it",
  },
  a11y: { role: "region", wcag: ["1.3.1", "1.4.1", "2.1.1", "2.4.3", "2.5.8", "3.3.4", "4.1.3"] },
  useWhen: [
    "The agent needs the person's consent before it runs a tool or takes an action, especially one that writes, spends or cannot be undone",
  ],
  doNotUseWhen: [
    "The action only reads, or is easy to undo: let it run and record it in ActivityLog, because people stop reading requests that come too often",
    "Offering always allow because the person allowed the same action before: repeated approval is not a lasting preference, so offer it only for an action that is safe every time",
    "Confirming a destructive action the person started themselves: use AlertDialog",
    "Asking the person an open question: use Question",
  ],
});
