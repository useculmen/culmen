import type { MessageGroup } from "../translate.ts";

export const attachmentsMessages = {
  "attachments.label": "Attachments",
  "attachments.open": "Open {name}",
  "attachments.showText": "Show in the text field",
  "attachments.showTextOf": "Show {name} in the text field",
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
} as const satisfies MessageGroup;
