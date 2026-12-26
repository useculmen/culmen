import type { ChangeDetails } from "@culmen/core";
import type {
  SignInAnswer,
  SignInContext,
  SignInHandlers,
  SignInStep,
} from "@culmen/core/engines/sign-in";
import spec from "@culmen/core/specs/sign-in";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { clipboardEvent } from "./clipboard.ts";
import { renderMarkup } from "./markup.ts";
import { describeStatic } from "./static.ts";

export interface SignInContract extends SignInHandlers {
  class?: string;
  description?: string;
  providers?: readonly { id: string; label: string; href?: string }[];
  remember?: boolean;
  forgotHref?: string;
  footer?: string;
  action?: string;
  disabled?: boolean;
  step?: SignInStep;
  defaultStep?: SignInStep;
  onStepChange?: (step: SignInStep, details: ChangeDetails) => void;
  defaultEmail?: string;
  onEmailChange?: (email: string) => void;
  defaultAnswer?: SignInAnswer;
}

export type Render = (props: SignInContract, container: HTMLElement) => () => void;

const signInFixture: SignInContract = {
  description: "Use your work email.",
  onPassword: () => ({ status: "done" }),
  remember: true,
  forgotHref: "/forgot",
  action: "/sign-in",
  providers: [{ id: "work", label: "your work account", href: "/sign-in/work" }],
  footer: "Ask your admin for an account.",
};

export const renderSignInMarkup: Render = (props, container) =>
  renderMarkup(spec)(props.class ? { class: props.class } : {}, container);

const later = () => {
  let answer!: (answer: SignInAnswer) => void;
  const promise = new Promise<SignInAnswer>((resolve) => {
    answer = resolve;
  });
  return { promise, answer };
};

const next = (step: "password" | "code", more = {}): SignInAnswer => ({
  status: "next",
  step,
  ...more,
});

const requestJSON = { challenge: "AAEC_-8", allowCredentials: [{ type: "public-key", id: "_-8" }] };

const credentialJSON = {
  id: "cred",
  rawId: "cred",
  type: "public-key",
  clientExtensionResults: {},
  response: { authenticatorData: "", clientDataJSON: "", signature: "" },
} satisfies AuthenticationResponseJSON;

const credential = { toJSON: () => credentialJSON } as unknown as Credential;

const until = (signal: AbortSignal | undefined) =>
  new Promise<never>((_, reject) => {
    signal?.addEventListener("abort", () => reject(signal.reason as Error));
  });

const passkeys = (
  get: (options: CredentialRequestOptions) => Promise<Credential | null>,
  autofill = false,
) => {
  const answer = vi.fn((options: CredentialRequestOptions = {}) => get(options));
  vi.stubGlobal(
    "PublicKeyCredential",
    Object.assign(() => {}, { isConditionalMediationAvailable: async () => autofill }),
  );
  Object.defineProperty(navigator, "credentials", { configurable: true, value: { get: answer } });
  onTestFinished(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, "credentials");
  });
  return answer;
};

const text = (element: Element | null) => element?.textContent ?? "";

export function describeSignIn(render: Render, { scripted = true } = {}) {
  const mountWhole = describeStatic<typeof spec, SignInContract>(
    spec,
    render,
    signInFixture,
    renderSignInMarkup,
  );

  describe("SignIn parts", () => {
    test("tells a password manager what each field is", () => {
      const root = mountWhole();
      const autocomplete = (name: string) =>
        root.querySelector(`[name="${name}"]`)!.getAttribute("autocomplete");
      expect(autocomplete("email")).toBe("username");
      expect(autocomplete("password")).toBe("current-password");
    });

    test("never sends a password in the address", () => {
      expect(mountWhole().querySelector("form")!.method).toBe("post");
    });

    test("stays inside a phone screen", () => {
      const root = mountWhole();
      root.style.inlineSize = "18rem";
      expect(root.scrollWidth).toBe(root.clientWidth);
    });
  });

  describe.runIf(scripted)("SignIn behavior", () => {
    const disposers: (() => void)[] = [];

    afterEach(() => {
      for (const dispose of disposers.splice(0)) dispose();
      vi.restoreAllMocks();
      document.body.replaceChildren();
    });

    const mount = (props: SignInContract) => {
      const host = document.body.appendChild(document.createElement("main"));
      const dispose = render(props, host);
      disposers.push(dispose);
      const root = host.querySelector<HTMLElement>(".culmen-sign-in")!;
      const input = (name: string) => root.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
      const part = (name: string) => root.querySelector<HTMLElement>(`.culmen-sign-in__${name}`)!;
      const enter = async (name: string, typed: string) => {
        await expect.poll(() => input(name)).not.toBeNull();
        await userEvent.fill(input(name), typed);
      };
      const enterCode = async (typed: string) => {
        await expect.poll(() => input("code")).not.toBeNull();
        input("code").focus();
        await userEvent.keyboard(typed);
      };
      const press = async (name: string) => {
        await expect.poll(() => part(name)).not.toBeNull();
        await userEvent.click(part(name));
      };
      return { root, host, dispose, input, part, enter, enterCode, press };
    };

    test("signs in once for a double Enter, and says so", async () => {
      const { promise, answer } = later();
      const onPassword = vi.fn(() => promise);
      const onDone = vi.fn();
      const { root, enter, part } = mount({ onPassword, onDone, remember: true });
      await enter("email", " mona@example.com ");
      await enter("password", "hunter2");
      await userEvent.click(part("remember"));
      root.querySelector<HTMLInputElement>('[name="password"]')!.focus();
      await userEvent.keyboard("{Enter}{Enter}");
      expect(onPassword).toHaveBeenCalledOnce();
      expect(onPassword).toHaveBeenCalledWith(
        { email: "mona@example.com", password: "hunter2" },
        expect.objectContaining({ remember: true }),
      );
      expect(part("submit").hasAttribute("data-loading")).toBe(true);
      answer({ status: "done" });
      await expect.poll(() => text(part("alert"))).toBe("You are signed in.");
      expect(onDone).toHaveBeenCalledOnce();
      expect(root.querySelector("form")).toBeNull();
      expect(document.activeElement).toBe(part("title"));
    });

    test("keeps and selects a wrong password, and does not say which part is wrong", async () => {
      const { enter, input, part } = mount({ onPassword: () => ({ status: "failed" }) });
      await enter("email", "mona@example.com");
      await enter("password", "hunter2");
      await userEvent.click(part("submit"));
      await expect.poll(() => text(part("alert"))).toBe("The email or the password is not right.");
      await expect.poll(() => document.activeElement).toBe(input("password"));
      const { value, selectionStart, selectionEnd } = input("password");
      expect([value, selectionStart, selectionEnd]).toEqual(["hunter2", 0, 7]);
      expect(input("password").type).toBe("password");
    });

    test("shows the server's message at the field it names", async () => {
      const { enter, input, press } = mount({
        onEmail: () => ({ status: "failed", field: "email", message: "Use your work email." }),
      });
      await enter("email", "mona@example.com");
      await press("submit");
      await expect.poll(() => input("email").getAttribute("aria-invalid")).toBe("true");
      expect(text(document.getElementById(input("email").getAttribute("aria-describedby")!))).toBe(
        "Use your work email.",
      );
      expect(input("email").value).toBe("mona@example.com");
    });

    test("shows a failure about a field that this step does not have", async () => {
      const { enter, part, press } = mount({
        defaultStep: "password",
        onPassword: () => ({ status: "failed", field: "email", message: "Ask your admin." }),
      });
      await enter("password", "hunter2");
      await press("submit");
      await expect.poll(() => text(part("alert"))).toBe("Ask your admin.");
    });

    test("goes on when a callback of the app throws", async () => {
      const report = vi.spyOn(globalThis, "reportError").mockImplementation(() => {});
      const { enter, part, press } = mount({
        onEmail: () => next("password"),
        onStepChange: () => {
          throw new Error("No route");
        },
      });
      await enter("email", "mona@example.com");
      await press("submit");
      await expect.poll(() => report).toHaveBeenCalledOnce();
      await expect.poll(() => part("submit").hasAttribute("data-loading")).toBe(false);
    });

    test("goes from the email to the password to the code, and back", async () => {
      const onCode = vi.fn((): SignInAnswer => ({ status: "done" }));
      const { enter, enterCode, input, part, press } = mount({
        onEmail: () => next("password"),
        onPassword: () => next("code", { sentTo: "your phone", length: 4 }),
        onCode,
      });
      expect(input("password")).toBeNull();
      await enter("email", "mona@example.com");
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => document.activeElement).toBe(input("password"));
      expect(input("email").readOnly).toBe(true);
      expect(input("email").value).toBe("mona@example.com");
      await press("change");
      await expect.poll(() => document.activeElement).toBe(input("email"));
      expect(input("email").value).toBe("mona@example.com");
      await userEvent.keyboard("{Enter}");
      await enter("password", "hunter2");
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => document.activeElement).toBe(input("code"));
      expect(text(part("code"))).toContain("We sent a 4-digit code to your phone.");
      await enterCode("4829");
      expect(onCode).not.toHaveBeenCalled();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => onCode).toHaveBeenCalledOnce();
      expect(onCode).toHaveBeenCalledWith(
        { email: "mona@example.com", code: "4829" },
        expect.anything(),
      );
    });

    test("takes a pasted code with spaces, and empties the field after a wrong one", async () => {
      const onCode = vi.fn((): SignInAnswer => ({ status: "failed" }));
      const { input, part } = mount({ defaultStep: "code", onCode });
      input("code").focus();
      const clipboardData = new DataTransfer();
      clipboardData.setData("text/plain", " 482 913 ");
      input("code").dispatchEvent(clipboardEvent("paste", clipboardData));
      await expect.poll(() => input("code").value).toBe("482913");
      await userEvent.click(part("submit"));
      await expect.poll(() => input("code").getAttribute("aria-invalid")).toBe("true");
      expect(onCode).toHaveBeenCalledWith(
        expect.objectContaining({ code: "482913" }),
        expect.anything(),
      );
      expect(input("code").value).toBe("");
      expect(document.activeElement).toBe(input("code"));
      expect(text(part("code"))).toContain("That code is not right, or it has expired.");
    });

    test("forgets the choice to stay signed in when the person goes back", async () => {
      const onEmail = vi.fn(() => next("password"));
      const { enter, input, part, press } = mount({
        onEmail,
        onPassword: () => ({ status: "failed" }),
        remember: true,
      });
      await enter("email", "mona@example.com");
      await press("submit");
      await enter("password", "hunter2");
      await press("remember");
      await press("submit");
      await expect.poll(() => part("alert")).not.toBeNull();
      await press("change");
      await expect.poll(() => input("password")).toBeNull();
      await press("submit");
      await expect.poll(() => onEmail).toHaveBeenCalledTimes(2);
      expect(onEmail).toHaveBeenLastCalledWith(
        "mona@example.com",
        expect.objectContaining({ remember: false }),
      );
    });

    test("sends a code only once the email is right and the wait is over", async () => {
      const onSendCode = vi.fn(() => next("code", { sentTo: "mona@example.com", resendAfter: 1 }));
      const { enter, enterCode, input, part, press } = mount({
        onPassword: () => ({ status: "failed" }),
        onSendCode,
      });
      await press("use-code");
      expect(onSendCode).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(input("email"));
      await enter("email", "mona@example.com");
      await press("use-code");
      await enterCode("48");
      const field = input("code");
      expect(part("resend").getAttribute("aria-disabled")).toBe("true");
      part("resend").click();
      expect(onSendCode).toHaveBeenCalledOnce();
      await expect
        .poll(() => part("resend").getAttribute("aria-disabled"), { timeout: 3000 })
        .toBeNull();
      expect(input("code")).toBe(field);
      expect(field.value).toBe("48");
      await press("resend");
      await expect.poll(() => onSendCode).toHaveBeenCalledTimes(2);
      await expect.poll(() => input("code").value).toBe("");
      expect(document.activeElement).toBe(input("code"));
    });

    test("waits after too many tries", async () => {
      const onPassword = vi.fn((): SignInAnswer => ({ status: "failed", retryAfter: 1 }));
      const { enter, part, press } = mount({ onPassword, defaultEmail: "mona@example.com" });
      await enter("password", "hunter2");
      await press("submit");
      await expect.poll(() => text(part("alert"))).toBe("Too many tries.Try again in 1 second.");
      await userEvent.keyboard("{Enter}");
      expect(onPassword).toHaveBeenCalledOnce();
      await expect
        .poll(() => text(part("alert")), { timeout: 3000 })
        .toContain("You can try again now.");
      await press("submit");
      await expect.poll(() => onPassword).toHaveBeenCalledTimes(2);
    });

    test("keeps what was typed when a handler throws or the browser is offline", async () => {
      const report = vi.spyOn(globalThis, "reportError").mockImplementation(() => {});
      const error = new Error("No answer");
      const onPassword = vi.fn(() => Promise.reject(error));
      const { enter, input, part, press } = mount({ onPassword });
      await enter("email", "mona@example.com");
      await enter("password", "hunter2");
      const onLine = vi.spyOn(Navigator.prototype, "onLine", "get").mockReturnValue(false);
      await press("submit");
      await expect.poll(() => text(part("alert"))).toContain("You are offline.");
      expect(onPassword).not.toHaveBeenCalled();
      onLine.mockReturnValue(true);
      await press("submit");
      await expect.poll(() => text(part("alert"))).toBe("Signing in did not work. Try again.");
      expect(report).toHaveBeenCalledWith(error);
      expect(input("password").value).toBe("hunter2");
    });

    test("signs in with a passkey", async () => {
      const get = passkeys(() => Promise.resolve(credential));
      const verify = vi.fn((): SignInAnswer => ({ status: "done" }));
      const options = vi.fn(() => requestJSON);
      const { part, press } = mount({ passkey: { options, verify } });
      expect(part("form")).toBeNull();
      await press("passkey");
      await expect.poll(() => text(part("alert"))).toBe("You are signed in.");
      const { publicKey } = get.mock.calls[0]![0]!;
      expect([...new Uint8Array(publicKey!.challenge as ArrayBuffer)]).toEqual([0, 1, 2, 255, 239]);
      expect(verify).toHaveBeenCalledWith(credentialJSON, expect.anything());
    });

    test("leaves a quiet line when the person cancels the passkey", async () => {
      passkeys(() => Promise.reject(new DOMException("", "NotAllowedError")));
      const verify = vi.fn();
      const { part, press } = mount({ passkey: { options: () => requestJSON, verify } });
      await press("passkey");
      await expect.poll(() => text(part("note"))).toBe("No passkey was used. You can try again.");
      expect(part("alert")).toBeNull();
      expect(verify).not.toHaveBeenCalled();
    });

    test("keeps saying how long to wait after a canceled passkey", async () => {
      passkeys(() => Promise.reject(new DOMException("", "NotAllowedError")));
      const { part, press } = mount({
        onPassword: () => ({ status: "failed" }),
        passkey: { options: () => requestJSON, verify: () => ({ status: "done" }) },
        defaultAnswer: { status: "failed", retryAfter: 60 },
      });
      await press("passkey");
      await expect.poll(() => part("note")).not.toBeNull();
      expect(text(part("alert"))).toContain("Try again in");
    });

    test("offers passkeys in the email field, and stops that before a pressed one", async () => {
      const asked: string[] = [];
      passkeys(async ({ mediation = "pressed", signal }) => {
        asked.push(mediation);
        if (mediation !== "conditional") return credential;
        return until(signal).catch((error: unknown) => {
          asked.push("stopped");
          throw error;
        });
      }, true);
      const { input, press, part } = mount({
        onPassword: () => ({ status: "failed" }),
        passkey: { options: () => requestJSON, verify: () => ({ status: "done" }) },
      });
      expect(input("email").getAttribute("autocomplete")).toBe("username webauthn");
      await expect.poll(() => asked).toEqual(["conditional"]);
      await press("passkey");
      await expect.poll(() => text(part("alert"))).toBe("You are signed in.");
      expect(asked).toEqual(["conditional", "stopped", "pressed"]);
    });

    test("signs in with a passkey picked while the person types", async () => {
      let pick!: (credential: Credential) => void;
      passkeys(() => new Promise((resolve) => (pick = resolve)), true);
      const verify = vi.fn((): SignInAnswer => ({ status: "done" }));
      const { enter, input, part, press } = mount({
        onPassword: () => ({ status: "failed" }),
        passkey: { options: () => requestJSON, verify },
        remember: true,
      });
      await enter("email", "mona@example.com");
      await enter("password", "hunter2");
      await press("remember");
      await press("submit");
      await expect.poll(() => part("alert")).not.toBeNull();
      expect(input("remember").checked).toBe(true);
      await press("remember");
      await expect.poll(() => pick).toBeDefined();
      pick(credential);
      await expect.poll(() => text(part("alert"))).toBe("You are signed in.");
      expect(verify).toHaveBeenCalledWith(
        credentialJSON,
        expect.objectContaining({ remember: false }),
      );
    });

    test("stops what runs when it leaves the page", async () => {
      let context: SignInContext | undefined;
      const { promise, answer } = later();
      const onDone = vi.fn();
      const { dispose, enter, press } = mount({
        onPassword: (_, given) => {
          context = given;
          return promise;
        },
        onDone,
      });
      await enter("email", "mona@example.com");
      await enter("password", "hunter2");
      await press("submit");
      await expect.poll(() => context).toBeDefined();
      dispose();
      await expect.poll(() => context!.signal.aborted).toBe(true);
      answer({ status: "done" });
      await new Promise((resolve) => setTimeout(resolve));
      expect(onDone).not.toHaveBeenCalled();
    });

    test("asks the app for another account", async () => {
      const onProvider = vi.fn();
      const { press } = mount({ onProvider, providers: [{ id: "work", label: "Work" }] });
      await press("provider");
      expect(onProvider).toHaveBeenCalledWith("work", expect.anything());
    });

    test("lets the app refuse and hold a step", async () => {
      const onStepChange = vi.fn();
      const { enter, input, press } = mount({
        step: "start",
        onStepChange,
        onEmail: () => next("password"),
      });
      await enter("email", "mona@example.com");
      await press("submit");
      await expect.poll(() => onStepChange).toHaveBeenCalledOnce();
      expect(onStepChange.mock.calls[0]![0]).toBe("password");
      expect(input("password")).toBeNull();
    });

    test("keeps the password and the code out of storage and the address", async () => {
      onTestFinished(() => localStorage.clear());
      const { enter, press, part } = mount({ onPassword: () => ({ status: "failed" }) });
      await enter("email", "mona@example.com");
      await enter("password", "hunter2");
      await press("submit");
      await expect.poll(() => part("alert")).not.toBeNull();
      const kept = JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href]);
      expect(kept).not.toContain("hunter2");
      expect(document.documentElement.outerHTML).not.toContain("hunter2");
    });
  });
}
