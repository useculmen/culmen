import type { MessageGroup } from "../translate.ts";

export const paginationMessages = {
  "pagination.label": "Pagination",
  "pagination.page": "Page {page}",
  "pagination.previous": "Previous",
  "pagination.next": "Next",
  "pagination.first": "First",
  "pagination.last": "Last",
} as const satisfies MessageGroup;
