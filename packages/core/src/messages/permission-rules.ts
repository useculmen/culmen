import type { MessageGroup } from "../translate.ts";

export const permissionRulesMessages = {
  "permissionRules.label": "What the agent may do",
  "permissionRules.empty": "No rules yet. The agent asks first.",
  "permissionRules.allow": "Allow",
  "permissionRules.ask": "Ask first",
  "permissionRules.deny": "Never",
  "permissionRules.setBy": "Set by {name}",
  "permissionRules.remove": "Remove the rule: {title}",
} as const satisfies MessageGroup;
