import type { GroupedToolCall, ToolCallStatus } from "@culmen/core";

export const groupedCalls = (...statuses: ToolCallStatus[]): readonly GroupedToolCall[] =>
  statuses.map((status, index) => ({
    id: String(index),
    tool: ["read_file", "search_docs", "edit_file", "run_tests", "git_commit", "git_push"][
      index % 6
    ]!,
    status,
  }));

export const toolCallGroupFixture = {
  calls: groupedCalls("done", "done"),
  duration: 12,
};
