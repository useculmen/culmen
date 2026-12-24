"use client";

import "@culmen/css/diff-view.css";
import { DiffView } from "./index.ts";

const patch = `@@ -1,3 +1,4 @@
 export async function retry(run) {
-  await run();
+  const result = await run();
+  if (result.ok) return result;
 }
`;

export function Example() {
  return <DiffView fileName="src/retry.ts" patch={patch} />;
}
