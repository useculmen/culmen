"use client";

import "@culmen/css/activity-log.css";
import { ActivityLog } from "./index.ts";

export function Example() {
  return (
    <ActivityLog
      aria-label="Agent activity"
      entries={[
        { title: "Read the failing test", detail: "upload.test.ts", time: "10:41" },
        {
          title: "Fixed the retry loop",
          detail: "2 files changed",
          time: "10:43",
          tone: "success",
        },
        {
          title: "Test run failed",
          detail: "3 of 128 tests failed",
          time: "10:44",
          tone: "danger",
        },
      ]}
    />
  );
}
