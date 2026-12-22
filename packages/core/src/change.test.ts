import { expect, test } from "vitest";
import { attributeChange, changeAs, changedBy, createChange } from "./change.ts";

const press = () => createChange("press", { source: "keyboard" });

test("a change counts as the app's until it is given a source", () => {
  expect(changedBy(createChange("imperative"))).toBe("app");
  expect(changedBy(createChange("press", { source: "keyboard" }))).toBe("person");
  expect(createChange("press", { source: "agent", agentId: "a1" })).toMatchObject({
    reason: "press",
    agentId: "a1",
  });
  expect(changedBy({ source: "agent" })).toBe("agent");
});

test("cancel marks the change as refused", () => {
  const details = createChange("press");
  expect(details.canceled).toBe(false);
  details.cancel();
  expect(details.canceled).toBe(true);
});

test("changes made while acting as an agent carry its identity, and only those", () => {
  const outer = changeAs({ source: "agent", agentId: "a1" }, () => {
    const inner = changeAs({ source: "agent", agentId: "a2" }, press);
    expect(inner).toMatchObject({ source: "agent", agentId: "a2" });
    return press();
  });
  expect(outer).toMatchObject({ source: "agent", agentId: "a1" });
  expect(() =>
    changeAs({ source: "agent" }, () => {
      throw new Error("failed");
    }),
  ).toThrow("failed");
  expect(press().source).toBe("keyboard");
});

test("a change made elsewhere is credited to the acting agent and can still be refused", () => {
  const details = createChange("item-press", { source: "programmatic" });
  expect(attributeChange(details)).toBe(details);
  const credited = changeAs({ source: "agent", agentId: "a1" }, () => attributeChange(details));
  expect(credited).toMatchObject({ reason: "item-press", source: "agent", agentId: "a1" });
  credited.cancel();
  expect(details.canceled).toBe(true);
  expect(credited.canceled).toBe(true);
});
