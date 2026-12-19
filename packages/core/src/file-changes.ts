export const fileChangeStatuses = ["added", "modified", "deleted", "renamed"] as const;

export type FileChangeStatus = (typeof fileChangeStatuses)[number];

export interface FileChange {
  path: string;
  status: FileChangeStatus;
  additions?: number;
  deletions?: number;
}
