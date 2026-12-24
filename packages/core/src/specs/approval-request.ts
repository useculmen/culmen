import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "ApprovalRequest",
  category: "agents",
  status: "beta",
  summary:
    "Asks the person to allow or deny an action before the agent takes it, showing what will run, with which arguments, what it affects and whether it can be undone.",
  behavior: [
    "Pass what will run as action: the command, the arguments or the text, exactly. It shows as a CodeBlock, and actionLanguage picks its colors. The details explain it in words.",
    "Invisible characters, characters that change the direction of text and unusual spaces in the title or the action show as codes, such as U+202E. A line under the action says so, and the request cannot be allowed always.",
    "The person can also send the agent back to change its approach.",
    "Scripted bindings ask for a second press before they allow a high-risk action or one whose target they cannot check, and set data-confirming while they wait for it. The wait ends when focus leaves the button or the request changes.",
    "A high-risk request lists what the agent read from outside the app since the person's last prompt. The list says where the content came from and not whether the request is safe, because an agent reads something from outside before most of its requests.",
    "A request whose target changed or is gone cannot be allowed, once or always, and says why. The allow button stays in place and can still take focus. A target that cannot be checked here can be allowed, but not always.",
    "The icon part shows only on a high-risk request, so its color is never the only sign.",
    "The reserve part holds room for the longer confirm label, so the button stays in place between the two presses.",
  ],
  parts: {
    root: { element: "section" },
    icon: { element: "svg" },
    title: { element: "p" },
    details: { element: "div" },
    action: { element: "figure" },
    hidden: { element: "p" },
    outside: { element: "p" },
    target: { element: "p" },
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
    targetStatus: {
      type: ["current", "outdated", "missing", "unknown"],
      default: "current",
    },
  },
  spoken: {
    "The request appears or its title changes": {
      says: { holds: "The title" },
      priority: "now",
      level: "quiet",
    },
    "What the request is about changes, goes or cannot be checked": {
      says: { holds: "The target label" },
      priority: "next",
      level: "quiet",
    },
    "The action needs its second press": {
      says: "approvalRequest.confirmPrompt",
      priority: "now",
      level: "quiet",
    },
  },
  markup: {
    html: '<section class="culmen-approval-request" aria-labelledby="approval-title"><svg class="culmen-icon culmen-approval-request__icon" data-size="md" aria-hidden="true"><use href="#warning"></use></svg><p class="culmen-approval-request__title" id="approval-title" role="status"></p><div class="culmen-approval-request__details"></div><p class="culmen-approval-request__outside"></p><p class="culmen-approval-request__target" id="approval-target" role="status"></p><p class="culmen-approval-request__undo"></p><div class="culmen-approval-request__actions"><button class="culmen-approval-request__approve" type="button" aria-describedby="approval-target"></button><button class="culmen-approval-request__deny" type="button"></button><button class="culmen-approval-request__revise" type="button"></button><button class="culmen-approval-request__always" type="button"></button></div></section>',
    slots: {
      title: ".culmen-approval-request__title",
      children: ".culmen-approval-request__details",
      outsideContent: ".culmen-approval-request__outside",
      targetLabel: ".culmen-approval-request__target",
      undoLabel: ".culmen-approval-request__undo",
      approveLabel: ".culmen-approval-request__approve",
      denyLabel: ".culmen-approval-request__deny",
      reviseLabel: ".culmen-approval-request__revise",
      alwaysAllowLabel: ".culmen-approval-request__always",
    },
    attributes: { risk: "data-risk", undo: "data-undo", targetStatus: "data-target-status" },
  },
  dataAttributes: ["data-risk", "data-undo", "data-target-status", "data-confirming"],
  cssVars: [
    "--culmen-approval-request-bg",
    "--culmen-approval-request-border",
    "--culmen-approval-request-icon",
    "--culmen-approval-request-approve-bg",
    "--culmen-approval-request-approve-fg",
  ],
  keyboard: {
    Tab: "reach the buttons",
    Enter:
      "activate the focused button; an action with a high risk or an unchecked target needs a second press to allow it",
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
