import type { MessageGroup } from "../translate.ts";

export const queryBuilderMessages = {
  "queryBuilder.addGroup": "Add group",
  "queryBuilder.addRule": "Add condition",
  "queryBuilder.all": "all conditions",
  "queryBuilder.any": "any condition",
  "queryBuilder.anyOf": "is any of",
  "queryBuilder.choose": "Choose",
  "queryBuilder.empty": "No conditions, so everything matches.",
  "queryBuilder.field": "Field",
  "queryBuilder.group": "Group {number}",
  "queryBuilder.label": "Conditions",
  "queryBuilder.match": "Match",
  "queryBuilder.noneOf": "is none of",
  "queryBuilder.operator": "Comparison",
  "queryBuilder.removeGroup": "Remove group {number}",
  "queryBuilder.removeRule": "Remove condition {number}",
  "queryBuilder.rule": "Condition {number}",
  "queryBuilder.said.addedGroup": "Group {number} added",
  "queryBuilder.said.addedRule": "Condition {number} added",
  "queryBuilder.said.removedGroup": "Group {number} removed",
  "queryBuilder.said.removedRule": "Condition {number} removed",
} as const satisfies MessageGroup;
