import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "ApprovalRequest",
  category: "agents",
  status: "beta",
  since: "0.1",
  summary:
    "Asks the person to allow or deny an action before the agent takes it, showing what will run, with which arguments, what it affects and whether it can be undone.",
  behavior: [
    "With editable, the person can change the action before allowing it. onApprove gets the action as it stands, so run that and not the one the agent sent, and check it as you checked the first. While the field is open the request cannot be allowed, so the person always sees the exact text first. A changed action cannot be allowed always.",
    "onAlwaysAllow and onNeverAllow offer a lasting choice. Pass rule with them, in words, such as “git push to any branch”, so the person knows what the choice covers. Allowing always is offered only at low risk, and never allowing at any risk. Show the saved choices in PermissionRules, where a person can change them.",
    "Pass the agent's own answers as options, and every button comes from them. onApprove, onDeny and onRevise get the id of the option that was pressed. Lasting answers come last, and one that allows is offered only where Always allow is. When no option denies once, Deny is added without an id, so a person can always refuse.",
    "Set status to sending while an answer is on its way. The buttons then ignore a press and keep focus. Set it to failed when the answer did not arrive, with decision, so the person reads what they answered. With onRetry they can send the same answer again, and the action cannot be edited then. Without it, or when the title or the action changes, they answer again.",
    "Pass what will run as action: the command, the arguments or the text, exactly. It shows as a CodeBlock, and actionLanguage picks its colors. The details explain it in words.",
    "Invisible characters and characters that change the direction of text show as codes, such as U+202E, in the title, the rule and the action. In the action, unusual spaces do too, because it runs exactly as it stands. A line under the action says so, and the request cannot be allowed always.",
    "The person can also send the agent back to change its approach with onRevise. To let them say why, show a field such as PromptInput when it is called, and send what they write with the answer.",
    "When the app takes the request away after an answer, it moves the focus to what comes next, such as the prompt box, because the focus is lost with the button that had it.",
    "Scripted bindings ask for a second press before they allow a high-risk action or one whose target they cannot check, and set data-confirming while they wait for it. The wait ends when focus leaves the button or the request changes.",
    "A high-risk Allow is an outlined danger button until the first press, and filled while it asks for the second.",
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
    edit: { element: "div" },
    outside: { element: "p" },
    target: { element: "p" },
    undo: { element: "p" },
    status: { element: "p" },
    retry: { element: "button" },
    actions: { element: "div" },
    prompt: { element: "span" },
    approve: { element: "button" },
    reserve: { element: "span" },
    deny: { element: "button" },
    revise: { element: "button" },
    always: { element: "button" },
    never: { element: "button" },
    rule: { element: "p" },
  },
  props: {
    editable: { type: "boolean", default: false },
    risk: { type: ["low", "high"], default: "low" },
    undo: { type: ["unknown", "possible", "impossible"], default: "unknown" },
    targetStatus: {
      type: ["current", "outdated", "missing", "unknown"],
      default: "current",
    },
    status: { type: ["open", "sending", "failed"], default: "open" },
  },
  other: {
    title:
      "What the agent asks to do; it names the request and is announced when it appears or changes",
    action:
      "Exactly what will run, such as a command, shown as code and passed to onApprove; with no action there is nothing to edit",
    actionLanguage: "Language of the action, such as bash, which picks its syntax colors",
    approveLabel:
      "Text of the Allow button, Allow by default; not used with options, which bring their own",
    denyLabel:
      "Text of the Deny button, Deny by default; with options it is used only for the Deny added when none denies once",
    undoLabel:
      "Text of the line about undoing, in place of the one that undo gives; it also shows when undo is unknown",
    outsideContent:
      "Names of what the agent read from outside the app since the last prompt, listed only when the risk is high",
    targetLabel:
      "Text in place of the default line when targetStatus is outdated, missing or unknown",
    reviseLabel:
      "Text of the button that asks for changes, Request changes by default; not used with options",
    alwaysAllowLabel:
      "Text of the Always allow button, Always allow by default; not used with options",
    neverAllowLabel:
      "Text of the Never allow button, Never allow by default; not used with options",
    rule: "In words, what a lasting choice covers, shown only while a button for one is offered",
    options:
      "The agent's own answers, which make the buttons in place of the usual ones; one that revises shows only with onRevise",
    decision: "The answer the person gave, which words the line when status is failed",
    onApprove:
      "Runs when the person allows, with the action as it stands after any edit and the id of the option pressed; at high risk or an unknown target it takes a second press",
    onDeny:
      "Runs when the person denies, once or for good through an option, with the id of the option pressed",
    onRevise:
      "Adds the button that asks for changes and runs when it is pressed, with the id of the option",
    onAlwaysAllow:
      "Adds Always allow, offered only at low risk, and runs when it is pressed; with options, onApprove runs instead",
    onNeverAllow: "Adds Never allow and runs when it is pressed; with options, onDeny runs instead",
    onRetry:
      "Adds Send again while status is failed, and runs when it is pressed so the app sends the same answer",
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
    "The answer is on its way or did not arrive": {
      says: { holds: "The status line" },
      priority: "next",
      level: "brief",
    },
    "The action needs its second press": {
      says: "approvalRequest.confirmPrompt",
      priority: "now",
      level: "quiet",
    },
  },
  markup: {
    html: '<section class="culmen-approval-request" aria-labelledby="approval-title"><svg class="culmen-icon culmen-approval-request__icon" data-size="md" aria-hidden="true"><use href="#warning"></use></svg><p class="culmen-approval-request__title" id="approval-title" role="status"></p><div class="culmen-approval-request__details"></div><p class="culmen-approval-request__outside"></p><p class="culmen-approval-request__target" id="approval-target" role="status"></p><p class="culmen-approval-request__undo"></p><p class="culmen-approval-request__rule" id="approval-rule"></p><p class="culmen-approval-request__status" role="status" tabindex="-1"></p><div class="culmen-approval-request__actions"><button class="culmen-approval-request__approve" type="button" aria-describedby="approval-target"></button><button class="culmen-approval-request__deny" type="button"></button><button class="culmen-approval-request__revise" type="button"></button><button class="culmen-approval-request__always" type="button" aria-describedby="approval-rule"></button><button class="culmen-approval-request__never" type="button" aria-describedby="approval-rule"></button></div></section>',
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
      neverAllowLabel: ".culmen-approval-request__never",
      rule: ".culmen-approval-request__rule",
      statusLabel: ".culmen-approval-request__status",
    },
    attributes: {
      risk: "data-risk",
      undo: "data-undo",
      targetStatus: "data-target-status",
      status: "data-status",
    },
  },
  dataAttributes: [
    "data-risk",
    "data-undo",
    "data-target-status",
    "data-status",
    "data-confirming",
  ],
  cssVars: [
    "--culmen-approval-request-bg",
    "--culmen-approval-request-border",
    "--culmen-approval-request-icon",
    "--culmen-approval-request-approve-bg",
    "--culmen-approval-request-approve-border",
    "--culmen-approval-request-approve-fg",
  ],
  keyboard: {
    Tab: "reach the buttons",
    Enter:
      "activate the focused button; an action with a high risk or an unchecked target needs a second press to allow it",
  },
  a11y: { role: "region", wcag: ["1.3.1", "1.4.1", "2.1.1", "2.4.3", "2.5.8", "3.3.4", "4.1.3"] },
  searchWords: [
    "approve a command",
    "human in the loop",
    "permission prompt",
    "tool approval",
    "approve or deny",
    "permission request",
  ],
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
