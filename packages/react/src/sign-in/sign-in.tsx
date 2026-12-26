"use client";

import { announce, signInMessages } from "@culmen/core";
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
  type SignInField,
  type SignInWork,
} from "@culmen/core/engines/sign-in";
import { fingerprintIcon } from "@culmen/icons";
import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { WholeAlert as Alert } from "../alert/alert.tsx";
import { ButtonLink } from "../button-link/button-link.tsx";
import { Button } from "../button/button.tsx";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { classes } from "../classes.ts";
import { Heading } from "../heading/heading.tsx";
import { Link } from "../link/link.tsx";
import { useMessages } from "../locale/locale.tsx";
import { OtpField } from "../otp-field/otp-field.tsx";
import { PasswordField } from "../password-field/password-field.tsx";
import { present } from "../present.ts";
import { mergeRefs } from "../refs.ts";
import { TextField } from "../text-field/text-field.tsx";
import type { SignInProps } from "./types.ts";

export function SignIn({
  title,
  description,
  headingLevel = 2,
  providers = [],
  remember = false,
  forgotHref,
  footer,
  action,
  disabled = false,
  step,
  defaultStep,
  onStepChange,
  email,
  defaultEmail,
  onEmailChange,
  defaultAnswer,
  onEmail,
  onPassword,
  onSendCode,
  onCode,
  passkey,
  onProvider,
  onDone,
  className,
  ref,
  ...rest
}: SignInProps) {
  const { t, locale } = useMessages(signInMessages);
  const titleId = useId();
  const root = useRef<HTMLElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const handlers = { onEmail, onPassword, onSendCode, onCode, passkey, onProvider, onDone };
  const options = { ...handlers, step, onStepChange, disabled };
  const [session] = useState(() =>
    createSignInSession(options, {
      step: step ?? defaultStep,
      email: email ?? defaultEmail,
      answer: defaultAnswer,
    }),
  );
  const [follow] = useState(createSignInFollower);
  const state = useSyncExternalStore(session.subscribe, session.read, session.read);

  useLayoutEffect(() => session.setOptions(options));
  useEffect(() => session.connect(() => readSignIn(root.current!)), [session]);
  useEffect(() => {
    if (step) session.follow(step);
  }, [session, step]);
  const view = signInView(state, handlers);
  const followState = useEffectEvent((next: typeof state) =>
    follow(root.current!, next, view, t, locale),
  );
  useEffect(() => followState(state), [state]);

  const problem = signInProblemText(state, view, t, locale);
  const problemOf = (field: SignInField) =>
    problem?.field === field ? { invalid: true, error: problem.title } : {};
  const isRunning = (...work: readonly SignInWork[]) =>
    state.running !== undefined && work.includes(state.running);
  const wait = signInResendText(state, t, locale);
  const unused = signInUnusedText(state, view, t);

  return (
    <section
      aria-labelledby={titleId}
      {...rest}
      ref={attach}
      className={classes("culmen-sign-in", className)}
    >
      <div className="culmen-sign-in__header">
        <Heading
          className="culmen-sign-in__title"
          id={titleId}
          level={headingLevel}
          size="md"
          tabIndex={-1}
        >
          {title ?? t("signIn.title")}
        </Heading>
        {present(description) && <p className="culmen-sign-in__description">{description}</p>}
      </div>
      {problem && !problem.field && (
        <Alert
          className="culmen-sign-in__alert"
          variant="danger"
          title={problem.title}
          description={problem.detail}
        />
      )}
      {view.isDone && (
        <Alert className="culmen-sign-in__alert" variant="success" title={t("signIn.done")} />
      )}
      {!view.isDone && view.hasForm && (
        <form
          className="culmen-sign-in__form"
          method="post"
          action={action}
          onSubmit={(event) => {
            event.preventDefault();
            session.submit(readSignIn(event.currentTarget));
          }}
        >
          {view.isStart ? (
            <TextField
              className="culmen-sign-in__email"
              label={t("signIn.email")}
              type="email"
              name="email"
              autoComplete={passkey ? "username webauthn" : "username"}
              autoCapitalize="none"
              spellCheck={false}
              required
              disabled={disabled}
              {...(email === undefined ? { defaultValue: state.email } : { value: email })}
              onValueChange={(value, details) => onEmailChange?.(value, details)}
              {...problemOf("email")}
            />
          ) : (
            <div className="culmen-sign-in__identity">
              <input
                className="culmen-sign-in__address"
                type="text"
                name="email"
                autoComplete="username"
                aria-label={t("signIn.email")}
                value={state.email}
                readOnly
              />
              <Button
                className="culmen-sign-in__change"
                variant="ghost"
                size="sm"
                disabled={disabled || !state.isReady}
                aria-label={t("signIn.changeEmail")}
                onClick={(event) => session.back(event.nativeEvent)}
              >
                {t("signIn.change")}
              </Button>
            </div>
          )}
          {view.hasPassword && (
            <PasswordField
              className="culmen-sign-in__password"
              label={t("signIn.password")}
              name="password"
              required
              disabled={disabled}
              {...problemOf("password")}
            />
          )}
          {view.hasCode && (
            <OtpField
              key={state.codes}
              className="culmen-sign-in__code"
              label={t("signIn.code")}
              description={signInCodeText(state, t)}
              name="code"
              length={state.codeLength ?? 6}
              required
              disabled={disabled}
              {...problemOf("code")}
            />
          )}
          {view.hasPassword && (remember || forgotHref) && (
            <div className="culmen-sign-in__options">
              {remember && (
                <Checkbox className="culmen-sign-in__remember" name="remember" disabled={disabled}>
                  {t("signIn.remember")}
                </Checkbox>
              )}
              {forgotHref && (
                <Link className="culmen-sign-in__forgot" href={forgotHref}>
                  {t("signIn.forgot")}
                </Link>
              )}
            </div>
          )}
          <Button
            className="culmen-sign-in__submit"
            type="submit"
            disabled={disabled || !(state.isReady || action)}
            loading={isRunning("email", "password", "code") || (view.isStart && isRunning("send"))}
            aria-disabled={state.retryIn ? true : undefined}
          >
            {t(view.submit)}
          </Button>
          {view.canResend && (
            <div className="culmen-sign-in__again">
              <Button
                className="culmen-sign-in__resend"
                variant="ghost"
                size="sm"
                disabled={disabled || !state.isReady}
                loading={isRunning("send")}
                aria-disabled={wait ? true : undefined}
                onClick={() => {
                  if (wait)
                    announce(wait, { from: root.current!, topic: root.current, level: "quiet" });
                  else session.sendCode();
                }}
              >
                {t("signIn.resend")}
              </Button>
              {wait && <span className="culmen-sign-in__wait">{wait}</span>}
            </div>
          )}
        </form>
      )}
      {!view.isDone && (passkey || view.offersCode) && (
        <div className="culmen-sign-in__methods">
          {view.offersPasskey && (
            <Button
              className="culmen-sign-in__passkey"
              variant="outline"
              startIcon={fingerprintIcon}
              disabled={disabled}
              loading={isRunning("passkey")}
              onClick={() => void session.askPasskey(readSignIn(root.current!))}
            >
              {t("signIn.passkey")}
            </Button>
          )}
          {view.offersCode && (
            <Button
              className="culmen-sign-in__use-code"
              variant="outline"
              disabled={disabled || !state.isReady}
              loading={isRunning("send")}
              onClick={() => {
                if (hasSignInEmail(root.current!)) session.sendCode(readSignIn(root.current!));
              }}
            >
              {t("signIn.sendCode")}
            </Button>
          )}
          {unused && <p className="culmen-sign-in__note">{unused}</p>}
        </div>
      )}
      {!view.isDone && view.isStart && providers.length > 0 && (
        <>
          {(view.hasForm || passkey) && (
            <p className="culmen-sign-in__separator">{t("signIn.or")}</p>
          )}
          <div className="culmen-sign-in__providers">
            {providers.map(({ id, label, href, icon }) => {
              const look = {
                className: "culmen-sign-in__provider",
                variant: "outline",
                ...(icon && { startIcon: icon }),
              } as const;
              const name = t("signIn.provider", { name: label });
              return href ? (
                <ButtonLink key={id} {...look} href={href}>
                  {name}
                </ButtonLink>
              ) : (
                <Button
                  key={id}
                  {...look}
                  disabled={disabled || !state.isReady}
                  loading={state.provider === id}
                  onClick={() => session.askProvider(id, readSignIn(root.current!))}
                >
                  {name}
                </Button>
              );
            })}
          </div>
        </>
      )}
      {!view.isDone && present(footer) && <div className="culmen-sign-in__footer">{footer}</div>}
    </section>
  );
}
