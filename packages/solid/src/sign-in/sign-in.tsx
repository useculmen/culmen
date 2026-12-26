import {
  children,
  createEffect,
  createMemo,
  createUniqueId,
  For,
  merge,
  omit,
  onSettled,
  Show,
  untrack,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import { announce, keepEqual, signInMessages, type ChangeDetails } from "@culmen/core";
import {
  createSignInFollower,
  createSignInSession,
  hasSignInEmail,
  readSignIn,
  signInCodeText,
  signInProblemText,
  signInResendText,
  signInUnusedText,
  signInView,
  type SignInAnswer,
  type SignInField,
  type SignInHandlers,
  type SignInStep,
} from "@culmen/core/engines/sign-in";
import { fingerprintIcon, type IconSource } from "@culmen/icons";
import { Alert } from "../alert/alert.tsx";
import { ButtonLink } from "../button-link/button-link.tsx";
import { Button } from "../button/button.tsx";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { Heading, type HeadingLevel } from "../heading/heading.tsx";
import { Link } from "../link/link.tsx";
import { useMessages } from "../locale/locale.tsx";
import { OtpField } from "../otp-field/otp-field.tsx";
import { PasswordField } from "../password-field/password-field.tsx";
import { isShown } from "../shown.ts";
import { createStoreSignal } from "../store-signal/store-signal.ts";
import { TextField } from "../text-field/text-field.tsx";

export interface SignInProvider {
  id: string;
  label: string;
  href?: string;
  icon?: IconSource;
}

export interface SignInProps
  extends SignInHandlers, Omit<JSX.HTMLAttributes<HTMLElement>, "title" | "children"> {
  title?: JSX.Element;
  description?: JSX.Element;
  headingLevel?: HeadingLevel;
  providers?: readonly SignInProvider[];
  remember?: boolean;
  forgotHref?: string;
  footer?: JSX.Element;
  action?: string;
  disabled?: boolean;
  step?: SignInStep;
  defaultStep?: SignInStep;
  onStepChange?: (step: SignInStep, details: ChangeDetails<"answer" | "back-press">) => void;
  email?: string;
  defaultEmail?: string;
  onEmailChange?: (email: string, details: ChangeDetails) => void;
  defaultAnswer?: SignInAnswer;
}

export function SignIn(props: SignInProps) {
  const { t, locale } = useMessages(signInMessages);
  const merged = merge({ headingLevel: 2, remember: false, disabled: false } as const, props);
  const rest = omit(
    merged,
    "title",
    "description",
    "headingLevel",
    "providers",
    "remember",
    "forgotHref",
    "footer",
    "action",
    "disabled",
    "step",
    "defaultStep",
    "onStepChange",
    "email",
    "defaultEmail",
    "onEmailChange",
    "defaultAnswer",
    "onEmail",
    "onPassword",
    "onSendCode",
    "onCode",
    "passkey",
    "onProvider",
    "onDone",
    "class",
  );
  const titleId = createUniqueId();
  const description = children(() => merged.description);
  const footer = children(() => merged.footer);
  let root!: HTMLElement;

  const session = untrack(() =>
    createSignInSession(merged, {
      step: merged.step ?? merged.defaultStep,
      email: merged.email ?? merged.defaultEmail,
      answer: merged.defaultAnswer,
    }),
  );
  const state = createStoreSignal(session.subscribe, session.read);
  const view = createMemo(() => signInView(state(), merged));
  const problem = createMemo<ReturnType<typeof signInProblemText>>((last) =>
    keepEqual(last, signInProblemText(state(), view(), t, locale())),
  );
  const codeLength = createMemo(() => state().codeLength ?? 6);
  const alert = () => (problem()?.field ? undefined : problem());
  const problemOf = (field: SignInField) => {
    const shown = problem();
    return shown?.field === field ? shown.title : undefined;
  };
  const isRunning = (work: string) => state().running === work;
  const follow = createSignInFollower();

  onSettled(() => session.connect(() => readSignIn(root)));
  createEffect(
    () => merged.step,
    (step) => {
      if (step) session.follow(step);
    },
  );
  createEffect(
    () => ({ next: state(), shown: view() }),
    ({ next, shown }) => follow(root, next, shown, t, untrack(locale)),
  );

  return (
    <section
      aria-labelledby={titleId}
      {...rest}
      ref={[merged.ref, (element) => (root = element)]}
      class={["culmen-sign-in", merged.class]}
    >
      <div class="culmen-sign-in__header">
        <Heading
          class="culmen-sign-in__title"
          id={titleId}
          level={merged.headingLevel}
          size="md"
          tabindex="-1"
        >
          {merged.title ?? t("signIn.title")}
        </Heading>
        <Show when={isShown(description())}>
          <p class="culmen-sign-in__description">{description()}</p>
        </Show>
      </div>
      <Show when={alert()}>
        {(shown) => (
          <Alert
            class="culmen-sign-in__alert"
            variant="danger"
            title={shown().title}
            description={shown().detail}
          />
        )}
      </Show>
      <Show
        when={!view().isDone}
        fallback={
          <Alert class="culmen-sign-in__alert" variant="success" title={t("signIn.done")} />
        }
      >
        <Show when={view().hasForm}>
          <form
            class="culmen-sign-in__form"
            method="post"
            action={merged.action}
            onSubmit={(event) => {
              event.preventDefault();
              session.submit(readSignIn(event.currentTarget));
            }}
          >
            <Show
              when={view().isStart}
              fallback={
                <div class="culmen-sign-in__identity">
                  <input
                    class="culmen-sign-in__address"
                    type="text"
                    name="email"
                    autocomplete="username"
                    aria-label={t("signIn.email")}
                    value={state().email}
                    readonly
                  />
                  <Button
                    class="culmen-sign-in__change"
                    variant="ghost"
                    size="sm"
                    disabled={merged.disabled || !state().isReady}
                    aria-label={t("signIn.changeEmail")}
                    onClick={(event) => session.back(event)}
                  >
                    {t("signIn.change")}
                  </Button>
                </div>
              }
            >
              <TextField
                class="culmen-sign-in__email"
                label={t("signIn.email")}
                type="email"
                name="email"
                autocomplete={merged.passkey ? "username webauthn" : "username"}
                autocapitalize="none"
                spellcheck="false"
                required
                disabled={merged.disabled}
                {...(merged.email === undefined
                  ? { defaultValue: state().email }
                  : { value: merged.email })}
                onValueChange={(value, details) => merged.onEmailChange?.(value, details)}
                invalid={problemOf("email") !== undefined}
                error={problemOf("email")}
              />
            </Show>
            <Show when={view().hasPassword}>
              <PasswordField
                class="culmen-sign-in__password"
                label={t("signIn.password")}
                name="password"
                required
                disabled={merged.disabled}
                invalid={problemOf("password") !== undefined}
                error={problemOf("password")}
              />
            </Show>
            <Show when={view().hasCode ? state().codes + 1 : undefined} keyed>
              <OtpField
                class="culmen-sign-in__code"
                label={t("signIn.code")}
                description={signInCodeText(state(), t)}
                name="code"
                length={codeLength()}
                required
                disabled={merged.disabled}
                invalid={problemOf("code") !== undefined}
                error={problemOf("code")}
              />
            </Show>
            <Show when={view().hasPassword && (merged.remember || merged.forgotHref)}>
              <div class="culmen-sign-in__options">
                <Show when={merged.remember}>
                  <Checkbox
                    class="culmen-sign-in__remember"
                    name="remember"
                    disabled={merged.disabled}
                  >
                    {t("signIn.remember")}
                  </Checkbox>
                </Show>
                <Show when={merged.forgotHref}>
                  {(href) => (
                    <Link class="culmen-sign-in__forgot" href={href()}>
                      {t("signIn.forgot")}
                    </Link>
                  )}
                </Show>
              </div>
            </Show>
            <Button
              class="culmen-sign-in__submit"
              type="submit"
              disabled={merged.disabled || !(state().isReady || merged.action)}
              loading={
                isRunning("email") ||
                isRunning("password") ||
                isRunning("code") ||
                (view().isStart && isRunning("send"))
              }
              aria-disabled={state().retryIn ? "true" : undefined}
            >
              {t(view().submit)}
            </Button>
            <Show when={view().canResend}>
              <div class="culmen-sign-in__again">
                <Button
                  class="culmen-sign-in__resend"
                  variant="ghost"
                  size="sm"
                  disabled={merged.disabled || !state().isReady}
                  loading={isRunning("send")}
                  aria-disabled={state().resendIn ? "true" : undefined}
                  onClick={() => {
                    const wait = signInResendText(state(), t, locale());
                    if (wait) announce(wait, { from: root, topic: root, level: "quiet" });
                    else session.sendCode();
                  }}
                >
                  {t("signIn.resend")}
                </Button>
                <Show when={signInResendText(state(), t, locale())}>
                  {(wait) => <span class="culmen-sign-in__wait">{wait()}</span>}
                </Show>
              </div>
            </Show>
          </form>
        </Show>
        <Show when={merged.passkey || view().offersCode}>
          <div class="culmen-sign-in__methods">
            <Show when={view().offersPasskey}>
              <Button
                class="culmen-sign-in__passkey"
                variant="outline"
                startIcon={fingerprintIcon}
                disabled={merged.disabled}
                loading={isRunning("passkey")}
                onClick={() => void session.askPasskey(readSignIn(root))}
              >
                {t("signIn.passkey")}
              </Button>
            </Show>
            <Show when={view().offersCode}>
              <Button
                class="culmen-sign-in__use-code"
                variant="outline"
                disabled={merged.disabled || !state().isReady}
                loading={isRunning("send")}
                onClick={() => {
                  if (hasSignInEmail(root)) session.sendCode(readSignIn(root));
                }}
              >
                {t("signIn.sendCode")}
              </Button>
            </Show>
            <Show when={signInUnusedText(state(), view(), t)}>
              {(note) => <p class="culmen-sign-in__note">{note()}</p>}
            </Show>
          </div>
        </Show>
        <Show when={view().isStart && merged.providers?.length}>
          <Show when={view().hasForm || merged.passkey}>
            <p class="culmen-sign-in__separator">{t("signIn.or")}</p>
          </Show>
          <div class="culmen-sign-in__providers">
            <For each={merged.providers} keyed={({ id }) => id}>
              {(provider) => {
                const name = () => t("signIn.provider", { name: provider().label });
                const icon = () => {
                  const { icon: startIcon } = provider();
                  return startIcon ? { startIcon } : {};
                };
                return (
                  <Show
                    when={provider().href}
                    fallback={
                      <Button
                        class="culmen-sign-in__provider"
                        variant="outline"
                        {...icon()}
                        disabled={merged.disabled || !state().isReady}
                        loading={state().provider === provider().id}
                        onClick={() => session.askProvider(provider().id, readSignIn(root))}
                      >
                        {name()}
                      </Button>
                    }
                  >
                    {(href) => (
                      <ButtonLink
                        class="culmen-sign-in__provider"
                        variant="outline"
                        {...icon()}
                        href={href()}
                      >
                        {name()}
                      </ButtonLink>
                    )}
                  </Show>
                );
              }}
            </For>
          </div>
        </Show>
        <Show when={isShown(footer())}>
          <div class="culmen-sign-in__footer">{footer()}</div>
        </Show>
      </Show>
    </section>
  );
}
