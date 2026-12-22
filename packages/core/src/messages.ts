export type PluralMessage = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

export type Message = string | PluralMessage;

export const messages = {
  "agentStatus.idle": "Idle",
  "agentStatus.working": "Working",
  "agentStatus.waiting": "Waiting for you",
  "agentStatus.done": "Done",
  "agentStatus.error": "Stopped on an error",
  "agentStatus.paused": "Paused",
  "appShell.skip": "Skip to content",
  "approvalRequest.approve": "Allow",
  "approvalRequest.confirm": "Confirm: {action}",
  "approvalRequest.confirmPrompt": "Check the details, then confirm.",
  "approvalRequest.deny": "Deny",
  "approvalRequest.revise": "Request changes",
  "approvalRequest.undoPossible": "This can be undone.",
  "approvalRequest.undoImpossible": "This cannot be undone.",
  "approvalRequest.alwaysAllow": "Always allow",
  "attachments.label": "Attachments",
  "attachments.remove": "Remove {name}",
  "attachments.uploading": "Uploading, {percent}",
  "attachments.uploadingIndeterminate": "Uploading",
  "attachments.error": "Upload failed",
  "attachments.uploaded": "{name} uploaded",
  "attachments.failed": "{name} failed: {reason}",
  "attachments.failedWithoutReason": "{name} failed",
  "attachments.rejectedType": "{name} is not a file type that can be attached.",
  "attachments.rejectedSize": "{name} is larger than {max}.",
  "attachments.rejectedCount": {
    one: "Only {count} file can be attached.",
    other: "Only {count} files can be attached.",
  },
  "branch.label": "Versions",
  "branch.previous": "Previous version",
  "branch.next": "Next version",
  "branch.status": "Version {current} of {total}",
  "breadcrumb.label": "Breadcrumb",
  "carousel.previous": "Previous slide",
  "carousel.next": "Next slide",
  "carousel.play": "Play",
  "carousel.pause": "Pause",
  "chart.showData": "Show data",
  "checkpoint.restore": "Restore",
  "codeBlock.copy": "Copy",
  "codeBlock.copied": "Copied",
  "combobox.empty": "No matches",
  "combobox.trigger": "Show options",
  "commandPalette.label": "Command palette",
  "commandPalette.placeholder": "Search commands",
  "commandPalette.empty": "No results",
  "conversation.jump": "Jump to latest",
  "dataTable.bulk": "Selected rows",
  "dataTable.clearSelection": "Clear selection",
  "dataTable.columns": "Columns",
  "dataTable.empty": "No results.",
  "dataTable.noGroup": "None",
  "dataTable.rowsPerPage": "Rows per page",
  "dataTable.selectAll": "Select all rows on this page",
  "dataTable.selectRow": "Select {label}",
  "dataTable.selected": "{count} of {total} rows selected",
  "dataTable.selectedCount": "{count} selected",
  "dataTable.selectedHidden": "{count} selected, {hidden} hidden by filters",
  "dateRangePicker.start": "Start date",
  "dateRangePicker.end": "End date",
  "errorSummary.title": "There is a problem",
  "fileChanges.summary": { one: "{count} file changed", other: "{count} files changed" },
  "fileChanges.added": "Added",
  "fileChanges.modified": "Modified",
  "fileChanges.deleted": "Deleted",
  "fileChanges.renamed": "Renamed",
  "fileUpload.prompt": "Drag and drop files here",
  "fileUpload.browse": "Browse files",
  "fileUpload.files": "Files",
  "fileUpload.remove": "Remove {name}",
  "filter.is": "is",
  "filter.is-not": "is not",
  "filter.contains": "contains",
  "filter.not-contains": "does not contain",
  "filter.at-least": "is at least",
  "filter.at-most": "is at most",
  "filter.date-at-least": "is on or after",
  "filter.date-at-most": "is on or before",
  "filter.between": "is between",
  "filter.empty": "is empty",
  "filter.not-empty": "is not empty",
  "filter.range": "{low} and {high}",
  "filter.anyOf": "any of {count}",
  "filter.clause": "{field} {operator} {values}",
  "filterBar.label": "Filters",
  "filterBar.condition": "Condition",
  "filterBar.value": "Value",
  "filterBar.from": "From",
  "filterBar.to": "To",
  "filterBar.remove": "Remove the {field} filter",
  "filterBar.clear": "Clear filters",
  "filterBar.results": { one: "{count} result", other: "{count} results" },
  "markdown.taskDone": "Done",
  "markdown.taskNotDone": "Not done",
  "messageActions.copy": "Copy",
  "messageActions.copied": "Copied",
  "messageActions.retry": "Retry",
  "messageActions.like": "Helpful",
  "messageActions.dislike": "Not helpful",
  "numberField.decrement": "Decrease",
  "numberField.increment": "Increase",
  "pagination.label": "Pagination",
  "pagination.page": "Page {page}",
  "pagination.previous": "Previous",
  "pagination.next": "Next",
  "pagination.first": "First",
  "pagination.last": "Last",
  "passwordField.show": "Show password",
  "plan.pending": "Not started",
  "plan.active": "In progress",
  "plan.done": "Done",
  "plan.failed": "Failed",
  "plan.skipped": "Skipped",
  "promptInput.submit": "Send",
  "promptInput.stop": "Stop",
  "promptInput.attach": "Attach files",
  "promptInput.removeFile": "Remove {name}",
  "promptInput.options": "Options",
  "promptInput.model": "Model",
  "promptEditor.mentions": "Mentions",
  "promptEditor.commands": "Commands",
  "promptEditor.mention": "mention",
  "promptEditor.command": "command",
  "promptEditor.pendingToken": "{type}, loading",
  "promptEditor.unresolvedToken": "{type}, unresolved",
  "promptEditor.loading": "Loading",
  "promptEditor.options": {
    one: "{count} option. Enter to insert it.",
    other: "{count} options. Up and Down to choose, Enter to insert.",
  },
  "promptEditor.completion": "Suggestion, Tab to accept, Escape to dismiss: {text}",
  "promptEditor.completionInserted": "Inserted {text}",
  "promptEditor.suggestions": "Suggested prompts",
  "promptEditor.pastedFile": "Pasted text.txt",
  "promptEditor.pastedAsFile": "The pasted text was attached as {name}",
  "question.submit": "Submit",
  "question.skip": "Skip",
  "question.other": "Other",
  "question.otherAnswer": "Your answer",
  "question.note": "Add a note",
  "segmentedBar.unknown": "Unknown",
  "stepper.label": "Progress",
  "stepper.completed": "Completed",
  "rangeSlider.start": "Minimum",
  "rangeSlider.end": "Maximum",
  "reasoning.active": "Reasoning",
  "reasoning.underOneSecond": "Reasoned for less than a second",
  "reasoning.seconds": {
    one: "Reasoned for {count} second",
    other: "Reasoned for {count} seconds",
  },
  "dialog.close": "Close",
  "resizable.handle": "Resize",
  "sidebar.label": "Main",
  "sidebar.trigger": "Sidebar",
  "sources.summary": { one: "Used {count} source", other: "Used {count} sources" },
  "terminalOutput.running": "Running",
  "terminalOutput.succeeded": "Succeeded",
  "terminalOutput.failed": "Failed",
  "toast.close": "Dismiss",
  "toolCall.input-streaming": "Preparing",
  "toolCall.awaiting-approval": "Needs approval",
  "toolCall.running": "Running",
  "toolCall.succeeded": "Done",
  "toolCall.failed": "Failed",
  "toolCall.denied": "Denied",
} as const satisfies Record<string, Message>;

export type MessageKey = keyof typeof messages;

export type Messages = {
  [K in MessageKey]: (typeof messages)[K] extends string ? string : PluralMessage;
};

type Template<M> = M extends string ? M : M[keyof M] & string;

type Placeholders<T extends string> = T extends `${string}{${infer Name}}${infer Rest}`
  ? Name | Placeholders<Rest>
  : never;

export type MessageValues<K extends MessageKey> = Record<
  Placeholders<Template<(typeof messages)[K]>>,
  string | number
>;

export type MessageArguments<K extends MessageKey> = [
  Placeholders<Template<(typeof messages)[K]>>,
] extends [never]
  ? []
  : [values: MessageValues<K>];

export type Translate = <K extends MessageKey>(key: K, ...values: MessageArguments<K>) => string;

export const formatMessage = (
  message: Message,
  values: Record<string, string | number> = {},
  locale?: string,
): string => {
  const template =
    typeof message === "string"
      ? message
      : (message[new Intl.PluralRules(locale).select(Number(values["count"]))] ?? message.other);
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
    const value = values[name];
    if (value === undefined) return placeholder;
    return typeof value === "number" ? new Intl.NumberFormat(locale).format(value) : value;
  });
};

export const createTranslator =
  (locale?: string, overrides: Partial<Messages> = {}): Translate =>
  (key, ...values) =>
    formatMessage(overrides[key] ?? messages[key], values[0], locale);

export const translate: Translate = createTranslator();
