import { expect, test } from "vitest";
import { useScreenReader } from "./reader.ts";

const { open, hear } = useScreenReader();

const start = () =>
  open(
    "blocks-agent-command-center--center-busy-minute",
    'button:has-text("Play a busy minute")',
    "Play a busy minute",
  );

test("an approval is read within two seconds of a response, a tool and a run that finish with it", async () => {
  await start();
  const heard = await hear("Enter", 32);
  expect(heard).toContain("Allow drop table to run");
});

test("a busy minute reads no response piece by piece", async () => {
  await start();
  const heard = await hear("Enter", 60);
  expect(heard.match(/The totals match/g)?.length ?? 0).toBeLessThanOrEqual(1);
  expect(heard).toContain("Stopped on an error");
});
