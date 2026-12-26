import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getPasskey, passkeyProblem } from "./passkey.ts";

const get = vi.fn();

const bytes = (...values: number[]) => new Uint8Array(values).buffer;

beforeEach(() => {
  vi.stubGlobal("PublicKeyCredential", () => {});
  vi.stubGlobal("navigator", { credentials: { get } });
});

afterEach(() => {
  vi.unstubAllGlobals();
  get.mockReset();
});

test("reads and writes JSON itself in a browser that cannot", async () => {
  get.mockResolvedValue({
    id: "-_8",
    rawId: bytes(251, 255),
    type: "public-key",
    authenticatorAttachment: "platform",
    getClientExtensionResults: () => ({}),
    response: {
      authenticatorData: bytes(1),
      clientDataJSON: bytes(2, 3),
      signature: bytes(4, 5, 6),
      userHandle: null,
    },
  });
  const { signal } = new AbortController();
  const answer = await getPasskey(
    {
      challenge: "AAEC_-8",
      rpId: "example.com",
      allowCredentials: [{ type: "public-key", id: "-_8", transports: ["internal"] }],
    },
    { mediation: "conditional", signal },
  );
  expect(get).toHaveBeenCalledWith({
    mediation: "conditional",
    signal,
    publicKey: {
      challenge: new Uint8Array([0, 1, 2, 255, 239]),
      rpId: "example.com",
      allowCredentials: [
        { type: "public-key", id: new Uint8Array([251, 255]), transports: ["internal"] },
      ],
    },
  });
  expect(answer).toEqual({
    id: "-_8",
    rawId: "-_8",
    type: "public-key",
    authenticatorAttachment: "platform",
    clientExtensionResults: {},
    response: { authenticatorData: "AQ", clientDataJSON: "AgM", signature: "BAUG" },
  });
});

test("fails as unsupported without passkeys", async () => {
  vi.stubGlobal("PublicKeyCredential", undefined);
  const error = await getPasskey({ challenge: "AA" }).catch((reason: unknown) => reason);
  expect(passkeyProblem(error)).toBe("unsupported");
});

test.each([
  ["NotAllowedError", "canceled"],
  ["AbortError", "canceled"],
  ["NotSupportedError", "unsupported"],
  ["SecurityError", "failed"],
])("reads %s as %s", (name, problem) => {
  expect(passkeyProblem(new DOMException("", name))).toBe(problem);
});
