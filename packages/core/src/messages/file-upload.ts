import type { MessageGroup } from "../translate.ts";

export const fileUploadMessages = {
  "fileUpload.dropLabel": "Drag and drop files here",
  "fileUpload.browse": "Browse files",
  "fileUpload.files": "Files",
  "fileUpload.remove": "Remove {name}",
  "fileUpload.saved": "Saved files",
  "fileUpload.uploading": "Uploading {name}",
  "fileUpload.retry": "Retry",
  "fileUpload.retryFile": "Retry {name}",
} as const satisfies MessageGroup;
