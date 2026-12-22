import { describe, expect, test } from "vitest";
import { isA2uiIdentifier, readA2uiMessage } from "./a2ui-messages.ts";

const root = { id: "root", component: "Text", text: "Hello" };
const surfaceId = "s1";

const read = (message: Record<string, unknown>) => readA2uiMessage({ version: "1.0", ...message });

const problem = (message: Record<string, unknown>) => {
  const reading = read(message);
  if (!("error" in reading)) return undefined;
  const { error } = reading;
  return "path" in error ? [error.code, error.surfaceId, error.path] : [error.code];
};

test.each([
  { createSurface: { surfaceId } },
  { createSurface: { surfaceId, catalogId: "c", components: [root], dataModel: { name: "Ada" } } },
  { updateComponents: { surfaceId, components: [root] } },
  { updateDataModel: { surfaceId, value: null } },
  { deleteSurface: { surfaceId } },
  {
    callRendererFunction: {
      functionCallId: "f1",
      callFunction: { "@call": "size", catalogId: "c", args: { screen: 0 } },
    },
  },
  { agentFunctionResponse: { functionCallId: "f1", value: null } },
  { agentFunctionResponse: { functionCallId: "f1", error: { code: "NOT_FOUND", message: "No" } } },
])("accepts %j", (message) => {
  expect(read(message)).toEqual({ message: { version: "1.0", ...message } });
});

describe("names the field that is wrong", () => {
  test.each([
    [{ createSurface: { surfaceId, dataModel: [] } }, "/dataModel"],
    [{ createSurface: { surfaceId, components: [] } }, "/components"],
    [
      { updateComponents: { surfaceId, components: [root, { id: "b" }] } },
      "/components/1/component",
    ],
    [
      { updateComponents: { surfaceId, components: [{ id: "user-card", component: "Card" }] } },
      "/components/0/id",
    ],
    [
      { updateComponents: { surfaceId, components: [{ id: "a", component: "Surface" }] } },
      "/components/0/component",
    ],
    [{ updateDataModel: { surfaceId, path: "/name" } }, "/value"],
    [{ updateDataModel: { surfaceId, path: "/a".repeat(201), value: 1 } }, "/path"],
    [{ createSurface: { surfaceId, metadata: { extensions: [1] } } }, "/metadata"],
    [
      { updateComponents: { surfaceId, components: [{ ...root, "@catalogId": 5 }] } },
      "/components/0/@catalogId",
    ],
    [
      { updateComponents: { surfaceId, components: [{ ...root, "@accessibility": "Hi" }] } },
      "/components/0/@accessibility",
    ],
    [
      { updateComponents: { surfaceId, components: [{ ...root, "@metadata": 3 }] } },
      "/components/0/@metadata",
    ],
  ])("%j", (message, path) => {
    expect(problem(message)).toEqual(["VALIDATION_FAILED", surfaceId, path]);
  });
});

test("refuses a reserved key that A2UI does not define, and takes the four it does", () => {
  const withKeys = (keys: object) =>
    read({ updateComponents: { surfaceId, components: [{ ...root, ...keys }] } });
  expect(withKeys({ "@foo": 1 })).toEqual({
    error: {
      code: "INVALID_RESERVED_KEY",
      surfaceId,
      message: "/components/0/@foo is not a key that A2UI defines.",
    },
  });
  expect(
    withKeys({ "@accessibility": {}, "@catalogId": "c", "@checks": [], "@metadata": {} }),
  ).toHaveProperty("message");
});

test("refuses another version, no message and two messages at once", () => {
  expect(problem({ version: "v0.9", deleteSurface: { surfaceId } })).toEqual([
    "VALIDATION_FAILED",
    "",
    "/version",
  ]);
  expect(problem({})).toEqual(["VALIDATION_FAILED", "", ""]);
  expect(problem({ deleteSurface: { surfaceId }, createSurface: { surfaceId } })).toEqual([
    "VALIDATION_FAILED",
    "",
    "",
  ]);
  expect(readA2uiMessage(null)).toHaveProperty("error");
  const value: unknown = JSON.parse(`${"[".repeat(5000)}${"]".repeat(5000)}`);
  expect(problem({ updateDataModel: { surfaceId, value } })).toEqual(["VALIDATION_FAILED", "", ""]);
});

test("answers a malformed function call by its call id", () => {
  expect(
    read({ callRendererFunction: { functionCallId: "f1", callFunction: { "@call": "size" } } }),
  ).toEqual({
    error: {
      code: "INVALID_FUNCTION_CALL",
      functionCallId: "f1",
      message: "catalogId must be a string.",
    },
  });
});

test("refuses a function response with neither or both of value and error", () => {
  const error = { code: "NOT_FOUND", message: "No" };
  for (const answer of [{}, { value: 1, error }, { error: "No" }])
    expect(read({ agentFunctionResponse: { functionCallId: "f1", ...answer } })).toMatchObject({
      error: { code: "INVALID_FUNCTION_CALL", functionCallId: "f1" },
    });
});

test("takes Unicode names and refuses digits first, spaces and symbols", () => {
  expect(["user_card", "_a1", "größe"].every(isA2uiIdentifier)).toBe(true);
  expect(["1st", "user card", "user-card", ""].some(isA2uiIdentifier)).toBe(false);
});
