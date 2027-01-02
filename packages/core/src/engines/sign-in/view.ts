import { announce } from "../../announce.ts";
import type { signInMessages } from "../../messages/sign-in.ts";
import type { TranslateGroup } from "../../translate.ts";
import type {
  SignInEntry,
  SignInField,
  SignInHandlers,
  SignInMethod,
  SignInState,
  SignInWork,
} from "./session.ts";

type Translate = TranslateGroup<typeof signInMessages>;

const usualCode = 6;

const waitTime = (seconds: number, locale = "en") => {
  const isLong = seconds >= 60;
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: isLong ? "minute" : "second",
    unitDisplay: "long",
  }).format(isLong ? Math.ceil(seconds / 60) : seconds);
};

export const signInView = (state: SignInState, handlers: SignInHandlers) => {
  const { step, methods, status } = state;
  const { onEmail, onPassword, onSendCode, passkey } = handlers;
  const allows = (method: SignInMethod) => !methods || methods.includes(method);
  const isStart = step === "start";
  const hasPassword = step === "password" || (isStart && !onEmail && !!onPassword);
  const hasForm = !isStart || !!(onEmail ?? onPassword ?? onSendCode);
  const wantsPasskey = !!passkey && step !== "code" && allows("passkey");
  const submit =
    hasPassword || step === "code" ? "submit" : onEmail ? "continue" : ("sendCode" as const);
  return {
    isDone: status === "done",
    isStart,
    hasForm,
    hasPassword,
    fields: [
      isStart && hasForm ? "email" : [],
      hasPassword ? "password" : [],
      step === "code" ? "code" : [],
    ].flat() as readonly SignInField[],
    hasCode: step === "code",
    submit: `signIn.${submit}`,
    offersPasskey: wantsPasskey && state.hasPasskeys,
    offersCode: hasPassword && !!onSendCode && allows("code"),
    canResend: step === "code" && !!onSendCode && state.sentTo !== undefined,
    lacksPasskeys: wantsPasskey && state.isReady && !state.hasPasskeys && !hasForm,
  } as const;
};

export type SignInView = ReturnType<typeof signInView>;

const refusals = {
  password: "signIn.wrongPassword",
  code: "signIn.wrongCode",
  passkey: "signIn.wrongPasskey",
  email: "signIn.failed",
  send: "signIn.failed",
  provider: "signIn.failed",
} as const satisfies Record<SignInWork, string>;

export const signInProblemText = (
  { problem, retryIn }: SignInState,
  { fields }: SignInView,
  t: Translate,
  locale?: string,
) => {
  if (!problem) return undefined;
  const { kind, message, work } = problem;
  const field = fields.find((shown) => shown === problem.field);
  if (kind === "offline") return { title: t("signIn.offline"), field };
  if (kind === "failed") return { title: t("signIn.failed"), field };
  if (kind === "refused") return { title: message ?? t(refusals[work]), field };
  return {
    title: message ?? t("signIn.tooMany"),
    description: retryIn
      ? t("signIn.retryIn", { time: waitTime(retryIn, locale) })
      : t("signIn.retryNow"),
    field: undefined,
  };
};

export const signInCodeText = ({ sentTo, codeLength = usualCode }: SignInState, t: Translate) =>
  sentTo === undefined
    ? t("signIn.enterCode", { length: codeLength })
    : t("signIn.sent", { length: codeLength, to: sentTo });

export const signInResendText = (
  { resendIn }: SignInState,
  t: Translate,
  locale?: string,
): string | undefined =>
  resendIn ? t("signIn.resendIn", { time: waitTime(resendIn, locale) }) : undefined;

export const signInUnusedText = (state: SignInState, view: SignInView, t: Translate) => {
  if (state.unused === "canceled") return t("signIn.passkeyCanceled");
  if (state.unused === "unsupported" || view.lacksPasskeys) return t("signIn.passkeyUnsupported");
  return undefined;
};

const inputOf = (form: ParentNode, field: SignInField) =>
  form.querySelector<HTMLInputElement>(`input[name="${field}"]`);

export const readSignIn = (root: ParentNode): SignInEntry => {
  const text = (field: SignInField) => {
    const input = inputOf(root, field);
    return input ? { [field]: input.value } : {};
  };
  const remember = root.querySelector<HTMLInputElement>('input[name="remember"]');
  return {
    ...text("email"),
    ...text("password"),
    ...text("code"),
    ...(remember && { remember: remember.checked }),
  };
};

export const hasSignInEmail = (root: ParentNode) =>
  inputOf(root, "email")?.reportValidity() ?? true;

const firstField = { start: "email", password: "password", code: "code" } as const;

const focusAfter: Partial<Record<SignInWork, SignInField>> = {
  email: "email",
  password: "password",
};

export function createSignInFollower() {
  let last: SignInState | undefined;
  return (
    root: HTMLElement,
    state: SignInState,
    view: SignInView,
    t: Translate,
    locale?: string,
  ) => {
    const before = last;
    last = state;
    if (!before) return;
    const focus = (field: SignInField | undefined) => {
      const input = field && inputOf(root, field);
      input?.focus();
      input?.select();
    };
    const say = (text: string | undefined, priority: "now" | "next") => {
      if (text) announce(text, { from: root, topic: root, priority, level: "quiet" });
    };
    const isNewCode = state.codes !== before.codes;
    const isNewAttempt = state.attempt !== before.attempt;
    const problem = signInProblemText(state, view, t, locale);

    if (state.status === "done" && before.status !== "done") {
      root.querySelector<HTMLElement>(".culmen-sign-in__title")?.focus();
      return say(t("signIn.done"), "next");
    }
    if (state.step !== before.step) focus(firstField[state.step]);
    else if (isNewCode) focus("code");
    else if (isNewAttempt && state.problem?.kind === "refused")
      focus(problem?.field ?? focusAfter[state.problem.work]);

    if (isNewAttempt && state.unused) say(signInUnusedText(state, view, t), "next");
    else if (isNewAttempt && problem)
      say([problem.title, problem.description].filter(Boolean).join(" "), "now");
    else if (isNewCode && state.sentTo !== undefined) say(signInCodeText(state, t), "next");
  };
}
