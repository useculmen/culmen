import type { MessageGroup } from "../translate.ts";

export const fileUploadMessages = {
  "fileUpload.prompt": "Drag and drop files here",
  "fileUpload.browse": "Browse files",
  "fileUpload.files": "Files",
  "fileUpload.remove": "Remove {name}",
} as const satisfies MessageGroup;
